$root = Split-Path -Parent $PSScriptRoot
$stopFile = Join-Path $root "data\stop_tracker"

New-Item -ItemType File -Path $stopFile -Force | Out-Null

Write-Host "Stop signal sent. The tracker will save and sync its active session."
Write-Host "Check data\background_tracker.log for the stopped confirmation."
