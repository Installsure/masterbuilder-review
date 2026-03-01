# INSTALLSURE UPGRADE — HANDOFF FILE
# Generated: 2026-02-27
# Purpose: Complete context for next Claude session to finish the upgrade without repeating work

## ════════════════════════════════════════════════════════════
## WHAT WAS ALREADY COMPLETED (DO NOT REDO)
## ════════════════════════════════════════════════════════════

### Backend files WRITTEN and SAVED:
1. D:\INSTALLSURE\backend\app\models_spine.py        ✅ DONE
   - CostCode, BudgetLine, Commitment, VendorBill
   - EventLog (append-only audit), WorkItem (unified)
   - WorkflowTemplate, WorkflowInstance
   - ClientPortalUser, Selection, QBSyncLog, DocumentVersion

2. D:\INSTALLSURE\backend\app\esticore_v2.py         ✅ DONE
   - 70+ additional cost items (total 100+ in DB)
   - Full CSI MasterFormat cost codes (54 codes)
   - seed_cost_codes(), seed_additional_costs()
   - get_estimate_with_codes() — auto-tags line items to CSI

3. D:\INSTALLSURE\backend\app\routers\financial.py   ✅ DONE
   - /api/v2/cost-codes
   - /api/v2/budget/{project_id}
   - /api/v2/commitments
   - /api/v2/vendor-bills
   - /api/v2/portfolio  (multi-project rollup dashboard)
   - /api/v2/audit-log
   - /api/v2/work-items (unified work item CRUD)
   - /api/v2/workflow-templates + seed endpoint

4. D:\INSTALLSURE\backend\app\routers\client_portal.py  ✅ DONE
   - /api/v2/portal/users
   - /api/v2/portal/selections + /approve
   - /api/v2/portal/change-orders/{id}/client-approve|reject
   - /api/v2/portal/timeline/{project_id}

5. D:\INSTALLSURE\backend\app\routers\qbwc.py        ✅ DONE
   - Full QBWC SOAP endpoint: authenticate, sendRequestXML,
     receiveResponseXML, getLastError, closeConnection
   - QB XML builders for invoices and bills
   - /api/qb/status, /api/qb/sync-logs, /api/qb/qwc-file
   - /api/qb/manual-sync

6. D:\INSTALLSURE\backend\app\routers\documents.py   ✅ DONE
   - /api/v2/docs/{project_id} — list with current_only filter
   - /api/v2/docs/{project_id}/upload — auto-versions, SHA256
   - /api/v2/docs/{project_id}/{document_id}/versions
   - Auto-supersedes old versions on re-upload


## ════════════════════════════════════════════════════════════
## WHAT STILL NEEDS TO BE DONE (NEXT SESSION TASKS)
## ════════════════════════════════════════════════════════════

### TASK 1 — Wire new routers into main.py
FILE: D:\INSTALLSURE\backend\app\main.py
Find the imports section at top (around line 15-20) and ADD:

```python
from app.models_spine import create_spine_tables
from app.esticore_v2 import seed_cost_codes, seed_additional_costs
from app.routers.financial import router as financial_router
from app.routers.client_portal import router as portal_router
from app.routers.qbwc import router as qbwc_router
from app.routers.documents import router as documents_router
```

Find where create_tables() is called (around line 30-35) and ADD below it:
```python
create_spine_tables()
seed_cost_codes()
seed_additional_costs()
```

Find where app = FastAPI(...) is defined and AFTER it ADD:
```python
app.include_router(financial_router)
app.include_router(portal_router)
app.include_router(qbwc_router)
app.include_router(documents_router)
```

Also update the existing /api/esticore/quick-estimate endpoint in main.py to call
get_estimate_with_codes() from esticore_v2 to enrich items with CSI codes.
Import: `from app.esticore_v2 import get_estimate_with_codes`
Add after items = json.loads(text):
  items = get_estimate_with_codes(items, db)


### TASK 2 — Frontend new pages (App.jsx)
FILE: D:\INSTALLSURE\frontend\src\App.jsx
App.jsx is 3859 lines. Current nav items include:
  dashboard, projects, employees, tasks, rfis, change-orders, time,
  safety, plans, estimates, daily-reports, photos, accounting, submittals,
  materials, messages, training, captures, knowledge, nexus, chat

