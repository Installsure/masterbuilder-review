# =============================================================
# SAVE_CONTEXT.ps1 — Run this when Claude warns 90% context
# Saves current session state, commits to GitHub, 
# and outputs the handoff prompt for a new chat
# =============================================================

param(
    [string]$Mission = "See BRAIN_DUMP.md for current mission",
    [string]$NextStep = "Read BRAIN_DUMP.md and CONTEXT_HANDOFF.md, then continue",
    [string]$ActiveFiles = "D:\INSTALLSURE\frontend\src\App.jsx, D:\INSTALLSURE\tests\"
)

$timestamp = Get-Date -Format "yyyy-MM-dd HH:mm"
$root = "D:\INSTALLSURE"

Write-Host ""
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host " CONTEXT SAVE — MasterBuilder Session  " -ForegroundColor Cyan
Write-Host " $timestamp" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Update BRAIN_DUMP.md timestamp
Write-Host "Step 1: Updating BRAIN_DUMP.md..." -ForegroundColor Yellow
$brainDump = Get-Content "$root\BRAIN_DUMP.md" -Raw
$brainDump = $brainDump -replace "## LAST UPDATED.*", "## LAST UPDATED`n$timestamp — manual save by SAVE_CONTEXT.ps1"
Set-Content "$root\BRAIN_DUMP.md" $brainDump
Write-Host "  BRAIN_DUMP.md updated" -ForegroundColor Green

# Step 2: Write CONTEXT_HANDOFF.md with current mission
Write-Host "Step 2: Writing CONTEXT_HANDOFF.md..." -ForegroundColor Yellow
$handoff = Get-Content "$root\CONTEXT_HANDOFF.md" -Raw
$handoff = $handoff -replace "__CURRENT_MISSION__", $Mission
$handoff = $handoff -replace "__NEXT_STEP__", $NextStep
$handoff = $handoff -replace "__ACTIVE_FILES__", $ActiveFiles
$handoff = $handoff -replace "Generated: .*? \|", "Generated: $timestamp |"
Set-Content "$root\CONTEXT_HANDOFF.md" $handoff
Write-Host "  CONTEXT_HANDOFF.md written" -ForegroundColor Green

# Step 3: Git commit and push
Write-Host "Step 3: Committing to GitHub..." -ForegroundColor Yellow
Push-Location $root
git add BRAIN_DUMP.md CONTEXT_HANDOFF.md SESSION_LOG.md 2>$null
git commit -m "context-save: $timestamp - $Mission" 2>&1
git push origin main 2>&1
Pop-Location
Write-Host "  Pushed to GitHub" -ForegroundColor Green

# Step 4: Display handoff instructions
Write-Host ""
Write-Host "=======================================" -ForegroundColor Green
Write-Host "  CONTEXT SAVED — START NEW CHAT NOW   " -ForegroundColor Green  
Write-Host "=======================================" -ForegroundColor Green
Write-Host ""
Write-Host "PASTE THIS INTO YOUR NEW CLAUDE CHAT:" -ForegroundColor Yellow
Write-Host "--------------------------------------" -ForegroundColor Gray
Write-Host ""
Write-Host "I'm resuming MasterBuilder work. Read D:\INSTALLSURE\BRAIN_DUMP.md" -ForegroundColor White
Write-Host "and D:\INSTALLSURE\CONTEXT_HANDOFF.md via Desktop Commander," -ForegroundColor White
Write-Host "then continue from: $NextStep" -ForegroundColor White
Write-Host ""
Write-Host "--------------------------------------" -ForegroundColor Gray
Write-Host ""
Write-Host "Files saved:" -ForegroundColor Cyan
Write-Host "  D:\INSTALLSURE\BRAIN_DUMP.md" -ForegroundColor Gray
Write-Host "  D:\INSTALLSURE\CONTEXT_HANDOFF.md" -ForegroundColor Gray
Write-Host ""
Write-Host "GitHub: https://github.com/Installsure/installsure" -ForegroundColor Gray
Write-Host ""
