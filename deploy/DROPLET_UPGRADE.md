# Droplet full upgrade — latest app + Chamberlain

Get the newest MasterBuilder app and AI assistant on the droplet (159.203.138.98).

## Option A: GitHub Actions (recommended)

1. Commit and push to `main`:
   ```powershell
   cd D:\INSTALLSURE
   git add -A
   git commit -m "[deploy] your message"
   git push origin main
   ```
2. CI runs tests, then deploys to the droplet **by copying files** (no git needed on server):
   - Builds frontend on the runner, rsyncs `backend/`, `frontend/dist/`, and `deploy/` to **`/opt/installsure/`**
   - Installs backend deps, restarts `masterbuilder` or `installsure`, reloads nginx

**Required:** GitHub repo secret `DEPLOY_SSH_KEY` (private key for `root@159.203.138.98`). For the live site to use the new code, nginx must serve from `/opt/installsure/frontend/dist` and the backend service must run from `/opt/installsure/backend`. If the droplet currently uses `/app`, either point nginx and systemd at `/opt/installsure`, or run Option B to update `/app` manually.

## Option B: Manual deploy from Windows (DO_DEPLOY.ps1)

Uses `/app` on the droplet and service `installsure`.

1. **Build frontend** (required):
   ```powershell
   cd D:\INSTALLSURE\frontend
   npm run build
   ```
2. **Run deploy script**:
   ```powershell
   cd D:\INSTALLSURE
   powershell -File deploy\DO_DEPLOY.ps1
   ```
3. Script uploads `backend/app/*`, `frontend/dist/*`, writes `.env`, nginx, and restarts `installsure`.

## Chamberlain AI on the server

- **Desktop:** Orange floating button (bottom-right) on every page. Click to open chat.
- **Mobile:** Orange “AI” FAB on every tab; tap to open Chamberlain.
- **Backend:** `/api/chat` and `/api/chamberlain/insight` return a friendly message if the LLM is unavailable (e.g. missing `ANTHROPIC_API_KEY`), so the UI never shows a raw error.

Set `ANTHROPIC_API_KEY` in the server’s backend `.env` (e.g. `/app/backend/.env` or `/opt/installsure/backend/.env`) for full AI replies. Without it, users still see the assistant and get a “temporarily unavailable” message.

## One-time server setup (if not done)

- SSH: `ssh root@159.203.138.98`
- Clone repo (if using CI): `git clone <your-repo-url> /opt/installsure && cd /opt/installsure`
- Or create `/app` and use DO_DEPLOY.ps1 to upload files.
- Install nginx, Python 3, Node (for frontend build if building on server).
