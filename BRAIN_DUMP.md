# BRAIN_DUMP.md — Full Claude Memory Export
# This file IS the brain. Not a summary. Not notes.
# Every fact, decision, architecture choice, Tony preference,
# module status, and next step — written flat, no chat weight.
# Claude reads this at session start = 100% context restored.
# Auto-written by: .vscode/brain_dump.ps1
# Manually updated by: Tony + Claude during session
# =============================================================

## WHO WE ARE
- Tony Lessard — owner, InstallSure Inc., Indiana/Kentucky
- Carpenter by trade, developer ~40 years, master at running projects the old way (paperwork by hand)
- General contractor, 1000+ workers, multiple active job sites
- Building InstallSure to compete with Procore/Fieldwire — zero licensing cost
- Goal: automate ~90% of construction work via AI agents + strong structure (see docs/PRODUCT_DIRECTION.md)
- One app: phones + offline-first + online — same experience, field never blocked by no signal
- Also building Chamberlain — voice AI assistant that wears multiple construction hats
- Development machine: 64GB RAM laptop + secondary server
- Prefers: direct, no fluff, production-ready, action-oriented

## THE TWO SYSTEMS

### INSTALLSURE (MasterBuilder)
Root: D:\INSTALLSURE\
Backend: FastAPI Python 3.11 — D:\INSTALLSURE\backend\app\ — port 8000
Frontend: Vite + React — D:\INSTALLSURE\frontend\src\ — port 5173
DB: SQLite at D:\INSTALLSURE\backend\data\masterbuilder.db (Postgres-ready but not migrated)
Deploy: DigitalOcean 159.203.138.98 (Ubuntu 24.04, 2GB, NYC3)
Git: https://github.com/Installsure/installsure.git
Start backend: cd D:\INSTALLSURE\backend && venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
Start frontend: cd D:\INSTALLSURE\frontend && npm run dev

### CHAMBERLAIN
Root: D:\CHAMBERLAIN\python_chamberlain\
Purpose: Local voice AI — speaks different construction roles (PM, estimator, safety officer, accountant)
Status: All modules clean, needs API keys in .env
Wired to: InstallSure backend via API calls

## ACTIVE JOB SITES
- Whispering Pines Phase I
- Goshen Commercial Center
- Team member: Mike (lead framer)

## ARCHITECTURE — LOCKED DECISIONS (do not re-propose without flagging)
- SQLite not Postgres: scale doesn't require it, avoid ops overhead
- No Redux: useState or Zustand only — Tony's explicit preference
- Functional React components only: no class components ever
- Whisper singleton: loaded once at startup, reused — never per-request
- PowerShell for git commits: cmd.exe has quote-parsing bugs with -m flags
- Tailwind only: no inline styles, no CSS modules
- All new API routes: go in backend/app/routers/ as separate file, register in main.py
- Frontend error handling: always res.data.reply || res.data.response pattern
- session_id stored in window.__chamberlainSession (persists tab session)
- Cognito memory injects into every /api/chat call via recall_all_for_context()

