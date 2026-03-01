# MasterBuilder - Consultant Access Setup
# Run this when you want outside consultants to access the app
# Requires ngrok installed (winget install ngrok)

Write-Host "MasterBuilder - Consultant Access" -ForegroundColor Cyan
Write-Host "=================================" -ForegroundColor Cyan
Write-Host ""

# Check if app is running
$backOK = $false
$frontOK = $false
try { 
    $r = Invoke-RestMethod http://localhost:8000/api/health -TimeoutSec 3
    $backOK = ($r.status -eq "ok") 
} catch {}
try { 
    $r = Invoke-WebRequest http://localhost:5173 -UseBasicParsing -TimeoutSec 3
    $frontOK = ($r.StatusCode -eq 200) 
} catch {}

if (-not $frontOK) {
    Write-Host "App is not running. Starting it first..." -ForegroundColor Yellow
    & "$PSScriptRoot\START.ps1"
    Start-Sleep 8
}

# Check ngrok
$ngrokPath = (Get-Command ngrok -ErrorAction SilentlyContinue)?.Source
if (-not $ngrokPath) {
    Write-Host "ngrok not found. Install it:" -ForegroundColor Red
    Write-Host "  winget install ngrok" -ForegroundColor Yellow
    Write-Host "  Then get a free account at https://ngrok.com and run:" -ForegroundColor Yellow
    Write-Host "  ngrok config add-authtoken <your-token>" -ForegroundColor Yellow
    exit
}

Write-Host "Starting ngrok tunnel on port 5173..." -ForegroundColor Cyan
$ngrokProc = Start-Process ngrok -ArgumentList "http 5173" -PassThru -WindowStyle Minimized
Start-Sleep 3

# Get the public URL from ngrok API
try {
    $tunnels = Invoke-RestMethod http://localhost:4040/api/tunnels
    $publicUrl = $tunnels.tunnels | Where-Object {$_.proto -eq "https"} | Select-Object -First 1 -ExpandProperty public_url
    
    if ($publicUrl) {
        Write-Host ""
        Write-Host "SUCCESS! Share this URL with your consultants:" -ForegroundColor Green
        Write-Host ""
        Write-Host "  $publicUrl" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "This link is active as long as this script is running." -ForegroundColor Gray
        Write-Host "Press Ctrl+C to close the tunnel when done." -ForegroundColor Gray
        Write-Host ""
        
        # Copy to clipboard
        $publicUrl | Set-Clipboard
        Write-Host "URL copied to clipboard!" -ForegroundColor Green
        
        # Open ngrok dashboard
        Start-Process "http://localhost:4040"
    }
} catch {
    Write-Host "Could not get tunnel URL. Check ngrok window for the URL." -ForegroundColor Yellow
}

# Keep running
Write-Host "Tunnel is running. Press Enter to stop." -ForegroundColor Cyan
$null = Read-Host
Stop-Process -Id $ngrokProc.Id -Force -ErrorAction SilentlyContinue
Write-Host "Tunnel closed." -ForegroundColor Yellow
