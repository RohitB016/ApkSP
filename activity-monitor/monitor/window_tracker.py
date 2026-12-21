
import ctypes
import os

import win32gui
import win32process
import psutil


def get_active_window():
    try:
        hwnd = win32gui.GetForegroundWindow()

        if not hwnd:
            return None

        title = win32gui.GetWindowText(hwnd).strip()

        if not title:
            return None

        _, process_id = win32process.GetWindowThreadProcessId(hwnd)

        process_name = "Unknown"

        try:
            process = psutil.Process(process_id)
            process_name = process.name()
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass

        return {
            "window_handle": hwnd,
            "window_title": title,
            "process_id": process_id,
            "process_name": process_name,
        }

    except Exception:
        return None


if __name__ == "__main__":
    import json
    import time

    print("StudyPartner Active Window Tracker")
    print("Press CTRL+C to stop.\n")

    try:
        while True:
            active_window = get_active_window()

            if active_window:
                print(json.dumps(active_window, indent=2))

            time.sleep(2)

    except KeyboardInterrupt:
        print("\nWindow tracker stopped.")
