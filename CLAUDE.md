# CLAUDE.md — InstallSure Session Bootstrap
# Read this FIRST at the start of every session.

## WHAT THIS IS
InstallSure (MasterBuilder) — construction management SaaS competing with Procore/Fieldwire.
Tony Lessard, owner of InstallSure Inc., Indiana/Kentucky market, 1000+ workers.
**North star:** See `docs/PRODUCT_DIRECTION.md` — one app, phones + offline-first + online, ~90% automation via structure + AI.

## REPO / PATHS
- Root: D:\INSTALLSURE\
- Backend: D:\INSTALLSURE\backend\app\ (FastAPI, port 8000)
- Frontend: D:\INSTALLSURE\frontend\src\ (Vite + React, port 5173)
- Chamberlain AI: D:\CHAMBERLAIN\python_chamberlain\
- Droplet: 159.203.138.98 (Ubuntu 24.04, NYC3)
- Git remote: check `git remote -v`

## CURRENT STATE (updated each session)
See SYSTEM_STATUS.md for live status.

## BUILD LOOP (NEVER SKIP)
```
edit → lint → unit test → E2E → commit -m '[module] description' → push
```
Run: `powershell -File .vscode/build_loop.ps1 -Message "[module] description"`
Skip E2E fast pass: add `-SkipE2E`

## DEFINITION OF DONE
- pytest passes
- Playwright passes  
- ESLint zero errors
- git working tree clean
- No TODOs left in touched files

## KEY FILES TO READ BEFORE ANY MODULE WORK
1. `backend/app/main.py` — all routes registered here
2. `backend/app/models_v2.py` — spine data models
3. `SYSTEM_STATUS.md` — current completion status
4. `docs/CHANGES_FOR_CLAUDE.md` — recent repairs, deploy flow, how live app gets updates

## ACTIVE PROJECTS
- Whispering Pines Phase I
- Goshen Commercial Center

## COMMIT RULES
- Format: `[module] short description`
- Always use PowerShell for git commits (avoids quote parsing bugs in cmd)
- Command: `git commit -m 'your message'` (single quotes in PowerShell)

## MODULE STATUS (check SYSTEM_STATUS.md for details)
Core: Projects, RFI, Submittals, Daily Reports, Punch List, Photos, Field Reports
Financial: EstiCore v2 (RSMeans), Budget/Commitments, Financial Router, QB Desktop connector
Docs: Document Control, Client Portal
Deploy: DO droplet, docker-compose, nginx, systemd service
Tests: pytest (backend/tests/), Playwright (frontend/tests/)
