# MASTER_STARTUP.md — Claude Session Master Document
# READ THIS FILE AT EVERY SESSION START — NO EXCEPTIONS
# This is the single source of truth for all projects, status, and direction.
# Last updated: 2026-02-27
# Auto-maintained by: memory_loop.py (port 9999) + brain_dump.ps1
# =============================================================================

## IDENTITY
Tony Lessard — owner, InstallSure Inc., Indiana/Kentucky
General contractor, 1000+ field workers, active job sites:
  - Whispering Pines Phase I
  - Goshen Commercial Center (Mike = lead framer)
Building: construction SaaS to replace Procore/Fieldwire at zero licensing cost
Dev machine: 64GB RAM laptop + secondary server
Style: direct, no fluff, production-ready, no re-asking settled questions

## THE TWO SYSTEMS

### 1. INSTALLSURE (MasterBuilder)
Root:      D:\INSTALLSURE\
Backend:   FastAPI Python 3.11 — backend/app/ — port 8000
Frontend:  Vite + React — frontend/src/ — port 5173
DB:        SQLite — backend/data/masterbuilder.db
Deploy:    DigitalOcean 159.203.138.98 (Ubuntu 24.04, NYC3)
Git:       https://github.com/Installsure/installsure.git
Start:     backend: venv\Scripts\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload
           frontend: npm run dev

### 2. CHAMBERLAIN
Root:      D:\CHAMBERLAIN\python_chamberlain\
Purpose:   Local voice AI — construction roles: PM, estimator, safety, accounting
API keys:  ANTHROPIC_API_KEY=set, ELEVENLABS_API_KEY=set, OLLAMA fallback=set
Start:     python chamberlain.py --mode voice
Roles:     general, estimator, project_manager, business_advisor, safety_inspector
Status:    Code complete. Voice wiring = pyttsx3 (basic). NEEDS: ElevenLabs + Whisper upgrade.

## SESSION INFRASTRUCTURE
Memory loop:   http://localhost:9999 (auto-starts on login)
Build loop:    powershell -File .vscode/build_loop.ps1 -Message '[module] desc'
Brain save:    POST http://localhost:9999/save OR Ctrl+Shift+P → SAVE BRAIN
New session:   @MASTER_STARTUP.md load this and tell me where we left off
Git commits:   Always PowerShell, single quotes: git commit -m 'message'

