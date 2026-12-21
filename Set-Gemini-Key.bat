@echo off
setlocal
title StudyPartner - Gemini key
cd /d "%~dp0"
set "CONFIG=%~dp0studypartner-config.bat"

if not exist "%CONFIG%" (
  echo Run Start-StudyPartner.bat once first.
  pause
  exit /b 1
)

echo Get a free key at https://aistudio.google.com/apikey
echo.
set "GKEY="
set /p GKEY=Paste your Gemini API key: 

if "%GKEY%"=="" (
  echo No key entered. Nothing changed.
  pause
  exit /b 1
)

findstr /v /b /c:"set GEMINI_" "%CONFIG%" > "%CONFIG%.tmp"
>> "%CONFIG%.tmp" echo set GEMINI_ASKED=1
>> "%CONFIG%.tmp" echo set GEMINI_API_KEY=%GKEY%
move /y "%CONFIG%.tmp" "%CONFIG%" >nul

echo.
echo Saved. Run Stop-StudyPartner.bat, then Start-StudyPartner.bat
echo so the backend picks up the new key.
pause
