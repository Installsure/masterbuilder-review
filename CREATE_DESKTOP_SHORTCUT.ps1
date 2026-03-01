# CREATE_DESKTOP_SHORTCUT.ps1
# Creates a proper desktop shortcut for MasterBuilder that works like any normal program
# Double-click the icon = everything starts automatically
# =============================================================

$Root       = "D:\INSTALLSURE"
$Script     = "$Root\MASTERBUILDER_AUTOSTART.ps1"
$Desktop    = [Environment]::GetFolderPath("Desktop")
$IconSource = "$Root\frontend\public\favicon.ico"
$ShortcutPath = "$Desktop\MasterBuilder.lnk"

Write-Host ""
Write-Host "Creating MasterBuilder desktop shortcut..." -ForegroundColor Cyan

# Build the shortcut via WScript.Shell COM object
$WScript = New-Object -ComObject WScript.Shell
$Shortcut = $WScript.CreateShortcut($ShortcutPath)

# Target: PowerShell running the autostart script, hidden window (no flash)
$Shortcut.TargetPath       = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
$Shortcut.Arguments        = "-ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""
$Shortcut.WorkingDirectory = $Root
$Shortcut.Description      = "Start MasterBuilder Construction Platform"
$Shortcut.WindowStyle      = 1   # Normal window

# Use favicon if it exists, otherwise use a system construction-like icon
if (Test-Path $IconSource) {
    $Shortcut.IconLocation = $IconSource
} else {
    # Use a built-in Windows icon that looks professional (shell32.dll construction/building icon)
    $Shortcut.IconLocation = "C:\Windows\System32\shell32.dll,43"
}

$Shortcut.Save()

Write-Host "  Shortcut created: $ShortcutPath" -ForegroundColor Green

# Also create a Start Menu shortcut
$StartMenu = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\MasterBuilder"
New-Item -ItemType Directory -Path $StartMenu -Force | Out-Null
$StartShortcut = $WScript.CreateShortcut("$StartMenu\MasterBuilder.lnk")
$StartShortcut.TargetPath       = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
$StartShortcut.Arguments        = "-ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""
$StartShortcut.WorkingDirectory = $Root
$StartShortcut.Description      = "Start MasterBuilder Construction Platform"
$StartShortcut.WindowStyle      = 1
if (Test-Path $IconSource) { $StartShortcut.IconLocation = $IconSource }
else { $StartShortcut.IconLocation = "C:\Windows\System32\shell32.dll,43" }
$StartShortcut.Save()

Write-Host "  Start Menu shortcut created: $StartMenu\MasterBuilder.lnk" -ForegroundColor Green

# Create a second shortcut: "MasterBuilder - Open App" that goes straight to the browser
$BrowserShortcut = $WScript.CreateShortcut("$Desktop\MasterBuilder - Open App.lnk")
$BrowserShortcut.TargetPath = "C:\Windows\System32\cmd.exe"
$BrowserShortcut.Arguments  = "/c start http://localhost:5173"
$BrowserShortcut.Description = "Open MasterBuilder in Browser"
$BrowserShortcut.WindowStyle = 7   # Minimized (just opens browser tab)
if (Test-Path $IconSource) { $BrowserShortcut.IconLocation = $IconSource }
else { $BrowserShortcut.IconLocation = "C:\Windows\System32\shell32.dll,220" }
$BrowserShortcut.Save()

Write-Host "  Browser shortcut created: $Desktop\MasterBuilder - Open App.lnk" -ForegroundColor Green

Write-Host ""
Write-Host "=============================================" -ForegroundColor Green
Write-Host "  DESKTOP SHORTCUTS READY" -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Green
Write-Host ""
Write-Host "  MasterBuilder           — double-click to start everything" -ForegroundColor White
Write-Host "  MasterBuilder - Open App — jump straight to browser" -ForegroundColor White
Write-Host ""
Write-Host "  Also added to Start Menu under: MasterBuilder" -ForegroundColor Gray
Write-Host ""
Write-Host "  TIP: The system auto-starts on login/boot anyway." -ForegroundColor Yellow
Write-Host "  These shortcuts are for manual restarts after shutdown." -ForegroundColor Yellow
Write-Host ""
