# INSTALLSURE MASTER STARTUP
# Starts: InstallSure Backend + OpenClaw Orchestrator
# Verifies all services are live

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "   INSTALLSURE / MASTERBUILDER  -  MASTER STARTUP" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Start Ollama (local LLM backend for Chamberlain)
$ollama = Get-Process -Name "ollama" -ErrorAction SilentlyContinue
if (-not $ollama) {
    Write-Host "[1/4] Starting Ollama..." -ForegroundColor Yellow
    Start-Process "ollama" -ArgumentList "serve" -WindowStyle Minimized
    Start-Sleep -Seconds 3
} else {
    Write-Host "[1/4] Ollama: already running" -ForegroundColor Green
}

# 2. Start InstallSure Backend (port 8000)
$backendRunning = $false
try {
    $r = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
    Write-Host "[2/4] InstallSure Backend: already running (port 8000)" -ForegroundColor Green
    $backendRunning = $true
} catch {}

if (-not $backendRunning) {
    Write-Host "[2/4] Starting InstallSure Backend (port 8000)..." -ForegroundColor Yellow
    Start-Process "cmd" -ArgumentList "/k cd /d D:\INSTALLSURE\backend && venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000" -WindowStyle Minimized
    Start-Sleep -Seconds 5
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
        Write-Host "    Backend started: OK" -ForegroundColor Green
    } catch {
        Write-Host "    Backend: FAILED TO START - check D:\INSTALLSURE\backend\uvicorn.log" -ForegroundColor Red
    }
}

# 3. Start OpenClaw Orchestrator
Write-Host "[3/4] Starting OpenClaw (9-agent orchestrator)..." -ForegroundColor Yellow
Start-Process "cmd" -ArgumentList "/k cd /d D:\CHAMBERLAIN\openclaw && D:\CHAMBERLAIN\python_chamberlain\venv\Scripts\python.exe orchestrator.py" -WindowStyle Minimized
Start-Sleep -Seconds 2
Write-Host "    OpenClaw: started in background" -ForegroundColor Green

# 4. Final status
Write-Host ""
Write-Host "[4/4] Verifying services..." -ForegroundColor Yellow
Start-Sleep -Seconds 2
try {
    $health = Invoke-RestMethod -Uri "http://localhost:8000/api/health" -TimeoutSec 5
    Write-Host "    InstallSure API: OK - $($health.app) v$($health.version)" -ForegroundColor Green
} catch {
    Write-Host "    InstallSure API: CHECK REQUIRED" -ForegroundColor Red
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "   SYSTEM READY" -ForegroundColor Cyan
Write-Host "   Local:  http://localhost:8000" -ForegroundColor White
Write-Host "   Remote: http://159.203.138.98" -ForegroundColor White
Write-Host "   Docs:   http://localhost:8000/docs" -ForegroundColor White
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
