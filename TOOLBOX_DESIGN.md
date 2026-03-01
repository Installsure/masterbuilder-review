# THE TONY + CLAUDE BUILD SYSTEM — MASTER TOOLBOX DESIGN
# Written: 2026-02-27
# Purpose: Answer "what does our toolbox need to do great things together?"

=======================================================================
THE CORE PROBLEM
=======================================================================
Claude has a context window. When it fills or the session resets, everything
Tony said — the nuance, the decisions, the "no we tried that already" — is gone.
Tony has to re-explain. That is pure waste.

The solution is NOT more tools. It's a BRAIN EXTERNALIZATION SYSTEM.
Tony's brain + Claude's execution ability need a shared, persistent, structured
external memory that survives every session drop.

=======================================================================
TIER 1 — ALREADY BUILT (working now)
=======================================================================

[X] GitHub repo (Installsure/installsure) — source of truth
[X] CLAUDE.md — session bootstrap (Claude reads this first)
[X] SYSTEM_STATUS.md — live module status
[X] .cursor/rules/installsure.mdc — Cursor AI architecture rules
[X] .vscode/tasks.json — 7 one-click tasks
[X] .vscode/build_loop.ps1 — lint → test → commit enforcer
[X] .github/workflows/ci.yml — CI: lint + pytest + Playwright + auto-deploy
[X] Cognito memory (memory.py) — persists facts across Chamberlain chat sessions
[X] DigitalOcean droplet (159.203.138.98) — live deployment target

=======================================================================
TIER 2 — THE MISSING PIECES (what we need to build next)
=======================================================================

--- PIECE 1: SESSION_STATE.md (auto-written after every build loop) ---
Problem: When Claude drops, there's no "here's exactly where we left off"
Solution: build_loop.ps1 appends to SESSION_STATE.md before every commit:
  - What module was being worked on
  - Last completed step
  - Next step queued
  - Any decisions made this session
  - Files modified
Claude reads SESSION_STATE.md at session start → knows EXACTLY where to pick up.
Cost: 20 lines added to build_loop.ps1

--- PIECE 2: DECISIONS.md (permanent decision log) ---
Problem: Tony explains a decision, Claude forgets it next session, re-debates it
Solution: A running log of WHY decisions were made:
  [2026-02-27] SQLite over Postgres: scale doesn't require Postgres yet, avoid ops overhead
  [2026-02-27] No Redux: Zustand or useState only, keep frontend simple
  [2026-02-20] Whisper singleton: load once to avoid 3s cold start per request
  [2026-02-15] No class components: functional only, Tony's preference
Tony or Claude can add to this. Claude must read it before proposing changes.
Cost: create the file, add read instruction to CLAUDE.md

--- PIECE 3: ROADMAP.md (what's next, in priority order) ---
Problem: Each session Tony re-explains what the next feature is
Solution: A structured backlog Tony owns, Claude consumes:
  DOING: EstiCore v2 regression test
  NEXT: QuickBooks Desktop QBWC connector
  QUEUED: PostgreSQL migration, ElevenLabs TTS, Mobile app
  BLOCKED: [item] waiting on [dependency]
Claude reads this at start: "You're working on X, next is Y."
Cost: create the file once, maintain it together

--- PIECE 4: Cursor Background Agent (auto-fix on push) ---
Problem: Lint/type errors discovered late, fix loop is manual
Solution: Cursor Background Agent mode — watches for file saves, auto-runs
  ruff --fix and prettier on every save. Never commit a lint error again.
How: .cursor/rules already set up — add autofix settings in Cursor UI:
  Settings → Features → Background Agent → enable
  Already configured via .cursor/rules/installsure.mdc
Cost: zero, just enable in Cursor settings

--- PIECE 5: Webhook → SESSION_STATE auto-push ---
Problem: build_loop runs locally, CI state not reflected back
Solution: GitHub Actions writes CI result back to SESSION_STATE.md via commit
  After CI green: appends "CI PASSED [timestamp] — all 3 jobs green"
  After CI fail: appends "CI FAILED on [job] — [error summary]"
  Claude sees this at session start without asking "did CI pass?"
Cost: 15 lines added to ci.yml

--- PIECE 6: ARCHITECTURE.md (single source of truth for system design) ---
Problem: Tony explains architecture repeatedly. Claude sometimes proposes
  things that violate existing decisions (adding Redux, switching DB, etc.)
Solution: Lock the architecture in writing. One file. Claude must not
  propose changes that contradict it without flagging the contradiction.
  Contents: data flow diagram (text), auth strategy, API conventions,
  naming conventions, module boundaries, what NOT to do and why.
Cost: 1-2 hours to write together once. Saves hours every session.

--- PIECE 7: MCP Server for InstallSure (the big one) ---
Problem: Claude can't directly read the live database, can't query API,
  can't see what's actually running vs what's in code.
Solution: A Model Context Protocol server that exposes:
  - GET /mcp/projects → live project list from DB
  - GET /mcp/modules → which modules are active/broken
  - GET /mcp/routes → all registered API routes
  - GET /mcp/session → current SESSION_STATE
  - POST /mcp/decision → log a decision to DECISIONS.md
  Claude (via Cursor or Claude.ai) connects to this MCP server and has
  LIVE access to your running app state, not just code.
  This is the most powerful piece — Claude becomes aware of runtime state.
Cost: ~200 lines of Python, 1 session to build

--- PIECE 8: Chamberlain as Build Relay ---
Problem: Tony's phone/tablet can't run Cursor. Sessions drop when mobile.
Solution: Wire Chamberlain to accept build commands via voice:
  "Chamberlain, run the build loop on InstallSure"
  → Chamberlain calls build_loop.ps1 via subprocess
  → Reports result back via voice: "Build passed, 3 tests green, pushed."
  Tony can trigger builds from his truck.
  Already 80% there — Chamberlain has subprocess capability
Cost: ~50 lines in Chamberlain, uses existing voice pipeline

=======================================================================
TIER 3 — LONGER TERM (when app is in production)
=======================================================================

[ ] Sentry error tracking — app errors in production show up in SESSION_STATE
[ ] PostHog analytics — know which features workers actually use
[ ] GitHub Projects board — visual kanban linked to ROADMAP.md
[ ] Docker dev container — one-command environment setup for any machine
[ ] Linear or Notion for structured issue tracking (if team grows)
[ ] Automated regression suite that runs nightly against DigitalOcean

=======================================================================
WHAT TO BUILD THIS SESSION
=======================================================================

Priority order (biggest bang for effort):

1. SESSION_STATE.md + auto-update in build_loop.ps1 (30 min, eliminates drops)
2. DECISIONS.md + ROADMAP.md (30 min, eliminates re-explanation)
3. ARCHITECTURE.md (1 hour, prevents bad proposals)
4. MCP Server for InstallSure (1 session, gives Claude live app awareness)
5. Chamberlain build relay (1 hour, mobile control)

=======================================================================
THE HONEST ANSWER TO YOUR QUESTION
=======================================================================

The tools (GitHub, Cursor, VS Code) are fine. They're not the bottleneck.

The bottleneck is: Claude's brain resets but Tony's doesn't.
The fix is not more tools — it's better WRITTEN MEMORY that Claude reads
at session start. 3 files (SESSION_STATE, DECISIONS, ROADMAP) will
eliminate 80% of the friction we have right now.

The MCP server is the unlock for the next level — Claude with live app
awareness is a fundamentally different collaborator than Claude reading code.

Say the word and we build all of it this session.
