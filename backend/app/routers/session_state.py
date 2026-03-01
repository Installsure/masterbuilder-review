"""
Session State API — Drop Recovery for Claude/Cursor sessions.
Exposes live system state so any new session can reload context instantly.
Writes SESSION_STATE.md on every call so git always has fresh state.
"""
import json
import os
from datetime import datetime
from pathlib import Path
from fastapi import APIRouter
from sqlalchemy import text
from app.models import SessionLocal

router = APIRouter(prefix="/api/session", tags=["session"])

ROOT = Path(__file__).parent.parent.parent  # D:\INSTALLSURE


def build_state() -> dict:
    db = SessionLocal()
    state = {
        "generated_at": datetime.utcnow().isoformat() + "Z",
        "repo_root": "D:\\INSTALLSURE",
        "droplet": "159.203.138.98",
        "backend_port": 8000,
        "frontend_port": 5173,
        "active_projects": [],
        "open_rfis": 0,
        "open_punch_items": 0,
        "recent_commits": [],
        "module_status": {},
        "cognito_memory_count": 0,
        "last_task": "",
    }
    try:
        # Active projects
        rows = db.execute(text("SELECT id, name, status FROM projects WHERE status != 'completed' LIMIT 10")).fetchall()
        state["active_projects"] = [{"id": r[0], "name": r[1], "status": r[2]} for r in rows]

        # Open RFIs
        try:
            state["open_rfis"] = db.execute(text("SELECT COUNT(*) FROM rfis WHERE status='open'")).scalar() or 0
        except Exception:
            pass

        # Open punch list
        try:
            state["open_punch_items"] = db.execute(text("SELECT COUNT(*) FROM punch_list WHERE status='open'")).scalar() or 0
        except Exception:
            pass

        # Cognito memory count
        try:
            state["cognito_memory_count"] = db.execute(text("SELECT COUNT(*) FROM memory_records WHERE active=1")).scalar() or 0
        except Exception:
            pass

    except Exception as e:
        state["db_error"] = str(e)
    finally:
        db.close()

    # Recent git commits
    try:
        import subprocess
        result = subprocess.run(
            ["git", "log", "--oneline", "-5"],
            capture_output=True, text=True, cwd=str(ROOT)
        )
        state["recent_commits"] = result.stdout.strip().split("\n") if result.returncode == 0 else []
    except Exception:
        pass

    # Module status from SYSTEM_STATUS.md
    status_file = ROOT / "SYSTEM_STATUS.md"
    if status_file.exists():
        state["system_status_path"] = str(status_file)

    return state


def write_session_state_md(state: dict):
    """Write SESSION_STATE.md to repo root — git-tracked, always fresh."""
    projects = "\n".join([f"  - {p['name']} ({p['status']})" for p in state.get("active_projects", [])]) or "  - none"
    commits = "\n".join([f"  - {c}" for c in state.get("recent_commits", [])]) or "  - none"

    content = f"""# SESSION_STATE.md — Auto-generated drop recovery file
# Generated: {state['generated_at']}
# DO NOT EDIT — regenerated on every /api/session/export call and git push

## QUICK RELOAD (paste this into any new Claude/Cursor session)
```
Read CLAUDE.md, SESSION_STATE.md, and SYSTEM_STATUS.md then resume where we left off.
Last task: {state.get('last_task', 'see recent commits below')}
```

## LIVE STATE
- Backend: http://localhost:{state['backend_port']} (FastAPI)
- Frontend: http://localhost:{state['frontend_port']} (Vite React)
- Droplet: {state['droplet']}
- Cognito memories stored: {state['cognito_memory_count']}
- Open RFIs: {state['open_rfis']}
- Open punch items: {state['open_punch_items']}

## ACTIVE PROJECTS
{projects}

## RECENT COMMITS (what was last worked on)
{commits}

## HOW TO RESUME IN CURSOR
1. Open D:\\INSTALLSURE in Cursor
2. Cmd+L → "@CLAUDE.md @SESSION_STATE.md resume last task"
3. Cursor reads both files and continues

## HOW TO RESUME WITH CLAUDE (claude.ai)
Paste into chat:
"Read D:\\INSTALLSURE\\CLAUDE.md and D:\\INSTALLSURE\\SESSION_STATE.md — resume from where we dropped."

## PATHS
- Root: D:\\INSTALLSURE
- Backend: D:\\INSTALLSURE\\backend\\app\\main.py
- Frontend: D:\\INSTALLSURE\\frontend\\src\\App.jsx
- Models: D:\\INSTALLSURE\\backend\\app\\models_v2.py
- Cognito: D:\\INSTALLSURE\\backend\\app\\memory.py
- Build loop: powershell -File .vscode/build_loop.ps1
"""

    out = ROOT / "SESSION_STATE.md"
    out.write_text(content, encoding="utf-8")
    return str(out)


@router.get("/export")
def export_session():
    """Export live session state and write SESSION_STATE.md."""
    state = build_state()
    path = write_session_state_md(state)
    return {"status": "ok", "state": state, "written_to": path}


@router.post("/task")
def set_last_task(task: str):
    """
    Record what we're currently working on.
    Cursor/Claude calls this when starting a task so SESSION_STATE.md always knows.
    """
    state = build_state()
    state["last_task"] = task
    write_session_state_md(state)
    return {"status": "ok", "task": task}
