
import json
import urllib.error
import os
import urllib.request

from monitor.database import (
    initialize_database,
    get_unsynced_activities,
    mark_activity_synced,
    save_subjects,
    get_cached_subjects,
)

from monitor.device_config import (
    load_device_token,
    save_device_token,
)


def _backend_url():
    # env var wins, then data/backend_url.txt (written by Setup-Tracker.bat),
    # then the local development backend
    env = os.getenv("STUDYPARTNER_API_BASE_URL")
    if env:
        return env

    data_dir = os.environ.get("STUDYPARTNER_DATA_DIR") or os.path.join(
        os.path.dirname(__file__), "..", "data"
    )

    try:
        with open(
            os.path.join(data_dir, "backend_url.txt"), encoding="utf-8"
        ) as handle:
            return handle.read().strip() or "http://127.0.0.1:8080"
    except OSError:
        return "http://127.0.0.1:8080"


def _clean_base_url(value):
    url = value.strip().rstrip("/")

    # people often paste the website's /api address; the tracker adds /api itself
    if url.lower().endswith("/api"):
        url = url[:-4].rstrip("/")

    return url


API_BASE_URL = _clean_base_url(_backend_url())

PAIR_ENDPOINT = "/api/activity-devices/pair"
UPLOAD_ENDPOINT = "/api/activity-logs/device"
SUBJECTS_ENDPOINT = "/api/activity-devices/subjects"

REQUEST_TIMEOUT = 15
BATCH_SIZE = 100


class ApiClientError(Exception):
    def __init__(self, message, status=None):
        super().__init__(message)
        self.status = status


def send_request(endpoint, payload, token=None):
    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    if token:
        headers["Authorization"] = f"Device {token}"

    request = urllib.request.Request(
        API_BASE_URL + endpoint,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )

    try:
        with urllib.request.urlopen(
            request,
            timeout=REQUEST_TIMEOUT,
        ) as response:
            body = response.read().decode("utf-8")
            return json.loads(body) if body else {}

    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        raise ApiClientError(
            f"Server returned HTTP {error.code}: {body}",
            status=error.code,
        ) from error

    except urllib.error.URLError as error:
        raise ApiClientError(
            f"Unable to connect to StudyPartner: {error.reason}"
        ) from error

    except TimeoutError as error:
        raise ApiClientError(
            "StudyPartner request timed out"
        ) from error

    except json.JSONDecodeError as error:
        raise ApiClientError(
            "Server returned invalid JSON"
        ) from error


def fetch_subjects():
    token = load_device_token()

    if not token:
        raise ApiClientError(
            "This computer is not paired with StudyPartner"
        )

    request = urllib.request.Request(
        API_BASE_URL + SUBJECTS_ENDPOINT,
        headers={
            "Accept": "application/json",
            "Authorization": f"Device {token}",
        },
        method="GET",
    )

    try:
        with urllib.request.urlopen(
            request,
            timeout=REQUEST_TIMEOUT,
        ) as response:
            subjects = json.loads(
                response.read().decode("utf-8")
            )

            if not isinstance(subjects, list):
                raise ApiClientError(
                    "Invalid subjects response from server"
                )

            return subjects

    except urllib.error.HTTPError as error:
        raise ApiClientError(
            f"Subject fetch failed with HTTP {error.code}"
        ) from error

    except urllib.error.URLError as error:
        raise ApiClientError(
            f"Unable to fetch subjects: {error.reason}"
        ) from error

    except TimeoutError as error:
        raise ApiClientError(
            "Subject request timed out"
        ) from error

    except json.JSONDecodeError as error:
        raise ApiClientError(
            "Server returned invalid subjects JSON"
        ) from error


def refresh_subject_cache():
    subjects = fetch_subjects()
    save_subjects(subjects)
    return subjects


def get_subjects_with_cache():
    try:
        return refresh_subject_cache()
    except ApiClientError:
        cached_subjects = get_cached_subjects()

        if cached_subjects:
            print("Using locally cached subjects.")
            return cached_subjects

        raise


def pair_device(pairing_code):
    if not pairing_code or not pairing_code.strip():
        raise ValueError("Pairing code is required")

    response = send_request(
        PAIR_ENDPOINT,
        {"pairingCode": pairing_code.strip()},
    )

    token = response.get("deviceToken")

    if not token:
        raise ApiClientError(
            "Server did not return a device token"
        )

    save_device_token(token)
    return True


def upload_activity(activity, token):
    payload = {
        "sourceRecordId": activity["id"],
        "appName": (activity["app_name"] or "Unknown")[:150],
        "windowTitle": (activity["window_title"] or "Unknown")[:1000],
        "processId": activity["process_id"],
        "startedAt": activity["started_at"],
        "endedAt": activity["ended_at"],
        "durationSeconds": activity["duration_seconds"],
        "category": activity.get("category", "Neutral"),
    }

    suggested_subject_id = activity.get("suggested_subject_id")

    if suggested_subject_id is not None:
        payload["suggestedSubjectId"] = int(suggested_subject_id)

        suggestion_score = activity.get("suggestion_score")

        if suggestion_score is not None:
            payload["suggestionScore"] = int(suggestion_score)

    return send_request(
        UPLOAD_ENDPOINT,
        payload,
        token,
    )


def sync_pending_activities():
    token = load_device_token()

    if not token:
        raise ApiClientError(
            "This computer is not paired with StudyPartner"
        )

    initialize_database()
    activities = get_unsynced_activities(BATCH_SIZE)

    if not activities:
        return {"total": 0, "synced": 0, "failed": 0}

    synced = 0
    failed = 0
    skipped = 0

    for activity in activities:
        try:
            upload_activity(activity, token)

            if mark_activity_synced(activity["id"]):
                synced += 1

        except ApiClientError as error:
            if error.status in (401, 403):
                raise ApiClientError(
                    "Device token was rejected by the server. "
                    "Run Pair-Device.bat to link this computer again. "
                    "Your activity stays saved locally.",
                    status=error.status,
                ) from error

            if error.status in (400, 422):
                # The server will never accept this record: drop it
                # from the queue so it cannot block or spam syncing.
                mark_activity_synced(activity["id"])
                skipped += 1
                print(
                    f"Skipped invalid record {activity['id']}: {error}"
                )
                continue

            if error.status is None:
                raise ApiClientError(
                    f"StudyPartner backend not reachable: {error}. "
                    "Activity stays saved locally and will sync later."
                ) from error

            failed += 1
            print(
                f"Upload failed for local record "
                f"{activity['id']}: {error}"
            )

        except Exception as error:
            failed += 1
            print(
                f"Unexpected error for local record "
                f"{activity['id']}: {error}"
            )

    return {
        "total": len(activities),
        "synced": synced,
        "failed": failed,
        "skipped": skipped,
    }


def main():
    print("\nStudyPartner Windows Device Connector")
    print("-------------------------------------")

    initialize_database()

    if not load_device_token():
        print("This computer is not paired yet.")
        print("Generate a pairing code from StudyPartner > Devices.\n")

        pairing_code = input("Enter pairing code: ").strip()

        try:
            pair_device(pairing_code)
            print("\nDevice paired successfully.")

        except (ApiClientError, ValueError) as error:
            print(f"\nPairing failed: {error}")
            return
    else:
        print("Existing device connection found.")

    try:
        result = sync_pending_activities()
        print(f"\nRecords processed: {result['total']}")
        print(f"Records synced: {result['synced']}")
        print(f"Records failed: {result['failed']}")

    except ApiClientError as error:
        print(f"\nSynchronization unavailable: {error}")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nOperation cancelled.")
