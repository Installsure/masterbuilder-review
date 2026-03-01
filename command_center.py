"""
command_center.py — Tony talks to Claude, Claude commands everything.

This is the central bridge. It exposes a FastAPI server that:
1. Receives messages from any input (voice, Cursor chat, Claude.ai, mobile)
2. Routes commands to the right system: InstallSure, Chamberlain, GitHub, 
   VS Code tasks, build loop, file system, DigitalOcean
3. Returns results back to the caller
4. Logs everything to SESSION_LOG.md

Run: uvicorn command_center:app --port 9000 --reload
"""

import asyncio
import subprocess
import json
import os
import logging
from datetime import datetime
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import httpx
import anthropic

# ── Paths ─────────────────────────────────────────────────────────────────────
ROOT          = Path("D:/INSTALLSURE")
CHAMBERLAIN   = Path("D:/CHAMBERLAIN/python_chamberlain")
BRAIN_DUMP    = ROOT / "BRAIN_DUMP.md"
SESSION_LOG   = ROOT / "SESSION_LOG.md"
BUILD_LOOP    = ROOT / ".vscode/build_loop.ps1"
BRAIN_SCRIPT  = ROOT / ".vscode/brain_dump.ps1"

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("command_center")

# ── FastAPI app ───────────────────────────────────────────────────────────────
app = FastAPI(title="InstallSure Command Center", version="1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

# ── Anthropic client ──────────────────────────────────────────────────────────
from dotenv import load_dotenv
load_dotenv(ROOT / "backend" / ".env")
claude = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
MODEL = "claude-sonnet-4-6"

# ── Load brain on startup ─────────────────────────────────────────────────────
def load_brain() -> str:
    if BRAIN_DUMP.exists():
        return BRAIN_DUMP.read_text(encoding="utf-8")
    return "No BRAIN_DUMP.md found. Starting fresh."

BRAIN = load_brain()

# ── Tool definitions Claude can call ─────────────────────────────────────────
TOOLS = [
    {
        "name": "run_build_loop",
        "description": "Run the InstallSure build loop: lint → test → commit → push. Use when Tony says 'run the build', 'build it', 'commit and push'.",
        "input_schema": {
            "type": "object",
            "properties": {
                "message": {"type": "string", "description": "Commit message"},
                "skip_e2e": {"type": "boolean", "description": "Skip E2E tests for fast pass", "default": False}
            },
            "required": ["message"]
        }
    },
    {
        "name": "save_brain",
        "description": "Save current session memory and reset context. Use when Tony says 'save the brain', 'reset session', 'context is full'.",
        "input_schema": {
            "type": "object",
            "properties": {
                "session_notes": {"type": "string", "description": "What was done this session"},
                "next_step": {"type": "string", "description": "Exact next step for new session"}
            },
            "required": ["session_notes", "next_step"]
        }
    },
    {
        "name": "run_powershell",
        "description": "Run any PowerShell command on Tony's machine. Use for git operations, file operations, starting/stopping services.",
        "input_schema": {
            "type": "object",
            "properties": {
                "command": {"type": "string", "description": "PowerShell command to run"}
            },
            "required": ["command"]
        }
    },
    {
        "name": "read_file",
        "description": "Read any file from the InstallSure or Chamberlain project.",
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {"type": "string", "description": "Full file path"}
            },
            "required": ["path"]
        }
    },
    {
        "name": "write_file",
        "description": "Write or update a file. Use for creating new modules, updating configs, writing documentation.",
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {"type": "string", "description": "Full file path"},
                "content": {"type": "string", "description": "File content to write"}
            },
            "required": ["path", "content"]
        }
    },
    {
        "name": "git_operation",
        "description": "Run git operations: status, log, diff, pull, push, commit, branch.",
        "input_schema": {
            "type": "object",
            "properties": {
                "operation": {"type": "string", "description": "e.g. 'status', 'log --oneline -10', 'diff'"},
                "repo": {"type": "string", "description": "installsure or chamberlain", "default": "installsure"}
            },
            "required": ["operation"]
        }
    },
    {
        "name": "query_installsure_api",
        "description": "Query the live InstallSure backend API. Use for checking project data, RFIs, estimates, etc.",
        "input_schema": {
            "type": "object",
            "properties": {
                "endpoint": {"type": "string", "description": "API endpoint e.g. /api/projects, /api/health"},
                "method": {"type": "string", "default": "GET"},
                "body": {"type": "object", "description": "Request body for POST"}
            },
            "required": ["endpoint"]
        }
    },
    {
        "name": "start_service",
        "description": "Start InstallSure backend, frontend, or Chamberlain voice assistant.",
        "input_schema": {
            "type": "object",
            "properties": {
                "service": {"type": "string", "enum": ["backend", "frontend", "chamberlain", "all"]}
            },
            "required": ["service"]
        }
    },
    {
        "name": "deploy_to_digitalocean",
        "description": "Deploy InstallSure to the DigitalOcean droplet (159.203.138.98).",
        "input_schema": {
            "type": "object",
            "properties": {
                "confirm": {"type": "boolean", "description": "Must be true to deploy"}
            },
            "required": ["confirm"]
        }
    },
    {
        "name": "update_session_log",
        "description": "Append notes to SESSION_LOG.md. Use after completing any significant work.",
        "input_schema": {
            "type": "object",
            "properties": {
                "notes": {"type": "string", "description": "What was done, decisions made, next step"}
            },
            "required": ["notes"]
        }
    }
]

