# StudyPartner

A study companion that tracks what you actually work on, organises it by subject, and turns it into timers, reports, analytics and notes.

- **Real-time tracking** on **Windows** (apps and window titles) and **Android** (apps), shown on a live "Right now" card
- **Everything the trackers record** in one searchable activity feed
- **Auto-generated notes** about what you study (free Gemini key) or a plain Study Log (no key), editable in a rich editor with images
- **Study timer, reports and analytics**, multi-user login
- **Apps for every device:** Windows installer, Android APK, and the website

All of it runs on **free** services: GitHub (builds the apps), Render (server), Neon or Render (database), Vercel (website), Google Gemini free tier (optional AI).

---

## What is in this folder

| Folder | What it is |
|---|---|
| `backend/` | Spring Boot API (Docker-ready for Render) |
| `frontend/` | React website (Vercel-ready) |
| `activity-monitor/` | The Windows tracker (Python) |
| `desktop/` | Windows desktop app (Electron): website + tray + built-in tracker |
| `android/` | Android app (Kotlin): website + live phone tracker |
| `.github/workflows/build-apps.yml` | Builds the Windows installer and the Android APK for free |
| `Start-StudyPartner.bat` and friends | One-click **local** mode (everything on your PC) |

---

## Get the apps (free, nothing to install)

You need a free GitHub account. Your existing projects are not touched: use a **new** repository for this folder.

1. On GitHub create a **new repository** (public is simplest because builds are then unlimited).
2. Upload everything from this folder to it (GitHub web page: **Add file -> Upload files**, or `git push`).
3. Open the **Actions** tab, choose **Build apps (Windows installer + Android APK)**, click **Run workflow**.
4. Check the two addresses (they are pre-filled with `https://study-plan-kohl.vercel.app` and `https://studyfp.onrender.com`; change them if yours differ) and run it.
5. After about 10 minutes open the repository's **Releases** page. Download:
   - `StudyPartner-Setup.exe` for Windows
   - `StudyPartner.apk` for Android

The workflow also tests the packaged tracker (it must start and stop cleanly) before it builds the installer.

### Windows app
Run `StudyPartner-Setup.exe` (SmartScreen may warn because it is not code-signed: **More info -> Run anyway**). It opens StudyPartner in its own window, lives in the system tray, starts at every login and runs the tracker for you.

First start: on the website go to **Devices -> Generate pairing code** (name it e.g. *My Laptop*), and enter the code in the pairing window. Tray menu: open, tracker status, re-pair, open tracker log, quit (quit also stops tracking). Closing the window only hides it.

### Android app
Install `StudyPartner.apk` (allow "install unknown apps" for your browser/files app). Open it and follow the bar at the top:

1. **Allow Usage Access** and switch it on for StudyPartner.
2. **Pair:** on the website open **Devices -> Generate pairing code** (name it *My Phone*) and type the code.
3. Allow notifications. Tracking runs as a foreground service with a visible notification: this is what lets it report in real time.

What it does:
- Every few seconds it tells your dashboard which app is in front (live card, with the device name).
- About once a minute it uploads finished app usage. A safety job uploads every 15 minutes even if the phone stopped the live service.
- It restarts after a reboot or an update.
- Inside the app: tap **Options** to pause, pair again, open battery settings or unpair.

Android never gives window titles, so the app name is recorded. iPhones do not allow this kind of tracking.
Tip: set the app to **Unrestricted** battery use (Options -> Keep tracking alive), otherwise some phones stop background services.

Updating: run the workflow again and install the new APK over the old one. Every build is signed with the same key, so it updates in place and keeps your pairing.

---

## Quick start (local, Windows, no cloud)

