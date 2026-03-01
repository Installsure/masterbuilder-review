# install_memory_loop.ps1 — Run ONCE as Administrator
# Registers memory_loop.py as a Windows startup task
# After this: memory loop starts automatically on every boot

$ROOT = "D:\INSTALLSURE"
$PYTHON = "$ROOT\backend\venv\Scripts\python.exe"
$SCRIPT = "$ROOT\memory_loop.py"
$TASK_NAME = "ClaudeMemoryLoop"
$LOG = "$ROOT\.memory_loop\loop.log"

Write-Host "Installing Claude Memory Loop as Windows startup task..." -ForegroundColor Yellow

# Create log directory
New-Item -ItemType Directory -Force -Path "$ROOT\.memory_loop" | Out-Null

# Remove old task if exists
Unregister-ScheduledTask -TaskName $TASK_NAME -Confirm:$false -ErrorAction SilentlyContinue

# Create the scheduled task
$action = New-ScheduledTaskAction `
    -Execute $PYTHON `
    -Argument $SCRIPT `
    -WorkingDirectory $ROOT

$trigger = New-ScheduledTaskTrigger -AtLogOn

$settings = New-ScheduledTaskSettingsSet `
    -ExecutionTimeLimit (New-TimeSpan -Hours 0) `
    -RestartCount 99 `
    -RestartInterval (New-TimeSpan -Minutes 1) `
    -StartWhenAvailable

$principal = New-ScheduledTaskPrincipal `
    -UserId $env:USERNAME `
    -LogonType Interactive `
    -RunLevel Highest

Register-ScheduledTask `
    -TaskName $TASK_NAME `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Principal $principal `
    -Description "Claude persistent memory loop for InstallSure — auto-saves BRAIN_DUMP.md every 10 min"

Write-Host "Task registered: $TASK_NAME" -ForegroundColor Green

# Start it now without rebooting
Start-ScheduledTask -TaskName $TASK_NAME
Start-Sleep -Seconds 3

# Verify
$status = (Get-ScheduledTask -TaskName $TASK_NAME).State
Write-Host "Status: $status" -ForegroundColor Cyan

# Test the API
Start-Sleep -Seconds 2
try {
    $resp = Invoke-RestMethod -Uri "http://localhost:9999/health" -TimeoutSec 5
    Write-Host "Memory Loop API responding: $($resp | ConvertTo-Json)" -ForegroundColor Green
} catch {
    Write-Host "API not yet responding — loop may still be starting. Check in 10 seconds." -ForegroundColor Yellow
}

Write-Host @"

Memory Loop installed and running.
  API: http://localhost:9999/status
  Logs: $LOG
  Auto-starts on every boot.

To check status anytime: curl http://localhost:9999/health
To force save: curl -X POST http://localhost:9999/save
"@ -ForegroundColor Yellow
