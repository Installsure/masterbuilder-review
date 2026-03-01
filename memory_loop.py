"""
CLAUDE MEMORY LOOP — Always-on background process
Runs permanently on Tony's machine.
Every 10 minutes: updates BRAIN_DUMP.md with live system state.
Every commit: appends to SESSION_LOG.md automatically.
Exposes /status endpoint so Claude can query live state via HTTP.
Start: python memory_loop.py
Auto-start: registered as Windows startup task by install.ps1
"""

import json
import os
import subprocess
import threading
import time
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

ROOT = Path(r"D:\INSTALLSURE")
BRAIN_DUMP = ROOT / "BRAIN_DUMP.md"
SESSION_LOG = ROOT / "SESSION_LOG.md"
MEMORY_FILE = ROOT / ".memory_loop" / "state.json"
PORT = 9999
INTERVAL_MINUTES = 10

# ── In-memory state ──────────────────────────────────────────────────────────
state = {
    "started_at": datetime.now().isoformat(),
    "last_save": None,
    "session_notes": [],
    "decisions": [],
    "current_module": "idle",
    "next_step": "",
    "commits_this_session": [],
    "warnings": [],
    "loop_count": 0,
}


def git(cmd: str) -> str:
    try:
        result = subprocess.run(
            ["git"] + cmd.split(),
            cwd=ROOT, capture_output=True, text=True, timeout=15
        )
        return result.stdout.strip()
    except Exception as e:
        return f"[git error: {e}]"


def get_live_state() -> dict:
    return {
        "branch": git("branch --show-current"),
        "last_commit": git("log --oneline -1"),
        "last_5_commits": git("log --oneline -5"),
        "changed_files": git("diff --name-only HEAD~1 HEAD"),
        "status": git("status --short"),
        "remote": git("remote get-url origin"),
    }


def update_brain_dump():
    """Rewrite the LAST UPDATED and live state section of BRAIN_DUMP.md"""
    ts = datetime.now().strftime("%Y-%m-%d %H:%mm:%S")
    live = get_live_state()

    content = BRAIN_DUMP.read_text(encoding="utf-8")

    # Update LAST UPDATED block
    import re
    new_block = (
        f"## LAST UPDATED\n"
        f"{ts} — auto-save by memory_loop.py (loop #{state['loop_count']})\n"
        f"Current module: {state['current_module']}\n"
        f"Next step: {state['next_step']}\n"
        f"Last commit: {live['last_commit']}\n"
        f"Branch: {live['branch']}\n"
    )
    content = re.sub(
        r"## LAST UPDATED\n.*?(?=\n##|\Z)", 
        new_block, content, flags=re.DOTALL
    )
    BRAIN_DUMP.write_text(content, encoding="utf-8")

    # Save state.json
    MEMORY_FILE.parent.mkdir(exist_ok=True)
    state["last_save"] = ts
    state["git_live"] = live
    MEMORY_FILE.write_text(json.dumps(state, indent=2), encoding="utf-8")

    print(f"[{ts}] Brain saved. Loop #{state['loop_count']}")


def append_session_log(note: str):
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    entry = f"\n## AUTO-LOG — {ts}\n{note}\n---\n"
    with open(SESSION_LOG, "a", encoding="utf-8") as f:
        f.write(entry)


def commit_brain():
    ts = datetime.now().strftime("%Y-%m-%d %H:%M")
    git("add BRAIN_DUMP.md SESSION_LOG.md .memory_loop/state.json")
    result = subprocess.run(
        ["git", "commit", "-m", f"memory-loop: auto-save {ts}"],
        cwd=ROOT, capture_output=True, text=True
    )
    if "nothing to commit" not in result.stdout + result.stderr:
        subprocess.run(["git", "push"], cwd=ROOT, capture_output=True)
        state["commits_this_session"].append(f"auto-save {ts}")
        print(f"  Committed and pushed: {ts}")


# ── HTTP API — Claude queries this for live state ─────────────────────────────
class MemoryHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass  # suppress default logging

    def send_json(self, data: dict, code=200):
        body = json.dumps(data, indent=2).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", len(body))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/status":
            self.send_json({**state, "git": get_live_state()})
        elif self.path == "/brain":
            self.send_json({"brain_dump": BRAIN_DUMP.read_text(encoding="utf-8")})
        elif self.path == "/next":
            self.send_json({"next_step": state["next_step"], "module": state["current_module"]})
        elif self.path == "/health":
            self.send_json({"status": "alive", "loop": state["loop_count"]})
        else:
            self.send_json({"error": "unknown path"}, 404)

    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length) or b"{}")

        if self.path == "/update":
            # Claude posts updates: module, next_step, notes, decisions
            if "module" in body:
                state["current_module"] = body["module"]
            if "next_step" in body:
                state["next_step"] = body["next_step"]
            if "note" in body:
                state["session_notes"].append(body["note"])
                append_session_log(body["note"])
            if "decision" in body:
                state["decisions"].append(body["decision"])
            update_brain_dump()
            self.send_json({"saved": True})

        elif self.path == "/save":
            # Full brain save + commit
            if "note" in body:
                append_session_log(body.get("note", "manual save"))
            update_brain_dump()
            commit_brain()
            self.send_json({"saved": True, "committed": True})

        elif self.path == "/warning":
            state["warnings"].append(body.get("msg", ""))
            self.send_json({"ok": True})
        else:
            self.send_json({"error": "unknown path"}, 404)


def run_server():
    server = HTTPServer(("localhost", PORT), MemoryHandler)
    print(f"[Memory Loop] API running on http://localhost:{PORT}")
    print(f"  GET  /status  — full state")
    print(f"  GET  /brain   — BRAIN_DUMP.md contents")
    print(f"  GET  /next    — current module + next step")
    print(f"  POST /update  — Claude posts progress updates")
    print(f"  POST /save    — force save + commit")
    server.serve_forever()


def run_loop():
    """Background thread: save brain every INTERVAL_MINUTES"""
    while True:
        time.sleep(INTERVAL_MINUTES * 60)
        state["loop_count"] += 1
        update_brain_dump()
        commit_brain()


if __name__ == "__main__":
    print("=" * 50)
    print("CLAUDE MEMORY LOOP — Starting")
    print(f"Root: {ROOT}")
    print(f"Auto-save every {INTERVAL_MINUTES} minutes")
    print(f"API: http://localhost:{PORT}")
    print("=" * 50)

    # Initial save
    MEMORY_FILE.parent.mkdir(exist_ok=True)
    update_brain_dump()

    # Background save loop
    t = threading.Thread(target=run_loop, daemon=True)
    t.start()

    # HTTP server (blocks)
    run_server()
