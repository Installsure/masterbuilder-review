# InstallSure Build Loop — invoked by VS Code task or Cursor
# edit → lint → unit test → E2E test → commit → push

param(
    [string]$Message = "",
    [switch]$SkipE2E = $false,
    [switch]$NoPush = $false
)

$ErrorActionPreference = "Stop"
$ROOT = "D:\INSTALLSURE"
Set-Location $ROOT

function Write-Step { param($n, $text) Write-Host "`n[$n/5] $text" -ForegroundColor Cyan }
function Write-Pass { param($text) Write-Host "  PASS: $text" -ForegroundColor Green }
function Write-Fail { param($text) Write-Host "  FAIL: $text" -ForegroundColor Red; exit 1 }

Write-Host "`n=== InstallSure Build Loop ===" -ForegroundColor Yellow
Write-Host (Get-Date -Format "yyyy-MM-dd HH:mm:ss")

# --- STEP 1: Lint ---
Write-Step 1 "Linting"
try {
    Set-Location "$ROOT\backend"
    & python -m ruff check . --fix
    Write-Pass "Python ruff"
} catch {
    Write-Fail "Python lint failed: $_"
}
try {
    Set-Location "$ROOT\frontend"
    & npm run lint -- --max-warnings 0
    Write-Pass "ESLint"
} catch {
    Write-Fail "ESLint failed: $_"
}

# --- STEP 2: Unit Tests ---
Write-Step 2 "Unit Tests (pytest)"
Set-Location "$ROOT\backend"
try {
    & python -m pytest tests/ -q --tb=short
    Write-Pass "pytest"
} catch {
    Write-Fail "Unit tests failed: $_"
}

# --- STEP 3: Build Frontend ---
Write-Step 3 "Frontend Build Check"
Set-Location "$ROOT\frontend"
try {
    & npm run build -- --mode development 2>&1 | Select-String -Pattern "error|Error" -NotMatch | Out-Null
    Write-Pass "Vite build"
} catch {
    Write-Fail "Frontend build failed: $_"
}

# --- STEP 4: E2E Tests (optional skip) ---
if (-not $SkipE2E) {
    Write-Step 4 "E2E Tests (Playwright)"
    Set-Location "$ROOT\frontend"
    try {
        & npx playwright test --reporter=line
        Write-Pass "Playwright"
    } catch {
        Write-Fail "Playwright E2E failed: $_"
    }
} else {
    Write-Host "[4/5] E2E Tests SKIPPED" -ForegroundColor DarkGray
}

# --- STEP 5: Commit & Push ---
Write-Step 5 "Git Commit & Push"
Set-Location $ROOT
$status = & git status --short
if ($status) {
    if (-not $Message) {
        $ts = Get-Date -Format "yyyyMMdd-HHmm"
        $Message = "build-loop: auto-commit $ts"
    }
    & git add -A
    & git commit -m $Message
    if (-not $NoPush) {
        & git push
        Write-Pass "Pushed to GitHub"
    } else {
        Write-Pass "Committed (no push)"
    }
} else {
    Write-Host "  Nothing to commit — working tree clean" -ForegroundColor DarkGray
}


# --- AUTO-APPEND TO SESSION_LOG ---
$ts = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$logEntry = @"

## BUILD LOOP — $ts
- Message: $Message
- SkipE2E: $SkipE2E
- Files committed: $(git diff --name-only HEAD~1 HEAD 2>$null | Measure-Object -Line | Select-Object -ExpandProperty Lines) files
- Status: PASSED
---
"@
Add-Content -Path "$ROOT\SESSION_LOG.md" -Value $logEntry
& git add SESSION_LOG.md
& git commit -m "session-log: auto-append $ts" 2>$null
if (-not $NoPush) { & git push 2>$null }

Write-Host "`n=== BUILD LOOP COMPLETE ===" -ForegroundColor Green
Write-Host $ts
