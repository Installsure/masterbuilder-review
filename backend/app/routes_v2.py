"""
InstallSure v2 API Routes
New modules per market-leading spec:
  - Audit/Event Log
  - Financial Spine: CostCodes, BudgetLines, Commitments, VendorBills
  - Workflow Engine
  - Client Portal (Selections, Announcements)
  - Portfolio Dashboard
  - Enhanced EstiCore (cost codes, RSMeans pricing, QB export)
"""
import hashlib, json
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from app.models import get_db, new_id, Project, RFI, Task, ChangeOrder, SafetyIncident, Invoice
from app.models_v2 import (
    EventLog, CostCode, BudgetLine, Commitment, VendorBill,
    WorkflowTemplate, WorkflowInstance, WorkflowStep,
    ClientPortalProject, Selection, ClientAnnouncement, QBSyncLog
)

router = APIRouter(prefix="/api/v2", tags=["InstallSure v2"])

# ──────────────────────────────────────────────────────────────────────────────
# AUDIT / EVENT LOG
# ──────────────────────────────────────────────────────────────────────────────
class EventLogIn(BaseModel):
    actor_id: str = "system"
    actor_name: str = "System"
    action: str
    entity_type: str
    entity_id: str
    project_id: str = ""
    payload: dict = {}

def log_event(db: Session, actor_id: str, actor_name: str, action: str,
              entity_type: str, entity_id: str, project_id: str = "", payload: dict = None):
    """Helper to write an audit event from anywhere in the codebase."""
    p = payload or {}
    diff_hash = hashlib.sha256(json.dumps(p, sort_keys=True, default=str).encode()).hexdigest()
    ev = EventLog(
        id=new_id(), actor_id=actor_id, actor_name=actor_name,
        action=action, entity_type=entity_type, entity_id=entity_id,
        project_id=project_id, diff_hash=diff_hash, payload=p
    )
    db.add(ev); db.commit()
    return ev

@router.get("/audit-log")
def get_audit_log(project_id: str = None, entity_type: str = None,
                  limit: int = 100, db: Session = Depends(get_db)):
    q = db.query(EventLog)
    if project_id: q = q.filter(EventLog.project_id == project_id)
    if entity_type: q = q.filter(EventLog.entity_type == entity_type)
    return q.order_by(EventLog.timestamp.desc()).limit(limit).all()

@router.post("/audit-log")
def write_audit_event(data: EventLogIn, db: Session = Depends(get_db)):
    return log_event(db, data.actor_id, data.actor_name, data.action,
                     data.entity_type, data.entity_id, data.project_id, data.payload)

# ──────────────────────────────────────────────────────────────────────────────
# COST CODES
# ──────────────────────────────────────────────────────────────────────────────
class CostCodeIn(BaseModel):
    project_id: str
    code: str
    description: str
    division: str = ""
    unit: str = "LS"
    budget_qty: float = 0
    budget_unit_cost: float = 0

@router.get("/cost-codes")
def list_cost_codes(project_id: str, db: Session = Depends(get_db)):
    return db.query(CostCode).filter(CostCode.project_id == project_id).order_by(CostCode.code).all()

@router.post("/cost-codes")
def create_cost_code(data: CostCodeIn, db: Session = Depends(get_db)):
    cc = CostCode(id=new_id(), **data.dict())
    db.add(cc); db.commit(); db.refresh(cc)
    return cc

@router.delete("/cost-codes/{id}")
def delete_cost_code(id: str, db: Session = Depends(get_db)):
    cc = db.query(CostCode).filter(CostCode.id == id).first()
    if not cc: raise HTTPException(404)
    db.delete(cc); db.commit()
    return {"deleted": True}