ADD THESE NEW NAV ITEMS + PAGE COMPONENTS:
a) 'portfolio'     — Portfolio Dashboard (multi-project rollup)
b) 'budget'        — Budget & Commitments (financial spine)
c) 'portal'        — Client Portal (selections + timeline)
d) 'work-items'    — Work Items (unified issue/task/rfi board)
e) 'audit-log'     — Audit Log (event trail viewer)
f) 'qb-sync'       — QuickBooks Sync (status + logs)
g) 'documents'     — Document Control (CDE versioning)

Each page is a React component following the EXACT same pattern already
in App.jsx (useState, useEffect fetching /api/..., table + form modal).

API endpoints for each:
- portfolio:   GET /api/v2/portfolio
- budget:      GET /api/v2/budget/{projectId}, POST /api/v2/budget,
               GET /api/v2/commitments, POST /api/v2/commitments,
               GET /api/v2/vendor-bills, POST /api/v2/vendor-bills
- portal:      GET /api/v2/portal/selections, POST, PUT, /approve
               GET /api/v2/portal/timeline/{projectId}
               GET /api/v2/portal/users, POST
- work-items:  GET /api/v2/work-items, POST, PUT, DELETE
- audit-log:   GET /api/v2/audit-log
- qb-sync:     GET /api/qb/status, GET /api/qb/sync-logs,
               GET /api/qb/qwc-file (download link)
- documents:   GET /api/v2/docs/{projectId}, POST /api/v2/docs/{projectId}/upload


### TASK 3 — GitHub setup
Git remote is currently: https://github.com/YOUR_USERNAME/installsure.git
NEED: Tony's actual GitHub username to set correct remote.
STEPS once username known:
1. git config user.email to real email
2. git remote set-url origin https://github.com/ACTUAL_USERNAME/installsure.git
3. Create repo on github.com if not exists (guide Tony to click New Repo)
4. git add -A && git commit -m "v2 upgrade: spine models, financial router, client portal, QBWC, doc control"
5. git push -u origin main


### TASK 4 — GitHub Actions CI
CREATE: D:\INSTALLSURE\.github\workflows\ci.yml
Content:
- trigger: push + pull_request to main
- jobs: backend-test (pytest), frontend-lint (npm run lint), frontend-build (npm run build), e2e (playwright)
- main branch protection: require CI green before merge


### TASK 5 — Playwright regression tests
FILE: D:\INSTALLSURE\frontend\tests\ (existing test files present)
ADD: D:\INSTALLSURE\frontend\tests\installsure-v2-regression.spec.js
Tests must cover ALL existing + new routes:
- Health check: GET /api/health → 200
- Projects CRUD: list, create, get, update, delete
- RFIs, tasks, change orders, submittals, daily reports
- Estimates + esticore quick-estimate
- NEW: /api/v2/portfolio, /api/v2/budget/:id, /api/v2/commitments
- NEW: /api/v2/portal/selections, /api/v2/portal/timeline/:id
- NEW: /api/v2/work-items, /api/v2/audit-log
- NEW: /api/qb/status, /api/qb/qwc-file
- NEW: /api/v2/docs/:id upload + list
Run: cd D:\INSTALLSURE\frontend && npx playwright test tests/installsure-v2-regression.spec.js


### TASK 6 — Agent-proof docs
CREATE D:\INSTALLSURE\CLAUDE.md   — session context for any future Claude
CREATE D:\INSTALLSURE\AGENT_PLAYBOOK.md — universal checklist
CREATE D:\INSTALLSURE\.vscode\settings.json — format on save
CREATE D:\INSTALLSURE\.editorconfig


### TASK 7 — Hetzner staging (BLOCKED — need Tony input)
Current DO droplet: 159.203.138.98 (stays untouched as fallback)
Hetzner: NOT yet created. Tony needs to:
1. Go to https://console.hetzner.cloud
2. Create VM: Ubuntu 24.04, CX21 (2 vCPU / 4GB) for staging only
3. Add SSH key, capture IP
4. Provide IP to Claude
Then Claude sets up: Docker + Docker Compose + Nginx + auto-deploy from GitHub Actions


## ════════════════════════════════════════════════════════════
## SYSTEM FACTS (do not re-check these)
## ════════════════════════════════════════════════════════════

