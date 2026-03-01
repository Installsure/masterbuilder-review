# MasterBuilder - Production Start Script
# Serves EVERYTHING from port 8000 (backend + built frontend)
# No Vite dev server needed. Use this for consultant access and employee use.

$ErrorActionPreference = "Continue"

function Kill-Port($port) {
    $c = Get-NetTCPConnection -LocalPort $port -State Listen -EA SilentlyContinue | Select -First 1
    if ($c) { Stop-Process -Id $c.OwningProcess -Force -EA SilentlyContinue; Start-Sleep 1 }
}

Write-Host ""
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host "    MASTERBUILDER - PRODUCTION MODE" -ForegroundColor Cyan
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Build latest frontend
Write-Host "  [1/3] Building frontend..." -ForegroundColor Yellow
Set-Location D:\INSTALLSURE\frontend
& npm run build 2>&1 | Out-Null
if ($LASTEXITCODE -eq 0) {
    Write-Host "  [OK] Frontend built" -ForegroundColor Green
} else {
    Write-Host "  [WARN] Frontend build had issues, using existing build" -ForegroundColor Yellow
}

# Step 2: Kill any existing backend
Write-Host "  [2/3] Starting backend..." -ForegroundColor Yellow
Kill-Port 8000

Start-Sleep 1

# Step 3: Start backend (serves both API and static frontend)
Start-Process powershell -ArgumentList @(
    "-NoProfile", "-NoExit", "-Command",
    "Set-Location D:\INSTALLSURE\backend; Write-Host 'MasterBuilder Backend Starting...' -ForegroundColor Cyan; .\venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000"
) -WindowStyle Normal

Start-Sleep 5

# Verify
$ok = $false
try { 
    $r = Invoke-RestMethod http://localhost:8000/api/health -TimeoutSec 5
    $ok = ($r.status -eq "ok") 
} catch {}

Write-Host "  [3/3] Verification..." -ForegroundColor Yellow
Write-Host ""

if ($ok) {
    Write-Host "  MasterBuilder is RUNNING" -ForegroundColor Green
    Write-Host ""
    Write-Host "  Local access:     http://localhost:8000" -ForegroundColor White
    Write-Host "  API docs:         http://localhost:8000/docs" -ForegroundColor Gray
    Write-Host ""
    Write-Host "  To share with consultants:" -ForegroundColor Yellow
    Write-Host "  Double-click: SHARE_WITH_CONSULTANTS.bat" -ForegroundColor Yellow
    Write-Host ""
    Start-Process "http://localhost:8000"
} else {
    Write-Host "  Backend failed to start. Check the backend window for errors." -ForegroundColor Red
}

Write-Host ""
Write-Host "  Press any key to exit this window (backend keeps running)" -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
