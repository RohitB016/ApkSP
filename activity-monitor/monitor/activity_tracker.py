
import time
import ctypes
import threading
import msvcrt
from datetime import datetime, timedelta

from monitor.database import initialize_database, save_activity
from monitor.window_tracker import get_active_window
from monitor.settings import is_excluded_app, classify_application
from monitor.api_client import (
    sync_pending_activities,
    get_subjects_with_cache,
    ApiClientError,
)
from monitor.subject_matcher import suggest_subject
from monitor.live_reporter import LiveReporter


POLL_INTERVAL = 2
IDLE_THRESHOLD_SECONDS = 60
SYNC_INTERVAL_SECONDS = 30
SEGMENT_SECONDS = 60
SUBJECT_REFRESH_INTERVAL_SECONDS = 600


class LastInputInfo(ctypes.Structure):
    _fields_ = [
        ("cbSize", ctypes.c_uint),
        ("dwTime", ctypes.c_uint),
    ]


def get_idle_seconds():
    last_input = LastInputInfo()
    last_input.cbSize = ctypes.sizeof(LastInputInfo)

    success = ctypes.windll.user32.GetLastInputInfo(
        ctypes.byref(last_input)
    )

    if not success:
        return 0

    current_tick = ctypes.windll.kernel32.GetTickCount()
    idle_milliseconds = (
        current_tick - last_input.dwTime
    ) & 0xFFFFFFFF

    return idle_milliseconds / 1000


def current_timestamp():
    return datetime.now().astimezone()


def apply_subject_suggestion(activity, subjects):
    result = suggest_subject(
        activity["window_title"],
        subjects,
    )

    if result:
        activity["suggested_subject_id"] = result["subject_id"]
        activity["suggested_subject_name"] = result["subject_name"]
        activity["suggestion_score"] = result["confidence_score"]
    else:
        activity["suggested_subject_id"] = None
        activity["suggested_subject_name"] = None
        activity["suggestion_score"] = None

    return activity


def save_activity_record(activity, ended_at):
    if activity is None:
        return

    started_at = activity["started_at"]
    duration = int((ended_at - started_at).total_seconds())

    if duration <= 0:
        return

    category = classify_application(activity["app_name"])

    save_activity(
        app_name=activity["app_name"],
        window_title=activity["window_title"],
        process_id=activity["process_id"],
        started_at=started_at.isoformat(timespec="seconds"),
        ended_at=ended_at.isoformat(timespec="seconds"),
        duration_seconds=duration,
        category=category,
        suggested_subject_id=activity.get("suggested_subject_id"),
        suggested_subject_name=activity.get("suggested_subject_name"),
        suggestion_score=activity.get("suggestion_score"),
    )

    suggestion = activity.get("suggested_subject_name")

    if suggestion:
        print(
            f"\nSaved: {activity['app_name']} | "
            f"{category} | {duration} seconds | "
            f"Suggested: {suggestion}"
        )
    else:
        print(
            f"\nSaved: {activity['app_name']} | "
            f"{category} | {duration} seconds"
        )

    request_sync()


sync_event = threading.Event()
sync_stop = threading.Event()


def request_sync():
    sync_event.set()


def sync_worker():
    while not sync_stop.is_set():
        sync_event.wait(timeout=SYNC_INTERVAL_SECONDS)
        sync_event.clear()

        if sync_stop.is_set():
            break

        synchronize_with_server()


def live_state(state, activity=None):
    data = {"state": state}

    if activity is not None:
        data.update({
            "appName": activity["app_name"],
            "windowTitle": activity["window_title"],
            "processId": activity["process_id"],
            "category": classify_application(activity["app_name"]),
            "suggestedSubjectId": activity.get("suggested_subject_id"),
            "suggestedSubjectName": activity.get("suggested_subject_name"),
            "segmentStartedAt": activity["started_at"].isoformat(
                timespec="seconds"
            ),
        })

    return data


def same_activity(first, second):
    return (
        first["app_name"] == second["app_name"]
        and first["window_title"] == second["window_title"]
        and first["process_id"] == second["process_id"]
    )


def synchronize_with_server():
    try:
        result = sync_pending_activities()

        if result["total"] > 0:
            print(
                f"\nSync: {result['synced']} uploaded, "
                f"{result['failed']} failed"
            )

    except Exception as error:
        print(f"\nSync unavailable: {error}")
        print("Activity will remain saved locally.")


def load_subjects():
    try:
        subjects = get_subjects_with_cache()
        print(f"Subject matching enabled: {len(subjects)} subjects")
        return subjects

    except ApiClientError as error:
        print(f"Subject loading unavailable: {error}")
        return []


