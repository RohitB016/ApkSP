@echo off
setlocal
title StudyPartner Launcher
cd /d "%~dp0"
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"
set "AM=%ROOT%\activity-monitor"
set "PY=%AM%\venv\Scripts\python.exe"
set "CONFIG=%ROOT%\studypartner-config.bat"
rem Local mode always talks to the backend on this PC (ignores any cloud address saved by Setup-Tracker.bat)
set "STUDYPARTNER_API_BASE_URL=http://127.0.0.1:8080"

echo ==========================================
echo        StudyPartner - One Click Start
echo ==========================================
echo.

rem ---------- 1. Requirements ----------
where java >nul 2>&1
if errorlevel 1 goto :nojava
where node >nul 2>&1
if errorlevel 1 goto :nonode
where python >nul 2>&1
if errorlevel 1 goto :nopython
goto :config

:nojava
echo [ERROR] Java 21 is not installed or not in PATH.
pause
exit /b 1
:nonode
echo [ERROR] Node.js is not installed or not in PATH.
pause
exit /b 1
:nopython
echo [ERROR] Python is not installed or not in PATH.
pause
exit /b 1

rem ---------- 2. First-time config ----------
:config
if exist "%CONFIG%" goto :loadconfig
echo First-time setup
echo.
set /p DBPASS=Enter your PostgreSQL password for user "postgres": 
set "JWT=sp%RANDOM%%RANDOM%%RANDOM%%RANDOM%%RANDOM%%RANDOM%secret%RANDOM%%RANDOM%"
> "%CONFIG%" echo set "DB_PASSWORD=%DBPASS%"
>> "%CONFIG%" echo set "JWT_SECRET=%JWT%"
echo Saved to studypartner-config.bat
echo.

:loadconfig
call "%CONFIG%"

rem ---------- 2b. Optional free Gemini key for AI notes ----------
if defined GEMINI_ASKED goto :geminidone
echo.
echo ----------------------------------------------------------------
echo  Optional: free AI notes with Google Gemini
echo  1. Open https://aistudio.google.com/apikey and create a free key
echo  2. Paste it below. Press Enter to skip (add it later with
echo     Set-Gemini-Key.bat)
echo ----------------------------------------------------------------
set "GKEY="
set /p GKEY=Gemini API key: 
>> "%CONFIG%" echo set GEMINI_ASKED=1
>> "%CONFIG%" echo set GEMINI_API_KEY=%GKEY%
set "GEMINI_ASKED=1"
set "GEMINI_API_KEY=%GKEY%"
echo.
:geminidone

rem ---------- 3. Create database if psql is available ----------
where psql >nul 2>&1
if errorlevel 1 goto :python
set "PGPASSWORD=%DB_PASSWORD%"
psql -U postgres -h localhost -tAc "SELECT 1 FROM pg_database WHERE datname='studypartner_db'" 2>nul | findstr 1 >nul
if errorlevel 1 (
  echo Creating database studypartner_db ...
  psql -U postgres -h localhost -c "CREATE DATABASE studypartner_db;" >nul 2>&1
)

rem ---------- 4. Python environment ----------
:python
"%PY%" -c "import psutil, win32gui" >nul 2>&1
if not errorlevel 1 goto :frontendcheck
echo Setting up Python environment (one time)...
python -m venv "%AM%\venv"
"%PY%" -m pip install --quiet psutil pywin32
"%PY%" -c "import psutil, win32gui" >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Could not set up the Python environment.
  pause
  exit /b 1
)

rem ---------- 5. Frontend packages ----------
:frontendcheck
if exist "%ROOT%\frontend\node_modules" goto :startbackend
echo Installing frontend packages (one time)...
pushd "%ROOT%\frontend"
call npm install
popd

rem ---------- 6. Start backend ----------
:startbackend
echo Starting backend...
start "StudyPartner Backend" /min /d "%ROOT%\backend" cmd /k mvnw.cmd spring-boot:run

echo Starting frontend...
start "StudyPartner Frontend" /min /d "%ROOT%\frontend" cmd /k npm run dev

echo Waiting for backend to be ready (first start can take 1-2 minutes)...
powershell -NoProfile -Command "$t=0; while($t -lt 180){ try { $c=New-Object Net.Sockets.TcpClient('127.0.0.1',8080); $c.Close(); exit 0 } catch { Start-Sleep 2; $t+=2 } }; exit 1"
if errorlevel 1 (
  echo [ERROR] Backend did not start. Check the "StudyPartner Backend" window for errors.
  pause
  exit /b 1
)
echo Backend is up.

rem ---------- 7. Device pairing ----------
:pairing
pushd "%AM%"
"%PY%" check_pairing.py
set "PAIRSTATE=%errorlevel%"
popd
if "%PAIRSTATE%"=="0" goto :starttracker
if "%PAIRSTATE%"=="2" (
  echo [ERROR] Backend not reachable yet. Waiting 10 seconds...
  timeout /t 10 /nobreak >nul
  goto :pairing
)

echo.
echo This computer is not linked to your account yet.
echo   1. Your browser will open the Devices page - log in if asked.
echo   2. Enter a device name and click "Generate pairing code".
echo   3. Paste the code below.
echo.
if exist "%AM%\data\device_token.json" del "%AM%\data\device_token.json"
start "" http://localhost:5173/devices
pushd "%AM%"
"%PY%" -m monitor.api_client
popd
goto :pairing

rem ---------- 8. Start tracker ----------
:starttracker
echo Starting activity tracker...
start "StudyPartner Tracker" /min /d "%AM%" "%PY%" -m monitor.activity_tracker

echo Waiting for frontend...
powershell -NoProfile -Command "$t=0; while($t -lt 60){ try { $c=New-Object Net.Sockets.TcpClient('localhost',5173); $c.Close(); exit 0 } catch { Start-Sleep 1; $t+=1 } }; exit 1"

start "" http://localhost:5173
echo.
echo ==========================================
echo  Everything is running. Dashboard opened.
echo  Live status updates every 2 seconds on the dashboard.
echo  Notes are written automatically in My Notes.
echo  To stop everything: Stop-StudyPartner.bat
echo ==========================================
timeout /t 8 >nul
exit /b 0
