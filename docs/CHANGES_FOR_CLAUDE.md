# Changes for Claude — repairs and deploy (session handoff)

**Purpose:** So Claude (and future sessions) know what was fixed, how to run/deploy, and why the live app must match this repo.

---

## What was fixed (repairs in this codebase)

### Chamberlain AI — “part of every use”
- **Desktop:** Persistent FAB (floating action button) on every page, bottom-right. Test ID: `chamberlain-fab`. Chat panel: `chamberlain-panel`. High z-index so it stays on top.
- **Mobile:** Persistent Chamberlain FAB on every tab (`chamberlain-fab-mobile`) that switches to the AI tab when tapped.
- **Backend:** `/api/chat` and `/api/chamberlain/insight` wrapped in try/except; on LLM failure they return HTTP 200 with a friendly fallback message (no 500). No hardcoded API keys in repo.

### App robustness (Submittals, Site Photos, Plans)
- **Defensive API loading:** `setItems(Array.isArray(r.data) ? r.data : [])` and `.catch(() => setItems([]))` (and equivalent for photos/plans) so bad/empty API responses don’t crash the app.
- **Test IDs:** `page-submittals-title`, `page-photos-title`, `page-plans-title` for stable E2E tests.
- **Mobile More subview:** `more-subview-title`, `more-subview-error` and a clear error message when the API fails.

### Plans and other test fixes
- Plans tests scoped to `[data-testid="page-plans"]` or modal to avoid strict-mode “multiple elements” failures.
- Playwright fixes (full_workflow_e2e, user_level, masterbuilder, production) for strict mode and locators.

### Deploy / droplet
- Hardcoded Anthropic API keys **removed** from all deploy scripts; use `ANTHROPIC_API_KEY=` (set on server). See `deploy/DROPLET_UPGRADE.md`.
- CI (`.github/workflows/ci.yml`): on push to `main`, after tests pass, deploys to droplet 159.203.138.98. Deploy must copy or pull latest code and restart backend + nginx so the **live app shows all repairs**.

---

## How to run locally

- **Backend:** `cd backend && python -m uvicorn app.main:app --host 0.0.0.0 --port 8000`
- **Frontend:** `cd frontend && npm run dev` (dev) or `npm run build` (prod)
- **Tests:** `cd backend && python -m pytest tests/ -q`; `cd frontend && npx playwright test --reporter=line`
- **Lint:** Backend: `ruff check .` in backend; Frontend: `npm run lint` in frontend

---

## How the live app gets these repairs (droplet)

The app online will show no repairs and old demo errors **until** the droplet is updated with this codebase.

1. **Automatic (recommended):** Push to `main`. CI runs tests, then deploys to 159.203.138.98. Ensure:
   - GitHub repo secret `DEPLOY_SSH_KEY` is set (private key that can SSH as `root` to the droplet).
   - On the droplet: app lives at `/opt/installsure` (clone or copy); systemd service is `masterbuilder`; nginx serves frontend and proxies API.

2. **If CI deploy uses git pull:** On the droplet, `/opt/installsure` must be a git clone of this repo so `git pull origin main` gets the latest.

3. **CI deploy (current):** The workflow builds frontend on the runner, then rsyncs `backend/`, `frontend/dist/`, and `deploy/` to the droplet at `/opt/installsure/`. No git is required on the server. It restarts `masterbuilder` or `installsure` (whichever exists) and nginx. Ensure GitHub secret `DEPLOY_SSH_KEY` is set.

4. **Manual:** Build frontend (`npm run build` in frontend), then run the deploy script (see `deploy/DROPLET_UPGRADE.md` for Option B if you use `/app` and service `installsure`).

After a successful deploy, verify on the live site: Chamberlain FAB on every page, Submittals/Photos/Plans load without blank/errors, mobile FAB and More subviews work.

---

## Key files (for Claude)

- `CLAUDE.md` — session bootstrap, paths, build loop.
- `SESSION_LOG.md` — what was done last, next step.
- `SYSTEM_STATUS.md` — what’s working, what’s not.
- `backend/app/main.py` — routes; chat + chamberlain insight error handling.
- `frontend/src/App.jsx` — Chamberlain FAB/panel, defensive loading + test IDs for Submittals/Photos/Plans.
- `frontend/src/MobileApp.jsx` — mobile Chamberlain FAB, more-subview error handling.
- `.github/workflows/ci.yml` — CI and deploy to droplet.

---

## One-line summary for next session

All repairs (Chamberlain always-on, defensive loading, test IDs, no secrets in deploy scripts, E2E fixes) are in this repo; the live app will show them only after a successful deploy to the droplet (CI on push to main or manual deploy).