## LOCKED ARCHITECTURE DECISIONS
- SQLite not Postgres (scale doesn't need it yet)
- No Redux (useState/Zustand only — Tony explicit)
- Functional React only (no class components)
- Whisper singleton (loaded once, never per-request)
- PowerShell for git (cmd has quote bugs)
- Tailwind only (no inline styles)
- New API routes → backend/app/routers/ → register in main.py
- Frontend error: always res.data.reply || res.data.response
- TTS engine: ElevenLabs (cloud, best quality) with pyttsx3 fallback
- STT engine: faster-whisper base model (local, fast, accurate)

## VOICE STACK — FINAL (locked 2026-02-27)
STT INPUT:  faster-whisper base model (local, offline, installed, working)
            listen_until_silence() — natural voice activity detection, no fixed duration
TTS OUTPUT: Piper en_US-ryan-high (local, offline, neural quality, NO subscription)
            Model: D:\CHAMBERLAIN\python_chamberlain\data\voices\en_US-ryan-high.onnx
            Fallback 1: edge-tts GuyNeural (Microsoft Edge cloud, free, no key)
            Fallback 2: pyttsx3 David (Windows SAPI, robotic, always available)
STATUS:     WORKING — tested 2026-02-27, Piper speaking confirmed
AUTO-START: Both memory loop + Chamberlain launch on Windows login via startup VBS

WHY NOT ELEVENLABS: Canceled subscription — not needed
WHY NOT PYTTSX3 PRIMARY: Robotic quality, David voice unacceptable for daily use
WHY PIPER: Local, offline, neural quality, free forever, one model file, fast on CPU
WHY EDGE-TTS FALLBACK: Same quality as Azure TTS, free, no key, internet only

## COMPLETE TODO LIST (from 10-thread analysis)

### PRIORITY 1 — BLOCKING (must do before testing firm release)
[ ] EstiCore v2 regression test — pytest + Playwright full suite
[ ] Fix 5 broken App.jsx modules: Submittals, Site Photos, Visual Capture, Accounting, Training
[ ] Verify CI pipeline green on GitHub Actions (ci.yml written, not confirmed)
[ ] Playwright test suite — confirm all specs pass
[ ] Whispering Pines seed data in ALL modules/sections (was requested, not confirmed done)

### PRIORITY 2 — VOICE
[DONE] Piper TTS installed + Ryan voice model downloaded
[DONE] voice_interface.py rewritten: Piper primary, edge-tts fallback, pyttsx3 last resort
[DONE] listen_until_silence() — natural VAD, replaces fixed-duration recording
[DONE] Chamberlain + memory loop auto-start on Windows login (startup VBS)
[ ] InstallSure frontend: replace browser SpeechSynthesis with /api/tts Piper endpoint
[ ] InstallSure backend: add /api/tts endpoint (call Piper subprocess, return audio)
[ ] Chamberlain: test full voice loop end-to-end (speak → listen → respond → speak)

### PRIORITY 3 — FEATURES (next sprint)
[ ] QuickBooks QBWC: scaffold exists → full SOAP implementation
[ ] Multi-tenancy / white-labeling (Row-Level Security in Postgres when ready)
[ ] Offline-first mobile field app (PWA + WatermelonDB)
[ ] Predictive analytics engine (scikit-learn + DuckDB)
[ ] AI contract risk analysis (Claude API integration)
[ ] CPM scheduling with Gantt charts (SVAR React Gantt)
[ ] Chamberlain: voice activity detection (replace fixed-duration recording)
[ ] Chamberlain: GitHub bridge (escalate to Claude via GitHub Actions)
[ ] Chamberlain: mobile remote control via ngrok tunnel

### PRIORITY 4 — INFRASTRUCTURE
[ ] PostgreSQL migration (when scaling to multi-tenant)
[ ] Push notifications (WebSocket or SSE)
[ ] Sentry error tracking
[ ] PostHog analytics
[ ] ElevenLabs TTS in InstallSure (production voice quality)
[ ] MCP Server for InstallSure (live app state for Claude)
[ ] Docker dev container (one-command env setup)
[ ] Hetzner staging server (was discussed, never set up)

### COMPLETED (do not redo)
[DONE] All 20 frontend pages built
[DONE] Backend 50+ API routes
[DONE] Agentic Chamberlain chat (tool-use, 6-loop)
[DONE] Cognito persistent memory
[DONE] Whisper STT singleton
[DONE] EstiCore v1 + v2 (RSMeans, 100+ CSI items)
[DONE] Nexus phase 1
[DONE] Financial router, client portal, QB scaffold, document control
[DONE] Spine models v2
[DONE] GitHub Actions CI pipeline
[DONE] Cursor rules, VS Code tasks, build loop
[DONE] Memory loop (port 9999, auto-start on login)
[DONE] BRAIN_DUMP.md session recovery system
[DONE] SESSION_LOG.md running history

## KEY FILE MAP
D:\INSTALLSURE\
  MASTER_STARTUP.md            ← THIS FILE (read first)
  BRAIN_DUMP.md                ← full session memory
  SESSION_LOG.md               ← running history
  SYSTEM_STATUS.md             ← verified working status
  memory_loop.py               ← always-on brain (port 9999)
  backend\app\main.py          ← all routes (1931 lines)
  backend\app\models_v2.py     ← spine models
  backend\app\memory.py        ← Cognito
  backend\app\esticore_v2.py   ← EstiCore v2
  backend\app\routers\         ← modular routes
  frontend\src\App.jsx         ← full frontend (3839 lines)
  frontend\tests\              ← Playwright specs
  .vscode\build_loop.ps1       ← build enforcer
  .vscode\brain_dump.ps1       ← session saver
  .github\workflows\ci.yml     ← CI pipeline

D:\CHAMBERLAIN\python_chamberlain\
  chamberlain.py               ← main orchestrator
  voice_interface.py           ← STT/TTS (needs ElevenLabs upgrade)
  config.py                    ← all settings
  .env                         ← API keys (all set)
  big_brother.py               ← Claude API handler
  little_brother.py            ← tool executor
  memory_manager.py            ← persistent memory
  roles.py                     ← role definitions

## IF THINGS BREAK
Backend: cd D:\INSTALLSURE\backend && venv\Scripts\python.exe test_import.py
Frontend: cd D:\INSTALLSURE\frontend && npm install && npm run build
Chamberlain: python chamberlain.py --debug --no-voice (text mode to test)
Memory loop down: cd D:\INSTALLSURE && python memory_loop.py
SSH to droplet: ssh -i C:\Users\lesso\.ssh\installsure_deploy root@159.203.138.98
SCP fails: use base64 chunk transfer (certutil -encode → split → printf → base64 -d)
