# SHARED SESSION WINDOW — SETUP GUIDE
# One VS Code / Cursor window that records everything and feeds it back to Claude

=======================================================================
THE CONCEPT
=======================================================================
Instead of Claude.ai chat (which drops), we run sessions INSIDE Cursor/VS Code.
The conversation, decisions, and code changes all happen in one window.
Everything is committed to GitHub automatically. Nothing is lost.

=======================================================================
OPTION A — CURSOR (RECOMMENDED)
The simplest setup. Cursor has a built-in AI chat panel.
=======================================================================

HOW IT WORKS:
1. Open D:\INSTALLSURE in Cursor
2. Use Cursor's chat panel (Ctrl+L) instead of Claude.ai browser
3. Every message you type, every response I give — stays in the project window
4. You can reference files directly: "@SYSTEM_STATUS.md what's next?"
5. I can see and edit files in the same window — no copy-paste

WHAT YOU GAIN:
- Chat is co-located with code — no switching windows
- I see file contents directly (no "paste this file" waste)
- Cursor indexes the whole codebase — I have full context always
- Chat history stays in Cursor (doesn't drop like Claude.ai)
- You can export/share the chat as markdown

SETUP (5 minutes):
1. Open Cursor → File → Open Folder → D:\INSTALLSURE
2. Cursor will auto-load .cursor/rules/installsure.mdc (already built)
3. Press Ctrl+L to open chat panel
4. Type: "Read CLAUDE.md and SYSTEM_STATUS.md and tell me where we left off"
5. That's it — we're running

CURSOR CHAT MODELS AVAILABLE:
- claude-sonnet-4-5 (that's me, best for complex builds)
- claude-opus-4-5 (deeper reasoning, slower)
- gpt-4o (backup)
Set in: Cursor Settings → Models → select claude-sonnet

=======================================================================
OPTION B — VS CODE + CONTINUE EXTENSION
If you want to stay in VS Code, use the Continue extension.
=======================================================================

HOW IT WORKS:
Continue is an open-source AI coding extension for VS Code.
It connects to Claude API directly. Chat panel lives in VS Code sidebar.
Full codebase context, file editing, same window as your tasks.

SETUP:
1. VS Code → Extensions → search "Continue" → install (continudev.continue)
2. Continue sidebar → Settings → add provider:
   {
     "provider": "anthropic",
     "model": "claude-sonnet-4-6",
     "apiKey": "YOUR_ANTHROPIC_API_KEY"
   }
3. Open D:\INSTALLSURE in VS Code
4. Continue panel → chat starts with full codebase context

=======================================================================
OPTION C — SHARED MARKDOWN SESSION LOG (works with either)
The recording layer — use this WITH Option A or B.
=======================================================================

File: D:\INSTALLSURE\SESSION_LOG.md
Purpose: Running log of every session — decisions, progress, next steps.
Claude appends to it. Tony appends to it. GitHub commits it.
New session = read the last 50 lines = instant full context.

Format:
  ## SESSION [date] [time]
  ### WORKING ON: [module]
  ### TONY INPUT: [key things Tony said]
  ### DECISIONS MADE: [bullet list]
  ### COMPLETED: [what got built]
  ### NEXT SESSION STARTS AT: [exact next step]
  ---

=======================================================================
RECOMMENDATION: DO THIS NOW
=======================================================================

1. Open Cursor → D:\INSTALLSURE (already there)
2. Ctrl+L → chat panel opens
3. Set model to claude-sonnet-4-5
4. Start every session with:
   "@CLAUDE.md @SYSTEM_STATUS.md @SESSION_LOG.md - read these and tell me where we are"
5. I will always know exactly where we are, what was decided, what's next.

This eliminates:
- Context drops
- Re-explaining decisions
- Losing Tony's input
- Switching between browser and editor

The whole collaboration lives in one window, committed to GitHub, permanent.

=======================================================================
WHAT I'M BUILDING RIGHT NOW
=======================================================================
- SESSION_LOG.md with auto-append in build_loop.ps1
- VS Code keybinding: one key starts a new logged session
- Cursor rule: forces reading SESSION_LOG.md at session start
