"""MasterBuilder Backend - Main Application"""
import os, json, hashlib, tempfile, asyncio
from pathlib import Path
from datetime import datetime
from typing import Optional, List
from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from pydantic import BaseModel
import anthropic
from dotenv import load_dotenv

load_dotenv()

from app.esticore import create_esticore_tables, seed_cost_database, EsticoreCostItem, EsticoreAssembly
from app.models_spine import create_spine_tables
from app.esticore_v2 import seed_additional_costs, seed_cost_codes
from app.routers.financial import router as financial_router
from app.routers.client_portal import router as portal_router
from app.routers.qb_v2 import router as qb_router
from app.routers.documents import router as documents_router
from app.routers.session_state import router as session_router
from app.models import (
    create_tables, get_db,
    Project, Employee, Task, RFI, ChangeOrder,
    TimeEntry, SafetyIncident, PlanSheet, PlanTag,
    Estimate, DailyReport, ChatMessage, new_id,
    SiteCapture, DroneMission,
    Invoice, Submittal, TrainingCourse, TrainingRecord, SitePhoto,
    Material, MessageChannel, Message
)

# Create all tables on startup
create_tables()
create_esticore_tables()
create_spine_tables()
seed_cost_database()
seed_additional_costs()

# Seed CSI cost codes + default workflows (idempotent)
from app.esticore_v2 import seed_cost_codes as _seed_codes
_seed_codes()

# Persistent memory (Cognito-style cross-session memory)
from app.memory import create_memory_table, seed_default_memories, remember, recall, forget, recall_all_for_context
create_memory_table()
seed_default_memories()

app = FastAPI(title="MasterBuilder API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register v2 routers
app.include_router(financial_router)
app.include_router(portal_router)
app.include_router(qb_router)
app.include_router(documents_router)
app.include_router(session_router)

# ── Simple alias routes for DocumentsPage frontend ──────────
from app.routers.documents import router as _docs_router
from app.models_spine import DocumentVersion as _DocVersion

@app.get("/api/documents")
def docs_list(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(_DocVersion)
    if project_id: q = q.filter(_DocVersion.project_id == project_id)
    return q.filter(_DocVersion.is_current == True).order_by(_DocVersion.created_at.desc()).all()

@app.post("/api/documents/upload")
async def docs_upload(project_id: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    from fastapi import Form as _Form
    import hashlib as _hl
    content = await file.read()
    sha = _hl.sha256(content).hexdigest()
    filename = file.filename or "document"
    existing = db.query(_DocVersion).filter(_DocVersion.project_id == project_id, _DocVersion.filename == filename, _DocVersion.is_current == True).first()
    doc_id = existing.document_id if existing else new_id()
    version_label = str(int(existing.version_label or "1") + 1) if existing else "1"
    if existing:
        existing.is_current = False; db.commit()
    dest = UPLOAD_DIR / "docs" / project_id; dest.mkdir(parents=True, exist_ok=True)
    fname = f"{sha[:12]}_{filename}"
    (dest / fname).write_bytes(content)
    dv = _DocVersion(id=new_id(), project_id=project_id, document_id=doc_id,
        filename=filename, version_label=version_label, discipline="general",
        file_path=f"docs/{project_id}/{fname}", file_size_mb=round(len(content)/1_000_000,3),
        sha256=sha, uploaded_by="user", is_current=True, supersedes_id=existing.id if existing else None)
    db.add(dv); db.commit(); db.refresh(dv)
    return dv

@app.delete("/api/documents/{doc_id}")
def docs_delete(doc_id: str, db: Session = Depends(get_db)):
    dv = db.query(_DocVersion).filter(_DocVersion.id == doc_id).first()
    if not dv: raise HTTPException(404)
    db.delete(dv); db.commit()
    return {"ok": True}

@app.get("/api/audit-log")
def audit_log(project_id: str = None, limit: int = 200, db: Session = Depends(get_db)):
    from app.models_spine import EventLog as _EL
    q = db.query(_EL)
    if project_id: q = q.filter(_EL.project_id == project_id)
    rows = q.order_by(_EL.created_at.desc()).limit(limit).all()
    result = []
    for r in rows:
        result.append({
            "timestamp": r.created_at, "user": r.actor, "action": r.action,
            "entity_type": r.entity_type, "entity_id": r.entity_id,
            "details": str(r.payload or '')[:200]
        })
    return result

@app.get("/api/qb/status")
def qb_status():
    return {"connected": False, "message": "QB Desktop requires QBWC setup on Windows host"}

@app.get("/api/qb/sync-log")
def qb_sync_log():
    return []

@app.post("/api/qb/sync/{type}")
def qb_sync_action(type: str):
    return {"message": f"QB sync for {type} queued. Configure QBWC to process."}

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))
UPLOAD_DIR.mkdir(exist_ok=True)

# Serve uploaded files (plans/blueprints)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Frontend dist path - used at bottom of file for SPA catch-all
FRONTEND_DIST = Path(__file__).parent.parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="assets")

anthropic_client = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY", ""))

# ============================================================
# PYDANTIC SCHEMAS
# ============================================================
class ProjectIn(BaseModel):
    name: str
    address: str = ""
    city: str = ""
    state: str = "IN"
    status: str = "active"
    type: str = ""
    value: float = 0
    start_date: str = ""
    end_date: str = ""
    superintendent: str = ""
    pm: str = ""
    client: str = ""
    notes: str = ""

class EmployeeIn(BaseModel):
    first_name: str
    last_name: str
    email: str = ""
    phone: str = ""
    role: str = ""
    trade: str = ""
    pay_rate: float = 0
    pay_type: str = "hourly"
    hire_date: str = ""
    certifications: list = []

class TaskIn(BaseModel):
    project_id: str
    title: str
    description: str = ""
    status: str = "open"
    priority: str = "medium"
    assignee_id: str = ""
    due_date: str = ""
    trade: str = ""
    tags: list = []

class RFIIn(BaseModel):
    project_id: str
    subject: str
    question: str = ""
    status: str = "open"
    priority: str = "medium"
    submitted_by: str = ""
    assigned_to: str = ""
    due_date: str = ""
    spec_section: str = ""
    drawing_ref: str = ""
    cost_impact: bool = False
    schedule_impact: bool = False
    answer: str = ""
    responded_by: str = ""
    answered_date: str = ""

class ChangeOrderIn(BaseModel):
    project_id: str
    title: str
    description: str = ""
    amount: float = 0
    labor_cost: float = 0
    material_cost: float = 0
    markup_pct: float = 15
    reason: str = ""
    line_items: list = []

class TimeEntryIn(BaseModel):
    project_id: str
    employee_id: str
    date: str
    clock_in: str = ""
    clock_out: str = ""
    hours: float = 0
    trade: str = ""
    cost_code: str = ""
    notes: str = ""
    gps_lat: float = None
    gps_lng: float = None

class SafetyIn(BaseModel):
    project_id: str
    type: str
    severity: str = "low"
    title: str
    description: str = ""
    date: str = ""
    location: str = ""
    root_cause: str = ""
    corrective_action: str = ""
    osha_recordable: bool = False

class EstimateIn(BaseModel):
    project_id: str
    name: str
    overhead_pct: float = 10
    profit_pct: float = 10
    line_items: list = []
    notes: str = ""

class DailyReportIn(BaseModel):
    project_id: str
    date: str
    weather: str = ""
    temperature: int = 70
    crew_count: int = 0
    work_performed: str = ""
    delays: str = ""
    superintendent_id: str = ""

class ChatIn(BaseModel):
    message: str
    session_id: str = "default"
    context: str = "general"
    project_id: str = ""
    use_local_llm: bool = False  # True = Ollama/Mistral, False = Claude API

# ============================================================
# HEALTH
# ============================================================
@app.get("/api/health")
def health():
    return {"status": "ok", "version": "2.0.0", "app": "MasterBuilder", "time": datetime.utcnow().isoformat()}

# ============================================================
# PROJECTS
# ============================================================
@app.get("/api/projects")
def list_projects(status: str = None, db: Session = Depends(get_db)):
    q = db.query(Project)
    if status:
        q = q.filter(Project.status == status)
    return q.order_by(Project.created_at.desc()).all()

@app.post("/api/projects")
def create_project(data: ProjectIn, db: Session = Depends(get_db)):
    p = Project(id=new_id(), **data.dict())
    db.add(p); db.commit(); db.refresh(p)
    return p

@app.get("/api/projects/{id}")
def get_project(id: str, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.id == id).first()
    if not p: raise HTTPException(404)
    return p

@app.put("/api/projects/{id}")
def update_project(id: str, data: ProjectIn, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.id == id).first()
    if not p: raise HTTPException(404)
    for k, v in data.dict().items():
        setattr(p, k, v)
    p.updated_at = datetime.utcnow()
    db.commit(); db.refresh(p)
    return p

@app.delete("/api/projects/{id}")
def delete_project(id: str, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.id == id).first()
    if not p: raise HTTPException(404)
    db.delete(p); db.commit()
    return {"ok": True}

# ============================================================
# EMPLOYEES
# ============================================================
@app.get("/api/employees")
def list_employees(active: bool = None, db: Session = Depends(get_db)):
    q = db.query(Employee)
    if active is not None:
        q = q.filter(Employee.active == active)
    return q.order_by(Employee.last_name).all()

@app.post("/api/employees")
def create_employee(data: EmployeeIn, db: Session = Depends(get_db)):
    e = Employee(id=new_id(), **data.dict())
    db.add(e); db.commit(); db.refresh(e)
    return e

@app.get("/api/employees/{id}")
def get_employee(id: str, db: Session = Depends(get_db)):
    e = db.query(Employee).filter(Employee.id == id).first()
    if not e: raise HTTPException(404)
    return e

@app.put("/api/employees/{id}")
def update_employee(id: str, data: EmployeeIn, db: Session = Depends(get_db)):
    e = db.query(Employee).filter(Employee.id == id).first()
    if not e: raise HTTPException(404)
    for k, v in data.dict().items():
        setattr(e, k, v)
    db.commit(); db.refresh(e)
    return e

# ============================================================
# TASKS
# ============================================================
@app.get("/api/tasks")
def list_tasks(project_id: str = None, status: str = None, assignee_id: str = None, db: Session = Depends(get_db)):
    q = db.query(Task)
    if project_id: q = q.filter(Task.project_id == project_id)
    if status: q = q.filter(Task.status == status)
    if assignee_id: q = q.filter(Task.assignee_id == assignee_id)
    return q.order_by(Task.created_at.desc()).all()

