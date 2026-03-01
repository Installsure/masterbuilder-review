# SESSION LOG — InstallSure / MasterBuilder
# Auto-appended by build_loop.ps1 after every commit.
# Tony appends manually for key decisions and direction.
# Claude reads the LAST SESSION block at session start.
# ==========================================================

## SESSION 2026-02-27 — INITIAL SETUP

### WORKING ON: Build chain infrastructure
### TONY INPUT:
- Wants Cursor + VS Code + GitHub wired as permanent build loop
- Claude keeps dropping — needs session recovery system
- Wants to run sessions through shared VS Code/Cursor window
- "you and I are the brain" — wants elite co-development capability

### DECISIONS MADE:
- Use PowerShell for all git commits (avoids cmd quote-parsing bugs)
- Cursor is primary editor (has .cursor/rules auto-loaded)
- VS Code is secondary / debug fallback
- SESSION_LOG.md is the anti-drop system — read at every session start
- SQLite stays for now (Postgres when scaling to multi-tenant)
- No Redux — useState/Zustand only on frontend
- Whisper singleton pattern — do not change

### COMPLETED THIS SESSION:
- [X] 135 files committed to GitHub (InstallSure v2 full upgrade)
- [X] .cursor/rules/installsure.mdc — Cursor AI rules
- [X] .vscode/tasks.json — 7 one-click tasks
- [X] .vscode/build_loop.ps1 — lint → test → commit enforcer
- [X] .github/workflows/ci.yml — CI: lint + pytest + Playwright + auto-deploy
- [X] CLAUDE.md — session bootstrap file
- [X] TOOLBOX_DESIGN.md — full toolbox plan
- [X] SHARED_SESSION_SETUP.md — how to run through Cursor/VS Code
- [X] SESSION_LOG.md — this file

### NEXT SESSION STARTS AT:
1. Open Cursor → D:\INSTALLSURE
2. Ctrl+L → "@CLAUDE.md @SYSTEM_STATUS.md @SESSION_LOG.md read these"
3. Build: SESSION_STATE.md auto-writer, DECISIONS.md, ROADMAP.md
4. Then: EstiCore v2 regression test (was in progress before drop)
5. Then: QuickBooks QBWC connector (per SYSTEM_STATUS optional list)

### CURRENT MODULE STATUS:
- EstiCore v2: built, needs regression test before release to testing firm
- Financial router: built (routers/financial.py)
- Client portal: built (routers/client_portal.py)
- QBWC SOAP connector: scaffold built, needs full implementation
- Playwright tests: written, need to verify all pass green
- CI pipeline: written, not yet verified green on GitHub

---

## AUTO-LOG — 2026-02-27 12:21:43
Memory loop installed. Runs on port 9999. Auto-starts on login via startup VBS. Brain auto-saves every 10 min and commits to GitHub.
---

## AUTO-LOG — 2026-02-27 12:40:36
Piper TTS installed and working. Ryan high-quality voice. Auto-start on login. ElevenLabs removed. listen_until_silence VAD implemented.
---

## SESSION 2026-02-27 — Ready for full Playwright testing

### COMPLETED:
- ESLint flat config fixed (react-hooks/configs.flat.recommended → plugins + rules spread). Lint passes 0 errors; test/Playwright files use relaxed rules.
- Playwright config: globalSetup path fixed for ESM (path.join __dirname from import.meta.url).
- Playwright global setup: fail-fast if frontend/backend not reachable; empty catch fixed.
- CI: playwright-e2e job installs full backend requirements, 8s sleep, wait-on 60s.
- masterbuilder.spec.js: strict-mode locators fixed (Tony Lesso → sidebar-scoped; Whispering Pines/Open/Approved → first() or scoped).
- user_level.spec.js: plan upload select by index 1 instead of WP_ID (options are labels not UUIDs).
- docs/PRODUCT_DIRECTION.md + north star in CLAUDE.md and BRAIN_DUMP.md.
- docs/PLAYWRIGHT_FAILURES_REVIEW.md: section 6–7 added (test fixes, how to run full Playwright locally).

### HOW TO RUN FULL PLAYWRIGHT:
1. Terminal 1: cd backend && venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
2. Terminal 2: cd frontend && set VITE_API_URL=http://localhost:8000 && npm run dev
3. Terminal 3: cd frontend && npx playwright test --reporter=line

### NEXT:
- Run full 265-test suite with servers up; fix any remaining failures.
- CI: push and confirm playwright-e2e job goes green.
---

## AUTO-LOG — 2026-02-27 (full workflow E2E)

### COMPLETED:
- Full workflow E2E test (`frontend/tests/full_workflow_e2e.spec.js`) fixed and passing:
  - Dashboard: scoped locator for Whispering Pines/Active Projects to avoid strict-mode multiple matches.
  - Projects: use `page-projects` + getByRole('cell', name: /Whispering Pines/) for single match.
  - Plans: use single union locator + `.first()` for plan canvas/iframe/image.
  - Upload Plan modal: use getByRole('heading', { name: 'Upload Plan' }).
  - Estimating: nav id corrected from `estimates` to `estimating` (sidebar uses `nav-${item.id}`).
- Committed: `[e2e] fix full_workflow_e2e strict mode and nav-estimating`.

### NOTE:
- Backend pytest on this machine fails at import with `cost_codes.project_id` missing (schema drift); not caused by E2E changes. CI or a DB sync may be needed for pytest.

### NEXT:
- Push when ready; run full Playwright suite with backend + frontend up if desired.
- Optionally fix cost_codes schema / migrate so pytest passes locally.
---

## SESSION 2026-03-01 — All repairs completed, deploy hardened, README for Claude

### COMPLETED:
- **docs/CHANGES_FOR_CLAUDE.md** — README for Claude: what was fixed (Chamberlain always-on, defensive loading, test IDs, backend fallback, no secrets in deploy), how to run locally, how live app gets repairs (CI rsync deploy), key files.
- **CI deploy (.github/workflows/ci.yml):** Deploy no longer depends on git on droplet. Builds frontend on runner, rsyncs backend/, frontend/dist/, deploy/ to /opt/installsure/; if /app exists on server, also copies there; restarts masterbuilder or installsure and nginx. GitHub secret DEPLOY_SSH_KEY required.
- **deploy/DROPLET_UPGRADE.md** — Updated for rsync-based deploy; Option A = push to main → CI deploys.
- **CLAUDE.md** — Added docs/CHANGES_FOR_CLAUDE.md to key files list.
- Switched to main branch; all repair files applied and staged.

### NEXT:
- Commit with `[deploy] README for Claude + CI rsync deploy to droplet` and push to origin main.
- Ensure GitHub repo secret DEPLOY_SSH_KEY is set so deploy job runs.
- After push, verify CI (pytest, lint, Playwright, deploy) and live site shows Chamberlain FAB, Submittals/Photos/Plans without errors.
---