def run_tracker():
    initialize_database()

    active_activity = None
    last_activity = None
    paused = False
    idle_status = False

    last_sync_attempt = 0
    last_subject_refresh = time.monotonic()

    subjects = load_subjects()

    print("\nStudyPartner Activity Tracker")
    print("------------------------------")
    print("Status: RUNNING")
    print(f"Idle threshold: {IDLE_THRESHOLD_SECONDS} seconds")
    print("Real-time: live status every 2 seconds, uploads every minute")
    print("Application classification enabled")
    print("Excluded applications enabled")
    print("Automatic subject suggestions enabled")
    print("Controls: P = Pause | R = Resume | CTRL+C = Stop")
    print("Storage: Local SQLite database\n")

    synchronize_with_server()
    last_sync_attempt = time.monotonic()

    reporter = LiveReporter()
    reporter.start()

    worker = threading.Thread(
        target=sync_worker,
        name="sync-worker",
        daemon=True,
    )
    worker.start()

    try:
        while True:
            if msvcrt.kbhit():
                key = msvcrt.getch().decode(
                    "utf-8",
                    errors="ignore",
                ).lower()

                if key == "p" and not paused:
                    save_activity_record(
                        active_activity,
                        current_timestamp(),
                    )
                    active_activity = None
                    paused = True
                    idle_status = False
                    print("\nStatus: PAUSED")

                elif key == "r" and paused:
                    paused = False
                    idle_status = False
                    print("\nStatus: RUNNING")

            current_monotonic_time = time.monotonic()

            if (
                current_monotonic_time - last_subject_refresh
                >= SUBJECT_REFRESH_INTERVAL_SECONDS
            ):
                try:
                    subjects = get_subjects_with_cache()
                    print(
                        f"\nSubject list refreshed: {len(subjects)} subjects"
                    )
                except ApiClientError as error:
                    print(f"\nSubject refresh unavailable: {error}")

                last_subject_refresh = time.monotonic()

            if paused:
                reporter.update(live_state("PAUSED", last_activity))
                time.sleep(POLL_INTERVAL)
                continue

            now = current_timestamp()
            idle_seconds = get_idle_seconds()

            if idle_seconds >= IDLE_THRESHOLD_SECONDS:
                if active_activity is not None:
                    idle_started_at = now - timedelta(
                        seconds=idle_seconds
                    )

                    save_activity_record(
                        active_activity,
                        idle_started_at,
                    )

                    active_activity = None

                if not idle_status:
                    print("\nStatus: IDLE")

                idle_status = True
                reporter.update(live_state("IDLE", last_activity))
                time.sleep(POLL_INTERVAL)
                continue

            if idle_status:
                print("\nStatus: RUNNING")

            idle_status = False

            current_window = get_active_window()

            if current_window is None:
                if active_activity is not None:
                    save_activity_record(active_activity, now)
                    active_activity = None

                reporter.update(live_state("IDLE", last_activity))
                time.sleep(POLL_INTERVAL)
                continue

            if is_excluded_app(current_window["process_name"]):
                if active_activity is not None:
                    save_activity_record(active_activity, now)
                    active_activity = None

                reporter.update({
                    "state": "ACTIVE",
                    "appName": "Private app",
                    "windowTitle": "Not tracked",
                    "category": "Neutral",
                })
                time.sleep(POLL_INTERVAL)
                continue

            new_activity = {
                "app_name": current_window["process_name"],
                "window_title": current_window["window_title"],
                "process_id": current_window["process_id"],
                "started_at": now,
            }

            apply_subject_suggestion(new_activity, subjects)

            if active_activity is None:
                active_activity = new_activity

                category = classify_application(
                    new_activity["app_name"]
                )

                suggestion = new_activity.get(
                    "suggested_subject_name"
                )

                print(
                    f"\nTracking: {new_activity['app_name']} | "
                    f"{category} | "
                    f"{new_activity['window_title']}"
                )

                if suggestion:
                    print(f"Suggested subject: {suggestion}")

            elif not same_activity(active_activity, new_activity):
                save_activity_record(active_activity, now)
                active_activity = new_activity

                category = classify_application(
                    new_activity["app_name"]
                )

                suggestion = new_activity.get(
                    "suggested_subject_name"
                )

                print(
                    f"\nTracking: {new_activity['app_name']} | "
                    f"{category} | "
                    f"{new_activity['window_title']}"
                )

                if suggestion:
                    print(f"Suggested subject: {suggestion}")

            else:
                # Same window for a while: save a chunk so the dashboard
                # and the automatic notes stay up to date.
                elapsed = (
                    now - active_activity["started_at"]
                ).total_seconds()

                if elapsed >= SEGMENT_SECONDS:
                    save_activity_record(active_activity, now)
                    active_activity = new_activity

            last_activity = active_activity
            reporter.update(live_state("ACTIVE", active_activity))

            time.sleep(POLL_INTERVAL)

    except KeyboardInterrupt:
        print("\n\nStopping tracker...")

        if active_activity is not None:
            save_activity_record(
                active_activity,
                current_timestamp(),
            )

        sync_stop.set()
        sync_event.set()
        worker.join(timeout=15)
        reporter.stop()

        synchronize_with_server()

        print("StudyPartner Activity Tracker stopped.")


if __name__ == "__main__":
    run_tracker()
