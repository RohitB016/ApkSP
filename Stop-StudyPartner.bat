@echo off
title Stop StudyPartner
echo Stopping StudyPartner...

powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*monitor.activity_tracker*' -or $_.CommandLine -like '*monitor.background_tracker*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"

powershell -NoProfile -Command "foreach($p in 8080,5173){ Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue } }"

taskkill /FI "WINDOWTITLE eq StudyPartner Backend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq StudyPartner Frontend*" /T /F >nul 2>&1
taskkill /FI "WINDOWTITLE eq StudyPartner Tracker*" /T /F >nul 2>&1

echo Done. Backend, frontend and tracker are stopped.
timeout /t 3 >nul
