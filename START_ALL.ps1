# ============================================================
#  MASTERBUILDER / INSTALLSURE — UNIFIED STARTUP
#  Starts: Ollama, InstallSure Backend, OpenClaw Agents, Chamberlain
#  Run as: .\START_ALL.ps1
# ============================================================

$banner = @"
╔══════════════════════════════════════════════════════════════╗
║         INSTALLSURE / MASTERBUILDER  —  STARTUP             ║
║  Backend • OpenClaw Agents • Chamberlain AI • Ollama         ║
╚══════════════════════════════════════════════════════════════╝
"@
Write-Host $banner -ForegroundColor Cyan

# ── 1. OLLAMA ─────────────────────────────────────────────────
Write-Host "[1/4] Ollama..." -ForegroundColor Yellow
$ollama = Get-Process -Name "ollama" -ErrorAction SilentlyContinue
if (-not $ollama) {
    Start-Process "ollama" -ArgumentList "serve" -WindowStyle Minimized
    Start-Sleep -Seconds 4
    Write-Host "      Ollama: STARTED" -ForegroundColor Green
} else {
    Write-Host "      Ollama: already running (PID $($ollama.Id))" -ForegroundColor Green
}

# ── 2. INSTALLSURE BACKEND (port 8000) ───────────────────────
Write-Host "[2/4] InstallSure Backend (port 8000)..." -ForegroundColor Yellow
$backendRunning = $false
try {
    $existing = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -UseBasicParsing -TimeoutSec 3 -ErrorAction SilentlyContinue
    if ($existing.StatusCode -eq 200) {
        Write-Host "      Backend: already running" -ForegroundColor Green
        $backendRunning = $true
    }
} catch {}

if (-not $backendRunning) {
    Start-Process "cmd" -ArgumentList "/k", "cd /d D:\INSTALLSURE\backend && venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload" -WindowStyle Normal
    Start-Sleep -Seconds 5
    try {
        $health = Invoke-WebRequest -Uri "http://localhost:8000/api/health" -UseBasicParsing -TimeoutSec 5
        Write-Host "      Backend: RUNNING — $($health.Content.Substring(0, [Math]::Min(60,$health.Content.Length)))" -ForegroundColor Green
    } catch {
        Write-Host "      Backend: NOT RESPONDING — check cmd window" -ForegroundColor Red
    }
}

# ── 3. OPENCLAW AGENTS ────────────────────────────────────────
Write-Host "[3/4] OpenClaw Agent Orchestrator..." -ForegroundColor Yellow
$clawRunning = Get-Process -Name "python" -ErrorAction SilentlyContinue | Where-Object {
    $_.MainWindowTitle -like "*openclaw*" -or (Get-WmiObject Win32_Process -Filter "ProcessId=$($_.Id)" -ErrorAction SilentlyContinue).CommandLine -like "*openclaw*"
}
if (-not $clawRunning) {
    Start-Process "cmd" -ArgumentList "/k", "cd /d D:\CHAMBERLAIN\openclaw && D:\CHAMBERLAIN\openclaw\venv\Scripts\python.exe orchestrator.py" -WindowStyle Minimized -ErrorAction SilentlyContinue
    if ($LASTEXITCODE -ne 0 -or -not $?) {
        # Fallback: use system python
        Start-Process "cmd" -ArgumentList "/k", "cd /d D:\CHAMBERLAIN\openclaw && python orchestrator.py" -WindowStyle Minimized
    }
    Start-Sleep -Seconds 3
    Write-Host "      OpenClaw: STARTED (14 agents — 9 core + 5 QC)" -ForegroundColor Green
} else {
    Write-Host "      OpenClaw: already running" -ForegroundColor Green
}

# ── 4. CHAMBERLAIN AI ─────────────────────────────────────────
Write-Host "[4/4] Chamberlain AI Assistant..." -ForegroundColor Yellow
$chamRunning = Get-Process -Name "python" -ErrorAction SilentlyContinue | Where-Object {
    (Get-WmiObject Win32_Process -Filter "ProcessId=$($_.Id)" -ErrorAction SilentlyContinue).CommandLine -like "*chamberlain.py*"
}
if (-not $chamRunning) {
    Start-Process "cmd" -ArgumentList "/k", "cd /d D:\CHAMBERLAIN\python_chamberlain && venv\Scripts\python.exe chamberlain.py" -WindowStyle Normal
    Start-Sleep -Seconds 3
    Write-Host "      Chamberlain: STARTED" -ForegroundColor Green
} else {
    Write-Host "      Chamberlain: already running" -ForegroundColor Green
}

# ── SUMMARY ───────────────────────────────────────────────────
Write-Host ""
Write-Host "═══════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  ALL SYSTEMS UP" -ForegroundColor Green
Write-Host "  Local:   http://localhost:8000" -ForegroundColor White
Write-Host "  Live:    http://159.203.138.98" -ForegroundColor White
Write-Host "  API:     http://localhost:8000/api/health" -ForegroundColor White
Write-Host "  Agents:  OpenClaw 14-agent workspace active (9 core + 5 QC)" -ForegroundColor White
Write-Host "  AI:      Chamberlain (voice + text)" -ForegroundColor White
Write-Host "═══════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""
Start-Process "http://localhost:8000"
