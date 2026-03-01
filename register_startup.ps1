$scriptPath = 'D:\INSTALLSURE\START_ALL.ps1'
$action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-WindowStyle Hidden -ExecutionPolicy Bypass -File `"$scriptPath`""
$trigger = New-ScheduledTaskTrigger -AtLogOn
$settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable
try { Unregister-ScheduledTask -TaskName 'InstallSure_Startup' -Confirm:$false -ErrorAction SilentlyContinue } catch {}
Register-ScheduledTask -TaskName 'InstallSure_Startup' -Action $action -Trigger $trigger -Settings $settings -RunLevel Highest -Force
Write-Host "TASK REGISTERED OK"
Get-ScheduledTask -TaskName 'InstallSure_Startup' | Select-Object TaskName, State
