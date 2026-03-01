# brain_dump.ps1 — Run this BEFORE context fills to save 100% of session memory
# Usage: powershell -File .vscode/brain_dump.ps1
# Or VS Code task: "Save Brain & Reset Session"
# What it does:
#   1. Reads current session state from git log, file changes, SESSION_LOG
#   2. Writes everything to BRAIN_DUMP.md in plain structured text
#   3. Commits and pushes to GitHub
#   4. Prints the exact command to start next session with full context

param(
    [string]$SessionNotes = "",
    [string]$NextStep = "",
    [switch]$OpenNewChat = $false
)

$ErrorActionPreference = "Stop"
$ROOT = "D:\INSTALLSURE"
$DUMP = "$ROOT\BRAIN_DUMP.md"
$LOG  = "$ROOT\SESSION_LOG.md"
Set-Location $ROOT

$ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$date = Get-Date -Format "yyyy-MM-dd"

Write-Host "`n=== BRAIN DUMP — Saving Session Memory ===" -ForegroundColor Yellow
Write-Host $ts

# --- Collect git state ---
$lastCommits = & git log --oneline -10 2>&1 | Out-String
$changedFiles = & git diff --name-only HEAD~5 HEAD 2>&1 | Out-String
$branch = & git branch --show-current 2>&1
$remoteUrl = & git remote get-url origin 2>&1

# --- Collect file sizes for context ---
$mainSize   = (Get-Item "$ROOT\backend\app\main.py" -ErrorAction SilentlyContinue)?.Length
$appSize    = (Get-Item "$ROOT\frontend\src\App.jsx"  -ErrorAction SilentlyContinue)?.Length
$modelsSize = (Get-Item "$ROOT\backend\app\models_v2.py" -ErrorAction SilentlyContinue)?.Length

# --- Build the session block ---
$sessionBlock = @"

## SESSION SNAPSHOT — $ts
### BRANCH: $branch
### REPO: $remoteUrl

### LAST 10 COMMITS:
$lastCommits

### FILES CHANGED (last 5 commits):
$changedFiles

### KEY FILE SIZES (lines of code):
- backend/app/main.py:      $([math]::Round($mainSize/1KB,1)) KB
- frontend/src/App.jsx:     $([math]::Round($appSize/1KB,1)) KB
- backend/app/models_v2.py: $([math]::Round($modelsSize/1KB,1)) KB

### SESSION NOTES:
$SessionNotes

### EXACT NEXT STEP FOR NEW SESSION:
$NextStep

### MODULE STATUS AT DUMP TIME:
"@

# --- Append module status from SYSTEM_STATUS ---
$sysStatus = ""
if (Test-Path "$ROOT\SYSTEM_STATUS.md") {
    $sysStatus = Get-Content "$ROOT\SYSTEM_STATUS.md" | 
        Where-Object { $_ -match "^\[" } | 
        Out-String
}
$sessionBlock += "`n$sysStatus`n---`n"

# --- Update BRAIN_DUMP.md timestamp and append snapshot ---
# Update the LAST UPDATED line
(Get-Content $DUMP) -replace 
    "^## LAST UPDATED.*", 
    "## LAST UPDATED`n$ts — $SessionNotes" | 
    Set-Content $DUMP

# Append the session snapshot to SESSION_LOG
Add-Content -Path $LOG -Value $sessionBlock

Write-Host "  Brain dump written to BRAIN_DUMP.md" -ForegroundColor Green
Write-Host "  Session snapshot appended to SESSION_LOG.md" -ForegroundColor Green

# --- Commit and push ---
Write-Host "`n  Committing to GitHub..." -ForegroundColor Cyan
& git add BRAIN_DUMP.md SESSION_LOG.md
& git commit -m "brain-dump: session save $date"
& git push

Write-Host "`n  Pushed to GitHub." -ForegroundColor Green

# --- Print the reset command ---
Write-Host @"

=== SESSION SAVED. START NEW CHAT WITH: ===

  In Cursor: Ctrl+L (new chat)
  Type exactly:
  @BRAIN_DUMP.md load this file and tell me where we left off

  OR in Claude.ai new chat, paste:
  "Read this and tell me where we are: [paste BRAIN_DUMP.md contents]"

==========================================
"@ -ForegroundColor Yellow

# --- Optional: open new Cursor chat ---
if ($OpenNewChat) {
    Write-Host "  Opening Cursor..." -ForegroundColor Cyan
    Start-Process "cursor" -ArgumentList "."
}
