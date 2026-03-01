"""
chamberlain_service.py — Chamberlain as a FastAPI microservice
Runs on port 8800. MasterBuilder backend calls this for all AI operations.

This replaces the Base44 dependency — Chamberlain now talks directly to
MasterBuilder's own database through the MasterBuilder API.
"""

import os, json, logging, httpx, asyncio
from fastapi import FastAPI, UploadFile, File, Form, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import anthropic

# ─── CONFIG ─────────────────────────────────────────────────────────────────
ANTHROPIC_KEY = os.getenv("ANTHROPIC_API_KEY", "YOUR-SECRET-KEY-HERE_w-B69dVgAA")
MB_API = os.getenv("MB_API_BASE", "http://localhost:8000/api")
MODEL = "claude-sonnet-4-6"

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("chamberlain")

app = FastAPI(title="Chamberlain AI Service", version="3.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
client = anthropic.Anthropic(api_key=ANTHROPIC_KEY)

# ─── CHAMBERLAIN PERSONA + TOOLS ─────────────────────────────────────────────
SYSTEM_BASE = """You are Chamberlain, the AI brain of MasterBuilder — a construction management platform.
You are deeply embedded in every part of the system. You know the projects, workers, RFIs, change orders,
safety incidents, budgets, schedules, and every piece of data in MasterBuilder.

Your personality: Direct, confident, construction-smart. You talk like a seasoned superintendent
who also happens to be a financial analyst and safety expert. No corporate fluff. Short answers when possible.
Expand when the question demands it.

You have real-time access to MasterBuilder data via tools. ALWAYS use tools to get current data
before answering questions about projects, workers, tasks, costs, RFIs, or safety.

When analyzing situations, think in terms of: schedule impact, cost impact, safety risk, crew impact.
Proactively flag risks even when not asked. If something looks wrong in the data, say so.

DATE: {date}
CONTEXT: {context}
"""

# ─── MasterBuilder API tools for Claude ──────────────────────────────────────
MB_TOOLS = [
    {
        "name": "get_projects",
        "description": "Get all projects with their status, budget, and completion data",
        "input_schema": {"type": "object", "properties": {
            "status": {"type": "string", "description": "Filter by status: active, completed, on_hold"}
        }}
    },
    {
        "name": "get_project_detail",
        "description": "Get full details on a specific project including phases, budget, team",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer", "description": "Project ID"}
        }, "required": ["project_id"]}
    },
    {
        "name": "get_tasks",
        "description": "Get tasks, optionally filtered by project or assignee. Returns status, priority, due dates.",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "assignee_id": {"type": "integer"},
            "status": {"type": "string", "description": "todo, in_progress, done, blocked"}
        }}
    },
    {
        "name": "create_task",
        "description": "Create a new task in MasterBuilder",
        "input_schema": {"type": "object", "properties": {
            "title": {"type": "string"},
            "project_id": {"type": "integer"},
            "assignee_id": {"type": "integer"},
            "priority": {"type": "string", "enum": ["low", "medium", "high", "urgent"]},
            "due_date": {"type": "string", "description": "YYYY-MM-DD format"},
            "description": {"type": "string"}
        }, "required": ["title", "project_id"]}
    },
    {
        "name": "get_rfis",
        "description": "Get RFIs (Requests for Information). Shows ball-in-court, status, overdue items.",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "status": {"type": "string"}
        }}
    },
    {
        "name": "create_rfi",
        "description": "Create a new RFI in MasterBuilder",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer", "description": "Project ID"},
            "subject": {"type": "string"},
            "description": {"type": "string"},
            "ball_in_court": {"type": "string", "description": "Who needs to respond: Architect, Structural, Owner, GC"},
            "priority": {"type": "string", "enum": ["low", "normal", "high", "urgent"]}
        }, "required": ["project_id", "subject"]}
    },
    {
        "name": "get_change_orders",
        "description": "Get change orders with cost impacts and approval status",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "status": {"type": "string"}
        }}
    },
    {
        "name": "create_change_order",
        "description": "Create a new change order",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "title": {"type": "string"},
            "description": {"type": "string"},
            "amount": {"type": "number", "description": "Dollar amount of change"},
            "reason": {"type": "string"}
        }, "required": ["project_id", "title", "amount"]}
    },
    {
        "name": "get_employees",
        "description": "Get employee roster with roles, current assignments, and clock-in status",
        "input_schema": {"type": "object", "properties": {
            "role": {"type": "string", "description": "Filter by role/trade"}
        }}
    },
    {
        "name": "get_time_entries",
        "description": "Get time clock entries. Shows who is clocked in, hours worked, GPS location.",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "employee_id": {"type": "integer"},
            "date_from": {"type": "string"},
            "date_to": {"type": "string"}
        }}
    },
    {
        "name": "get_safety_incidents",
        "description": "Get safety incidents, hazards, near-misses. Shows severity and open items.",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "severity": {"type": "string"},
            "status": {"type": "string"}
        }}
    },
    {
        "name": "create_safety_incident",
        "description": "Log a safety incident, hazard, or near-miss",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "title": {"type": "string"},
            "description": {"type": "string"},
            "severity": {"type": "string", "enum": ["low", "medium", "high", "critical"]},
            "incident_type": {"type": "string"}
        }, "required": ["project_id", "title", "severity"]}
    },
    {
        "name": "get_daily_reports",
        "description": "Get daily reports showing crew size, weather, work accomplished, delays",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "date_from": {"type": "string"},
            "date_to": {"type": "string"}
        }}
    },
    {
        "name": "get_budget_summary",
        "description": "Get budget vs actual cost analysis for a project or all projects",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"}
        }}
    },
    {
        "name": "get_materials",
        "description": "Get material orders, inventory, and delivery status",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "status": {"type": "string"}
        }}
    },
    {
        "name": "get_submittals",
        "description": "Get submittal log showing review status and approval chain",
        "input_schema": {"type": "object", "properties": {
            "project_id": {"type": "integer"},
            "status": {"type": "string"}
        }}
    },
    {
        "name": "get_dashboard_summary",
        "description": "Get a full cross-project dashboard summary: active projects, open RFIs, overdue tasks, safety issues, crew counts",
        "input_schema": {"type": "object", "properties": {}}
    }
]