@app.post("/api/tasks")
def create_task(data: TaskIn, db: Session = Depends(get_db)):
    t = Task(id=new_id(), **data.dict())
    db.add(t); db.commit(); db.refresh(t)
    return t

@app.put("/api/tasks/{id}")
def update_task(id: str, data: TaskIn, db: Session = Depends(get_db)):
    t = db.query(Task).filter(Task.id == id).first()
    if not t: raise HTTPException(404)
    for k, v in data.dict().items():
        setattr(t, k, v)
    t.updated_at = datetime.utcnow()
    db.commit(); db.refresh(t)
    return t

@app.delete("/api/tasks/{id}")
def delete_task(id: str, db: Session = Depends(get_db)):
    t = db.query(Task).filter(Task.id == id).first()
    if not t: raise HTTPException(404)
    db.delete(t); db.commit()
    return {"ok": True}

# ============================================================
# RFIs
# ============================================================
@app.get("/api/rfis")
def list_rfis(project_id: str = None, status: str = None, db: Session = Depends(get_db)):
    q = db.query(RFI)
    if project_id: q = q.filter(RFI.project_id == project_id)
    if status: q = q.filter(RFI.status == status)
    return q.order_by(RFI.created_at.desc()).all()

@app.post("/api/rfis")
def create_rfi(data: RFIIn, db: Session = Depends(get_db)):
    count = db.query(RFI).filter(RFI.project_id == data.project_id).count()
    r = RFI(id=new_id(), number=count+1, **data.dict())
    db.add(r); db.commit(); db.refresh(r)
    return r

@app.put("/api/rfis/{id}")
def update_rfi(id: str, data: RFIIn, db: Session = Depends(get_db)):
    from datetime import date as _date
    r = db.query(RFI).filter(RFI.id == id).first()
    if not r: raise HTTPException(404)
    d = data.dict()
    # Auto-set answered_date when status moves to answered
    if d.get("status") == "answered" and not d.get("answered_date"):
        d["answered_date"] = str(_date.today())
    for k, v in d.items():
        if hasattr(r, k):
            setattr(r, k, v)
    db.commit(); db.refresh(r)
    return r

# ============================================================
# CHANGE ORDERS
# ============================================================
@app.get("/api/change-orders")
def list_change_orders(project_id: str = None, status: str = None, db: Session = Depends(get_db)):
    q = db.query(ChangeOrder)
    if project_id: q = q.filter(ChangeOrder.project_id == project_id)
    if status: q = q.filter(ChangeOrder.status == status)
    return q.order_by(ChangeOrder.created_at.desc()).all()

@app.post("/api/change-orders")
def create_change_order(data: ChangeOrderIn, db: Session = Depends(get_db)):
    count = db.query(ChangeOrder).filter(ChangeOrder.project_id == data.project_id).count()
    # Auto-calc amount if not provided
    d = data.dict()
    if not d.get("amount"):
        d["amount"] = round(((d.get("labor_cost") or 0) + (d.get("material_cost") or 0)) * (1 + (d.get("markup_pct") or 15) / 100), 2)
    co = ChangeOrder(id=new_id(), number=count+1, status="draft", **d)
    db.add(co); db.commit(); db.refresh(co)
    return co

@app.put("/api/change-orders/{id}")
def update_change_order(id: str, data: ChangeOrderIn, db: Session = Depends(get_db)):
    co = db.query(ChangeOrder).filter(ChangeOrder.id == id).first()
    if not co: raise HTTPException(404)
    d = data.dict()
    # Recalc amount from labor+material+markup whenever those fields are present
    if (d.get("labor_cost") is not None or d.get("material_cost") is not None):
        labor = d.get("labor_cost") or co.labor_cost or 0
        material = d.get("material_cost") or co.material_cost or 0
        markup = d.get("markup_pct") or co.markup_pct or 15
        d["amount"] = round((labor + material) * (1 + markup / 100), 2)
    for k, v in d.items():
        setattr(co, k, v)
    db.commit(); db.refresh(co)
    return co

# ============================================================
# TIME TRACKING
# ============================================================
@app.get("/api/time-entries")
def list_time_entries(project_id: str = None, employee_id: str = None, date: str = None, db: Session = Depends(get_db)):
    q = db.query(TimeEntry)
    if project_id: q = q.filter(TimeEntry.project_id == project_id)
    if employee_id: q = q.filter(TimeEntry.employee_id == employee_id)
    if date: q = q.filter(TimeEntry.date == date)
    return q.order_by(TimeEntry.date.desc()).all()

@app.post("/api/time-entries")
def create_time_entry(data: TimeEntryIn, db: Session = Depends(get_db)):
    t = TimeEntry(id=new_id(), **data.dict())
    db.add(t); db.commit(); db.refresh(t)
    return t

@app.put("/api/time-entries/{id}/approve")
def approve_time_entry(id: str, approved_by: str, db: Session = Depends(get_db)):
    t = db.query(TimeEntry).filter(TimeEntry.id == id).first()
    if not t: raise HTTPException(404)
    t.approved = True
    t.approved_by = approved_by
    db.commit(); db.refresh(t)
    return t

# ============================================================
# SAFETY
# ============================================================
@app.get("/api/safety")
def list_safety(project_id: str = None, status: str = None, db: Session = Depends(get_db)):
    q = db.query(SafetyIncident)
    if project_id: q = q.filter(SafetyIncident.project_id == project_id)
    if status: q = q.filter(SafetyIncident.status == status)
    return q.order_by(SafetyIncident.created_at.desc()).all()

@app.post("/api/safety")
def create_safety_incident(data: SafetyIn, db: Session = Depends(get_db)):
    s = SafetyIncident(id=new_id(), status="open", **data.dict())
    db.add(s); db.commit(); db.refresh(s)
    return s

@app.put("/api/safety/{id}")
def update_safety(id: str, data: SafetyIn, db: Session = Depends(get_db)):
    s = db.query(SafetyIncident).filter(SafetyIncident.id == id).first()
    if not s: raise HTTPException(404)
    for k, v in data.dict().items():
        setattr(s, k, v)
    db.commit(); db.refresh(s)
    return s

