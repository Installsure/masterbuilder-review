# ============================================================
# MASTERBUILDER — QUICK COMMANDS CHEAT SHEET
# One file with every command you need. Always up to date.
# ============================================================

## START THE STACK (manual)
powershell -ExecutionPolicy Bypass -File D:\INSTALLSURE\MASTERBUILDER_AUTOSTART.ps1

## REGISTER AUTO-START (run ONCE as Administrator)
# Right-click REGISTER_AUTOSTART.ps1 → Run as Administrator
# OR from an admin PowerShell:
powershell -ExecutionPolicy Bypass -File D:\INSTALLSURE\REGISTER_AUTOSTART.ps1

## INDIVIDUAL SERVICES
# Backend only:
cd D:\INSTALLSURE\backend && venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload

# Frontend only:
cd D:\INSTALLSURE\frontend && npm run dev

# Chamberlain voice AI:
cd D:\CHAMBERLAIN\python_chamberlain && venv\Scripts\python.exe main.py

## TESTING
# Run all Playwright tests:
cd D:\INSTALLSURE\frontend && npx playwright test --reporter=line

# Run single test file:
cd D:\INSTALLSURE\frontend && npx playwright test tests/masterbuilder-full-workflow.spec.js

# Run with UI (browser visible):
cd D:\INSTALLSURE\frontend && npx playwright test --headed

# Backend unit tests:
cd D:\INSTALLSURE\backend && venv\Scripts\python.exe -m pytest tests/ -v

## CONTEXT SAVE (when Claude warns 90%)
powershell -ExecutionPolicy Bypass -File D:\INSTALLSURE\SAVE_CONTEXT.ps1 -Mission "what we were doing" -NextStep "first thing in new chat"

## NEW CLAUDE CHAT PROMPT (paste this to resume work):
"Read D:\INSTALLSURE\BRAIN_DUMP.md and D:\INSTALLSURE\CONTEXT_HANDOFF.md via Desktop Commander, then continue"

## GIT WORKFLOW
# Status:
cd /d D:\INSTALLSURE && git status

# Stage and commit (use cmd.exe — PowerShell has quote bugs with -m):
cd /d D:\INSTALLSURE && git add -A && git commit -m "short-commit-no-spaces" && git push origin main

# Quick push everything:
cd /d D:\INSTALLSURE && git add -A && git commit -m "wip-autosave" && git push origin main

## BUILD LOOP
# Full build (lint + test + deploy):
powershell -ExecutionPolicy Bypass -File D:\INSTALLSURE\.vscode\build_loop.ps1

# Fast (skip E2E):
powershell -ExecutionPolicy Bypass -File D:\INSTALLSURE\.vscode\build_loop.ps1 -SkipE2E

## DEPLOY TO DIGITALOCEAN
powershell -ExecutionPolicy Bypass -File D:\INSTALLSURE\deploy\DO_DEPLOY.ps1

## REPO LINKS
# Private (operational — locked):
https://github.com/Installsure/installsure

# Public (review copy — sanitized, no secrets):
https://github.com/Installsure/masterbuilder-review

## LIVE URLS
# Local app:     http://localhost:5173
# Local API:     http://localhost:8000
# API Docs:      http://localhost:8000/docs
# DigitalOcean:  http://159.203.138.98

## KEY FILES
D:\INSTALLSURE\BRAIN_DUMP.md            — full Claude memory (read at session start)
D:\INSTALLSURE\CONTEXT_HANDOFF.md       — handoff template (auto-filled at 90% context)
D:\INSTALLSURE\SAVE_CONTEXT.ps1         — saves context, commits, prints new-chat prompt
D:\INSTALLSURE\MASTERBUILDER_AUTOSTART.ps1 — start full stack
D:\INSTALLSURE\REGISTER_AUTOSTART.ps1   — register boot/login/power-restore tasks
D:\INSTALLSURE\SETUP_PUBLIC_REVIEW_REPO.ps1 — create sanitized public repo
D:\INSTALLSURE\backend\.env             — API keys (never commit this)
D:\INSTALLSURE\backend\app\main.py      — all backend routes
D:\INSTALLSURE\frontend\src\App.jsx     — full frontend (~3900 lines)
D:\INSTALLSURE\tests\masterbuilder-full-workflow.spec.js — main Playwright suite

## VS CODE TASKS (Ctrl+Shift+P → "Run Task")
  Start Backend
  Start Frontend
  E2E Tests (Playwright)
  FULL BUILD LOOP
  ⚠️ SAVE CONTEXT (Claude 90%)
  🚀 AUTOSTART MasterBuilder Stack
  🔒 Register Startup Tasks (Run as Admin)
  🌐 Setup Public Review Repo
  Deploy to DigitalOcean

## TROUBLESHOOTING
Backend won't start:
  cd D:\INSTALLSURE\backend
  venv\Scripts\python.exe test_import.py
  type uvicorn.log

Frontend won't start:
  cd D:\INSTALLSURE\frontend
  npm install
  npm run build

Tests failing connection:
  1. Start backend (port 8000)
  2. Start frontend (port 5173)
  3. Then run tests
