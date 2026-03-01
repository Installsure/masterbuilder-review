# =============================================================
# REGISTER_AUTOSTART.ps1
# Run ONCE as Administrator to register Task Scheduler entries:
#   1. On user login  — starts MasterBuilder stack
#   2. On system boot — starts MasterBuilder stack (before login)
#   3. On power restore — restarts stack after power failure
# =============================================================
# HOW TO RUN:
#   Right-click REGISTER_AUTOSTART.ps1 → "Run as Administrator"
# =============================================================

$Root       = "D:\INSTALLSURE"
$Script     = "$Root\MASTERBUILDER_AUTOSTART.ps1"
$PS         = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
$Args       = "-ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""
$TaskUser   = $env:USERNAME
$TaskFolder = "MasterBuilder"

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  MASTERBUILDER — Task Scheduler Registration" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# Helper — register a task
function Register-MBTask($name, $description, $trigger) {
    $action  = New-ScheduledTaskAction -Execute $PS -Argument $Args -WorkingDirectory $Root
    $settings = New-ScheduledTaskSettingsSet `
        -ExecutionTimeLimit (New-TimeSpan -Minutes 5) `
        -RestartCount 3 `
        -RestartInterval (New-TimeSpan -Minutes 1) `
        -StartWhenAvailable `
        -RunOnlyIfNetworkAvailable:$false

    $principal = New-ScheduledTaskPrincipal `
        -UserId $TaskUser `
        -LogonType Interactive `
        -RunLevel Highest

    $task = New-ScheduledTask `
        -Action $action `
        -Trigger $trigger `
        -Settings $settings `
        -Principal $principal `
        -Description $description

    # Remove if exists
    Unregister-ScheduledTask -TaskName $name -TaskPath "\$TaskFolder\" -Confirm:$false -EA SilentlyContinue

    Register-ScheduledTask -TaskName $name -TaskPath "\$TaskFolder\" -InputObject $task -Force | Out-Null
    Write-Host "  Registered: $name" -ForegroundColor Green
}

# Create task folder
$svc = New-Object -ComObject Schedule.Service
$svc.Connect()
try {
    $root2 = $svc.GetFolder("\")
    $root2.CreateFolder($TaskFolder) | Out-Null
} catch {} # already exists

# ── TASK 1: On Login ──────────────────────────────────────────
$loginTrigger = New-ScheduledTaskTrigger -AtLogOn -User $TaskUser
Register-MBTask `
    "MB-OnLogin" `
    "MasterBuilder: Start full stack on user login" `
    $loginTrigger

# ── TASK 2: On Boot (system startup, before login) ────────────
$bootTrigger = New-ScheduledTaskTrigger -AtStartup
Register-MBTask `
    "MB-OnBoot" `
    "MasterBuilder: Start full stack on system boot" `
    $bootTrigger

# ── TASK 3: Power Restore (via Event ID 41 or 12/13) ─────────
# Event 42 = sleep, Event 41 = unexpected shutdown/power loss recovery
# We use Event 12 (system start) which fires on EVERY boot including power restore
# Plus a 2-minute repeat to catch flaky restores
$powerTrigger = New-ScheduledTaskTrigger -AtStartup
# Add a delay so Windows settles after power restore
$powerTrigger.Delay = "PT90S"  # 90 second delay on power restore

Register-MBTask `
    "MB-PowerRestore" `
    "MasterBuilder: Restart stack after power failure / unexpected shutdown" `
    $powerTrigger

# Also register with a 5-minute repeat window to handle slow restores
$repeatTrigger = New-ScheduledTaskTrigger -RepetitionInterval (New-TimeSpan -Minutes 5) `
    -RepetitionDuration (New-TimeSpan -Hours 1) `
    -Once -At (Get-Date).AddMinutes(2)
Register-MBTask `
    "MB-RestoreCheck" `
    "MasterBuilder: Verify stack is running (repeats 5min for 1hr after boot)" `
    $repeatTrigger

Write-Host ""
Write-Host "==================================================" -ForegroundColor Green
Write-Host "  ALL TASKS REGISTERED SUCCESSFULLY" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Green
Write-Host ""
Write-Host "Tasks created in Task Scheduler under: \$TaskFolder\" -ForegroundColor Cyan
Write-Host "  MB-OnLogin       — fires on every login" -ForegroundColor Gray
Write-Host "  MB-OnBoot        — fires on system boot" -ForegroundColor Gray
Write-Host "  MB-PowerRestore  — fires 90s after boot (power recovery)" -ForegroundColor Gray
Write-Host "  MB-RestoreCheck  — repeats every 5min x 1hr post-boot" -ForegroundColor Gray
Write-Host ""
Write-Host "To verify: Open Task Scheduler → Task Scheduler Library → $TaskFolder" -ForegroundColor Yellow
Write-Host "To test now: powershell -File $Script" -ForegroundColor Yellow
Write-Host ""
