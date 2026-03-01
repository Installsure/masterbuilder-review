# =============================================================
# MASTERBUILDER_AUTOSTART.ps1
# Full system startup — runs on login, power recovery, Task Scheduler
# Starts: Backend (8000), Frontend (5173), Memory Loop, Context restore
# =============================================================

$Root     = "D:\INSTALLSURE"
$Backend  = "$Root\backend"
$Frontend = "$Root\frontend"
$LogFile  = "$Root\STARTUP_LOG.txt"
$Stamp    = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

function Log($msg, $color = "White") {
    $line = "[$Stamp] $msg"
    Add-Content -Path $LogFile -Value $line
    Write-Host $line -ForegroundColor $color
}

function PortOpen($port) {
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:$port" -UseBasicParsing -TimeoutSec 3 -EA Stop
        return $true
    } catch { return $false }
}

function ApiOk($url) {
    try {
        Invoke-RestMethod -Uri $url -TimeoutSec 4 -EA Stop | Out-Null
        return $true
    } catch { return $false }
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "   MASTERBUILDER AUTO-START  —  $Stamp" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""

# ── 1. OLLAMA (local LLM) ──────────────────────────────────────
if (Get-Process -Name "ollama" -EA SilentlyContinue) {
    Log "[1/5] Ollama: already running" "Green"
} else {
    Log "[1/5] Starting Ollama..." "Yellow"
    Start-Process "ollama" -ArgumentList "serve" -WindowStyle Minimized
    Start-Sleep -Seconds 4
    Log "    Ollama: started" "Green"
}

# ── 2. INSTALLSURE BACKEND (port 8000) ────────────────────────
if (ApiOk "http://localhost:8000/api/health") {
    Log "[2/5] Backend: already running (port 8000)" "Green"
} else {
    Log "[2/5] Starting InstallSure backend..." "Yellow"
    Start-Process "cmd" -ArgumentList "/k cd /d $Backend && venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000" -WindowStyle Minimized
    Start-Sleep -Seconds 7
    if (ApiOk "http://localhost:8000/api/health") {
        Log "    Backend: LIVE on port 8000" "Green"
    } else {
        Log "    Backend: FAILED — check $Backend\uvicorn.log" "Red"
    }
}

# ── 3. INSTALLSURE FRONTEND (port 5173) ───────────────────────
if (PortOpen 5173) {
    Log "[3/5] Frontend: already running (port 5173)" "Green"
} else {
    Log "[3/5] Starting InstallSure frontend..." "Yellow"
    Start-Process "cmd" -ArgumentList "/k cd /d $Frontend && npm run dev" -WindowStyle Minimized
    Start-Sleep -Seconds 8
    if (PortOpen 5173) {
        Log "    Frontend: LIVE on port 5173" "Green"
    } else {
        Log "    Frontend: FAILED — run: cd $Frontend && npm install && npm run dev" "Red"
    }
}

# ── 4. MEMORY LOOP (context persistence) ──────────────────────
$memLoop = Get-Process -Name "python" -EA SilentlyContinue | Where-Object {
    $_.MainWindowTitle -like "*memory_loop*" -or $_.CommandLine -like "*memory_loop*"
}
if ($memLoop) {
    Log "[4/5] Memory loop: already running" "Green"
} else {
    Log "[4/5] Starting memory loop..." "Yellow"
    Start-Process "python" -ArgumentList "$Root\memory_loop.py" -WindowStyle Hidden -WorkingDirectory $Root
    Start-Sleep -Seconds 2
    Log "    Memory loop: started" "Green"
}

# ── 5. CONTEXT RESTORE CHECK ──────────────────────────────────
Log "[5/5] Checking for unsaved context..." "Yellow"
$handoff = "$Root\CONTEXT_HANDOFF.md"
if (Test-Path $handoff) {
    $content = Get-Content $handoff -Raw
    if ($content -match "__CURRENT_MISSION__") {
        Log "    No pending handoff — clean start" "Green"
    } else {
        $missionLine = ($content -split "`n" | Where-Object { $_ -match "^__CURRENT_MISSION__" } | Select-Object -First 1)
        Log "    Handoff found — previous session had unsaved work" "Yellow"
        Log "    Open Claude and paste: Read BRAIN_DUMP.md + CONTEXT_HANDOFF.md via Desktop Commander then continue" "Cyan"
    }
}

# ── FINAL STATUS ──────────────────────────────────────────────
Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "   MASTERBUILDER READY" -ForegroundColor Green
Write-Host "   App (local):   http://localhost:5173" -ForegroundColor White
Write-Host "   API (local):   http://localhost:8000" -ForegroundColor White
Write-Host "   API (remote):  http://159.203.138.98" -ForegroundColor White
Write-Host "   API Docs:      http://localhost:8000/docs" -ForegroundColor White
Write-Host "   Startup log:   $LogFile" -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "QUICK COMMANDS:" -ForegroundColor Yellow
Write-Host "  Save context:  powershell -File $Root\SAVE_CONTEXT.ps1" -ForegroundColor Gray
Write-Host "  Run tests:     cd $Frontend && npx playwright test --reporter=line" -ForegroundColor Gray
Write-Host "  Build loop:    powershell -File $Root\.vscode\build_loop.ps1" -ForegroundColor Gray
Write-Host "  Git status:    cd $Root && git status" -ForegroundColor Gray
Write-Host ""