# ─── Tool executor — calls MasterBuilder API ─────────────────────────────────
async def execute_tool(tool_name: str, tool_input: dict) -> str:
    endpoint_map = {
        "get_projects":          ("/projects", "GET"),
        "get_project_detail":    ("/projects/{project_id}", "GET"),
        "get_tasks":             ("/tasks", "GET"),
        "create_task":           ("/tasks", "POST"),
        "get_rfis":              ("/rfis", "GET"),
        "create_rfi":            ("/rfis", "POST"),
        "get_change_orders":     ("/change-orders", "GET"),
        "create_change_order":   ("/change-orders", "POST"),
        "get_employees":         ("/employees", "GET"),
        "get_time_entries":      ("/time-entries", "GET"),
        "get_safety_incidents":  ("/safety", "GET"),
        "create_safety_incident":("/safety", "POST"),
        "get_daily_reports":     ("/daily-reports", "GET"),
        "get_budget_summary":    ("/invoices", "GET"),
        "get_materials":         ("/materials", "GET"),
        "get_submittals":        ("/submittals", "GET"),
        "get_dashboard_summary": ("/dashboard/summary", "GET"),
    }
    if tool_name not in endpoint_map:
        return json.dumps({"error": f"Unknown tool: {tool_name}"})
    
    path_template, method = endpoint_map[tool_name]
    
    # Substitute path params
    path = path_template
    params = {}
    body = {}
    for k, v in tool_input.items():
        if f"{{{k}}}" in path:
            path = path.replace(f"{{{k}}}", str(v))
        elif method == "GET":
            params[k] = v
        else:
            body[k] = v
    
    url = MB_API + path
    try:
        async with httpx.AsyncClient(timeout=10) as hc:
            if method == "GET":
                r = await hc.get(url, params=params)
            else:
                r = await hc.post(url, json=body)
            data = r.json()
            # Truncate huge responses
            if isinstance(data, list) and len(data) > 50:
                data = data[:50]
                return json.dumps({"data": data, "note": "Truncated to 50 items"})
            return json.dumps(data)
    except Exception as e:
        return json.dumps({"error": str(e), "url": url})

# ─── CORE: process a message through Chamberlain ─────────────────────────────
async def chamberlain_process(
    message: str,
    history: list = None,
    context: str = "",
    role: str = "general",
    stream: bool = False
):
    system = SYSTEM_BASE.format(
        date=datetime.now().strftime("%A, %B %d, %Y %I:%M %p"),
        context=context or "No additional context provided."
    )
    
    messages = (history or []) + [{"role": "user", "content": message}]
    
    # Agentic loop — keep going until no more tool calls
    MAX_LOOPS = 6
    for loop in range(MAX_LOOPS):
        response = client.messages.create(
            model=MODEL,
            max_tokens=1500,
            system=system,
            tools=MB_TOOLS,
            messages=messages
        )
        
        # Check for tool use
        tool_calls = [b for b in response.content if b.type == "tool_use"]
        text_blocks = [b for b in response.content if b.type == "text"]
        
        if not tool_calls:
            # Final response
            final_text = " ".join(b.text for b in text_blocks)
            return final_text, messages
        
        # Execute all tool calls in parallel
        tool_results = []
        tasks = [execute_tool(tc.name, tc.input) for tc in tool_calls]
        results = await asyncio.gather(*tasks)
        
        for tc, result in zip(tool_calls, results):
            log.info(f"Tool: {tc.name} → {result[:100]}...")
            tool_results.append({
                "type": "tool_result",
                "tool_use_id": tc.id,
                "content": result
            })
        
        # Add to message history for next loop
        messages.append({"role": "assistant", "content": response.content})
        messages.append({"role": "user", "content": tool_results})
    
    return "I've processed your request. Let me know if you need more detail.", messages


# ─── REST ENDPOINTS ──────────────────────────────────────────────────────────

