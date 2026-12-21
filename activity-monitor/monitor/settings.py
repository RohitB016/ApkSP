
EXCLUDED_APPS = {
    "credentialuibroker.exe",
    "lockapp.exe",
    "logonui.exe",
    "discord.exe",
}

STUDY_APPS = {
    "code.exe",
    "code - insiders.exe",
    "pycharm64.exe",
    "idea64.exe",
    "eclipse.exe",
    "devenv.exe",
    "notepad++.exe",
    "sublime_text.exe",
    "python.exe",
    "pythonw.exe",
    "java.exe",
    "javaw.exe",
}

DISTRACTION_APPS = {
    "steam.exe",
    "epicgameslauncher.exe",
    "riotclientservices.exe",
    "leagueclient.exe",
    "minecraft.exe",
    "robloxplayerbeta.exe",
}

STUDY = "Study"
DISTRACTION = "Distraction"
NEUTRAL = "Neutral"


def normalize_app_name(app_name):
    if not app_name:
        return ""

    return app_name.strip().lower()


def is_excluded_app(app_name):
    return normalize_app_name(app_name) in EXCLUDED_APPS


def classify_application(app_name):
    normalized_name = normalize_app_name(app_name)

    if normalized_name in STUDY_APPS:
        return STUDY

    if normalized_name in DISTRACTION_APPS:
        return DISTRACTION

    return NEUTRAL
