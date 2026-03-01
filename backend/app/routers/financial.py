"""
InstallSure v2 — Financial Spine Router
Covers: CostCodes, BudgetLines, Commitments, VendorBills, Portfolio Rollup
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.models import get_db, new_id, Project, Invoice
from app.models_spine import (
    CostCode, BudgetLine, Commitment, VendorBill,
    EventLog, WorkItem, WorkflowTemplate, WorkflowInstance
)
import hashlib, json

router = APIRouter(prefix="/api/v2", tags=["financial_spine"])

# ── helpers ──────────────────────────────────────────────────────
def _log(db, project_id, actor, action, entity_type, entity_id, payload):
    raw = json.dumps(payload, default=str)
    h = hashlib.sha256(raw.encode()).hexdigest()
    db.add(EventLog(project_id=project_id, actor=actor, action=action,
                    entity_type=entity_type, entity_id=entity_id,
                    diff_hash=h, payload=payload))

# ═══════════════════════════════════════════════════════
# COST CODES
# ═══════════════════════════════════════════════════════

@router.get("/cost-codes")
def list_cost_codes(category: str = None, db: Session = Depends(get_db)):
    q = db.query(CostCode)
    if category:
        q = q.filter(CostCode.category == category)
    return q.order_by(CostCode.code).all()

@router.post("/cost-codes")
def create_cost_code(code: str, description: str, category: str = "", db: Session = Depends(get_db)):
    cc = CostCode(id=new_id(), code=code, description=description, category=category)
    db.add(cc); db.commit(); db.refresh(cc)
    return cc

# ═══════════════════════════════════════════════════════
# BUDGET LINES
# ═══════════════════════════════════════════════════════

class BudgetLineIn(BaseModel):
    project_id: str
    cost_code: str = ""
    cost_code_id: str = ""
    description: str
    original_amount: float = 0
    notes: str = ""

@router.get("/budget/{project_id}")
def get_budget(project_id: str, db: Session = Depends(get_db)):
    lines = db.query(BudgetLine).filter(BudgetLine.project_id == project_id).all()
    total_original = sum(l.original_amount or 0 for l in lines)
    total_revised = sum(l.revised_amount or 0 for l in lines)
    total_committed = sum(l.committed_amount or 0 for l in lines)
    total_actual = sum(l.actual_amount or 0 for l in lines)
    return {
        "lines": lines,
        "summary": {
            "total_original": round(total_original, 2),
            "total_revised": round(total_revised, 2),
            "total_committed": round(total_committed, 2),
            "total_actual": round(total_actual, 2),
            "variance": round(total_revised - total_actual, 2)
        }
    }

@router.post("/budget")
def create_budget_line(data: BudgetLineIn, db: Session = Depends(get_db)):
    line = BudgetLine(id=new_id(), **data.dict(), revised_amount=data.original_amount)
    db.add(line); db.commit(); db.refresh(line)
    _log(db, data.project_id, "system", "BudgetLineCreated", "budget_line", line.id, data.dict())
    db.commit()
    return line

@router.put("/budget/{line_id}")
def update_budget_line(line_id: str, data: BudgetLineIn, db: Session = Depends(get_db)):
    line = db.query(BudgetLine).filter(BudgetLine.id == line_id).first()
    if not line: raise HTTPException(404)
    for k, v in data.dict().items():
        setattr(line, k, v)
    db.commit(); db.refresh(line)
    return line

@router.delete("/budget/{line_id}")
def delete_budget_line(line_id: str, db: Session = Depends(get_db)):
    line = db.query(BudgetLine).filter(BudgetLine.id == line_id).first()
    if not line: raise HTTPException(404)
    db.delete(line); db.commit()
    return {"ok": True}

# ═══════════════════════════════════════════════════════
# COMMITMENTS (Subcontracts / POs)
# ═══════════════════════════════════════════════════════

class CommitmentIn(BaseModel):
    project_id: str
    commitment_type: str = "subcontract"
    vendor: str
    description: str = ""
    original_amount: float = 0
    retainage_pct: float = 10
    status: str = "draft"
    executed_date: str = ""
    scope_of_work: str = ""
    cost_code_id: str = ""
    line_items: list = []

@router.get("/commitments")
def list_commitments(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(Commitment)
    if project_id:
        q = q.filter(Commitment.project_id == project_id)
    return q.order_by(Commitment.created_at.desc()).all()

@router.post("/commitments")
def create_commitment(data: CommitmentIn, db: Session = Depends(get_db)):
    count = db.query(Commitment).filter(Commitment.project_id == data.project_id).count()
    prefix = "SC" if data.commitment_type == "subcontract" else "PO"
    c = Commitment(id=new_id(), number=f"{prefix}-{count+1:04d}",
                   revised_amount=data.original_amount, **data.dict())
    db.add(c); db.commit(); db.refresh(c)
    _log(db, data.project_id, "system", "CommitmentCreated", "commitment", c.id,
         {"vendor": data.vendor, "amount": data.original_amount})
    db.commit()
    return c

@router.put("/commitments/{id}")
def update_commitment(id: str, data: CommitmentIn, db: Session = Depends(get_db)):
    c = db.query(Commitment).filter(Commitment.id == id).first()
    if not c: raise HTTPException(404)
    for k, v in data.dict().items():
        setattr(c, k, v)
    c.revised_amount = c.original_amount + c.approved_cos_amount
    db.commit(); db.refresh(c)
    return c

@router.delete("/commitments/{id}")
def delete_commitment(id: str, db: Session = Depends(get_db)):
    c = db.query(Commitment).filter(Commitment.id == id).first()
    if not c: raise HTTPException(404)
    db.delete(c); db.commit()
    return {"ok": True}

# ═══════════════════════════════════════════════════════
# VENDOR BILLS
# ═══════════════════════════════════════════════════════

class VendorBillIn(BaseModel):
    project_id: str
    commitment_id: str = ""
    vendor: str
    bill_number: str = ""
    bill_date: str = ""
    due_date: str = ""
    amount: float = 0
    retainage: float = 0
    status: str = "pending"
    cost_code_id: str = ""
    line_items: list = []

@router.get("/vendor-bills")
def list_vendor_bills(project_id: str = None, status: str = None, db: Session = Depends(get_db)):
    q = db.query(VendorBill)
    if project_id:
        q = q.filter(VendorBill.project_id == project_id)
    if status:
        q = q.filter(VendorBill.status == status)
    return q.order_by(VendorBill.created_at.desc()).all()

@router.post("/vendor-bills")
def create_vendor_bill(data: VendorBillIn, db: Session = Depends(get_db)):
    d = data.dict()
    d["net_due"] = round(d["amount"] - d["retainage"], 2)
    b = VendorBill(id=new_id(), **d)
    db.add(b); db.commit(); db.refresh(b)
    _log(db, data.project_id, "system", "VendorBillCreated", "vendor_bill", b.id,
         {"vendor": data.vendor, "amount": data.amount})
    db.commit()
    return b

@router.put("/vendor-bills/{id}")
def update_vendor_bill(id: str, data: VendorBillIn, db: Session = Depends(get_db)):
    b = db.query(VendorBill).filter(VendorBill.id == id).first()
    if not b: raise HTTPException(404)
    for k, v in data.dict().items():
        setattr(b, k, v)
    b.net_due = round(b.amount - b.retainage, 2)
    db.commit(); db.refresh(b)
    return b

# ═══════════════════════════════════════════════════════
# PORTFOLIO DASHBOARD
# ═══════════════════════════════════════════════════════

@router.get("/portfolio")
def portfolio_dashboard(db: Session = Depends(get_db)):
    projects = db.query(Project).filter(Project.status == "active").all()
    result = []
    for p in projects:
        budget_lines = db.query(BudgetLine).filter(BudgetLine.project_id == p.id).all()
        commitments = db.query(Commitment).filter(Commitment.project_id == p.id).all()
        bills = db.query(VendorBill).filter(VendorBill.project_id == p.id).all()
        invoices = db.query(Invoice).filter(Invoice.project_id == p.id).all()
        original_budget = sum(l.original_amount or 0 for l in budget_lines) or p.value or 0
        committed = sum(c.original_amount or 0 for c in commitments)
        billed_out = sum(i.total or 0 for i in invoices)
        paid_out = sum(b.amount or 0 for b in bills if b.status == "paid")
        result.append({
            "id": p.id,
            "name": p.name,
            "type": p.type,
            "status": p.status,
            "original_budget": round(original_budget, 2),
            "committed": round(committed, 2),
            "billed_out": round(billed_out, 2),
            "paid_out": round(paid_out, 2),
            "variance": round(original_budget - committed, 2),
            "client": p.client,
            "pm": p.pm,
            "superintendent": p.superintendent,
        })
    return {
        "projects": result,
        "totals": {
            "total_original_budget": round(sum(r["original_budget"] for r in result), 2),
            "total_committed": round(sum(r["committed"] for r in result), 2),
            "total_billed_out": round(sum(r["billed_out"] for r in result), 2),
        }
    }

# ═══════════════════════════════════════════════════════
# AUDIT / EVENT LOG
# ═══════════════════════════════════════════════════════

@router.get("/audit-log")
def get_audit_log(project_id: str = None, entity_type: str = None,
                  limit: int = 100, db: Session = Depends(get_db)):
    q = db.query(EventLog)
    if project_id:
        q = q.filter(EventLog.project_id == project_id)
    if entity_type:
        q = q.filter(EventLog.entity_type == entity_type)
    return q.order_by(EventLog.timestamp.desc()).limit(limit).all()

# ═══════════════════════════════════════════════════════
# UNIFIED WORK ITEMS
# ═══════════════════════════════════════════════════════

class WorkItemIn(BaseModel):
    project_id: str
    item_type: str  # ISSUE, RFI, SUBMITTAL, TASK, CO
    title: str
    description: str = ""
    status: str = "open"
    priority: str = "medium"
    assignee_id: str = ""
    assignee_name: str = ""
    due_date: str = ""
    plan_sheet_id: str = ""
    pin_x: Optional[float] = None
    pin_y: Optional[float] = None
    ifc_guid: str = ""
    tags: list = []

@router.get("/work-items")
def list_work_items(project_id: str = None, item_type: str = None,
                    status: str = None, db: Session = Depends(get_db)):
    q = db.query(WorkItem)
    if project_id: q = q.filter(WorkItem.project_id == project_id)
    if item_type: q = q.filter(WorkItem.item_type == item_type)
    if status: q = q.filter(WorkItem.status == status)
    return q.order_by(WorkItem.created_at.desc()).all()

@router.post("/work-items")
def create_work_item(data: WorkItemIn, db: Session = Depends(get_db)):
    wi = WorkItem(id=new_id(), **data.dict())
    db.add(wi); db.commit(); db.refresh(wi)
    _log(db, data.project_id, "system", f"{data.item_type}Created",
         "work_item", wi.id, {"title": data.title})
    db.commit()
    return wi

@router.put("/work-items/{id}")
def update_work_item(id: str, data: WorkItemIn, db: Session = Depends(get_db)):
    wi = db.query(WorkItem).filter(WorkItem.id == id).first()
    if not wi: raise HTTPException(404)
    for k, v in data.dict().items():
        setattr(wi, k, v)
    wi.updated_at = datetime.utcnow()
    if data.status == "closed" and not wi.closed_at:
        wi.closed_at = datetime.utcnow()
    db.commit(); db.refresh(wi)
    return wi

@router.delete("/work-items/{id}")
def delete_work_item(id: str, db: Session = Depends(get_db)):
    wi = db.query(WorkItem).filter(WorkItem.id == id).first()
    if not wi: raise HTTPException(404)
    db.delete(wi); db.commit()
    return {"ok": True}

# ═══════════════════════════════════════════════════════
# WORKFLOW TEMPLATES
# ═══════════════════════════════════════════════════════

@router.get("/workflow-templates")
def list_workflow_templates(db: Session = Depends(get_db)):
    return db.query(WorkflowTemplate).all()

@router.post("/workflow-templates")
def create_workflow_template(name: str, item_type: str, steps: str, db: Session = Depends(get_db)):
    import json as _j
    wt = WorkflowTemplate(id=new_id(), name=name, item_type=item_type,
                          steps=_j.loads(steps) if isinstance(steps, str) else steps)
    db.add(wt); db.commit(); db.refresh(wt)
    return wt

@router.post("/workflow-templates/seed")
def seed_default_workflows(db: Session = Depends(get_db)):
    """Seed standard RFI and Submittal workflow templates."""
    defaults = [
        {
            "name": "Standard RFI Workflow",
            "item_type": "RFI",
            "steps": [
                {"name": "Submit", "role": "foreman", "sla_days": 1, "action_options": ["submit"]},
                {"name": "PM Review", "role": "pm", "sla_days": 3, "action_options": ["answer", "escalate", "reject"]},
                {"name": "Architect Response", "role": "architect", "sla_days": 7, "action_options": ["answer", "defer"]},
                {"name": "Close", "role": "pm", "sla_days": 1, "action_options": ["close"]}
            ]
        },
        {
            "name": "Standard Submittal Workflow",
            "item_type": "SUBMITTAL",
            "steps": [
                {"name": "Draft", "role": "sub", "sla_days": 2, "action_options": ["submit"]},
                {"name": "PM Review", "role": "pm", "sla_days": 5, "action_options": ["forward", "reject", "return"]},
                {"name": "Engineer Review", "role": "engineer", "sla_days": 10, "action_options": ["approve", "appv_noted", "reject", "resubmit"]},
                {"name": "Issue", "role": "pm", "sla_days": 1, "action_options": ["issue"]}
            ]
        },
        {
            "name": "Client Change Order Approval",
            "item_type": "CO",
            "steps": [
                {"name": "GC Prepares", "role": "pm", "sla_days": 2, "action_options": ["submit_to_client"]},
                {"name": "Client Review", "role": "client", "sla_days": 5, "action_options": ["approve", "reject", "negotiate"]},
                {"name": "Execute", "role": "pm", "sla_days": 1, "action_options": ["execute"]}
            ]
        }
    ]
    added = 0
    for d in defaults:
        exists = db.query(WorkflowTemplate).filter(WorkflowTemplate.name == d["name"]).first()
        if not exists:
            wt = WorkflowTemplate(id=new_id(), **d)
            db.add(wt); added += 1
    db.commit()
    return {"seeded": added}
