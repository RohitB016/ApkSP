@echo off
setlocal
title StudyPartner - Tracker setup
cd /d "%~dp0"

rem One-click setup of the Windows tracker for a DEPLOYED (cloud) backend.
rem Not needed if you installed the StudyPartner desktop app (it includes the tracker).

where python >nul 2>&1
if errorlevel 1 goto :nopython

if not exist "venv\Scripts\python.exe" python -m venv venv
echo Installing the tracker's libraries...
"venv\Scripts\python.exe" -m pip install --quiet psutil pywin32
if errorlevel 1 goto :piperror

if not exist data mkdir data

set "DEFAULT_URL=https://studyfp.onrender.com"
if exist "data\backend_url.txt" set /p DEFAULT_URL=<"data\backend_url.txt"
set "URL="
echo.
echo Your StudyPartner server address (no /api at the end).
set /p URL=Backend address [%DEFAULT_URL%]: 
if "%URL%"=="" set "URL=%DEFAULT_URL%"
> "data\backend_url.txt" echo %URL%

echo.
echo On the website open Devices ^> Generate pairing code, then paste it below.
"venv\Scripts\python.exe" -m monitor.api_client

echo.
echo Registering the tracker to start at every login...
powershell -ExecutionPolicy Bypass -File "scripts\install-startup.ps1"
powershell -ExecutionPolicy Bypass -File "scripts\start-background.ps1"

echo.
echo Done. The tracker now runs hidden in the background.
echo Log: %~dp0data\background_tracker.log
pause
exit /b 0

:nopython
echo Python 3.10 or newer is required (tick "Add python.exe to PATH" when installing).
pause
exit /b 1

:piperror
echo Could not install the tracker's libraries. Check your internet connection.
pause
exit /b 1
