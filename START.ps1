# InstallSure - Start Everything
# Run this ONCE to start backend + frontend
# Then use RUNTEST.bat to run tests, or open http://localhost:5173

$env:NODE_ENV = "development"
$ErrorActionPreference = "Stop"

function Kill-Port($port) {
    $c = Get-NetTCPConnection -LocalPort $port -State Listen -EA SilentlyContinue | Select -First 1
    if ($c) { Stop-Process -Id $c.OwningProcess -Force -EA SilentlyContinue; Start-Sleep 1 }
}

Write-Host "Killing old processes on 8000 and 5173..." -ForegroundColor Yellow
Kill-Port 8000
Kill-Port 5173

Write-Host "Starting Backend (port 8000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoProfile", "-NoExit", "-Command",
    "`$env:NODE_ENV='development'; Set-Location D:\INSTALLSURE\backend; .\venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000"
) -WindowStyle Normal

Start-Sleep 3

Write-Host "Starting Frontend (port 5173)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoProfile", "-NoExit", "-Command",
    "`$env:NODE_ENV='development'; Set-Location D:\INSTALLSURE\frontend; node_modules\.bin\vite --port 5173 --host"
) -WindowStyle Normal

Start-Sleep 4

# Verify
$backOK = $false
$frontOK = $false
try { $r = Invoke-RestMethod http://localhost:8000/api/health; $backOK = ($r.status -eq "ok") } catch {}
try { $r = Invoke-WebRequest http://localhost:5173 -UseBasicParsing -TimeoutSec 5; $frontOK = ($r.StatusCode -eq 200) } catch {}

Write-Host ""
if ($backOK)  { Write-Host "  Backend:  http://localhost:8000/docs  [OK]" -ForegroundColor Green }
else          { Write-Host "  Backend:  FAILED - check the backend window" -ForegroundColor Red }
if ($frontOK) { Write-Host "  Frontend: http://localhost:5173        [OK]" -ForegroundColor Green }
else          { Write-Host "  Frontend: Starting... wait 10 seconds then check" -ForegroundColor Yellow }

Write-Host ""
Write-Host "Opening app in browser..." -ForegroundColor Cyan
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "To run tests: double-click RUNTEST.bat" -ForegroundColor Cyan