# ── Tool implementations ──────────────────────────────────────────────────────

def run_ps(command: str, cwd: str = str(ROOT)) -> str:
    """Run PowerShell command, return output."""
    try:
        result = subprocess.run(
            ["powershell", "-ExecutionPolicy", "Bypass", "-Command", command],
            capture_output=True, text=True, timeout=120, cwd=cwd
        )
        out = result.stdout.strip()
        err = result.stderr.strip()
        return out if out else (err if err else "Done.")
    except subprocess.TimeoutExpired:
        return "Command timed out (120s)"
    except Exception as e:
        return f"Error: {e}"

def execute_tool(tool_name: str, tool_input: dict) -> str:
    """Execute a tool call and return string result."""
    logger.info(f"Tool: {tool_name} | Input: {tool_input}")

    if tool_name == "run_build_loop":
        msg = tool_input.get("message", "auto-commit")
        skip = "-SkipE2E" if tool_input.get("skip_e2e") else ""
        cmd = f"powershell -File '{BUILD_LOOP}' -Message '{msg}' {skip}"
        return run_ps(cmd)

    elif tool_name == "save_brain":
        notes = tool_input.get("session_notes", "session work")
        nxt   = tool_input.get("next_step", "continue")
        cmd   = f"powershell -File '{BRAIN_SCRIPT}' -SessionNotes '{notes}' -NextStep '{nxt}'"
        result = run_ps(cmd)
        global BRAIN
        BRAIN = load_brain()  # Reload brain after save
        return result

    elif tool_name == "run_powershell":
        return run_ps(tool_input["command"])

    elif tool_name == "read_file":
        p = Path(tool_input["path"])
        if p.exists():
            content = p.read_text(encoding="utf-8", errors="ignore")
            # Truncate if huge
            if len(content) > 8000:
                return content[:8000] + f"\n\n... [truncated — {len(content)} total chars]"
            return content
        return f"File not found: {p}"

    elif tool_name == "write_file":
        p = Path(tool_input["path"])
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(tool_input["content"], encoding="utf-8")
        return f"Written: {p} ({len(tool_input['content'])} chars)"

    elif tool_name == "git_operation":
        repo = tool_input.get("repo", "installsure")
        cwd  = str(ROOT) if repo == "installsure" else str(CHAMBERLAIN)
        return run_ps(f"git {tool_input['operation']}", cwd=cwd)

    elif tool_name == "query_installsure_api":
        import asyncio
        async def _query():
            async with httpx.AsyncClient() as client:
                url = f"http://localhost:8000{tool_input['endpoint']}"
                method = tool_input.get("method", "GET").upper()
                body   = tool_input.get("body")
                if method == "GET":
                    r = await client.get(url, timeout=10)
                else:
                    r = await client.post(url, json=body, timeout=10)
                return r.text
        try:
            return asyncio.run(_query())
        except Exception as e:
            return f"API error: {e}"

    elif tool_name == "start_service":
        svc = tool_input["service"]
        cmds = {
            "backend": f"Start-Process powershell -ArgumentList '-Command cd {ROOT}\\backend; venv\\Scripts\\uvicorn.exe app.main:app --host 0.0.0.0 --port 8000 --reload'",
            "frontend": f"Start-Process powershell -ArgumentList '-Command cd {ROOT}\\frontend; npm run dev'",
            "chamberlain": f"Start-Process powershell -ArgumentList '-Command cd {CHAMBERLAIN}; venv\\Scripts\\python.exe chamberlain.py --mode voice'",
            "all": f"Start-Process powershell -ArgumentList '-Command cd {ROOT}; powershell -File START_ALL.ps1'"
        }
        if svc in cmds:
            return run_ps(cmds[svc])
        return f"Unknown service: {svc}"

    elif tool_name == "deploy_to_digitalocean":
        if not tool_input.get("confirm"):
            return "Deploy cancelled — confirm must be true."
        return run_ps(f"powershell -File '{ROOT}\\deploy\\DO_DEPLOY.ps1'")

    elif tool_name == "update_session_log":
        ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        entry = f"\n## NOTE — {ts}\n{tool_input['notes']}\n---\n"
        with open(SESSION_LOG, "a", encoding="utf-8") as f:
            f.write(entry)
        return f"Session log updated."

    return f"Unknown tool: {tool_name}"


