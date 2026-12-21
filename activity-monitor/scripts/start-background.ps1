$root = Split-Path -Parent $PSScriptRoot
$pythonw = Join-Path $root "venv\Scripts\pythonw.exe"
$stopFile = Join-Path $root "data\stop_tracker"

if (-not (Test-Path $pythonw)) {
    throw "Python background executable not found."
}

Remove-Item $stopFile -Force -ErrorAction SilentlyContinue

Start-Process -FilePath $pythonw `
    -ArgumentList @("-m", "monitor.background_tracker") `
    -WorkingDirectory $root `
    -WindowStyle Hidden

Write-Host "Background tracker launch requested."
Write-Host "Log: $root\data\background_tracker.log"