## MODULE STATUS — WHAT IS DONE
[DONE] All 20 frontend pages built (App.jsx ~3839 lines)
[DONE] Backend: 50+ API routes in main.py (1931 lines)
[DONE] Agentic Chamberlain chat (tool-use, reads live DB, 6-loop max)
[DONE] Cognito persistent memory (memory.py — seeded defaults, auto-extracts)
[DONE] Whisper STT (faster-whisper singleton at /api/voice/transcribe)
[DONE] EstiCore v1 (cost DB + AI quick estimate at /api/esticore/*)
[DONE] EstiCore v2 (RSMeans-style, 100+ CSI cost items — esticore_v2.py)
[DONE] Nexus phase 1 (vault, questions, assembly engine, proof pack)
[DONE] Voice recording in Chamberlain widget (MediaRecorder → Whisper → chat)
[DONE] Financial router (routers/financial.py)
[DONE] Client portal (routers/client_portal.py)
[DONE] QuickBooks QBWC SOAP scaffold (routers/qbwc.py, routers/qb_v2.py)
[DONE] Document Control (routers/documents.py)
[DONE] Spine models v2 (models_v2.py, models_spine.py)
[DONE] Playwright test suite (frontend/tests/*.spec.js)
[DONE] GitHub Actions CI (ci.yml — lint + pytest + Playwright + auto-deploy)
[DONE] Build loop (.vscode/build_loop.ps1)
[DONE] Cursor rules (.cursor/rules/installsure.mdc)
[DONE] Session system (SESSION_LOG.md, BRAIN_DUMP.md, brain_dump.ps1)

## MODULE STATUS — WHAT NEEDS WORK
[CRITICAL] Demo failed 2026-02-28 — multiple pages not opening, plans upload error
[CRITICAL] Playwright tests: data-testid attributes missing on many frontend elements
[CRITICAL] Plans upload: endpoint or frontend file input broken — needs diagnosis
[IN PROGRESS] Building comprehensive Playwright suite — every function, end-to-end, real data
[NEEDS TEST] EstiCore v2 — regression test before release to testing firm
[NEEDS TEST] Playwright suite — verify all 16 tests pass green on CI
[NEEDS IMPL] QuickBooks QBWC — scaffold exists, full SOAP implementation needed
[NEEDS VERIFY] CI pipeline — written, not yet confirmed green on GitHub Actions
[OPTIONAL] PostgreSQL migration (SQLite works fine now)
[OPTIONAL] Push notifications (WebSocket or SSE)
[OPTIONAL] Mobile app
[OPTIONAL] MCP Server for InstallSure

## BUILD CHAIN
Cursor: primary editor — opens D:\INSTALLSURE, auto-loads .cursor/rules
VS Code: secondary/debug fallback — same folder, .vscode/tasks.json has 7 tasks
GitHub: source of truth — all commits push to Installsure/installsure
CI: GitHub Actions runs on every push to main/dev
Deploy: on CI green → merge to main → auto-deploy to 159.203.138.98

Build loop command:
  powershell -File .vscode/build_loop.ps1 -Message '[module] description'
  Add -SkipE2E for fast pass

## KEY FILES MAP
D:\INSTALLSURE\
  CLAUDE.md                    — session bootstrap (short version)
  BRAIN_DUMP.md                — this file (full memory, read this)
  SESSION_LOG.md               — running session history
  SYSTEM_STATUS.md             — live verified working status
  docs/PRODUCT_DIRECTION.md    — north star: phones + offline-first + online, 90% automation
  ROADMAP.md                   — what's next (to be built)
  DECISIONS.md                 — why decisions were made (to be built)
  backend\app\main.py          — all routes registered here (1931 lines)
  backend\app\models.py        — original models
  backend\app\models_v2.py     — spine models (new)
  backend\app\memory.py        — Cognito persistent memory
  backend\app\esticore.py      — EstiCore v1
  backend\app\esticore_v2.py   — EstiCore v2 (RSMeans-style)
  backend\app\chamberlain.py   — RAG module
  backend\app\routers\         — all modular route files
  frontend\src\App.jsx         — full frontend (~3839 lines)
  frontend\src\pages_v2.jsx    — new pages (v2 upgrade)
  frontend\tests\              — Playwright test specs
  .vscode\tasks.json           — VS Code one-click tasks
  .vscode\build_loop.ps1       — build enforcer script
  .vscode\brain_dump.ps1       — THIS SESSION SAVER (run before context fills)
  .cursor\rules\installsure.mdc — Cursor AI rules
  .github\workflows\ci.yml     — GitHub Actions CI pipeline

## ENV / SECRETS
Backend .env at: D:\INSTALLSURE\backend\.env
Required keys: ANTHROPIC_API_KEY, SECRET_KEY, DATABASE_URL
Optional: OLLAMA_MODEL (defaults to llama3.2:latest), ELEVENLABS_API_KEY
SSH deploy key: C:\Users\lesso\.ssh\installsure_deploy
GitHub secret name: DEPLOY_SSH_KEY

## IF THINGS BREAK
Backend won't start:
  1. cd D:\INSTALLSURE\backend
  2. venv\Scripts\python.exe test_import.py  ← finds import errors
  3. Check uvicorn.log for traceback
  4. rmdir /s /q app\__pycache__ then restart

Chat returns errors:
  1. Check ANTHROPIC_API_KEY in .env
  2. CHAMBERLAIN_SYSTEM has {date} and {context} — must always be provided
  3. Run test_chat.py to verify end-to-end

Frontend won't build:
  1. cd D:\INSTALLSURE\frontend && npm install
  2. npm run build — read error carefully
  3. Check App.jsx for unclosed JSX tags (common in large files)

## SESSION RESET PROTOCOL — 90% WARNING SYSTEM
Claude monitors its own context usage and warns Tony at ~90% capacity.

WARNING MESSAGE Claude sends:
  ⚠️ CONTEXT AT 90% — Saving session now. Start a new chat after this.

Steps Claude takes at 90%:
1. Fills in CONTEXT_HANDOFF.md with: current mission, next step, active files
2. Updates BRAIN_DUMP.md with latest module status
3. Tells Tony: "Run: powershell -File D:\INSTALLSURE\SAVE_CONTEXT.ps1"
4. Provides copy-paste prompt for the new chat:
     "Read D:\INSTALLSURE\BRAIN_DUMP.md and CONTEXT_HANDOFF.md via Desktop Commander, then continue"
5. Tony opens new chat, pastes prompt — zero context loss

Manual save anytime:
  powershell -File D:\INSTALLSURE\SAVE_CONTEXT.ps1 -Mission "what we were doing" -NextStep "first thing to do next"

Key files:
  D:\INSTALLSURE\BRAIN_DUMP.md        — full persistent memory
  D:\INSTALLSURE\CONTEXT_HANDOFF.md   — handoff template (auto-filled at 90%)
  D:\INSTALLSURE\SAVE_CONTEXT.ps1     — save script (commits + push + prints prompt)

## LAST UPDATED
2026-02-28 17:02m:14 — auto-save by memory_loop.py (loop #2)
Current module: idle
Next step: 
Last commit: bcb2fd14 memory-loop: auto-save 2026-02-28 17:49
Branch: main
