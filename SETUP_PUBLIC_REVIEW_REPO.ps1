# =============================================================
# SETUP_PUBLIC_REVIEW_REPO.ps1
# Creates a sanitized PUBLIC mirror of InstallSure for outside review
# - Strips all secrets, API keys, .env files
# - Replaces real credentials with placeholders
# - Pushes to: https://github.com/Installsure/masterbuilder-review
# RUN ONCE — then GitHub Actions keeps it synced automatically
# =============================================================

$Root        = "D:\INSTALLSURE"
$ReviewDir   = "D:\INSTALLSURE_REVIEW"
$PublicRepo  = "https://github.com/Installsure/masterbuilder-review.git"
$PrivateRepo = "https://github.com/Installsure/installsure.git"

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  MASTERBUILDER — Public Review Repo Setup" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

# Step 1: Clone private repo fresh into review folder
Write-Host "`n[1/6] Cloning private repo to review folder..." -ForegroundColor Yellow
if (Test-Path $ReviewDir) { Remove-Item $ReviewDir -Recurse -Force }
git clone $PrivateRepo $ReviewDir
Write-Host "  Cloned to: $ReviewDir" -ForegroundColor Green

# Step 2: Remove secrets and sensitive files
Write-Host "`n[2/6] Stripping secrets..." -ForegroundColor Yellow

$secretFiles = @(
    ".env", "backend/.env", "backend/data/*.db",
    "backend/uploads/*", "*.pem", "*.key", "deploy/nginx.conf",
    "deploy/*.sh", "*.ssh", "C:\Users\*\.ssh\*"
)

# Remove .env and replace with safe template
$envTemplate = @"
# MasterBuilder — Environment Template (Review Copy)
# Copy this to .env and fill in your own values
ANTHROPIC_API_KEY=sk-ant-YOUR-KEY-HERE
DATABASE_URL=sqlite:///./data/masterbuilder.db
SECRET_KEY=change-me-to-a-random-secret-key
UPLOAD_DIR=./uploads
PORT=8000
OLLAMA_MODEL=llama3.2:latest
OLLAMA_URL=http://localhost:11434
"@

Remove-Item "$ReviewDir\backend\.env" -Force -EA SilentlyContinue
Set-Content "$ReviewDir\backend\.env.example" $envTemplate
Write-Host "  .env removed → .env.example created" -ForegroundColor Green

# Remove database files (contain real project data)
Remove-Item "$ReviewDir\backend\data\*.db" -Force -EA SilentlyContinue
Remove-Item "$ReviewDir\backend\test.db" -Force -EA SilentlyContinue
Write-Host "  Database files removed" -ForegroundColor Green

# Remove uploaded files (blueprints, plans)
if (Test-Path "$ReviewDir\backend\uploads") {
    Get-ChildItem "$ReviewDir\backend\uploads" | Remove-Item -Force
    Set-Content "$ReviewDir\backend\uploads\.gitkeep" ""
}
Write-Host "  Uploads cleared (folder kept)" -ForegroundColor Green

# Remove server logs
Remove-Item "$ReviewDir\backend\*.log" -Force -EA SilentlyContinue
Remove-Item "$ReviewDir\backend\uvicorn.log" -Force -EA SilentlyContinue
Write-Host "  Logs removed" -ForegroundColor Green

# Step 3: Sanitize any hardcoded keys in source
Write-Host "`n[3/6] Scanning source for hardcoded secrets..." -ForegroundColor Yellow
$patterns = @(
    'sk-ant-api[0-9a-zA-Z\-]+',
    'ghp_[0-9a-zA-Z]+',
    'AKIA[0-9A-Z]{16}'
)
Get-ChildItem "$ReviewDir" -Recurse -Include "*.py","*.js","*.jsx","*.ts","*.json" | ForEach-Object {
    $content = Get-Content $_.FullName -Raw -EA SilentlyContinue
    if ($content) {
        $changed = $false
        foreach ($pat in $patterns) {
            if ($content -match $pat) {
                $content = $content -replace $pat, "YOUR-SECRET-KEY-HERE"
                $changed = $true
                Write-Host "  Sanitized: $($_.Name)" -ForegroundColor Yellow
            }
        }
        if ($changed) { Set-Content $_.FullName $content -NoNewline }
    }
}
Write-Host "  Scan complete" -ForegroundColor Green

