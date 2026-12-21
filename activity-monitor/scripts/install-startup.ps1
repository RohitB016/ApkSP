$root = Split-Path -Parent $PSScriptRoot
$pythonw = Join-Path $root "venv\Scripts\pythonw.exe"
$taskName = "StudyPartner Activity Tracker"

$action = New-ScheduledTaskAction `
    -Execute $pythonw `
    -Argument "-m monitor.background_tracker" `
    -WorkingDirectory $root

$trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME

$principal = New-ScheduledTaskPrincipal `
    -UserId "$env:USERDOMAIN\$env:USERNAME" `
    -LogonType Interactive `
    -RunLevel Limited

$settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -ExecutionTimeLimit ([TimeSpan]::Zero)

Register-ScheduledTask `
    -TaskName $taskName `
    -Action $action `
    -Trigger $trigger `
    -Principal $principal `
    -Settings $settings `
    -Description "StudyPartner local activity monitor" `
    -Force | Out-Null

Start-ScheduledTask -TaskName $taskName

Write-Host "StudyPartner automatic startup installed and started."
