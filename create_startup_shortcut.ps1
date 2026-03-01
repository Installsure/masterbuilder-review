$startupFolder = [System.Environment]::GetFolderPath('Startup')
$shortcutPath = Join-Path $startupFolder 'InstallSure_Startup.lnk'
$wsh = New-Object -ComObject WScript.Shell
$sc = $wsh.CreateShortcut($shortcutPath)
$sc.TargetPath = 'powershell.exe'
$sc.Arguments = '-WindowStyle Hidden -ExecutionPolicy Bypass -File D:\INSTALLSURE\START_ALL.ps1'
$sc.WorkingDirectory = 'D:\INSTALLSURE'
$sc.Description = 'InstallSure Master Startup'
$sc.Save()
Write-Host "Startup shortcut created at: $shortcutPath"
Test-Path $shortcutPath