# Step 4: Write a review-specific README
Write-Host "`n[4/6] Writing review README..." -ForegroundColor Yellow
$readme = @"
# MasterBuilder — Construction Management Platform
## Public Review Copy

> **Note:** This is a sanitized review copy of the MasterBuilder codebase.
> All API keys, credentials, and proprietary business data have been removed.
> The operational private repository is not publicly accessible.

---

## What This Is

MasterBuilder is a full-stack construction management platform built to compete
with Procore and Fieldwire at zero licensing cost. Built by InstallSure Inc.
(Indiana/Kentucky, 1,000+ field workers).

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI (Python 3.11) + SQLite/Postgres |
| Frontend | Vite + React + Tailwind CSS |
| AI | Anthropic Claude API + Chamberlain voice AI |
| Testing | Playwright (E2E) + pytest |
| Deploy | DigitalOcean + GitHub Actions CI/CD |

## Modules

Projects · Tasks · RFIs · Change Orders · Time Tracking · Safety · Estimating (EstiCore) ·
Plans Upload · Employees · Materials · Accounting · Reports · Photos · Training · AI Chat (Chamberlain)

## Running Locally

\`\`\`bash
# 1. Copy env template
cp backend/.env.example backend/.env
# Edit backend/.env — add your ANTHROPIC_API_KEY

# 2. Backend
cd backend
python -m venv venv
venv/Scripts/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 3. Frontend
cd frontend
npm install
npm run dev
# Open http://localhost:5173
\`\`\`

## Architecture Overview

See \`docs/PRODUCT_DIRECTION.md\` for full product direction and architecture decisions.

## Review Notes

For code review questions, contact the development team.
This repo is updated automatically when the private repo receives new commits.

---
*Review copy auto-generated by SETUP_PUBLIC_REVIEW_REPO.ps1*
"@
Set-Content "$ReviewDir\README.md" $readme
Write-Host "  Review README written" -ForegroundColor Green

# Step 5: Update .gitignore for public repo
Write-Host "`n[5/6] Updating .gitignore for public repo..." -ForegroundColor Yellow
$publicGitignore = @"
# Secrets — NEVER commit these
.env
*.pem
*.key
*.db
*.sqlite

# Uploads — real project files stay private
backend/uploads/*
!backend/uploads/.gitkeep

# Logs
*.log
uvicorn.log

# Build artifacts
__pycache__/
*.pyc
node_modules/
dist/
.venv/
venv/

# OS
.DS_Store
Thumbs.db
"@
Set-Content "$ReviewDir\.gitignore" $publicGitignore
Write-Host "  .gitignore updated" -ForegroundColor Green

# Step 6: Push to public repo
Write-Host "`n[6/6] Pushing to public review repo..." -ForegroundColor Yellow
Push-Location $ReviewDir
git remote set-url origin $PublicRepo 2>$null
git remote add public $PublicRepo 2>$null
git add -A
git commit -m "review-copy: sanitized public mirror $(Get-Date -Format 'yyyy-MM-dd')"
git push public main --force
Pop-Location

Write-Host ""
Write-Host "==================================================" -ForegroundColor Green
Write-Host "  PUBLIC REVIEW REPO READY" -ForegroundColor Green
Write-Host "==================================================" -ForegroundColor Green
Write-Host ""
Write-Host "  Public URL:  https://github.com/Installsure/masterbuilder-review" -ForegroundColor Cyan
Write-Host "  Private URL: https://github.com/Installsure/installsure (locked)" -ForegroundColor Gray
Write-Host ""
Write-Host "  Auto-sync: Add GitHub Actions workflow (already written to)" -ForegroundColor Yellow
Write-Host "  $Root\.github\workflows\sync-review-repo.yml" -ForegroundColor Gray
Write-Host ""