### 1. Install once
[Java 21](https://adoptium.net/), [Node.js](https://nodejs.org/) (LTS), [Python 3.10+](https://www.python.org/downloads/) (tick **Add python.exe to PATH**), [PostgreSQL](https://www.postgresql.org/download/) (remember the `postgres` password).

### 2. Create the database
```sql
CREATE DATABASE studypartner_db;
```

### 3. Launch
Double-click **`Start-StudyPartner.bat`**. On the first run it asks for your PostgreSQL password and an optional free [Gemini key](https://aistudio.google.com/apikey), starts the backend (8080) and the website (5173), asks you to pair the tracker (**Devices -> Generate pairing code**) and opens http://localhost:5173.

| Script | Purpose |
|---|---|
| `Start-StudyPartner.bat` | Start everything locally |
| `Stop-StudyPartner.bat` | Stop everything |
| `Set-Gemini-Key.bat` | Add or change the Gemini key |
| `Pair-Device.bat` | Re-link the tracker ("token rejected") |

Local mode and the apps are separate: the apps use your cloud server, the `.bat` files use your PC.

---

## What the dashboard shows

- **Right now:** your current app/window and a live timer, on whichever device (PC or phone) you used most recently, with the device name.
- **Everything the tracker sees:** every recorded window and app, newest first, filterable and searchable. Long stays in one window show as one row.
- **Auto-generated notes:** status, progress, last result and links to the latest notes. With a Gemini key you get `AI Notes: <topic>` written from your window titles. Without a key you get a `Study Log: <date>` note.
- Notes are editable (headings, lists, checklists, code, images you paste, drop or upload). "Improve with Gemini" adds summaries, quizzes or flashcards to any note.

---

## The activity tracker (PC)

- Every 2 seconds it checks the foreground window and sends a **live heartbeat** to the dashboard.
- After 60 seconds without keyboard or mouse input you count as idle and idle time is not counted.
- Long stays in one window are saved in 1-minute chunks and **uploaded immediately**, so reports and auto notes stay current.
- Apps are classified as Study, Distraction or Neutral, and it suggests a subject by matching window titles to your subjects.
- Everything is saved to a local SQLite file first, so nothing is lost while you are offline.

The **desktop app already includes the tracker**. Use `activity-monitor\Setup-Tracker.bat` only if you want the tracker without the desktop app:

| Task | How |
|---|---|
| Install against your cloud server | Generate a pairing code on the website, run `activity-monitor\Setup-Tracker.bat` |
| View the log | `activity-monitor\data\background_tracker.log` (desktop app: tray menu -> Open tracker log) |
| Stop / start | `powershell -ExecutionPolicy Bypass -File activity-monitor\scripts\stop-background.ps1` / `start-background.ps1` |
| Re-pair | Delete `activity-monitor\data\device_token.json` and run `Setup-Tracker.bat` again |

The `browser-extension/` folder is an early prototype that only prints the active tab to its own console.

---

## Deploying online (Render + Vercel)

Everything is free. The PC tracker and the phone app both report to this backend, so the dashboard shows your live activity from anywhere. A free Render server sleeps after 15 minutes without requests (a running tracker keeps it awake) and the first request after a sleep takes 30 to 60 seconds.

### 1. Database (Render PostgreSQL)
1. Render → **New → PostgreSQL**, name `studypartner-db`, database `studypartner_db`, Free plan. Note the region.
2. From its **Connections** section, copy the **internal** Hostname, Port, Database, Username and Password.
3. Build the JDBC URL (the `postgresql://` URL Render shows will **not** work):
   `jdbc:postgresql://<hostname>:5432/<database>`

> Render's free PostgreSQL expires after 30 days. Upgrade it or use a free [Neon](https://neon.tech) database (add `?sslmode=require` to its JDBC URL).

### 2. Backend (Render Web Service)
1. **New → Web Service**, connect this repo.
2. **Language:** Docker. **Root Directory:** `backend`. Same region as the database. Leave **Health Check Path** empty.
3. Environment variables:

| Key | Value |
|---|---|
| `SPRING_DATASOURCE_URL` | `jdbc:postgresql://<hostname>:5432/<database>` |
| `SPRING_DATASOURCE_USERNAME` | your database username |
| `DB_PASSWORD` | your database password |
| `JWT_SECRET` | Base64 string, e.g. from `openssl rand -base64 32` |
| `APP_CORS_ALLOWED_ORIGINS` | your exact frontend URL, no trailing slash |
| `GEMINI_API_KEY` | optional |
| `JAVA_TOOL_OPTIONS` | `-Xmx380m -XX:+UseSerialGC` (keeps it within the free 512 MB) |

4. Deploy. You are done when the log shows `Started BackendApplication`.

### 3. Frontend (Vercel)
1. **Add New → Project**, import this repo.
2. **Root Directory:** `frontend`. Preset: Vite.
3. Environment variable: `VITE_API_BASE_URL` = `https://<your-backend>.onrender.com/api` (must end in `/api`).
4. Deploy. `frontend/vercel.json` already makes page refreshes work.

### 4. Connect them
Set `APP_CORS_ALLOWED_ORIGINS` on Render to your Vercel **production domain** (for example `https://your-app.vercel.app`). Separate several origins with commas. Always open the site from that domain. Vercel's per-deployment URLs are different origins and will be blocked by CORS.

> Vite variables are baked in at build time: after changing `VITE_API_BASE_URL`, redeploy on Vercel (without the build cache).

---

---

## Configuration reference

### Backend environment variables

| Variable | Required | Default | Notes |
|---|---|---|---|
| `DB_PASSWORD` | yes | none | Database password |
| `JWT_SECRET` | yes | none | **Base64** string |
| `SPRING_DATASOURCE_URL` | no | `jdbc:postgresql://localhost:5432/studypartner_db` | JDBC format |
| `SPRING_DATASOURCE_USERNAME` | no | `postgres` | |
| `APP_CORS_ALLOWED_ORIGINS` | no | `http://localhost:5173` | Comma-separated, exact origins |
| `PORT` | no | `8080` | Render sets this automatically |
| `GEMINI_API_KEY` | no | empty | Enables AI notes |
| `GEMINI_MODEL` | no | see `application.properties` | |
| `AUTONOTES_ENABLED` | no | `true` | Set `false` to disable auto notes |
| `AUTONOTES_INTERVAL_MS` | no | `120000` | How often to check for new activity |

### Frontend
| Variable | Default | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080/api` | Must end with `/api` |

### Tracker (PC)
| Setting | Notes |
|---|---|
| `STUDYPARTNER_API_BASE_URL` | Overrides everything. Host only (a trailing `/api` is removed for you) |
| `activity-monitor/data/backend_url.txt` | Written by `Setup-Tracker.bat` |
| `STUDYPARTNER_DATA_DIR` | Where the tracker keeps its database, token and log (the desktop app sets this) |

### Desktop app and Android app: server addresses
You never edit code. The build takes them from the workflow inputs. Defaults are in `desktop/config.json` and `android/app/build.gradle.kts`.
| Where | How to change |
|---|---|
| Build time (both) | **Actions -> Build apps -> Run workflow**: fill in `frontend_url` and `backend_url` |
| Windows, after install | Put a `config.json` with `frontendUrl` / `backendUrl` in `%APPDATA%\StudyPartner` and restart the app |

---

---

## Project structure

```
StudyPartner/
├── .github/workflows/build-apps.yml   Builds the Windows installer + Android APK
├── backend/                 Spring Boot API (Dockerfile included)
├── frontend/                React app (vercel.json included)
├── activity-monitor/        Windows tracker (Python)
│   ├── monitor/             Window tracking, live heartbeat, subject matching, sync
│   ├── tracker_entry.py     Entry point packaged into tracker.exe
│   └── Setup-Tracker.bat    One-click tracker setup for a cloud server
├── desktop/                 Windows app (Electron): main.js, config.js, pairing screen
├── android/                 Android app (Kotlin): WebView + usage tracker service
├── browser-extension/       Prototype tab tracker
├── docs/                    Architecture and database notes
└── Start-StudyPartner.bat   One-click local launcher
```

---

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Backend exits with `Unable to determine Dialect` and `database "..." does not exist` | `SPRING_DATASOURCE_URL` has a wrong or placeholder database name. Use the real **Database** value |
| `password authentication failed` | Wrong `SPRING_DATASOURCE_USERNAME` or `DB_PASSWORD` |
| Backend fails at startup on JWT | `JWT_SECRET` is not valid Base64 |
| Browser shows a **CORS** error | `APP_CORS_ALLOWED_ORIGINS` does not exactly match the site's origin (no trailing slash, `https`), or you opened a Vercel preview URL instead of your production domain |
| Login says "check your connection" | `VITE_API_BASE_URL` is missing `/api`, you did not redeploy after changing it, or the free backend is still waking up |
| Refreshing a page gives 404 on Vercel | `frontend/vercel.json` is missing from the repo |
| Tracker says "token rejected" | Re-pair: `Pair-Device.bat` (local) or delete `data\device_token.json` and run `Setup-Tracker.bat` |
| Dashboard shows "TRACKER OFFLINE" | The tracker is not running. Check `data\background_tracker.log` |
| Render logs "No open ports detected" briefly | Normal. Startup takes about a minute |
| The Android app says "Cannot reach StudyPartner" | No internet, or the free server is waking up (up to a minute). Tap **Try again** |
| Phone tracking stops after a while | Open the app, **Options -> Keep tracking alive**, set StudyPartner to **Unrestricted** battery use |
| Android install says "App not installed" | An older APK from a different signing key is installed. Uninstall it once, then install the new one |
| The live card shows the PC although you are using the phone | The card follows the device where you last switched app or window. Deploy this version's backend so both devices are handled |
| Windows app: pairing fails | The free server may be asleep: wait a minute and try again, and check the code is fresh |
| Workflow fails at "Smoke-test tracker.exe" | Open that step's log: it prints the tracker's own log |

---

## Privacy

- Activity data (app names and window titles) is stored in **your** database. No screenshots are taken, on any device.
- If a Gemini key is set, **window titles / app names** are sent to Google's Gemini API to write auto notes. Set `AUTONOTES_ENABLED=false` to turn this off.
- The Android signing key in `android/app/studypartner.keystore` is deliberately included so updates install in place. It is meant for sideloading your own app, not for Google Play.
- Never commit `.env`, `studypartner-config.bat` or `device_token.json` (already in `.gitignore`). Treat anything you paste into screenshots or logs (keys, passwords) as exposed and rotate it.

---

## Known limitations

- Automatic tracking works on **Windows** and **Android**. iPhones cannot be tracked. On Windows a browser tab shows as the browser's window title.
- Trackers cannot run in the cloud: a hosted backend only receives data from your PC and phone.
- Free hosting sleeps when idle, and Render's free database expires after 30 days (use a free Neon database instead).
- The Windows installer and Android APK are not store-signed, so Windows SmartScreen and Android show an "unknown app" warning once.
