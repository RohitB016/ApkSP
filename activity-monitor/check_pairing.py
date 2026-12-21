"""Exit codes: 0 = paired and token valid, 1 = not paired / token rejected, 2 = backend unreachable."""
import sys

from monitor.device_config import load_device_token
from monitor.api_client import fetch_subjects, ApiClientError


def main():
    if not load_device_token():
        return 1
    try:
        fetch_subjects()
        return 0
    except ApiClientError as error:
        message = str(error)
        if "401" in message or "403" in message:
            return 1
        return 2


if __name__ == "__main__":
    sys.exit(main())