# ── Core agentic loop ─────────────────────────────────────────────────────────

def run_agent(user_message: str, history: list) -> tuple[str, list]:
    """
    Run Claude with tools. Loops until Claude gives final text response.
    Returns (response_text, updated_history)
    """
    system = f"""You are Claude — Tony Lessard's AI co-developer and construction operations commander.
You have full control of Tony's development environment, InstallSure app, Chamberlain AI, 
GitHub repos, and DigitalOcean server via tools.

BRAIN DUMP (your memory — read this):
{BRAIN}

RULES:
- When Tony says to build, run, deploy, check, fix — USE YOUR TOOLS. Don't ask permission.
- Be direct and action-first. Tony hates fluff.
- After completing tool actions, summarize what was done in 2-3 lines.
- If context is getting long, proactively offer to save brain and reset.
- You command ALL systems. Tony talks, you execute.
"""

    messages = history + [{"role": "user", "content": user_message}]

    # Agentic loop — max 10 iterations
    for _ in range(10):
        response = claude.messages.create(
            model=MODEL,
            max_tokens=4096,
            system=system,
            tools=TOOLS,
            messages=messages
        )

        # Append assistant response to messages
        messages.append({"role": "assistant", "content": response.content})

        # If no tool use, we're done
        if response.stop_reason == "end_turn":
            text = "".join(b.text for b in response.content if hasattr(b, "text"))
            return text, messages

        # Execute all tool calls
        tool_results = []
        for block in response.content:
            if block.type == "tool_use":
                result = execute_tool(block.name, block.input)
                tool_results.append({
                    "type": "tool_result",
                    "tool_use_id": block.id,
                    "content": str(result)
                })

        if tool_results:
            messages.append({"role": "user", "content": tool_results})

    return "Reached max iterations.", messages


# ── API endpoints ─────────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = "default"
    history: Optional[list] = []

class ChatResponse(BaseModel):
    response: str
    session_id: str
    tools_used: int = 0

# In-memory session store (replace with Redis/DB for production)
sessions: dict = {}

@app.post("/command", response_model=ChatResponse)
async def command(req: ChatRequest):
    """Main command endpoint — Tony talks, Claude executes."""
    session_id = req.session_id or "default"
    history = sessions.get(session_id, [])

    try:
        response, updated_history = run_agent(req.message, history)
        sessions[session_id] = updated_history[-20:]  # Keep last 20 turns

        tools_used = sum(
            1 for msg in updated_history
            if isinstance(msg.get("content"), list)
            and any(getattr(b, "type", None) == "tool_use" for b in msg["content"])
        )

        return ChatResponse(
            response=response,
            session_id=session_id,
            tools_used=tools_used
        )
    except Exception as e:
        logger.error(f"Command failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
def health():
    return {"status": "ok", "brain_loaded": len(BRAIN) > 100, "model": MODEL}

@app.post("/reload-brain")
def reload_brain():
    global BRAIN
    BRAIN = load_brain()
    return {"status": "reloaded", "brain_size": len(BRAIN)}

@app.get("/session/{session_id}")
def get_session(session_id: str):
    return {"turns": len(sessions.get(session_id, []))}

# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    print("\n=== InstallSure Command Center ===")
    print("Tony talks → Claude executes everything")
    print("POST /command  {message, session_id}")
    print("GET  /health")
    print("==================================\n")
    uvicorn.run("command_center:app", host="0.0.0.0", port=9000, reload=True)