@router.post("/cost-codes/{project_id}/seed-csi")
def seed_csi_cost_codes(project_id: str, db: Session = Depends(get_db)):
    """Seed CSI MasterFormat divisions for a project."""
    existing = db.query(CostCode).filter(CostCode.project_id == project_id).count()
    if existing > 0:
        return {"message": "Cost codes already seeded", "count": existing}
    CSI_DIVISIONS = [
        ("01-10-00","General Requirements - Summary","01 - General Requirements"),
        ("03-10-00","Concrete Forming","03 - Concrete"),
        ("03-20-00","Concrete Reinforcing","03 - Concrete"),
        ("03-30-00","Cast-In-Place Concrete","03 - Concrete"),
        ("04-20-00","Unit Masonry","04 - Masonry"),
        ("05-10-00","Structural Metal Framing","05 - Metals"),
        ("05-30-00","Metal Decking","05 - Metals"),
        ("06-10-00","Rough Carpentry","06 - Wood & Plastics"),
        ("06-20-00","Finish Carpentry","06 - Wood & Plastics"),
        ("07-10-00","Dampproofing & Waterproofing","07 - Thermal & Moisture"),
        ("07-20-00","Thermal Protection / Insulation","07 - Thermal & Moisture"),
        ("07-30-00","Steep Slope Roofing","07 - Thermal & Moisture"),
        ("07-40-00","Low Slope Roofing","07 - Thermal & Moisture"),
        ("07-90-00","Joint Protection / Caulking","07 - Thermal & Moisture"),
        ("08-10-00","Doors & Frames","08 - Openings"),
        ("08-40-00","Entrances & Storefronts","08 - Openings"),
        ("08-50-00","Windows","08 - Openings"),
        ("09-20-00","Gypsum Board Assemblies","09 - Finishes"),
        ("09-30-00","Tiling","09 - Finishes"),
        ("09-50-00","Ceilings","09 - Finishes"),
        ("09-60-00","Flooring","09 - Finishes"),
        ("09-90-00","Painting & Coatings","09 - Finishes"),
        ("10-00-00","Specialties","10 - Specialties"),
        ("22-00-00","Plumbing","22 - Plumbing"),
        ("23-00-00","HVAC","23 - HVAC"),
        ("26-00-00","Electrical","26 - Electrical"),
        ("31-00-00","Earthwork","31 - Earthwork"),
        ("32-10-00","Paving & Surfacing","32 - Exterior Improvements"),
        ("32-30-00","Landscaping","32 - Exterior Improvements"),
        ("33-00-00","Utilities","33 - Utilities"),
    ]
    added = 0
    for code, desc, div in CSI_DIVISIONS:
        db.add(CostCode(id=new_id(), project_id=project_id, code=code, description=desc, division=div))
        added += 1
    db.commit()
    return {"seeded": added}

# ──────────────────────────────────────────────────────────────────────────────
# BUDGET LINES
# ──────────────────────────────────────────────────────────────────────────────
class BudgetLineIn(BaseModel):
    project_id: str
    cost_code_id: str = ""
    description: str
    original_amount: float = 0

@router.get("/budget")
def get_budget(project_id: str, db: Session = Depends(get_db)):
    lines = db.query(BudgetLine).filter(BudgetLine.project_id == project_id).all()
    total_original = sum(l.original_amount or 0 for l in lines)
    total_revised = sum(l.revised_amount or 0 for l in lines)
    total_committed = sum(l.committed_amount or 0 for l in lines)
    total_actual = sum(l.actual_cost or 0 for l in lines)
    return {
        "lines": lines,
        "summary": {
            "original": round(total_original, 2),
            "revised": round(total_revised, 2),
            "committed": round(total_committed, 2),
            "actual": round(total_actual, 2),
            "variance": round(total_revised - total_committed, 2),
        }
    }

@router.post("/budget")
def create_budget_line(data: BudgetLineIn, db: Session = Depends(get_db)):
    line = BudgetLine(
        id=new_id(), project_id=data.project_id, cost_code_id=data.cost_code_id,
        description=data.description, original_amount=data.original_amount,
        revised_amount=data.original_amount  # starts equal
    )
    db.add(line); db.commit(); db.refresh(line)
    return line