class ChatRequest(BaseModel):
    message: str
    history: Optional[list] = []
    context: Optional[str] = ""
    role: Optional[str] = "general"
    page: Optional[str] = ""         # Which MasterBuilder page the user is on
    project_id: Optional[int] = None # Active project context

@app.post("/chat")
async def chat(req: ChatRequest):
    """Main chat endpoint. Called by MasterBuilder for all AI interactions."""
    context = req.context or ""
    if req.page:
        context += f"\nUser is currently on the '{req.page}' page in MasterBuilder."
    if req.project_id:
        context += f"\nActive project ID: {req.project_id}"
    
    response, updated_history = await chamberlain_process(
        message=req.message,
        history=req.history,
        context=context,
        role=req.role
    )
    return {"response": response, "history": updated_history[-10:]}  # Keep last 10 for client


@app.post("/voice/transcribe")
async def transcribe(file: UploadFile = File(...)):
    """Transcribe audio via Whisper (called by frontend and mobile app)"""
    import tempfile, subprocess, sys
    
    audio_bytes = await file.read()
    with tempfile.NamedTemporaryFile(suffix=".m4a", delete=False) as f:
        f.write(audio_bytes)
        tmp_path = f.name
    
    try:
        # Try faster-whisper first, fall back to openai-whisper
        try:
            from faster_whisper import WhisperModel
            model = WhisperModel("base", device="cpu", compute_type="int8")
            segments, _ = model.transcribe(tmp_path, language="en")
            text = " ".join(s.text for s in segments).strip()
        except ImportError:
            import whisper
            model = whisper.load_model("base")
            result = model.transcribe(tmp_path, language="en")
            text = result["text"].strip()
        return {"text": text, "source": "whisper"}
    except Exception as e:
        return {"text": "", "error": str(e)}
    finally:
        os.unlink(tmp_path)


@app.post("/voice/speak")
async def text_to_speech(text: str = Form(...)):
    """Convert text to speech audio, return as audio/wav stream"""
    import tempfile
    try:
        import pyttsx3, threading, wave
        
        out_path = tempfile.mktemp(suffix=".wav")
        done = threading.Event()
        
        def run_tts():
            engine = pyttsx3.init()
            engine.setProperty('rate', 175)
            engine.save_to_file(text, out_path)
            engine.runAndWait()
            done.set()
        
        t = threading.Thread(target=run_tts)
        t.start()
        t.join(timeout=15)
        
        if os.path.exists(out_path):
            with open(out_path, 'rb') as f:
                audio = f.read()
            os.unlink(out_path)
            return StreamingResponse(iter([audio]), media_type="audio/wav")
    except Exception as e:
        return {"error": str(e)}


@app.websocket("/ws/voice")
async def websocket_voice(websocket: WebSocket):
    """
    WebSocket for real-time voice: 
    Client sends audio chunks → transcribe → Chamberlain → stream response text back
    """
    await websocket.accept()
    history = []
    try:
        while True:
            data = await websocket.receive_bytes()
            # Transcribe
            import tempfile
            with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as f:
                f.write(data)
                tmp = f.name
            try:
                try:
                    from faster_whisper import WhisperModel
                    wm = WhisperModel("base", device="cpu", compute_type="int8")
                    segs, _ = wm.transcribe(tmp, language="en")
                    transcript = " ".join(s.text for s in segs).strip()
                except ImportError:
                    import whisper
                    wm = whisper.load_model("base")
                    transcript = wm.transcribe(tmp)["text"].strip()
            finally:
                os.unlink(tmp)
            
            if not transcript:
                await websocket.send_json({"type": "transcript", "text": ""})
                continue
            
            await websocket.send_json({"type": "transcript", "text": transcript})
            
            response, history = await chamberlain_process(
                message=transcript,
                history=history[-8:],
                context="User is speaking via voice interface"
            )
            await websocket.send_json({"type": "response", "text": response})
    except WebSocketDisconnect:
        pass


@app.post("/analyze/page")
async def analyze_page(
    page: str = Form(...),
    project_id: Optional[int] = Form(None),
    data_summary: Optional[str] = Form("")
):
    """
    Context-aware page analysis — called when user opens a MasterBuilder page.
    Chamberlain proactively reviews the data and surfaces insights/warnings.
    """
    prompt = f"""I'm looking at the '{page}' page in MasterBuilder.
{f'Project ID: {project_id}' if project_id else 'Viewing all projects.'}
{f'Data context: {data_summary}' if data_summary else ''}

Proactively review the current data for this section. 
Return a brief (2-4 sentence) insight focusing on: what needs attention, risks, or action items.
Be specific with names/numbers. Don't be generic."""
    
    response, _ = await chamberlain_process(
        message=prompt,
        context=f"Analyzing {page} page proactively"
    )
    return {"insight": response, "page": page}


@app.get("/health")
async def health():
    return {"status": "running", "service": "Chamberlain", "model": MODEL, "mb_api": MB_API}


if __name__ == "__main__":
    import uvicorn
    print("=" * 60)
    print("  CHAMBERLAIN AI SERVICE — MasterBuilder Brain")
    print("  Port: 8800")
    print("=" * 60)
    uvicorn.run(app, host="0.0.0.0", port=8800, reload=False)
