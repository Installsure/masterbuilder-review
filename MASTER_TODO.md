# MASTER_TODO.md — MasterBuilder Project
# Synthesized from 20 chat threads | Auto-updated each session
# Claude reads this at session start alongside BRAIN_DUMP.md
# Last updated: 2026-02-28
# =============================================================

## 🔴 CRITICAL — DO THESE FIRST (demo failed because of these)

- [ ] FIX: Multiple pages not opening — blank/crash on nav click
      → Audit App.jsx for broken page components, bad imports, missing state
      → Check PageErrorBoundary logs in browser console
      
- [ ] FIX: Plans upload returns error
      → Diagnose /api/plans endpoint (multipart, file input, CORS)
      → Fix frontend file input wiring and upload-submit handler
      
- [ ] FIX: data-testid attributes missing across App.jsx
      → Add testids to every button, form, table, modal, nav item
      → Required for all 16 Playwright tests to pass
      
- [ ] FIX: PUT endpoints still returning 422 on some modules
      → Make Pydantic model fields Optional, use exclude_unset=True
      → Verified fix for tasks — check RFIs, change orders, time entries

- [ ] WIRE: 15 AI agents — only 1 Chamberlain agent currently active
      → Build true multi-agent: estimator, safety, PM, scheduler, accountant, QC
      → Wire through OpenClaw orchestrator to Chamberlain

## 🟡 IN PROGRESS

- [ ] Playwright full suite — 16 tests, need all green before release to testing firm
- [ ] Public review repo (masterbuilder-review) — Tony needs to create on GitHub + add REVIEW_REPO_TOKEN secret
- [ ] Task Scheduler registration — Tony runs REGISTER_AUTOSTART.ps1 as Admin
- [ ] Context save system live test — run SAVE_CONTEXT.ps1 once to verify

## 🔵 NEXT SPRINT (committed in prior threads)

- [ ] EstiCore v2 regression test → release to testing firm
- [ ] GitHub Actions CI — verify green (push to main, watch Actions tab)
- [ ] QuickBooks QBWC full SOAP implementation (scaffold only now)
- [ ] Whispering Pines seed data visible on ALL 20 pages (run seed_whispering_pines_extended.py)
- [ ] OpenClaw multi-agent wiring (9 agents designed, not connected)
- [ ] CPM Gantt scheduler (SVAR React Gantt selected, not started)
- [ ] Offline-first mobile PWA (WatermelonDB, service worker)
- [ ] Predictive analytics (scikit-learn + DuckDB cost/schedule forecasting)
- [ ] Multi-tenancy / white-label (PostgreSQL RLS, tenant_id models)
- [ ] AI contract risk analysis (/api/contract/analyze endpoint)

## ⚙️ TONY PERSONAL ACTION LIST (5 min tasks that unblock the build)

- [ ] Run REGISTER_AUTOSTART.ps1 as Administrator (5 min) — TODAY
- [ ] Create github.com/Installsure/masterbuilder-review as PUBLIC repo (3 min) — TODAY
- [ ] Add REVIEW_REPO_TOKEN GitHub secret to Installsure/installsure (5 min) — TODAY
- [ ] Test SAVE_CONTEXT.ps1 manually (2 min) — TODAY
- [ ] Verify desktop shortcut opens app (2 min) — TODAY
- [ ] Add ANTHROPIC_API_KEY to GitHub Secrets (2 min) — This week
- [ ] Add DEPLOY_SSH_KEY to GitHub Secrets (3 min) — This week
- [ ] Invite testing firm to masterbuilder-review repo link — When ready

## 📊 MODULE STATUS SNAPSHOT

| Module               | Status      | Notes                                      |
|----------------------|-------------|---------------------------------------------|
| Projects             | ✅ DONE     | Full CRUD + UI                              |
| Tasks                | ✅ DONE     | PUT 422 fix applied — monitor              |
| RFIs                 | ✅ DONE     | Full workflow                               |
| Change Orders        | ✅ DONE     | Auto-calculates with markup                 |
| Time Tracking        | ✅ DONE     | Clock in/out + cost code                   |
| Safety / Incidents   | ✅ DONE     | OSHA logging                                |
| EstiCore v1          | ✅ DONE     | Cost DB + AI quick estimate                |
| EstiCore v2          | ⚠️ TESTING  | 100+ CSI items — not regression tested     |
| Plans Upload         | 🔴 BROKEN   | Demo failure — fix immediately             |
| Employees            | ✅ DONE     | CRUD + payrate + trade                     |
| Materials            | ✅ DONE     | Inventory tracking                          |
| Accounting/Financial | ⚠️ TESTING  | Router built — UI wire verification needed |
| Client Portal        | ⚠️ TESTING  | Router built — needs access test           |
| QuickBooks QBWC      | 🔵 SCAFFOLD | SOAP handshake only                        |
| Document Control     | ⚠️ TESTING  | Router built — full test needed            |
| Chamberlain AI Chat  | ✅ DONE     | Agentic, tool-use, reads live DB           |
| Chamberlain Voice    | ✅ DONE     | Mic → Whisper → reply                      |
| Cognito Memory       | ✅ DONE     | Persistent, auto-extracts                  |
| Nexus Phase 1        | ✅ DONE     | Vault, questions, assembly, proof pack     |
| OpenClaw Agents      | 🔵 SCAFFOLD | 9 designed — not wired                     |
| Multi-tenant SaaS    | ⬜ FUTURE   | Not started                                |
| Offline PWA          | ⬜ FUTURE   | Not started                                |
| CPM Gantt            | ⬜ FUTURE   | Not started                                |
| Predictive Analytics | ⬜ FUTURE   | Not started                                |
| AI Contract Review   | ⬜ FUTURE   | Not started                                |

## 🔗 KEY LINKS & PATHS

- Private repo: https://github.com/Installsure/installsure
- Public review: https://github.com/Installsure/masterbuilder-review (CREATE THIS)
- App local: http://localhost:5173
- API local: http://localhost:8000/docs
- DigitalOcean: http://159.203.138.98
- Brain dump: D:\INSTALLSURE\BRAIN_DUMP.md
- Quick commands: D:\INSTALLSURE\QUICK_COMMANDS.md