@router.put("/budget/{id}")
def update_budget_line(id: str, data: dict, db: Session = Depends(get_db)):
    line = db.query(BudgetLine).filter(BudgetLine.id == id).first()
    if not line: raise HTTPException(404)
    for k, v in data.items():
        if hasattr(line, k): setattr(line, k, v)
    line.updated_at = datetime.utcnow()
    db.commit(); db.refresh(line)
    return line

# ──────────────────────────────────────────────────────────────────────────────
# COMMITMENTS
# ──────────────────────────────────────────────────────────────────────────────
class CommitmentIn(BaseModel):
    project_id: str
    commitment_type: str = "subcontract"
    title: str
    vendor: str = ""
    vendor_email: str = ""
    original_amount: float = 0
    retention_pct: float = 10
    scope_of_work: str = ""
    start_date: str = ""
    end_date: str = ""

@router.get("/commitments")
def list_commitments(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(Commitment)
    if project_id: q = q.filter(Commitment.project_id == project_id)
    return q.order_by(Commitment.created_at.desc()).all()

@router.post("/commitments")
def create_commitment(data: CommitmentIn, db: Session = Depends(get_db)):
    count = db.query(Commitment).filter(Commitment.project_id == data.project_id).count()
    prefix = "SC" if data.commitment_type == "subcontract" else "PO"
    d = data.dict()
    d["number"] = f"{prefix}-{count+1:04d}"
    d["total_amount"] = d["original_amount"]
    c = Commitment(id=new_id(), **d)
    db.add(c); db.commit(); db.refresh(c)
    return c

@router.put("/commitments/{id}")
def update_commitment(id: str, data: dict, db: Session = Depends(get_db)):
    c = db.query(Commitment).filter(Commitment.id == id).first()
    if not c: raise HTTPException(404)
    for k, v in data.items():
        if hasattr(c, k): setattr(c, k, v)
    c.total_amount = (c.original_amount or 0) + (c.approved_cos or 0)
    c.updated_at = datetime.utcnow()
    db.commit(); db.refresh(c)
    return c

@router.delete("/commitments/{id}")
def void_commitment(id: str, db: Session = Depends(get_db)):
    c = db.query(Commitment).filter(Commitment.id == id).first()
    if not c: raise HTTPException(404)
    c.status = "void"
    db.commit()
    return {"voided": True}

# ──────────────────────────────────────────────────────────────────────────────
# VENDOR BILLS
# ──────────────────────────────────────────────────────────────────────────────
class VendorBillIn(BaseModel):
    project_id: str
    commitment_id: str = ""
    number: str = ""
    vendor: str = ""
    bill_date: str = ""
    due_date: str = ""
    subtotal: float = 0
    retention_pct: float = 10
    tax_amount: float = 0
    line_items: list = []
    notes: str = ""

@router.get("/vendor-bills")
def list_vendor_bills(project_id: str = None, status: str = None, db: Session = Depends(get_db)):
    q = db.query(VendorBill)
    if project_id: q = q.filter(VendorBill.project_id == project_id)
    if status: q = q.filter(VendorBill.status == status)
    return q.order_by(VendorBill.created_at.desc()).all()

@router.post("/vendor-bills")
def create_vendor_bill(data: VendorBillIn, db: Session = Depends(get_db)):
    d = data.dict()
    retention = d["subtotal"] * (d.pop("retention_pct", 10) / 100)
    d["retention_amt"] = round(retention, 2)
    d["total"] = round(d["subtotal"] + d["tax_amount"], 2)
    d["net_due"] = round(d["total"] - retention, 2)
    bill = VendorBill(id=new_id(), **d)
    db.add(bill); db.commit(); db.refresh(bill)
    return bill

@router.put("/vendor-bills/{id}/approve")
def approve_vendor_bill(id: str, approved_by: str = "Manager", db: Session = Depends(get_db)):
    bill = db.query(VendorBill).filter(VendorBill.id == id).first()
    if not bill: raise HTTPException(404)
    bill.status = "approved"
    db.commit(); db.refresh(bill)
    return bill

# ──────────────────────────────────────────────────────────────────────────────
# WORKFLOW ENGINE
# ──────────────────────────────────────────────────────────────────────────────
class WorkflowTemplateIn(BaseModel):
    name: str
    entity_type: str
    steps: list

@router.get("/workflow-templates")
def list_workflow_templates(db: Session = Depends(get_db)):
    return db.query(WorkflowTemplate).filter(WorkflowTemplate.active == True).all()

@router.post("/workflow-templates")
def create_workflow_template(data: WorkflowTemplateIn, db: Session = Depends(get_db)):
    t = WorkflowTemplate(id=new_id(), **data.dict())
    db.add(t); db.commit(); db.refresh(t)
    return t

@router.post("/workflow/start")
def start_workflow(template_id: str, entity_type: str, entity_id: str,
                   project_id: str, db: Session = Depends(get_db)):
    """Start a workflow instance for an entity (RFI, Submittal, CO, etc.)."""
    template = db.query(WorkflowTemplate).filter(WorkflowTemplate.id == template_id).first()
    if not template: raise HTTPException(404, "Template not found")

    instance = WorkflowInstance(
        id=new_id(), template_id=template_id, entity_type=entity_type,
        entity_id=entity_id, project_id=project_id, status="active"
    )
    db.add(instance)

    for i, step_def in enumerate(template.steps or []):
        step = WorkflowStep(
            id=new_id(), instance_id=instance.id, step_index=i,
            step_name=step_def.get("name", f"Step {i+1}"),
            assigned_to=step_def.get("role", ""),
            action=step_def.get("action", "review"),
            status="pending" if i == 0 else "waiting"
        )
        db.add(step)

    db.commit(); db.refresh(instance)
    return instance

@router.get("/workflow/instances")
def list_workflow_instances(project_id: str = None, entity_id: str = None, db: Session = Depends(get_db)):
    q = db.query(WorkflowInstance)
    if project_id: q = q.filter(WorkflowInstance.project_id == project_id)
    if entity_id: q = q.filter(WorkflowInstance.entity_id == entity_id)
    return q.order_by(WorkflowInstance.started_at.desc()).all()

@router.post("/workflow/steps/{step_id}/advance")
def advance_workflow_step(step_id: str, response: str = "", action: str = "approve",
                          db: Session = Depends(get_db)):
    """Advance a workflow step (approve/reject/skip)."""
    step = db.query(WorkflowStep).filter(WorkflowStep.id == step_id).first()
    if not step: raise HTTPException(404)
    step.status = "complete"
    step.completed_at = datetime.utcnow()
    step.response = response

    # Activate next step
    next_step = db.query(WorkflowStep).filter(
        WorkflowStep.instance_id == step.instance_id,
        WorkflowStep.step_index == step.step_index + 1
    ).first()
    if next_step:
        next_step.status = "pending"
    else:
        # All steps done — close instance
        instance = db.query(WorkflowInstance).filter(WorkflowInstance.id == step.instance_id).first()
        if instance:
            instance.status = "complete"
            instance.completed_at = datetime.utcnow()

    db.commit(); db.refresh(step)
    return step

# ──────────────────────────────────────────────────────────────────────────────
# CLIENT PORTAL
# ──────────────────────────────────────────────────────────────────────────────
class ClientPortalIn(BaseModel):
    project_id: str
    client_name: str = ""
    client_email: str = ""
    client_phone: str = ""
    portal_enabled: bool = True
    show_budget: bool = False
    show_schedule: bool = True
    show_photos: bool = True
    welcome_message: str = ""

@router.get("/portal/{project_id}")
def get_portal_config(project_id: str, db: Session = Depends(get_db)):
    p = db.query(ClientPortalProject).filter(ClientPortalProject.project_id == project_id).first()
    if not p: raise HTTPException(404, "Portal not configured")
    return p

@router.post("/portal")
def create_or_update_portal(data: ClientPortalIn, db: Session = Depends(get_db)):
    p = db.query(ClientPortalProject).filter(ClientPortalProject.project_id == data.project_id).first()
    if p:
        for k, v in data.dict().items(): setattr(p, k, v)
    else:
        p = ClientPortalProject(id=new_id(), **data.dict())
        db.add(p)
    db.commit(); db.refresh(p)
    return p

@router.get("/portal/{project_id}/summary")
def get_portal_summary(project_id: str, db: Session = Depends(get_db)):
    """Public-facing summary for client portal view."""
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project: raise HTTPException(404)
    portal = db.query(ClientPortalProject).filter(ClientPortalProject.project_id == project_id).first()
    if not portal or not portal.portal_enabled:
        raise HTTPException(403, "Portal not enabled for this project")

    selections = db.query(Selection).filter(Selection.project_id == project_id).all()
    announcements = db.query(ClientAnnouncement).filter(
        ClientAnnouncement.project_id == project_id
    ).order_by(ClientAnnouncement.created_at.desc()).limit(10).all()
    open_rfis = db.query(RFI).filter(RFI.project_id == project_id, RFI.status == "open").count()

    return {
        "project": {"name": project.name, "status": project.status, "client": project.client,
                    "start_date": project.start_date, "end_date": project.end_date},
        "portal_config": portal,
        "selections": {"total": len(selections), "pending": sum(1 for s in selections if s.status=="pending"),
                       "approved": sum(1 for s in selections if s.status=="approved"), "items": selections},
        "announcements": announcements,
        "open_rfis": open_rfis,
    }

# ──────────────────────────────────────────────────────────────────────────────
# SELECTIONS / ALLOWANCES
# ──────────────────────────────────────────────────────────────────────────────
class SelectionIn(BaseModel):
    project_id: str
    category: str
    title: str
    description: str = ""
    allowance_amount: float = 0
    deadline: str = ""

class SelectionUpdateIn(BaseModel):
    selected_item: str = ""
    selected_vendor: str = ""
    selected_cost: float = 0
    client_notes: str = ""
    status: str = "selected"

@router.get("/selections")
def list_selections(project_id: str, db: Session = Depends(get_db)):
    items = db.query(Selection).filter(Selection.project_id == project_id).order_by(Selection.category, Selection.title).all()
    total_allowance = sum(s.allowance_amount or 0 for s in items)
    total_selected = sum(s.selected_cost or 0 for s in items if s.selected_cost)
    total_overage = sum(s.overage_amount or 0 for s in items)
    return {"selections": items, "summary": {"total_allowance": total_allowance,
            "total_selected": total_selected, "total_overage": total_overage}}

@router.post("/selections")
def create_selection(data: SelectionIn, db: Session = Depends(get_db)):
    s = Selection(id=new_id(), **data.dict())
    db.add(s); db.commit(); db.refresh(s)
    return s

@router.put("/selections/{id}")
def update_selection(id: str, data: SelectionUpdateIn, db: Session = Depends(get_db)):
    s = db.query(Selection).filter(Selection.id == id).first()
    if not s: raise HTTPException(404)
    for k, v in data.dict().items(): setattr(s, k, v)
    # Calculate overage
    if s.selected_cost and s.allowance_amount:
        s.overage_amount = round(s.selected_cost - s.allowance_amount, 2)
    s.updated_at = datetime.utcnow()
    db.commit(); db.refresh(s)
    return s

@router.put("/selections/{id}/approve")
def approve_selection(id: str, approved_by: str = "PM", db: Session = Depends(get_db)):
    s = db.query(Selection).filter(Selection.id == id).first()
    if not s: raise HTTPException(404)
    s.status = "approved"
    s.approved_by = approved_by
    s.approved_date = datetime.utcnow().strftime("%Y-%m-%d")
    db.commit(); db.refresh(s)
    return s

# ──────────────────────────────────────────────────────────────────────────────
# CLIENT ANNOUNCEMENTS
# ──────────────────────────────────────────────────────────────────────────────
class AnnouncementIn(BaseModel):
    project_id: str
    title: str
    body: str = ""
    author: str = "Tony Lesso"
    pinned: bool = False

@router.get("/announcements")
def list_announcements(project_id: str, db: Session = Depends(get_db)):
    return db.query(ClientAnnouncement).filter(
        ClientAnnouncement.project_id == project_id
    ).order_by(ClientAnnouncement.pinned.desc(), ClientAnnouncement.created_at.desc()).all()

@router.post("/announcements")
def create_announcement(data: AnnouncementIn, db: Session = Depends(get_db)):
    a = ClientAnnouncement(id=new_id(), **data.dict())
    db.add(a); db.commit(); db.refresh(a)
    return a

@router.delete("/announcements/{id}")
def delete_announcement(id: str, db: Session = Depends(get_db)):
    a = db.query(ClientAnnouncement).filter(ClientAnnouncement.id == id).first()
    if not a: raise HTTPException(404)
    db.delete(a); db.commit()
    return {"deleted": True}

# ──────────────────────────────────────────────────────────────────────────────
# PORTFOLIO DASHBOARD
# ──────────────────────────────────────────────────────────────────────────────
@router.get("/portfolio")
def portfolio_dashboard(db: Session = Depends(get_db)):
    """Multi-project rollup — the GC portfolio view."""
    projects = db.query(Project).filter(Project.status.in_(["active", "bidding"])).all()
    portfolio = []
    for p in projects:
        open_tasks = db.query(Task).filter(Task.project_id == p.id, Task.status.in_(["open","in_progress"])).count()
        open_rfis = db.query(RFI).filter(RFI.project_id == p.id, RFI.status == "open").count()
        pending_cos = db.query(ChangeOrder).filter(ChangeOrder.project_id == p.id, ChangeOrder.status == "pending").count()
        open_safety = db.query(SafetyIncident).filter(SafetyIncident.project_id == p.id, SafetyIncident.status == "open").count()
        commitments = db.query(Commitment).filter(Commitment.project_id == p.id, Commitment.status.in_(["executed","complete"])).all()
        total_committed = sum(c.total_amount or 0 for c in commitments)
        budget_lines = db.query(BudgetLine).filter(BudgetLine.project_id == p.id).all()
        total_budget = sum(b.original_amount or 0 for b in budget_lines)
        pending_bills = db.query(VendorBill).filter(VendorBill.project_id == p.id, VendorBill.status == "received").count()

        health_score = 100
        if open_safety > 0: health_score -= 20
        if open_rfis > 5: health_score -= 10
        if pending_cos > 3: health_score -= 10
        if open_tasks > 20: health_score -= 5

        portfolio.append({
            "id": p.id, "name": p.name, "status": p.status, "type": p.type,
            "contract_value": p.value, "client": p.client, "pm": p.pm,
            "superintendent": p.superintendent, "city": p.city, "state": p.state,
            "start_date": p.start_date, "end_date": p.end_date,
            "open_tasks": open_tasks, "open_rfis": open_rfis,
            "pending_cos": pending_cos, "open_safety": open_safety,
            "total_committed": round(total_committed, 0),
            "total_budget": round(total_budget, 0),
            "pending_bills": pending_bills,
            "health_score": max(0, health_score),
        })

    # Overall totals
    total_value = sum(p["contract_value"] or 0 for p in portfolio)
    total_committed_all = sum(p["total_committed"] for p in portfolio)
    total_open_safety = sum(p["open_safety"] for p in portfolio)
    total_open_rfis = sum(p["open_rfis"] for p in portfolio)
    total_pending_cos = sum(p["pending_cos"] for p in portfolio)

    return {
        "projects": portfolio,
        "totals": {
            "project_count": len(portfolio),
            "total_contract_value": round(total_value, 0),
            "total_committed": round(total_committed_all, 0),
            "open_safety_issues": total_open_safety,
            "open_rfis": total_open_rfis,
            "pending_cos": total_pending_cos,
        }
    }

# ──────────────────────────────────────────────────────────────────────────────
# ESTICORE ENHANCED — Cost code integration + QB export
# ──────────────────────────────────────────────────────────────────────────────
@router.get("/esticore/database-summary")
def esticore_database_summary(db: Session = Depends(get_db)):
    """Summary stats of the EstiCore cost database."""
    from app.esticore import EsticoreCostItem
    import sqlalchemy as sa
    total = db.query(EsticoreCostItem).count()
    cats = db.execute(sa.text("SELECT category, COUNT(*) as cnt FROM esticore_cost_items GROUP BY category ORDER BY cnt DESC")).fetchall()
    regions = db.execute(sa.text("SELECT region, COUNT(*) as cnt FROM esticore_cost_items GROUP BY region")).fetchall()
    return {
        "total_items": total,
        "categories": [{"category": r[0], "count": r[1]} for r in cats],
        "regions": [{"region": r[0], "count": r[1]} for r in regions],
    }

@router.post("/esticore/export-to-budget")
def export_estimate_to_budget(estimate_id: str, project_id: str, db: Session = Depends(get_db)):
    """Convert an EstiCore estimate's line items into budget lines."""
    from app.models import Estimate
    est = db.query(Estimate).filter(Estimate.id == estimate_id).first()
    if not est: raise HTTPException(404, "Estimate not found")
    created = 0
    for item in (est.line_items or []):
        line = BudgetLine(
            id=new_id(), project_id=project_id, description=item.get("description", "Item"),
            original_amount=float(item.get("labor", 0)) + float(item.get("material", 0)),
            revised_amount=float(item.get("labor", 0)) + float(item.get("material", 0)),
        )
        db.add(line)
        created += 1
    db.commit()
    return {"budget_lines_created": created, "estimate_id": estimate_id}

@router.post("/esticore/queue-for-qb")
def queue_estimate_for_qb(estimate_id: str, company_id: str = "default", db: Session = Depends(get_db)):
    """Queue an approved estimate to be exported to QuickBooks Desktop."""
    log = QBSyncLog(
        id=new_id(), company_id=company_id, direction="export",
        entity_type="invoice_export", entity_id=estimate_id, status="pending"
    )
    db.add(log); db.commit()
    return {"queued": True, "log_id": log.id, "message": "Will sync on next QBWC poll"}

# ──────────────────────────────────────────────────────────────────────────────
# DEFAULT WORKFLOW TEMPLATES SEEDER
# ──────────────────────────────────────────────────────────────────────────────
@router.post("/workflow-templates/seed")
def seed_default_workflows(db: Session = Depends(get_db)):
    existing = db.query(WorkflowTemplate).count()
    if existing > 0:
        return {"message": "Workflows already seeded", "count": existing}
    defaults = [
        {
            "name": "RFI Routing (3-Step)",
            "entity_type": "rfi",
            "steps": [
                {"name": "GC Review", "role": "superintendent", "action": "review", "sla_hours": 24},
                {"name": "Architect Response", "role": "architect", "action": "respond", "sla_hours": 72},
                {"name": "GC Acknowledge", "role": "pm", "action": "acknowledge", "sla_hours": 24},
            ]
        },
        {
            "name": "Submittal Review (Multi-Step)",
            "entity_type": "submittal",
            "steps": [
                {"name": "GC QA Check", "role": "superintendent", "action": "review", "sla_hours": 48},
                {"name": "Architect Review", "role": "architect", "action": "approve", "sla_hours": 120},
                {"name": "Engineer Review", "role": "engineer", "action": "approve", "sla_hours": 72},
                {"name": "GC Distribute", "role": "pm", "action": "acknowledge", "sla_hours": 24},
            ]
        },
        {
            "name": "Client Change Order Approval",
            "entity_type": "co_client",
            "steps": [
                {"name": "GC Prepare", "role": "pm", "action": "review", "sla_hours": 24},
                {"name": "Client Approval", "role": "client", "action": "approve", "sla_hours": 120},
                {"name": "GC Execute", "role": "superintendent", "action": "acknowledge", "sla_hours": 24},
            ]
        },
    ]
    added = 0
    for d in defaults:
        t = WorkflowTemplate(id=new_id(), **d)
        db.add(t); added += 1
    db.commit()
    return {"seeded": added}
