@echo off
setlocal
title StudyPartner - Pair Device
cd /d "%~dp0"
set "AM=%~dp0activity-monitor"
set "PY=%AM%\venv\Scripts\python.exe"
rem Local mode always talks to the backend on this PC (ignores any cloud address saved by Setup-Tracker.bat)
set "STUDYPARTNER_API_BASE_URL=http://127.0.0.1:8080"
if not exist "%PY%" (
  echo Run Start-StudyPartner.bat once first to set up Python.
  pause
  exit /b 1
)
echo Re-linking this computer to your StudyPartner account.
echo Backend must be running (Start-StudyPartner.bat).
echo.
if exist "%AM%\data\device_token.json" del "%AM%\data\device_token.json"
if exist "%AM%\data\device_token.local-backup.json" del "%AM%\data\device_token.local-backup.json"
start "" http://localhost:5173/devices
echo In the browser: Devices ^> Generate pairing code, then paste it here.
echo.
pushd "%AM%"
"%PY%" -m monitor.api_client
popd
echo.
pause
