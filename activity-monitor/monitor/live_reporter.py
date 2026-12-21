"""Sends the current window state to the backend every couple of seconds
so the dashboard can show what you are doing in real time."""

import json
import threading
import urllib.error
import urllib.request

from monitor.api_client import API_BASE_URL
from monitor.device_config import load_device_token


HEARTBEAT_ENDPOINT = "/api/live/heartbeat"
HEARTBEAT_INTERVAL_SECONDS = 2
HEARTBEAT_TIMEOUT_SECONDS = 4
REJECTED_RETRY_SECONDS = 30


class LiveReporter:
    def __init__(self, interval=HEARTBEAT_INTERVAL_SECONDS):
        self._interval = interval
        self._lock = threading.Lock()
        self._state = None
        self._stop_event = threading.Event()
        self._thread = threading.Thread(
            target=self._run,
            name="live-reporter",
            daemon=True,
        )
        self._last_status = None

    def start(self):
        self._thread.start()

    def stop(self):
        self._stop_event.set()

        if self._thread.is_alive():
            self._thread.join(timeout=5)

    def update(self, state):
        with self._lock:
            self._state = dict(state)

    def _snapshot(self):
        with self._lock:
            return dict(self._state) if self._state else None

    def _send(self, state, token):
        request = urllib.request.Request(
            API_BASE_URL + HEARTBEAT_ENDPOINT,
            data=json.dumps(state).encode("utf-8"),
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Device {token}",
            },
            method="POST",
        )

        with urllib.request.urlopen(
            request,
            timeout=HEARTBEAT_TIMEOUT_SECONDS,
        ):
            pass

    def _report(self, status):
        if status == self._last_status:
            return

        self._last_status = status

        messages = {
            "ok": "\nLive status: connected to dashboard",
            "offline": (
                "\nLive status unavailable: backend not reachable "
                "(tracking continues locally)"
            ),
            "rejected": (
                "\nLive status: device token rejected - "
                "run Pair-Device.bat"
            ),
        }

        print(messages[status])

    def _run(self):
        wait_seconds = self._interval

        while not self._stop_event.wait(wait_seconds):
            wait_seconds = self._interval

            state = self._snapshot()
            token = load_device_token()

            if not state or not token:
                continue

            try:
                self._send(state, token)
                self._report("ok")

            except urllib.error.HTTPError as error:
                if error.code in (401, 403):
                    self._report("rejected")
                    wait_seconds = REJECTED_RETRY_SECONDS
                else:
                    self._report("offline")

            except Exception:
                self._report("offline")
