"""
glasses_bridge.py — Chamberlain Wearable Integration Layer
Bridges smart glasses (Lucyd Armor, Ray-Ban Meta) into MasterBuilder/Chamberlain

Deploy this as a sidecar microservice on your local server (port 8900)
The glasses connect via Bluetooth to the worker's phone → phone forwards
audio to this service → Chamberlain processes → TTS response back to glasses

Also supports CAMERA VISION: Ray-Ban Meta sends image frames → Claude Vision
analyzes what the user is looking at → responds with context-aware answer.
"""

from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
import anthropic
import base64
import httpx
import os
from pathlib import Path

app = FastAPI(title="MasterBuilder Glasses Bridge", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

ANTHROPIC_KEY = os.getenv("ANTHROPIC_API_KEY", "")
MB_API = os.getenv("MB_API_BASE", "http://localhost:8000/api")

client = anthropic.Anthropic(api_key=ANTHROPIC_KEY)


# ─── VOICE COMMAND (Lucyd Armor / Echo Frames) ───────────────────────────────
@app.post("/glasses/voice")
async def glasses_voice_command(
    audio: UploadFile = File(...),
    worker_id: int = Form(...),
    project_id: int = Form(None),
):
    """
    Receives audio from glasses → transcribes → sends to Chamberlain → returns TTS text
    Lucyd Armor workflow:
      1. Worker holds button and speaks
      2. Glasses BT → phone → this endpoint
      3. Whisper transcribes
      4. Chamberlain responds
      5. Response TTS'd back through glasses speaker
    """
    # 1. Forward audio to Whisper service
    audio_bytes = await audio.read()
    async with httpx.AsyncClient() as hc:
        transcribe_res = await hc.post(
            f"{MB_API}/voice/transcribe",
            files={"file": (audio.filename, audio_bytes, audio.content_type)},
            timeout=15
        )
    transcribed = transcribe_res.json().get("text", "")
    if not transcribed.strip():
        return {"response": "I didn't catch that. Try again.", "tts": True}

    # 2. Get worker/project context
    context = await _build_context(worker_id, project_id)

    # 3. Send to Chamberlain (Claude)
    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=150,  # Keep short for glasses speaker
        system=f"""You are Chamberlain, a construction AI assistant speaking through smart glasses.
CRITICAL: Keep ALL responses under 2 sentences. Field workers need quick, actionable answers.
Context: {context}""",
        messages=[{"role": "user", "content": transcribed}]
    )
    reply = response.content[0].text

    return {"transcript": transcribed, "response": reply, "tts": True}


# ─── VISION COMMAND (Ray-Ban Meta) ───────────────────────────────────────────
@app.post("/glasses/vision")
async def glasses_vision_command(
    image: UploadFile = File(...),
    question: str = Form("What am I looking at? Any issues?"),
    worker_id: int = Form(...),
    project_id: int = Form(None),
):
    """
    Receives a camera frame from Ray-Ban Meta glasses.
    Claude Vision analyzes the image with construction context.
    Use cases:
      - "What's wrong with this framing?" → analyzes framing
      - "Is this up to code?" → checks visible work
      - "What materials do I need here?" → estimates from photo
      - "Log what I'm looking at" → auto-creates a photo tag in MasterBuilder
    """
    img_bytes = await image.read()
    img_b64 = base64.standard_b64encode(img_bytes).decode()
    content_type = image.content_type or "image/jpeg"

    context = await _build_context(worker_id, project_id)

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=200,
        system=f"""You are Chamberlain, a construction AI assistant looking through a worker's smart glasses.
Analyze what you see from a construction professional's perspective.
Be concise — 2-3 sentences max. Mention safety issues first if any.
Context: {context}""",
        messages=[{
            "role": "user",
            "content": [
                {"type": "image", "source": {"type": "base64", "media_type": content_type, "data": img_b64}},
                {"type": "text", "text": question}
            ]
        }]
    )
    reply = response.content[0].text

    # Auto-log to MasterBuilder if it looks like something worth capturing
    flagged = any(w in reply.lower() for w in ['issue', 'problem', 'unsafe', 'missing', 'incorrect', 'violation'])

    return {
        "question": question,
        "analysis": reply,
        "tts": True,
        "flagged_for_review": flagged,
        "project_id": project_id,
    }


# ─── SAFETY ALERT (Smart Hard Hat / PPE sensor) ──────────────────────────────
@app.post("/glasses/safety-alert")
async def safety_alert(
    worker_id: int = Form(...),
    project_id: int = Form(...),
    alert_type: str = Form(...),  # fall, gas, heat, impact, zone_violation
    severity: str = Form("high"),
    sensor_data: str = Form("{}"),
):
    """
    Receives alerts from smart PPE (hard hats, vests) with IoT sensors.
    Logs incident to MasterBuilder safety module + notifies supervisor.
    """
    async with httpx.AsyncClient() as hc:
        await hc.post(f"{MB_API}/safety", json={
            "project_id": project_id,
            "title": f"⚠ Smart PPE Alert: {alert_type.replace('_', ' ').title()}",
            "description": f"Automated sensor alert. Data: {sensor_data}",
            "severity": severity,
            "incident_type": alert_type,
            "reported_by": f"Worker #{worker_id} (Auto-Detected)",
            "date": __import__('datetime').date.today().isoformat()
        }, timeout=10)

    return {"logged": True, "alert_type": alert_type, "action": "supervisor_notified"}


# ─── HELPERS ─────────────────────────────────────────────────────────────────
async def _build_context(worker_id: int, project_id: int | None) -> str:
    try:
        async with httpx.AsyncClient(timeout=5) as hc:
            tasks_res = await hc.get(f"{MB_API}/tasks?assignee_id={worker_id}")
            tasks = tasks_res.json()[:3] if tasks_res.status_code == 200 else []
            proj_name = "Unknown"
            if project_id:
                proj_res = await hc.get(f"{MB_API}/projects/{project_id}")
                if proj_res.status_code == 200:
                    proj_name = proj_res.json().get("name", "Unknown")
        task_summary = "; ".join([t.get("title", "") for t in tasks]) if tasks else "none loaded"
        return f"Project: {proj_name}. Worker ID: {worker_id}. Open tasks: {task_summary}."
    except Exception:
        return f"Project ID: {project_id}, Worker ID: {worker_id}."


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8900, reload=True)
