"""
site_vision.py — AI Safety Camera Engine
Fixed site cameras feed into this service → detects PPE violations,
exclusion zone breaches, falls, unsafe conditions → logs to MasterBuilder Safety module

Supports: IP cameras (RTSP), USB cameras, uploaded video frames
Claude Vision analyzes frames at configurable intervals.
"""

from fastapi import FastAPI, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
import anthropic, httpx, base64, asyncio, os
from datetime import datetime

app = FastAPI(title="MasterBuilder Site Vision", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

ANTHROPIC_KEY = os.getenv("ANTHROPIC_API_KEY", "")
MB_API = os.getenv("MB_API_BASE", "http://localhost:8000/api")
client = anthropic.Anthropic(api_key=ANTHROPIC_KEY)

PPE_SYSTEM_PROMPT = """You are a construction site safety AI analyzing camera footage.
Inspect the image and return a JSON object with this exact structure:
{
  "violations": ["list of specific safety violations you see"],
  "ppe_missing": ["hard hat", "safety vest", etc - list any missing PPE],
  "exclusion_zone_breach": false,
  "fall_risk": false,
  "overall_risk": "low|medium|high|critical",
  "summary": "One sentence description of what you see and any concerns"
}
Be specific. If image is unclear or no workers visible, return overall_risk: "low"."""


@app.post("/vision/analyze-frame")
async def analyze_frame(
    image: UploadFile = File(...),
    project_id: int = Form(...),
    camera_id: str = Form("CAM-01"),
    background_tasks: BackgroundTasks = None,
):
    """
    Analyze a single camera frame for safety violations.
    Call this every 30-60 seconds from each site camera.
    """
    img_bytes = await image.read()
    img_b64 = base64.standard_b64encode(img_bytes).decode()

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=300,
        system=PPE_SYSTEM_PROMPT,
        messages=[{
            "role": "user",
            "content": [
                {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": img_b64}},
                {"type": "text", "text": "Analyze this construction site camera frame for safety violations."}
            ]
        }]
    )

    import json, re
    raw = response.content[0].text
    # Extract JSON from response
    try:
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        result = json.loads(json_match.group()) if json_match else {"overall_risk": "low", "violations": [], "summary": raw}
    except Exception:
        result = {"overall_risk": "low", "violations": [], "summary": raw}

    # Auto-log high/critical violations to MasterBuilder
    if result.get("overall_risk") in ("high", "critical") or result.get("violations"):
        if background_tasks:
            background_tasks.add_task(_log_violation, project_id, camera_id, result)

    return {
        "camera_id": camera_id,
        "project_id": project_id,
        "timestamp": datetime.now().isoformat(),
        "analysis": result,
        "alert_sent": result.get("overall_risk") in ("high", "critical")
    }


@app.post("/vision/analyze-url")
async def analyze_camera_url(
    camera_url: str = Form(...),
    project_id: int = Form(...),
    camera_id: str = Form("CAM-01"),
):
    """
    Fetch a frame from an IP camera URL and analyze it.
    Works with any camera that serves JPEG snapshots.
    Most IP cameras: http://CAMERA_IP/snapshot.jpg
    """
    try:
        async with httpx.AsyncClient(timeout=10) as hc:
            img_res = await hc.get(camera_url)
        img_b64 = base64.standard_b64encode(img_res.content).decode()

        response = client.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=300,
            system=PPE_SYSTEM_PROMPT,
            messages=[{
                "role": "user",
                "content": [
                    {"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": img_b64}},
                    {"type": "text", "text": "Analyze this construction site camera frame for safety violations."}
                ]
            }]
        )
        import json, re
        raw = response.content[0].text
        json_match = re.search(r'\{.*\}', raw, re.DOTALL)
        result = json.loads(json_match.group()) if json_match else {"overall_risk": "low", "violations": [], "summary": raw}
        if result.get("overall_risk") in ("high", "critical"):
            await _log_violation(project_id, camera_id, result)
        return {"camera_id": camera_id, "analysis": result, "timestamp": datetime.now().isoformat()}
    except Exception as e:
        return {"error": str(e), "camera_id": camera_id}


async def _log_violation(project_id: int, camera_id: str, result: dict):
    violations = result.get("violations", [])
    ppe_missing = result.get("ppe_missing", [])
    summary = result.get("summary", "Safety violation detected")
    title = f"🎥 Camera Alert [{camera_id}]: {', '.join(violations[:2]) if violations else summary[:60]}"
    desc_parts = []
    if violations: desc_parts.append(f"Violations: {', '.join(violations)}")
    if ppe_missing: desc_parts.append(f"Missing PPE: {', '.join(ppe_missing)}")
    desc_parts.append(summary)
    try:
        async with httpx.AsyncClient(timeout=8) as hc:
            await hc.post(f"{MB_API}/safety", json={
                "project_id": project_id,
                "title": title,
                "description": "\n".join(desc_parts),
                "severity": result.get("overall_risk", "high"),
                "incident_type": "camera_detection",
                "reported_by": f"AI Vision System ({camera_id})",
                "date": datetime.now().date().isoformat()
            })
    except Exception as e:
        print(f"Failed to log violation: {e}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8901, reload=True)