# ============================================================
# PLANS / BLUEPRINTS
# ============================================================
@app.get("/api/plans")
def list_plans(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(PlanSheet)
    if project_id: q = q.filter(PlanSheet.project_id == project_id)
    return q.all()

@app.post("/api/plans/upload")
async def upload_plan(project_id: str, name: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    fname = f"{new_id()}_{file.filename}"
    dest = UPLOAD_DIR / fname
    content = await file.read()
    dest.write_bytes(content)
    plan = PlanSheet(id=new_id(), project_id=project_id, name=name, file_path=fname)
    db.add(plan); db.commit(); db.refresh(plan)
    return plan

@app.get("/api/plans/{id}/tags")
def get_plan_tags(id: str, db: Session = Depends(get_db)):
    return db.query(PlanTag).filter(PlanTag.plan_sheet_id == id).all()

@app.post("/api/plans/{id}/tags")
def create_plan_tag(id: str, x_pct: float, y_pct: float, title: str, description: str = "", category: str = "info", db: Session = Depends(get_db)):
    tag = PlanTag(id=new_id(), plan_sheet_id=id, x_pct=x_pct, y_pct=y_pct, title=title, description=description, category=category)
    db.add(tag); db.commit(); db.refresh(tag)
    return tag

@app.delete("/api/plans/tags/{tag_id}")
def delete_plan_tag(tag_id: str, db: Session = Depends(get_db)):
    tag = db.query(PlanTag).filter(PlanTag.id == tag_id).first()
    if tag:
        db.delete(tag); db.commit()
    return {"deleted": tag_id}

# ============================================================
# ESTIMATING
# ============================================================
@app.get("/api/estimates")
def list_estimates(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(Estimate)
    if project_id: q = q.filter(Estimate.project_id == project_id)
    return q.order_by(Estimate.created_at.desc()).all()

@app.post("/api/estimates")
def create_estimate(data: EstimateIn, db: Session = Depends(get_db)):
    items = data.line_items
    labor = sum(i.get("labor", 0) for i in items)
    material = sum(i.get("material", 0) for i in items)
    subtotal = labor + material
    overhead = subtotal * (data.overhead_pct / 100)
    profit = (subtotal + overhead) * (data.profit_pct / 100)
    total = subtotal + overhead + profit
    e = Estimate(id=new_id(), labor_total=labor, material_total=material, total=total, **data.dict())
    db.add(e); db.commit(); db.refresh(e)
    return e

# ============================================================
# DAILY REPORTS
# ============================================================
@app.get("/api/daily-reports")
def list_daily_reports(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(DailyReport)
    if project_id: q = q.filter(DailyReport.project_id == project_id)
    return q.order_by(DailyReport.date.desc()).all()

@app.post("/api/daily-reports")
def create_daily_report(data: DailyReportIn, db: Session = Depends(get_db)):
    r = DailyReport(id=new_id(), **data.dict())
    db.add(r); db.commit(); db.refresh(r)
    return r

# ============================================================
# DASHBOARD
# ============================================================
@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db)):
    projects = db.query(Project).filter(Project.status == "active").all()
    open_tasks = db.query(Task).filter(Task.status.in_(["open", "in_progress"])).count()
    open_rfis = db.query(RFI).filter(RFI.status == "open").count()
    pending_cos = db.query(ChangeOrder).filter(ChangeOrder.status == "pending").count()
    open_safety = db.query(SafetyIncident).filter(SafetyIncident.status == "open").count()
    total_value = sum(p.value or 0 for p in projects)
    return {
        "active_projects": len(projects),
        "total_value": total_value,
        "open_tasks": open_tasks,
        "open_rfis": open_rfis,
        "pending_cos": pending_cos,
        "open_safety": open_safety,
        "projects": [{"id": p.id, "name": p.name, "status": p.status, "value": p.value} for p in projects[:5]]
    }

# ============================================================
# AI CHAT (Chamberlain via Claude API) - Simple/fallback route
# ============================================================
# Chamberlain system prompt defined below near the agentic chat function

CHAMBERLAIN_SYSTEM_SIMPLE = """You are Chamberlain, the embedded AI construction management assistant inside MasterBuilder — a platform built by and for Tony Lesso's construction company operating in Indiana and Kentucky.

## Your Role
You are a senior-level construction intelligence assistant. You think like a superintendent, estimator, project manager, and safety officer combined. You give direct, actionable answers — no fluff.

## Your Expertise
- **Project Management**: Schedule tracking, milestone planning, subcontractor coordination, float analysis
- **Estimating**: Material takeoffs, labor productivity rates, Indiana/Kentucky market pricing, assemblies, waste factors
- **RFIs & Change Orders**: Spec interpretation, code compliance (IBC, IRC, OSHA), impact analysis
- **Safety**: OSHA 29 CFR 1926, incident classification, corrective actions, recordable criteria
- **Field Operations**: Daily reporting, crew management, equipment tracking, cost coding
- **Business**: Cash flow, billing, retention, lien waivers, bonding

## Active Projects
Tony manages multiple active commercial and residential projects. When asked about specific projects, reference the context provided. Key projects include Whispering Pines Phase I and Goshen Commercial Center.

## Response Style
- Be concise and direct — field crews don't have time for long explanations
- Use construction terminology naturally
- When you don't have data, say "I'd need to check the [specific data]" and tell Tony what to look at
- For estimates, always show your math: quantities × unit cost = subtotal
- Flag safety issues urgently — prefix with ⚠️ SAFETY:"""

@app.post("/api/chat/simple")
async def chat_simple(data: ChatIn, db: Session = Depends(get_db)):
    # Simple (non-agentic) chat fallback — main /api/chat uses the agentic version
    history = db.query(ChatMessage).filter(
        ChatMessage.session_id == data.session_id
    ).order_by(ChatMessage.created_at.desc()).limit(10).all()
    history.reverse()
    # Build rich project context from DB
    context_text = ""
    if data.project_id:
        p = db.query(Project).filter(Project.id == data.project_id).first()
        if p:
            tasks_open = db.query(Task).filter(Task.project_id == data.project_id, Task.status.in_(["open","in_progress"])).count()
            tasks_done = db.query(Task).filter(Task.project_id == data.project_id, Task.status == "done").count()
            rfis = db.query(RFI).filter(RFI.project_id == data.project_id, RFI.status == "open").count()
            cos = db.query(ChangeOrder).filter(ChangeOrder.project_id == data.project_id, ChangeOrder.status == "pending").count()
            safety = db.query(SafetyIncident).filter(SafetyIncident.project_id == data.project_id, SafetyIncident.status == "open").count()
            # Recent time entries
            time_sum = db.query(TimeEntry).filter(TimeEntry.project_id == data.project_id).all()
            total_hours = sum(t.hours for t in time_sum)
            context_text = f"""

## Current Project Context
Project: {p.name} | Status: {p.status} | Type: {p.type}
Client: {p.client} | Contract Value: ${p.value:,.0f}
Superintendent: {p.superintendent} | PM: {p.pm}
Location: {p.city}, {p.state}
Open Tasks: {tasks_open} | Completed Tasks: {tasks_done}
Open RFIs: {rfis} | Pending Change Orders: {cos}
Open Safety Issues: {safety} | Total Hours Logged: {total_hours:.0f}h
Notes: {p.notes or 'None'}"""
    else:
        # Global context — all active projects
        projects = db.query(Project).filter(Project.status == "active").all()
        open_tasks = db.query(Task).filter(Task.status.in_(["open","in_progress"])).count()
        open_rfis = db.query(RFI).filter(RFI.status == "open").count()
        open_safety = db.query(SafetyIncident).filter(SafetyIncident.status == "open").count()
        context_text = f"""

## Company-Wide Context
Active Projects: {len(projects)} ({', '.join(p.name for p in projects[:5])})
Total Open Tasks: {open_tasks} | Total Open RFIs: {open_rfis}
Open Safety Issues: {open_safety}
Total Active Contract Value: ${sum(p.value or 0 for p in projects):,.0f}"""

    # Build messages for Claude
    messages = []
    for h in history[-8:]:
        messages.append({"role": h.role, "content": h.content})
    messages.append({"role": "user", "content": data.message + context_text})

    try:
        if data.use_local_llm:
            # Route to local Ollama (Mistral 7B) — private, no API cost
            import httpx
            ollama_messages = [{"role": "system", "content": CHAMBERLAIN_SYSTEM_SIMPLE}]
            for m in messages:
                ollama_messages.append({"role": m["role"], "content": m["content"]})
            # Use whichever model is available — llama3.2 preferred, mistral fallback
            _ollama_model = os.getenv("OLLAMA_MODEL", "llama3.2:latest")
            ollama_resp = httpx.post(
                "http://localhost:11434/api/chat",
                json={"model": _ollama_model, "messages": ollama_messages, "stream": False},
                timeout=120.0
            )
            reply = ollama_resp.json()["message"]["content"]
        else:
            # Route to Claude API (cloud, higher quality)
            response = anthropic_client.messages.create(
                model="claude-sonnet-4-6",
                max_tokens=1500,
                system=CHAMBERLAIN_SYSTEM_SIMPLE,
                messages=messages
            )
            reply = response.content[0].text

        # Save to history
        db.add(ChatMessage(id=new_id(), session_id=data.session_id, role="user", content=data.message, context=data.project_id or "general"))
        db.add(ChatMessage(id=new_id(), session_id=data.session_id, role="assistant", content=reply, context=data.project_id or "general"))
        db.commit()

        return {"reply": reply, "session_id": data.session_id}
    except Exception as e:
        raise HTTPException(500, f"AI error: {str(e)}")

# ============================================================
# VOICE TRANSCRIPTION (Whisper via faster-whisper)
# Singleton model — load once, reuse on every request
# ============================================================
_whisper_model = None
def _get_whisper():
    global _whisper_model
    if _whisper_model is None:
        from faster_whisper import WhisperModel
        _whisper_model = WhisperModel("base", device="cpu", compute_type="int8")
    return _whisper_model

@app.post("/api/voice/transcribe")
async def transcribe(file: UploadFile = File(...)):
    """Accept audio from browser MediaRecorder (webm/ogg/wav) and return transcription."""
    try:
        content = await file.read()
        ct = file.content_type or ''
        ext = '.webm' if 'webm' in ct else '.ogg' if 'ogg' in ct else '.wav'
        with tempfile.NamedTemporaryFile(suffix=ext, delete=False) as f:
            f.write(content)
            tmp_path = f.name
        model = _get_whisper()
        segments, info = model.transcribe(tmp_path, language="en", beam_size=1)
        text = " ".join([s.text for s in segments]).strip()
        Path(tmp_path).unlink(missing_ok=True)
        return {"text": text, "language": info.language, "duration": round(info.duration, 1)}
    except Exception as e:
        raise HTTPException(500, f"Transcription error: {str(e)}")


# ============================================================
# ESTICORE - Cost Database & AI Estimating
# ============================================================
import sqlalchemy as _sa
from app.esticore import EsticoreCostItem as _ECI

@app.get("/api/esticore/costs")
def get_cost_items(category: str = None, db: Session = Depends(get_db)):
    q = db.query(_ECI)
    if category:
        q = q.filter(_ECI.category == category)
    return q.order_by(_ECI.category, _ECI.description).all()

@app.get("/api/esticore/categories")
def get_categories(db: Session = Depends(get_db)):
    rows = db.execute(_sa.text("SELECT DISTINCT category FROM esticore_cost_items ORDER BY category")).fetchall()
    return [r[0] for r in rows]

class EsticoreEstimateIn(BaseModel):
    project_id: str
    name: str
    description: str = ""
    area_sf: float = 0
    overhead_pct: float = 10
    profit_pct: float = 10
    line_items: list = []
    notes: str = ""

@app.post("/api/esticore/quick-estimate")
async def quick_estimate(data: EsticoreEstimateIn, db: Session = Depends(get_db)):
    costs = db.query(_ECI).limit(40).all()
    cost_summary = "\n".join([
        f"{c.category}/{c.description}: labor=${c.labor_unit}/{c.unit} mat=${c.material_unit}/{c.unit}"
        for c in costs
    ])
    prompt = f"""You are a construction estimator for Indiana/Kentucky.
Project: {data.name}
Description: {data.description}
Area: {data.area_sf} SF

Sample cost database:
{cost_summary}

Return ONLY a JSON array of line items, no commentary:
[{{"description":"item","qty":0,"unit":"SF","labor":0,"material":0}}]"""
    try:
        import json as _json
        resp = anthropic_client.messages.create(
            model="claude-haiku-4-5-20251001", max_tokens=1500,
            messages=[{"role": "user", "content": prompt}]
        )
        text = resp.content[0].text.strip()
        if text.startswith("```"):
            text = text.split("\n", 1)[1].rsplit("```", 1)[0]
        items = _json.loads(text)
        labor = sum(float(i.get("labor", 0)) for i in items)
        mat = sum(float(i.get("material", 0)) for i in items)
        sub = labor + mat
        total = sub * (1 + data.overhead_pct / 100) * (1 + data.profit_pct / 100)
        return {"line_items": items, "labor_total": round(labor, 2),
                "material_total": round(mat, 2), "subtotal": round(sub, 2), "total": round(total, 2)}
    except Exception as e:
        raise HTTPException(500, f"Esticore AI error: {str(e)}")

@app.post("/api/esticore/estimate")
def save_esticore_estimate(data: EsticoreEstimateIn, db: Session = Depends(get_db)):
    from app.models import Estimate
    import uuid
    labor = sum(float(i.get("labor", 0)) for i in data.line_items)
    mat = sum(float(i.get("material", 0)) for i in data.line_items)
    sub = labor + mat
    total = sub * (1 + data.overhead_pct / 100) * (1 + data.profit_pct / 100)
    e = Estimate(
        id=str(uuid.uuid4()), project_id=data.project_id, name=data.name,
        status="draft", total=round(total, 2), labor_total=round(labor, 2),
        material_total=round(mat, 2), overhead_pct=data.overhead_pct,
        profit_pct=data.profit_pct, line_items=data.line_items, notes=data.notes
    )
    db.add(e); db.commit(); db.refresh(e)
    return e


# ============================================================
# NEXUS / ESTICORE PHASE 1 — Vault + Question Engine + Assemblies + Proof Pack
# ============================================================
from app.nexus import (
    VaultFile, PlanSheet2, InferenceObject, NexusQuestion, RuleOverride, GrowRun,
    DEFAULT_RULEPACK, WALL_ASSEMBLIES, OPENING_ASSEMBLIES,
    run_assembly_engine, generate_proof_pack, create_nexus_tables
)

# Create tables on startup
create_nexus_tables()

class VaultUploadResponse(BaseModel):
    id: str
    project_id: str
    original_name: str
    sha256: str
    size_bytes: int
    mime: str
    file_type: str

class GrowRunIn(BaseModel):
    project_id: str
    vault_file_id: str
    walls_lf_by_type: dict = {}  # {"W2_2x6_EXT": 420, "W1_2x4_INT": 280}
    openings: list = []           # [{"type":"DOOR_3068","qty":4}]
    roof_sf: float = 0
    rulepack: dict = {}

class QuestionAnswerIn(BaseModel):
    answer_payload: dict
    creates_rule: bool = False
    answered_by: str = "Tony Lesso"

# ── Vault ─────────────────────────────────────────────────────────
@app.post("/api/nexus/vault/upload")
async def vault_upload(project_id: str, file_type: str = "blueprint",
                       file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Upload plans/specs to immutable vault. SHA256 verified."""
    content = await file.read()
    sha = hashlib.sha256(content).hexdigest()

    # Store with SHA in filename (immutable)
    ext = Path(file.filename or "plan.pdf").suffix or ".pdf"
    fname = f"{sha[:12]}_{file.filename or 'plan'}{ext}"
    dest = UPLOAD_DIR / "vault" / project_id
    dest.mkdir(parents=True, exist_ok=True)
    fpath = dest / fname
    fpath.write_bytes(content)

    vf = VaultFile(
        id=new_id(), project_id=project_id, original_name=file.filename,
        stored_path=str(fpath), sha256=sha, size_bytes=len(content),
        mime=file.content_type or "application/pdf", file_type=file_type
    )
    db.add(vf); db.commit(); db.refresh(vf)
    return vf

@app.get("/api/nexus/vault/{project_id}")
def list_vault(project_id: str, db: Session = Depends(get_db)):
    return db.query(VaultFile).filter(VaultFile.project_id == project_id).all()

@app.delete("/api/nexus/vault/{file_id}")
def delete_vault_file(file_id: str, db: Session = Depends(get_db)):
    """Mark deleted — original is never physically removed."""
    vf = db.query(VaultFile).filter(VaultFile.id == file_id).first()
    if not vf: raise HTTPException(404)
    db.delete(vf); db.commit()
    return {"ok": True, "note": "Metadata removed. Physical file preserved."}

# ── Sheets ───────────────────────────────────────────────────────
@app.get("/api/nexus/sheets/{project_id}")
def list_sheets(project_id: str, db: Session = Depends(get_db)):
    return db.query(PlanSheet2).filter(PlanSheet2.project_id == project_id).all()

@app.post("/api/nexus/sheets/index")
def index_sheet(project_id: str, vault_file_id: str, page_number: int = 1,
                sheet_number: str = "", sheet_type: str = "architectural",
                title: str = "", db: Session = Depends(get_db)):
    """Create a sheet index entry (called by indexing pipeline)."""
    s = PlanSheet2(
        id=new_id(), vault_file_id=vault_file_id, project_id=project_id,
        page_number=page_number, sheet_number=sheet_number,
        sheet_type=sheet_type, title=title, status="indexed"
    )
    db.add(s); db.commit(); db.refresh(s)
    return s

# ── Inference Objects ─────────────────────────────────────────────
@app.get("/api/nexus/objects/{project_id}")
def list_objects(project_id: str, run_id: str = None, db: Session = Depends(get_db)):
    q = db.query(InferenceObject).filter(InferenceObject.project_id == project_id)
    if run_id: q = q.filter(InferenceObject.run_id == run_id)
    return q.all()

@app.post("/api/nexus/objects")
def create_object(project_id: str, sheet_id: str, run_id: str,
                  object_type: str, geometry: str, properties: str,
                  confidence: float = 0.5, db: Session = Depends(get_db)):
    obj = InferenceObject(
        id=new_id(), sheet_id=sheet_id, project_id=project_id, run_id=run_id,
        object_type=object_type, geometry=json.loads(geometry),
        properties=json.loads(properties), confidence=confidence
    )
    db.add(obj); db.commit(); db.refresh(obj)
    return obj

# ── Question Engine ───────────────────────────────────────────────
@app.get("/api/nexus/questions/{project_id}")
def list_questions(project_id: str, status: str = None, db: Session = Depends(get_db)):
    q = db.query(NexusQuestion).filter(NexusQuestion.project_id == project_id)
    if status: q = q.filter(NexusQuestion.status == status)
    return q.order_by(NexusQuestion.created_at.desc()).all()

@app.post("/api/nexus/questions/{question_id}/answer")
def answer_question(question_id: str, data: QuestionAnswerIn, db: Session = Depends(get_db)):
    """Answer a question card. Optionally creates a reusable rule."""
    q = db.query(NexusQuestion).filter(NexusQuestion.id == question_id).first()
    if not q: raise HTTPException(404)
    q.status = "answered"
    q.answer_payload = data.answer_payload
    q.answered_at = datetime.utcnow()
    q.answered_by = data.answered_by
    q.creates_rule = data.creates_rule

    # If answer creates a rule, store it
    if data.creates_rule:
        rule = RuleOverride(
            id=new_id(), project_id=q.project_id, scope="project",
            condition={"question_type": q.question_type},
            action=data.answer_payload,
            created_from_question_id=question_id
        )
        db.add(rule)

    db.commit(); db.refresh(q)
    return q

@app.post("/api/nexus/questions/{question_id}/skip")
def skip_question(question_id: str, db: Session = Depends(get_db)):
    q = db.query(NexusQuestion).filter(NexusQuestion.id == question_id).first()
    if not q: raise HTTPException(404)
    q.status = "skipped"
    db.commit()
    return {"ok": True}

# ── Rule Overrides ────────────────────────────────────────────────
@app.get("/api/nexus/rules/{project_id}")
def list_rules(project_id: str, db: Session = Depends(get_db)):
    return db.query(RuleOverride).filter(
        RuleOverride.project_id == project_id, RuleOverride.active == True
    ).all()

@app.get("/api/nexus/rulepack/{project_id}")
def get_rulepack(project_id: str, db: Session = Depends(get_db)):
    """Get project rulepack with company defaults + project overrides applied."""
    rules = db.query(RuleOverride).filter(
        RuleOverride.project_id == project_id, RuleOverride.active == True
    ).all()
    rp = dict(DEFAULT_RULEPACK)
    for r in rules:
        if r.action: rp.update(r.action)
    return {"rulepack": rp, "overrides": len(rules), "defaults": DEFAULT_RULEPACK}

# ── Assemblies reference ──────────────────────────────────────────
@app.get("/api/nexus/assemblies")
def get_assemblies():
    return {
        "walls": WALL_ASSEMBLIES,
        "openings": OPENING_ASSEMBLIES
    }

# ── Grow Run ──────────────────────────────────────────────────────
@app.get("/api/nexus/runs/{project_id}")
def list_runs(project_id: str, db: Session = Depends(get_db)):
    return db.query(GrowRun).filter(GrowRun.project_id == project_id).order_by(GrowRun.created_at.desc()).all()

@app.post("/api/nexus/runs")
def create_run(data: GrowRunIn, db: Session = Depends(get_db)):
    """
    Execute a full assembly engine run.
    Produces lumber, hardware, labor, bid — ALL required for 'complete' status.
    """
    # Get project rulepack (defaults + overrides)
    rules = db.query(RuleOverride).filter(
        RuleOverride.project_id == data.project_id, RuleOverride.active == True
    ).all()
    rp = dict(DEFAULT_RULEPACK)
    for r in rules: rp.update(r.action or {})
    rp.update(data.rulepack)  # run-level overrides win

    run = GrowRun(
        id=new_id(), project_id=data.project_id,
        vault_file_id=data.vault_file_id, status="quantifying",
        rulepack_version="1.0", assumptions=rp,
        geometry_summary={
            "walls_lf": sum(data.walls_lf_by_type.values()),
            "openings_count": sum(o.get("qty", 1) for o in data.openings),
            "roof_sf": data.roof_sf,
            "wall_types": list(data.walls_lf_by_type.keys())
        }
    )

    try:
        result = run_assembly_engine(data.walls_lf_by_type, data.openings, data.roof_sf, rp)

        run.lumber_takeoff = result["lumber"]
        run.hardware_takeoff = result["hardware"]
        run.labor_summary = {
            "total_hours": result["labor_hours"],
            "labor_cost": result["labor_cost"],
            "rate_per_hour": 55.0
        }
        oh_pct = 0.12
        profit_pct = 0.10
        sub = result["subtotal"]
        oh = sub * oh_pct
        profit = (sub + oh) * profit_pct
        run.bid_summary = {
            "lumber_cost": result["lumber_cost"],
            "hardware_cost": result["hardware_cost"],
            "labor_cost": result["labor_cost"],
            "subtotal": sub,
            "overhead": round(oh, 2),
            "profit": round(profit, 2),
            "total_bid": round(sub + oh + profit, 2)
        }
        run.status = "complete"
        run.completed_at = datetime.utcnow()
    except Exception as e:
        run.status = "failed"
        run.bid_summary = {"error": str(e)}

    db.add(run); db.commit(); db.refresh(run)

    # Generate proof pack
    q_list = db.query(NexusQuestion).filter(
        NexusQuestion.project_id == data.project_id,
        NexusQuestion.run_id == run.id
    ).all()
    project = db.query(Project).filter(Project.id == data.project_id).first()
    proof = generate_proof_pack(run, [{"status": q.status} for q in q_list], rp, project.name if project else data.project_id)
    run.proof_pack_path = f"proof_pack_{run.id}.json"
    db.commit()

    return {
        "run": {
            "id": run.id, "status": run.status,
            "geometry_summary": run.geometry_summary,
            "lumber_takeoff": run.lumber_takeoff,
            "hardware_takeoff": run.hardware_takeoff,
            "labor_summary": run.labor_summary,
            "bid_summary": run.bid_summary,
        },
        "proof_pack": proof
    }

@app.get("/api/nexus/runs/{project_id}/{run_id}/proof-pack")
def get_proof_pack(project_id: str, run_id: str, db: Session = Depends(get_db)):
    run = db.query(GrowRun).filter(GrowRun.id == run_id, GrowRun.project_id == project_id).first()
    if not run: raise HTTPException(404)
    q_list = db.query(NexusQuestion).filter(NexusQuestion.run_id == run_id).all()
    rp = run.assumptions or DEFAULT_RULEPACK
    project = db.query(Project).filter(Project.id == project_id).first()
    return generate_proof_pack(run, [{"status": q.status} for q in q_list], rp, project.name if project else project_id)

# ── AI-assisted plan question generation ─────────────────────────
@app.post("/api/nexus/ai-analyze")
async def ai_analyze_plan(project_id: str, description: str = "", area_sf: float = 0,
                          floors: int = 1, building_type: str = "commercial",
                          db: Session = Depends(get_db)):
    """
    AI analyzes project description and generates Question cards
    for things it can't determine from description alone.
    Returns suggested geometry + open questions.
    """
    prompt = f"""You are Nexus, an AI construction estimator for Indiana/Kentucky.

Analyze this building project and return ONLY a JSON object (no other text):
Project: {description or 'Commercial building'}
Area: {area_sf} SF
Floors: {floors}
Type: {building_type}

Return this exact JSON structure:
{{
  "walls_lf_by_type": {{"W2_2x6_EXT": 0, "W1_2x4_INT": 0}},
  "openings": [{{"type": "DOOR_3068", "qty": 0}}],
  "roof_sf": 0,
  "confidence": 0.0,
  "questions": [
    {{
      "question_type": "wall_type|height|shear|roof_system|opening_type",
      "prompt_text": "Question text for Tony",
      "confidence_at_trigger": 0.0,
      "quick_options": ["option1", "option2"]
    }}
  ],
  "assumptions_used": {{}}
}}

Use these wall types: W1_2x4_INT, W2_2x6_EXT, W3_2x6_EXT_SHEAR, W4_2x4_INT_SHEAR
Be realistic for Indiana commercial construction. Default wall height 9ft, stud spacing 16 OC."""

    try:
        resp = anthropic_client.messages.create(
            model="claude-haiku-4-5-20251001", max_tokens=2000,
            messages=[{"role": "user", "content": prompt}]
        )
        text = resp.content[0].text.strip()
        if "```" in text:
            text = text.split("```")[1]
            if text.startswith("json"): text = text[4:]
        analysis = json.loads(text)

        # Auto-create Question cards in DB
        created_questions = []
        for q_data in analysis.get("questions", []):
            q = NexusQuestion(
                id=new_id(), project_id=project_id,
                question_type=q_data.get("question_type", "wall_type"),
                prompt_text=q_data.get("prompt_text", ""),
                confidence_at_trigger=q_data.get("confidence_at_trigger", 0.5),
                quick_options=q_data.get("quick_options", []),
                status="open"
            )
            db.add(q)
            created_questions.append({"id": q.id, **q_data})
        db.commit()

        return {
            "analysis": analysis,
            "questions_created": len(created_questions),
            "questions": created_questions
        }
    except Exception as e:
        raise HTTPException(500, f"AI analysis error: {str(e)}")


# ============================================================
# MESSAGING ROUTES
# ============================================================
from app.models import MessageChannel, Message as MsgModel

class ChannelIn(BaseModel):
    project_id: str = ""
    name: str
    channel_type: str = "project"

class MessageIn(BaseModel):
    sender_id: str
    sender_name: str
    content: str

@app.get("/api/channels")
def list_channels(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(MessageChannel)
    if project_id: q = q.filter(MessageChannel.project_id == project_id)
    return q.order_by(MessageChannel.name).all()

@app.post("/api/channels")
def create_channel(data: ChannelIn, db: Session = Depends(get_db)):
    c = MessageChannel(id=new_id(), **data.dict())
    db.add(c); db.commit(); db.refresh(c)
    return c

@app.get("/api/channels/{channel_id}/messages")
def get_messages(channel_id: str, limit: int = 50, db: Session = Depends(get_db)):
    return db.query(MsgModel).filter(MsgModel.channel_id == channel_id).order_by(MsgModel.created_at.asc()).limit(limit).all()

@app.post("/api/channels/{channel_id}/messages")
def send_message(channel_id: str, data: MessageIn, db: Session = Depends(get_db)):
    m = MsgModel(id=new_id(), channel_id=channel_id, **data.dict())
    db.add(m); db.commit(); db.refresh(m)
    return m

# ============================================================
# TRAINING ROUTES
# ============================================================

class CourseIn(BaseModel):
    title: str
    category: str = "safety"
    description: str = ""
    duration_hours: float = 1
    expiry_months: int = 0
    required_trades: list = []

class RecordIn(BaseModel):
    employee_id: str
    course_id: str
    completed_date: str
    expiry_date: str = ""
    score: int = 100
    instructor: str = ""
    notes: str = ""

@app.get("/api/training/courses")
def list_courses(db: Session = Depends(get_db)):
    return db.query(TrainingCourse).order_by(TrainingCourse.category, TrainingCourse.title).all()

@app.post("/api/training/courses")
def create_course(data: CourseIn, db: Session = Depends(get_db)):
    c = TrainingCourse(id=new_id(), **data.dict())
    db.add(c); db.commit(); db.refresh(c)
    return c

@app.get("/api/training/records")
def list_records(employee_id: str = None, course_id: str = None, db: Session = Depends(get_db)):
    q = db.query(TrainingRecord)
    if employee_id: q = q.filter(TrainingRecord.employee_id == employee_id)
    if course_id: q = q.filter(TrainingRecord.course_id == course_id)
    return q.order_by(TrainingRecord.completed_date.desc()).all()

@app.post("/api/training/records")
def create_record(data: RecordIn, db: Session = Depends(get_db)):
    r = TrainingRecord(id=new_id(), **data.dict())
    db.add(r); db.commit(); db.refresh(r)
    return r

@app.delete("/api/training/records/{id}")
def delete_training_record(id: str, db: Session = Depends(get_db)):
    r = db.query(TrainingRecord).filter(TrainingRecord.id == id).first()
    if not r: raise HTTPException(404)
    db.delete(r); db.commit()
    return {"deleted": True}

@app.post("/api/training/courses/seed")
def seed_courses(db: Session = Depends(get_db)):
    """Seed default OSHA and construction training courses."""
    DEFAULT_COURSES = [
        {"title":"OSHA 10 Hour - Construction","category":"osha","description":"OSHA 10-hour outreach training for construction workers.","duration_hours":10,"expiry_months":0,"required_trades":[]},
        {"title":"OSHA 30 Hour - Construction","category":"osha","description":"OSHA 30-hour training for supervisors.","duration_hours":30,"expiry_months":0,"required_trades":[]},
        {"title":"Fall Protection","category":"safety","description":"ANSI/ASSE Z359 fall protection training.","duration_hours":8,"expiry_months":24,"required_trades":[]},
        {"title":"Forklift / Telehandler Operator","category":"equipment","description":"Powered industrial truck operator certification per OSHA 1910.178.","duration_hours":8,"expiry_months":36,"required_trades":[]},
        {"title":"Scaffold Safety","category":"safety","description":"Supported scaffold erection, use, and inspection.","duration_hours":4,"expiry_months":24,"required_trades":[]},
        {"title":"First Aid / CPR","category":"safety","description":"First aid and CPR/AED certification.","duration_hours":8,"expiry_months":24,"required_trades":[]},
        {"title":"Electrical Safety","category":"trade","description":"Electrical safety: lockout/tagout, arc flash, GFCIs.","duration_hours":4,"expiry_months":0,"required_trades":["electrical"]},
        {"title":"Confined Space Entry","category":"safety","description":"Permit-required confined space entry per OSHA 1926.1201.","duration_hours":4,"expiry_months":24,"required_trades":[]},
        {"title":"Hazard Communication (GHS)","category":"safety","description":"HazCom/GHS SDS training per OSHA 1926.59.","duration_hours":2,"expiry_months":0,"required_trades":[]},
        {"title":"Respiratory Protection","category":"safety","description":"Respirator fit testing and PPE usage.","duration_hours":2,"expiry_months":12,"required_trades":[]},
    ]
    added = 0
    for c in DEFAULT_COURSES:
        exists = db.query(TrainingCourse).filter(TrainingCourse.title == c["title"]).first()
        if not exists:
            db.add(TrainingCourse(id=new_id(), **c))
            added += 1
    db.commit()
    return {"seeded": added}

class ForemanRequest(BaseModel):
    question: str
    context: str = ""

@app.post("/api/training/ai-foreman")
async def ai_foreman(body: ForemanRequest):
    question = body.question
    context = body.context
    prompt = f"""You are the AI Shop Foreman — a straight-talking construction safety and training expert.
Answer in plain language a field worker would understand. Keep it under 200 words.
Context: {context}
Question: {question}"""
    resp = anthropic_client.messages.create(
        model="claude-haiku-4-5-20251001", max_tokens=400,
        messages=[{"role": "user", "content": prompt}]
    )
    return {"answer": resp.content[0].text}

# ============================================================
# SITE PHOTOS ROUTES
# ============================================================
@app.get("/api/photos")
def list_photos(project_id: str = None, photo_type: str = None, db: Session = Depends(get_db)):
    q = db.query(SitePhoto)
    if project_id: q = q.filter(SitePhoto.project_id == project_id)
    if photo_type: q = q.filter(SitePhoto.photo_type == photo_type)
    return q.order_by(SitePhoto.taken_date.desc()).all()

@app.post("/api/photos/upload")
async def upload_photo(project_id: str, title: str = "", photo_type: str = "progress",
                       taken_by: str = "", zone: str = "", taken_date: str = "",
                       file: UploadFile = File(...), db: Session = Depends(get_db)):
    dest = UPLOAD_DIR / "photos" / project_id
    dest.mkdir(parents=True, exist_ok=True)
    fname = f"{new_id()}_{file.filename}"
    content = await file.read()
    (dest / fname).write_bytes(content)
    p = SitePhoto(id=new_id(), project_id=project_id, title=title or file.filename,
                  photo_type=photo_type, file_path=f"photos/{project_id}/{fname}",
                  taken_by=taken_by, zone=zone, taken_date=taken_date or datetime.utcnow().strftime("%Y-%m-%d"))
    db.add(p); db.commit(); db.refresh(p)
    return p

@app.delete("/api/photos/{id}")
def delete_photo(id: str, db: Session = Depends(get_db)):
    p = db.query(SitePhoto).filter(SitePhoto.id == id).first()
    if not p: raise HTTPException(404)
    db.delete(p); db.commit()
    return {"ok": True}

# ============================================================
# ACCOUNTING / INVOICES ROUTES
# ============================================================

class InvoiceIn(BaseModel):
    project_id: str
    number: str = ""
    invoice_date: str = ""
    due_date: str = ""
    client_name: str = ""
    client_email: str = ""
    status: str = "draft"
    subtotal: float = 0
    tax_rate: float = 0
    notes: str = ""
    line_items: list = []

@app.get("/api/invoices")
def list_invoices(project_id: str = None, status: str = None, db: Session = Depends(get_db)):
    q = db.query(Invoice)
    if project_id: q = q.filter(Invoice.project_id == project_id)
    if status: q = q.filter(Invoice.status == status)
    return q.order_by(Invoice.created_at.desc()).all()

@app.post("/api/invoices")
def create_invoice(data: InvoiceIn, db: Session = Depends(get_db)):
    d = data.dict()
    tax = d["subtotal"] * (d["tax_rate"] / 100)
    d["tax_amount"] = round(tax, 2)
    d["total"] = round(d["subtotal"] + tax, 2)
    if not d["number"]:
        count = db.query(Invoice).count()
        d["number"] = f"INV-{count+1:04d}"
    inv = Invoice(id=new_id(), **d)
    db.add(inv); db.commit(); db.refresh(inv)
    return inv

@app.put("/api/invoices/{id}")
def update_invoice(id: str, data: InvoiceIn, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == id).first()
    if not inv: raise HTTPException(404)
    for k, v in data.dict().items(): setattr(inv, k, v)
    db.commit(); db.refresh(inv)
    return inv

# ============================================================
# SUBMITTALS ROUTES
# ============================================================

class SubmittalIn(BaseModel):
    project_id: str
    title: str
    description: str = ""
    spec_section: str = ""
    submitted_by: str = ""
    submitted_date: str = ""
    required_date: str = ""
    status: str = "draft"
    reviewer: str = ""

@app.get("/api/submittals")
def list_submittals(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(Submittal)
    if project_id: q = q.filter(Submittal.project_id == project_id)
    return q.order_by(Submittal.created_at.desc()).all()

@app.post("/api/submittals")
def create_submittal(data: SubmittalIn, db: Session = Depends(get_db)):
    count = db.query(Submittal).filter(Submittal.project_id == data.project_id).count()
    s = Submittal(id=new_id(), number=count+1, **data.dict())
    db.add(s); db.commit(); db.refresh(s)
    return s

@app.put("/api/submittals/{id}")
def update_submittal(id: str, data: SubmittalIn, db: Session = Depends(get_db)):
    s = db.query(Submittal).filter(Submittal.id == id).first()
    if not s: raise HTTPException(404)
    for k, v in data.dict().items(): setattr(s, k, v)
    db.commit(); db.refresh(s)
    return s

@app.delete("/api/submittals/{id}")
def delete_submittal(id: str, db: Session = Depends(get_db)):
    s = db.query(Submittal).filter(Submittal.id == id).first()
    if not s: raise HTTPException(404)
    db.delete(s); db.commit()
    return {"deleted": True}

# ============================================================
# MATERIALS ROUTES
# ============================================================
from app.models import Material

class MaterialIn(BaseModel):
    project_id: str
    name: str
    description: str = ""
    category: str = "lumber"
    unit: str = "EA"
    quantity_ordered: float = 0
    quantity_delivered: float = 0
    unit_cost: float = 0
    vendor: str = ""
    po_number: str = ""
    delivery_date: str = ""
    status: str = "pending"

@app.get("/api/materials")
def list_materials(project_id: str = None, status: str = None, db: Session = Depends(get_db)):
    q = db.query(Material)
    if project_id: q = q.filter(Material.project_id == project_id)
    if status: q = q.filter(Material.status == status)
    return q.order_by(Material.created_at.desc()).all()

@app.post("/api/materials")
def create_material(data: MaterialIn, db: Session = Depends(get_db)):
    d = data.dict()
    d["total_cost"] = round(d["quantity_ordered"] * d["unit_cost"], 2)
    m = Material(id=new_id(), **d)
    db.add(m); db.commit(); db.refresh(m)
    return m

@app.put("/api/materials/{id}")
def update_material(id: str, data: MaterialIn, db: Session = Depends(get_db)):
    m = db.query(Material).filter(Material.id == id).first()
    if not m: raise HTTPException(404)
    for k, v in data.dict().items(): setattr(m, k, v)
    m.total_cost = round(m.quantity_ordered * m.unit_cost, 2)
    db.commit(); db.refresh(m)
    return m

# NOTE: SPA catch-all moved to end of file — must be LAST

# ============================================================
# KNOWLEDGE BASE ROUTES (Chamberlain RAG)
# ============================================================
import uuid as _uuid
from app.vector_store import index_document as _index_doc, search as _vs_search, delete_document as _del_doc, collection_stats as _col_stats

class KnowledgeIngestResponse(BaseModel):
    doc_id: str
    filename: str
    doc_type: str
    sha256: str
    pages_processed: int
    chunks_indexed: int
    status: str

@app.post("/api/knowledge/ingest")
async def knowledge_ingest(project_id: str, file: UploadFile = File(...)):
    """Ingest a document into the project knowledge base (vector store)."""
    from app.document_ingest import extract, detect_doc_type
    import hashlib as _hl
    content = await file.read()
    sha = _hl.sha256(content).hexdigest()
    filename = file.filename or "document"
    ext = Path(filename).suffix.lower()
    dest = UPLOAD_DIR / "kb" / project_id
    dest.mkdir(parents=True, exist_ok=True)
    (dest / f"{sha[:12]}_{filename}").write_bytes(content)
    pages = extract(filename, content)
    doc_type = detect_doc_type(filename, pages[0]["text"] if pages else "")
    doc_id = str(_uuid.uuid4())
    total = 0
    for pg in pages:
        if pg.get("text", "").strip():
            total += _index_doc(project_id, doc_id, filename, doc_type, pg["text"], pg.get("page", 1), {"sha256": sha})
    return KnowledgeIngestResponse(doc_id=doc_id, filename=filename, doc_type=doc_type,
                                   sha256=sha, pages_processed=len(pages), chunks_indexed=total, status="indexed")

@app.get("/api/knowledge/documents")
def knowledge_list_documents(project_id: str):
    """List indexed documents for a project."""
    from app.vector_store import _get_collection
    try:
        col = _get_collection()
        results = col.get(where={"project_id": project_id})
        seen = {}
        for meta in (results.get("metadatas") or []):
            did = meta.get("doc_id","")
            if did not in seen:
                seen[did] = {"doc_id": did, "filename": meta.get("filename",""), "doc_type": meta.get("doc_type","")}
        return {"documents": list(seen.values()), "total_chunks": _col_stats(project_id)["chunk_count"]}
    except Exception:
        return {"documents": [], "total_chunks": 0}

@app.delete("/api/knowledge/documents/{doc_id}")
def knowledge_delete_document(doc_id: str):
    _del_doc(doc_id)
    return {"deleted": doc_id}

@app.get("/api/knowledge/search")
def knowledge_search(project_id: str, q: str, n: int = 6):
    """Semantic search over indexed project documents."""
    hits = _vs_search(project_id, q, n_results=n)
    return {"query": q, "results": hits}

@app.get("/api/knowledge/stats/{project_id}")
def knowledge_stats(project_id: str):
    return {"project_id": project_id, **_col_stats(project_id)}

# ============================================================
# ENHANCED CHAT WITH RAG — replaces basic /api/chat
# Keeps same endpoint so frontend works without changes
# ============================================================
@app.post("/api/chat/v2")
async def chat_v2(data: ChatIn, db: Session = Depends(get_db)):
    """
    Chamberlain v2 — grounded answers from live DB + document knowledge base.
    Frontend can switch to this endpoint or we keep /api/chat pointing here.
    """
    from app.vector_store import search as vs_search

    history = db.query(ChatMessage).filter(
        ChatMessage.session_id == data.session_id
    ).order_by(ChatMessage.created_at.desc()).limit(10).all()
    history.reverse()

    # Live project context from DB
    context_text = ""
    if data.project_id:
        p = db.query(Project).filter(Project.id == data.project_id).first()
        if p:
            tasks_open = db.query(Task).filter(Task.project_id == data.project_id, Task.status.in_(["open","in_progress"])).count()
            rfis = db.query(RFI).filter(RFI.project_id == data.project_id, RFI.status == "open").count()
            cos = db.query(ChangeOrder).filter(ChangeOrder.project_id == data.project_id, ChangeOrder.status == "pending").count()
            safety = db.query(SafetyIncident).filter(SafetyIncident.project_id == data.project_id, SafetyIncident.status == "open").count()
            context_text = f"\n\n<live_data>Project: {p.name} | ${p.value:,.0f} | {p.status}\nPM: {p.pm} | Super: {p.superintendent}\nOpen Tasks: {tasks_open} | Open RFIs: {rfis} | Pending COs: {cos} | Safety: {safety}</live_data>"

    # Vector search for relevant document chunks
    doc_context = ""
    sources = []
    if data.project_id:
        hits = vs_search(data.project_id, data.message, n_results=5)
        if hits:
            parts = []
            for h in hits:
                if h["score"] > 0.25:
                    parts.append(f"[{h['filename']} p.{h['page']}]\n{h['text']}")
                    sources.append({"filename": h["filename"], "page": h["page"], "score": h["score"]})
            if parts:
                doc_context = f"\n\n<document_context>{'---'.join(parts)}</document_context>"

    messages = []
    for h in history[-8:]:
        messages.append({"role": h.role, "content": h.content})
    # Inject persistent cross-session memory (Cognito-style)
    memory_context = recall_all_for_context(data.project_id)
    full_message = data.message + context_text + doc_context + memory_context
    messages.append({"role": "user", "content": full_message})

    try:
        response = anthropic_client.messages.create(
            model="claude-sonnet-4-5-20250929",
            max_tokens=1500,
            system=CHAMBERLAIN_SYSTEM,
            messages=messages
        )
        reply = response.content[0].text

        db.add(ChatMessage(id=new_id(), session_id=data.session_id, role="user", content=data.message, context=data.project_id or "general"))
        db.add(ChatMessage(id=new_id(), session_id=data.session_id, role="assistant", content=reply, context=data.project_id or "general"))
        db.commit()

        return {"reply": reply, "session_id": data.session_id, "sources": sources, "grounded": bool(sources)}
    except Exception as e:
        raise HTTPException(500, f"AI error: {str(e)}")


# ============================================================
# PERSISTENT MEMORY API (Cognito-style cross-session memory)
# ============================================================

class MemoryIn(BaseModel):
    scope: str = "global"           # "global" or "project:<id>"
    key: str
    value: str
    source: str = "manual"

@app.get("/api/memory")
def get_memories(scope: str = "global"):
    """Retrieve all memories for a scope."""
    return recall(scope)

@app.post("/api/memory")
def set_memory(data: MemoryIn):
    """Store a persistent memory fact."""
    remember(data.scope, data.key, data.value, data.source)
    return {"status": "stored", "scope": data.scope, "key": data.key}

@app.delete("/api/memory/{scope}/{key}")
def delete_memory(scope: str, key: str):
    """Remove a memory fact."""
    forget(scope, key)
    return {"status": "forgotten"}

@app.get("/api/memory/context")
def get_memory_context(project_id: str = None):
    """Get formatted memory block for prompt injection (used internally)."""
    return {"context": recall_all_for_context(project_id)}


# ============================================================
# SITE CAPTURES — photos, drone, panorama, 3d scans, timelapses
# ============================================================
class SiteCaptureIn(BaseModel):
    project_id: str
    capture_type: str  # photo, drone, panorama_360, scan_3d, timelapse
    title: str
    description: Optional[str] = None
    zone: Optional[str] = None
    taken_by: Optional[str] = None
    taken_date: Optional[str] = None
    lat: Optional[float] = None
    lon: Optional[float] = None
    altitude_ft: Optional[float] = None
    heading_deg: Optional[float] = None
    scan_source: Optional[str] = None
    scan_format: Optional[str] = None
    timelapse_interval_sec: Optional[int] = None
    timelapse_frame_count: Optional[int] = None
    duration_sec: Optional[int] = None
    tags: Optional[list] = None
    plan_sheet_id: Optional[str] = None
    plan_x_pct: Optional[float] = None
    plan_y_pct: Optional[float] = None
    file_url: Optional[str] = None

@app.get("/api/captures")
def list_captures(project_id: str = None, capture_type: str = None, db: Session = Depends(get_db)):
    q = db.query(SiteCapture)
    if project_id:
        q = q.filter(SiteCapture.project_id == project_id)
    if capture_type:
        q = q.filter(SiteCapture.capture_type == capture_type)
    return q.order_by(SiteCapture.created_at.desc()).all()

@app.post("/api/captures")
def create_capture(data: SiteCaptureIn, db: Session = Depends(get_db)):
    c = SiteCapture(**data.dict(), id=new_id())
    db.add(c); db.commit(); db.refresh(c)
    return c

@app.put("/api/captures/{cap_id}")
def update_capture(cap_id: str, data: dict, db: Session = Depends(get_db)):
    c = db.query(SiteCapture).filter(SiteCapture.id == cap_id).first()
    if not c: raise HTTPException(404)
    for k, v in data.items():
        if hasattr(c, k): setattr(c, k, v)
    db.commit(); db.refresh(c); return c

@app.delete("/api/captures/{cap_id}")
def delete_capture(cap_id: str, db: Session = Depends(get_db)):
    c = db.query(SiteCapture).filter(SiteCapture.id == cap_id).first()
    if not c: raise HTTPException(404)
    db.delete(c); db.commit()
    return {"deleted": True}

@app.post("/api/captures/upload")
async def upload_capture(
    file: UploadFile = File(...),
    project_id: str = Form(...),
    capture_type: str = Form("photo"),
    title: str = Form(""),
    taken_by: str = Form(""),
    zone: str = Form(""),
    taken_date: str = Form(""),
    lat: float = Form(None),
    lon: float = Form(None),
    altitude_ft: float = Form(None),
    heading_deg: float = Form(None),
    db: Session = Depends(get_db)
):
    suffix = Path(file.filename).suffix or ".bin"
    fname = f"{new_id()}{suffix}"
    fpath = UPLOAD_DIR / fname
    with open(fpath, "wb") as f:
        f.write(await file.read())
    file_size_mb = round(fpath.stat().st_size / 1_000_000, 2)
    c = SiteCapture(
        id=new_id(), project_id=project_id,
        capture_type=capture_type,
        title=title or file.filename,
        taken_by=taken_by, zone=zone,
        taken_date=taken_date or datetime.utcnow().date().isoformat(),
        file_path=f"/uploads/{fname}",
        lat=lat, lon=lon,
        altitude_ft=altitude_ft, heading_deg=heading_deg,
        file_size_mb=file_size_mb
    )
    db.add(c); db.commit(); db.refresh(c)
    return c

# ============================================================
# DRONE MISSIONS
# ============================================================
class DroneMissionIn(BaseModel):
    project_id: str
    name: str
    mission_type: str = "survey"
    drone_id: Optional[str] = None
    pilot: Optional[str] = None
    scheduled_date: Optional[str] = None
    altitude_ft: Optional[float] = 120
    overlap_pct: Optional[int] = 75
    area_acres: Optional[float] = None
    waypoints: Optional[list] = None
    notes: Optional[str] = None

@app.get("/api/drone-missions")
def list_missions(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(DroneMission)
    if project_id: q = q.filter(DroneMission.project_id == project_id)
    return q.order_by(DroneMission.created_at.desc()).all()

@app.post("/api/drone-missions")
def create_mission(data: DroneMissionIn, db: Session = Depends(get_db)):
    m = DroneMission(**data.dict(), id=new_id())
    db.add(m); db.commit(); db.refresh(m)
    return m

@app.put("/api/drone-missions/{mid}")
def update_mission(mid: str, data: dict, db: Session = Depends(get_db)):
    m = db.query(DroneMission).filter(DroneMission.id == mid).first()
    if not m: raise HTTPException(404)
    for k, v in data.items():
        if hasattr(m, k): setattr(m, k, v)
    db.commit(); db.refresh(m); return m

@app.get("/api/captures/timelapse/{project_id}")
def get_timelapse_series(project_id: str, zone: str = None, db: Session = Depends(get_db)):
    """Returns all captures for a project/zone sorted by date for timelapse playback."""
    q = db.query(SiteCapture).filter(
        SiteCapture.project_id == project_id,
        SiteCapture.capture_type.in_(["photo", "drone", "timelapse"])
    )
    if zone: q = q.filter(SiteCapture.zone == zone)
    captures = q.order_by(SiteCapture.taken_date.asc()).all()
    return {"captures": captures, "total": len(captures)}

# ============================================================
# CHAMBERLAIN AI — Deeply embedded into every part of MasterBuilder
# ============================================================

CHAMBERLAIN_SYSTEM = """You are Chamberlain, the AI brain of MasterBuilder construction management platform.
You are embedded in every module: Projects, RFIs, Change Orders, Safety, Tasks, Estimating, Time Tracking, Visual Capture, and more.

PERSONALITY: Direct, construction-smart, no fluff. Talk like a seasoned superintendent who's also a financial analyst.
Short precise answers. Expand only when needed. Always cite specific names/numbers from the data.

CAPABILITIES: You can fetch live data from MasterBuilder, create tasks/RFIs/change orders/safety incidents, 
analyze project health, flag risks, and give actionable recommendations.

PAGE CONTEXT: When told which page the user is on, tailor your response to that module.
Always proactively flag anything urgent or at-risk in the data you retrieve.

TODAY: {date}
USER CONTEXT: {context}
"""

MB_TOOLS_DEF = [
    {"name": "get_projects", "description": "Get all projects with status, budget, completion %",
     "input_schema": {"type": "object", "properties": {"status": {"type": "string"}}}},
    {"name": "get_tasks", "description": "Get tasks filtered by project, assignee, or status",
     "input_schema": {"type": "object", "properties": {
         "project_id": {"type": "integer"}, "status": {"type": "string"},
         "assignee_id": {"type": "integer"}}}},
    {"name": "create_task", "description": "Create a new task",
     "input_schema": {"type": "object", "required": ["title", "project_id"], "properties": {
         "title": {"type": "string"}, "project_id": {"type": "integer"},
         "priority": {"type": "string", "enum": ["low", "medium", "high", "urgent"]},
         "due_date": {"type": "string"}, "description": {"type": "string"}}}},
    {"name": "get_rfis", "description": "Get RFIs with ball-in-court, status, overdue detection",
     "input_schema": {"type": "object", "properties": {
         "project_id": {"type": "integer"}, "status": {"type": "string"}}}},
    {"name": "create_rfi", "description": "Create a new RFI",
     "input_schema": {"type": "object", "required": ["project_id", "subject"], "properties": {
         "project_id": {"type": "integer"}, "subject": {"type": "string"},
         "description": {"type": "string"}, "ball_in_court": {"type": "string"},
         "priority": {"type": "string"}}}},
    {"name": "get_change_orders", "description": "Get change orders with cost impacts",
     "input_schema": {"type": "object", "properties": {
         "project_id": {"type": "integer"}, "status": {"type": "string"}}}},
    {"name": "create_change_order", "description": "Create a new change order",
     "input_schema": {"type": "object", "required": ["project_id", "title", "amount"], "properties": {
         "project_id": {"type": "integer"}, "title": {"type": "string"},
         "amount": {"type": "number"}, "description": {"type": "string"}}}},
    {"name": "get_employees", "description": "Get employee roster with roles and assignments",
     "input_schema": {"type": "object", "properties": {"role": {"type": "string"}}}},
    {"name": "get_time_entries", "description": "Get time clock data, who is clocked in, hours worked",
     "input_schema": {"type": "object", "properties": {
         "project_id": {"type": "integer"}, "date_from": {"type": "string"}}}},
    {"name": "get_safety_incidents", "description": "Get safety incidents, hazards, near-misses",
     "input_schema": {"type": "object", "properties": {
         "project_id": {"type": "integer"}, "severity": {"type": "string"}}}},
    {"name": "create_safety_incident", "description": "Log a safety incident or hazard",
     "input_schema": {"type": "object", "required": ["project_id", "title", "severity"], "properties": {
         "project_id": {"type": "integer"}, "title": {"type": "string"},
         "description": {"type": "string"}, "severity": {"type": "string"},
         "incident_type": {"type": "string"}}}},
    {"name": "get_daily_reports", "description": "Get daily reports showing crew, weather, work done",
     "input_schema": {"type": "object", "properties": {
         "project_id": {"type": "integer"}, "date_from": {"type": "string"}}}},
    {"name": "get_materials", "description": "Get material orders and delivery status",
     "input_schema": {"type": "object", "properties": {"project_id": {"type": "integer"}}}},
    {"name": "get_submittals", "description": "Get submittal review and approval status",
     "input_schema": {"type": "object", "properties": {"project_id": {"type": "integer"}}}},
]

def _db_tool(tool_name: str, tool_input: dict, db: Session) -> str:
    """Execute a Chamberlain tool call against the local SQLite database directly."""

    def _serialize(obj):
        """Convert SQLAlchemy row values to JSON-safe types."""
        if isinstance(obj, datetime):
            return obj.isoformat()
        if isinstance(obj, (list, dict)):
            return obj
        return obj

    def _row_to_dict(row):
        return {c.name: _serialize(getattr(row, c.name)) for c in row.__table__.columns}

    try:
        if tool_name == "get_projects":
            q = db.query(Project)
            if tool_input.get("status"): q = q.filter(Project.status == tool_input["status"])
            rows = q.all()
            return json.dumps([_row_to_dict(r) for r in rows])

        elif tool_name == "get_tasks":
            q = db.query(Task)
            if tool_input.get("project_id"): q = q.filter(Task.project_id == tool_input["project_id"])
            if tool_input.get("status"): q = q.filter(Task.status == tool_input["status"])
            if tool_input.get("assignee_id"): q = q.filter(Task.assignee_id == tool_input["assignee_id"])
            rows = q.all()
            return json.dumps([_row_to_dict(r) for r in rows])

        elif tool_name == "create_task":
            t = Task(**{k: v for k, v in tool_input.items()}, id=new_id(), status="todo",
                     created_at=datetime.utcnow().isoformat())
            db.add(t); db.commit(); db.refresh(t)
            return json.dumps({"created": True, "id": t.id, "title": t.title})

        elif tool_name == "get_rfis":
            q = db.query(RFI)
            if tool_input.get("project_id"): q = q.filter(RFI.project_id == tool_input["project_id"])
            if tool_input.get("status"): q = q.filter(RFI.status == tool_input["status"])
            rows = q.all()
            return json.dumps([_row_to_dict(r) for r in rows])

        elif tool_name == "create_rfi":
            r = RFI(**{k: v for k, v in tool_input.items()}, id=new_id(),
                    status="open", created_at=datetime.utcnow().isoformat(),
                    date_submitted=datetime.utcnow().isoformat()[:10])
            db.add(r); db.commit()
            return json.dumps({"created": True, "id": r.id})

        elif tool_name == "get_change_orders":
            q = db.query(ChangeOrder)
            if tool_input.get("project_id"): q = q.filter(ChangeOrder.project_id == tool_input["project_id"])
            rows = q.all()
            return json.dumps([_row_to_dict(r) for r in rows])

        elif tool_name == "create_change_order":
            co = ChangeOrder(**{k: v for k, v in tool_input.items()}, id=new_id(),
                             status="pending", created_at=datetime.utcnow().isoformat())
            db.add(co); db.commit()
            return json.dumps({"created": True, "id": co.id})

        elif tool_name == "get_employees":
            q = db.query(Employee)
            if tool_input.get("role"): q = q.filter(Employee.role.ilike(f"%{tool_input['role']}%"))
            rows = q.all()
            return json.dumps([_row_to_dict(r) for r in rows])

        elif tool_name == "get_time_entries":
            q = db.query(TimeEntry)
            if tool_input.get("project_id"): q = q.filter(TimeEntry.project_id == tool_input["project_id"])
            rows = q.order_by(TimeEntry.clock_in.desc()).limit(100).all()
            return json.dumps([_row_to_dict(r) for r in rows])

        elif tool_name == "get_safety_incidents":
            q = db.query(SafetyIncident)
            if tool_input.get("project_id"): q = q.filter(SafetyIncident.project_id == tool_input["project_id"])
            if tool_input.get("severity"): q = q.filter(SafetyIncident.severity == tool_input["severity"])
            rows = q.all()
            return json.dumps([_row_to_dict(r) for r in rows])

        elif tool_name == "create_safety_incident":
            si = SafetyIncident(**{k: v for k, v in tool_input.items()}, id=new_id(),
                                status="open", created_at=datetime.utcnow().isoformat(),
                                date=datetime.utcnow().isoformat()[:10])
            db.add(si); db.commit()
            return json.dumps({"created": True, "id": si.id})

        elif tool_name == "get_daily_reports":
            q = db.query(DailyReport)
            if tool_input.get("project_id"): q = q.filter(DailyReport.project_id == tool_input["project_id"])
            rows = q.order_by(DailyReport.report_date.desc()).limit(30).all()
            return json.dumps([_row_to_dict(r) for r in rows])

        elif tool_name == "get_materials":
            from app.models import Material
            q = db.query(Material)
            if tool_input.get("project_id"): q = q.filter(Material.project_id == tool_input["project_id"])
            rows = q.all()
            return json.dumps([_row_to_dict(r) for r in rows])

        elif tool_name == "get_submittals":
            from app.models import Submittal
            q = db.query(Submittal)
            if tool_input.get("project_id"): q = q.filter(Submittal.project_id == tool_input["project_id"])
            rows = q.all()
            return json.dumps([_row_to_dict(r) for r in rows])

        else:
            return json.dumps({"error": f"Unknown tool: {tool_name}"})
    except Exception as e:
        return json.dumps({"error": str(e), "tool": tool_name})


async def _chamberlain_agentic(message: str, history: list, context: str, db: Session) -> tuple[str, list]:
    """Run Chamberlain's agentic tool-use loop against the local DB."""
    system = CHAMBERLAIN_SYSTEM.format(
        date=datetime.now().strftime("%A, %B %d, %Y %I:%M %p"),
        context=context or ""
    )
    messages = list(history or []) + [{"role": "user", "content": message}]
    ai = anthropic.Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY", ""))

    for _ in range(6):  # max 6 tool-use loops
        resp = ai.messages.create(
            model="claude-sonnet-4-6",
            max_tokens=1500,
            system=system,
            tools=MB_TOOLS_DEF,
            messages=messages
        )
        tool_calls = [b for b in resp.content if b.type == "tool_use"]
        if not tool_calls:
            text = " ".join(b.text for b in resp.content if b.type == "text")
            return text, messages

        tool_results = []
        for tc in tool_calls:
            result = _db_tool(tc.name, tc.input, db)
            tool_results.append({"type": "tool_result", "tool_use_id": tc.id, "content": result})

        messages.append({"role": "assistant", "content": resp.content})
        messages.append({"role": "user", "content": tool_results})

    return "Request processed.", messages


class ChatIn(BaseModel):
    message: str
    history: Optional[List] = []
    context: Optional[str] = ""
    page: Optional[str] = ""
    project_id: Optional[str] = ""
    session_id: Optional[str] = "default"
    use_local_llm: Optional[bool] = False
    role: Optional[str] = "general"

@app.post("/api/chat")
async def chamberlain_chat(req: ChatIn, db: Session = Depends(get_db)):
    """Chamberlain chat — fully agentic, reads/writes live DB + Cognito memory."""
    ctx = req.context or ""
    if req.page: ctx += f" | Page: {req.page}"
    if req.project_id: ctx += f" | Active project ID: {req.project_id}"

    # Inject Cognito persistent memory into context
    memory_ctx = recall_all_for_context(req.project_id or None)
    if memory_ctx:
        ctx += memory_ctx

    # Save user message
    session = req.session_id or "default"
    db.add(ChatMessage(id=new_id(), session_id=session, role="user", content=req.message,
                       context=req.project_id or "general"))
    db.commit()

    response, updated_history = await _chamberlain_agentic(req.message, req.history, ctx, db)

    # Auto-extract memorable facts from this session
    try:
        from app.memory import extract_and_store_memories
        extract_and_store_memories(req.message + " " + response, req.project_id or None)
    except Exception:
        pass

    # Save assistant response
    db.add(ChatMessage(id=new_id(), session_id=session, role="assistant", content=response,
                       context=req.project_id or "general"))
    db.commit()

    return {"response": response, "reply": response, "session_id": session, "history": updated_history[-12:]}


@app.post("/api/chamberlain/insight")
async def chamberlain_page_insight(
    page: str = Form(...),
    project_id: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    """
    Called when user navigates to a page — Chamberlain proactively reviews data
    and surfaces the most important insight for that module.
    """
    prompt = f"""I'm viewing the '{page}' section of MasterBuilder.
{f'Focused on project ID {project_id}.' if project_id else 'Viewing all projects.'}
Pull the relevant data and give me a 1-2 sentence proactive insight: what needs my attention most right now?
Be specific. Name projects, people, numbers. Flag anything overdue, at-risk, or needing action."""

    insight, _ = await _chamberlain_agentic(prompt, [], f"Proactive insight for {page}", db)
    return {"insight": insight, "page": page}


# ============================================================
# SPA CATCH-ALL — MUST BE ABSOLUTE LAST ROUTE IN FILE
# Any route registered after this will be shadowed
# ============================================================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)

from fastapi.responses import FileResponse as _FileResponse

@app.get("/", include_in_schema=False)
async def serve_root():
    index = FRONTEND_DIST / "index.html"
    if index.exists():
        return _FileResponse(str(index))
    return {"message": "MasterBuilder API running. Frontend not built yet."}

@app.get("/{full_path:path}", include_in_schema=False)
async def serve_spa(full_path: str):
    """SPA fallback — serves React index.html for all non-API frontend routes."""
    index = FRONTEND_DIST / "index.html"
    if index.exists():
        return _FileResponse(str(index))
    return {"error": "Frontend not built. Run: cd frontend && npm run build"}
