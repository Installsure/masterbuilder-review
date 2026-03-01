# CONTEXT HANDOFF — MasterBuilder / InstallSure
# Generated: 2026-02-28 | Auto-save before context limit
# ============================================================
# PASTE THIS ENTIRE FILE INTO A NEW CLAUDE CHAT TO RESUME WORK
# Say: "Read this handoff and continue from where we left off"
# ============================================================

## SESSION IDENTITY
Project: InstallSure (MasterBuilder) — Construction Management Platform
Owner: Tony Lessard — InstallSure Inc., Indiana/Kentucky
Dev stack: FastAPI + React (Vite) + SQLite → Postgres-ready
Active branch: main | Repo: https://github.com/Installsure/installsure.git
Droplet: 159.203.138.98 (Ubuntu 24.04, NYC3)

## CURRENT MISSION (what we were doing when context limit hit)
<!-- Claude fills this in before warning Tony -->
__CURRENT_MISSION__

## IMMEDIATE NEXT STEP (first thing to do in new chat)
<!-- Claude fills this in before warning Tony -->
__NEXT_STEP__

## SYSTEM STATUS AT HANDOFF
Backend: port 8000 | Frontend: port 5173
Start backend:  cd D:\INSTALLSURE\backend && venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
Start frontend: cd D:\INSTALLSURE\frontend && npm run dev
Run tests:      cd D:\INSTALLSURE\frontend && npx playwright test --reporter=line

## WHAT IS DONE (as of this handoff)
- All 20 frontend pages built (App.jsx ~3900 lines)
- Backend: 50+ API routes across main.py + routers/
- Playwright test suite: 16 tests (masterbuilder-full-workflow.spec.js)
- Demo FAILED: multiple pages not opening, plans upload error
- CURRENT TASK: Build complete Playwright test suite that runs every function end-to-end with real data
- Playwright config root: D:\INSTALLSURE\frontend\playwright.config.js
- Main test file: D:\INSTALLSURE\tests\masterbuilder-full-workflow.spec.js

## FILES BEING WORKED ON
<!-- Claude fills in which files were being edited -->
__ACTIVE_FILES__

## KEY ARCHITECTURE FACTS (never forget)
- data-testid attributes MUST exist on every interactive element for Playwright
- SQLite at D:\INSTALLSURE\backend\data\masterbuilder.db
- All routes registered in backend/app/main.py + backend/app/routers/
- Frontend error boundary wraps every page (data-testid="page-error")
- Brain dump file: D:\INSTALLSURE\BRAIN_DUMP.md (full context)
- Cursor rules: D:\INSTALLSURE\.cursor\rules\installsure.mdc

## PLAYWRIGHT TEST STATUS AT HANDOFF
16 tests written | Known failures: pages not loading, upload error
Root cause: missing data-testid attributes on frontend elements
Fix plan: audit App.jsx for missing testids, fix upload endpoint

## ENV KEYS LOCATION
D:\INSTALLSURE\backend\.env (ANTHROPIC_API_KEY, SECRET_KEY, DATABASE_URL)

## HOW TO RESUME
1. Open new Claude chat
2. Paste this entire file
3. Say: "Continue the MasterBuilder Playwright repair — read BRAIN_DUMP.md first"
4. Claude reads D:\INSTALLSURE\BRAIN_DUMP.md via Desktop Commander
5. Full context restored — zero repeat work
