
import json
import os
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATA_DIRECTORY = Path(os.environ.get("STUDYPARTNER_DATA_DIR") or PROJECT_ROOT / "data")
CONFIG_PATH = DATA_DIRECTORY / "device_token.json"


def save_device_token(token):
    if not token or not isinstance(token, str):
        raise ValueError("A valid device token is required")

    DATA_DIRECTORY.mkdir(parents=True, exist_ok=True)

    temporary_path = CONFIG_PATH.with_suffix(".tmp")

    try:
        with temporary_path.open("w", encoding="utf-8") as file:
            json.dump({"device_token": token}, file)

        temporary_path.replace(CONFIG_PATH)

    finally:
        if temporary_path.exists():
            temporary_path.unlink()


def load_device_token():
    if not CONFIG_PATH.exists():
        return None

    try:
        with CONFIG_PATH.open("r", encoding="utf-8") as file:
            data = json.load(file)

        token = data.get("device_token")

        if isinstance(token, str) and token.strip():
            return token

        return None

    except (OSError, json.JSONDecodeError):
        return None


def clear_device_token():
    if CONFIG_PATH.exists():
        CONFIG_PATH.unlink()


if __name__ == "__main__":
    print("Device configuration module ready.")
    print(f"Token configuration exists: {CONFIG_PATH.exists()}")