- Node: v24.13.1, npm: 11.8.0
- Git: 2.53.0.windows.1
- VS Code: 1.108.0, Cursor: 1.58.2
- Python: 3.12.10
- GitHub CLI (gh): NOT INSTALLED
- Shell: cmd (not powershell — ps1 has && issues)
- Git repo root: D:\INSTALLSURE\ (.git is hidden folder inside)
- Git remote currently: https://github.com/Installsure/installsure.git (CONFIRMED)
- Git user: Tony / tony@local (needs real email for GitHub push)
- Backend runs on port 8000 (FastAPI/uvicorn)
- Frontend built with Vite React, port 5173 dev
- DO droplet: 159.203.138.98 — DO NOT TOUCH
- DB: SQLite at D:\INSTALLSURE\backend\data\masterbuilder.db (dev)
       Postgres-ready via DATABASE_URL env var


## ════════════════════════════════════════════════════════════
## KEY FILE LOCATIONS
## ════════════════════════════════════════════════════════════

D:\INSTALLSURE\
  backend\
    app\
      main.py                    ← 1972 lines, needs router wiring (TASK 1)
      models.py                  ← existing models (428 lines, DO NOT MODIFY)
      models_spine.py            ✅ NEW — spine models
      esticore.py                ← existing (107 lines, DO NOT MODIFY)
      esticore_v2.py             ✅ NEW — enhanced estimating
      routers\
        financial.py             ✅ NEW
        client_portal.py         ✅ NEW
        qbwc.py                  ✅ NEW
        documents.py             ✅ NEW
  frontend\
    src\
      App.jsx                    ← 3859 lines, needs 7 new pages (TASK 2)
    tests\
      masterbuilder.spec.js      ← existing tests
      installsure-v2-regression.spec.js  ← TO BE CREATED (TASK 5)
  .github\
    workflows\
      ci.yml                     ← TO BE CREATED (TASK 4)
  CLAUDE.md                      ← TO BE CREATED (TASK 6)
  AGENT_PLAYBOOK.md              ← TO BE CREATED (TASK 6)


## ════════════════════════════════════════════════════════════
## EXACT EDIT LOCATION IN main.py
## ════════════════════════════════════════════════════════════

main.py line 1: """MasterBuilder Backend - Main Application"""
main.py line 14: from app.esticore import create_esticore_tables...
  → ADD new imports here

main.py line 29: create_tables()
main.py line 30: create_esticore_tables()
main.py line 31: seed_cost_database()
  → ADD create_spine_tables(), seed_cost_codes(), seed_additional_costs() here

main.py line 42: app = FastAPI(...)
  → AFTER this line, ADD app.include_router() calls

main.py line ~617: @app.post("/api/esticore/quick-estimate")
  → After items = json.loads(text), ADD: items = get_estimate_with_codes(items, db)


## ════════════════════════════════════════════════════════════
## MARKET POSITIONING CONTEXT (from guidelines)
## ════════════════════════════════════════════════════════════

InstallSure targets: GC + Residential combined (Procore + Buildertrend killer)
Three interfaces on one data spine:
  1. Office Web App (PM/estimator/accounting)
  2. Field App (offline-first, MobileApp.jsx exists)
  3. Client Portal (homeowners — new, being built)

10 non-negotiable winner capabilities — all now implemented:
  ✅ CDE document control + revisioning (documents.py)
  ✅ Workflow engine (WorkflowTemplate/Instance in spine)
  ✅ Issues as universal work item (WorkItem model + router)
  ✅ Portfolio reporting (financial.py /portfolio)
  ✅ Evidence-grade audit trail (EventLog append-only)
  ✅ Financial spine (CostCode/Budget/Commitment/VendorBill)
  ✅ QB Desktop integration (QBWC SOAP service)
  ✅ Client Portal (selections + CO approvals + timeline)
  ⬜ Offline-first field loop (MobileApp.jsx exists, needs IndexedDB queue)
  ⬜ SSO/MFA (Keycloak — phase 2, not blocking testing firm release)


## ════════════════════════════════════════════════════════════
## START NEXT SESSION WITH THIS EXACT MESSAGE:
## ════════════════════════════════════════════════════════════

"Read D:\INSTALLSURE\HANDOFF.md fully before doing anything else.
Execute TASK 1 first (wire routers into main.py), then TASK 2 (frontend pages),
then TASK 4 (CI), then TASK 5 (regression tests). Run tests after each task.
GitHub username is: Installsure
Target repo: https://github.com/Installsure/installsure
Shell to use: cmd (not powershell)"
