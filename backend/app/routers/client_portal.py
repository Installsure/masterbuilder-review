"""
Client Portal Router — Residential OS
Covers: ClientPortalUsers, Selections/Allowances, Client-facing CO approvals,
        Project timeline feed, Photo feed
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.models import get_db, new_id, Project, ChangeOrder, SitePhoto, DailyReport
from app.models_spine import ClientPortalUser, Selection, EventLog
import hashlib, json, secrets

router = APIRouter(prefix="/api/v2/portal", tags=["client_portal"])


def _log(db, project_id, actor, action, entity_type, entity_id, payload):
    raw = json.dumps(payload, default=str)
    h = hashlib.sha256(raw.encode()).hexdigest()
    db.add(EventLog(project_id=project_id, actor=actor, action=action,
                    entity_type=entity_type, entity_id=entity_id,
                    diff_hash=h, payload=payload))


# ═══════════════════════════════════════════════
# CLIENT PORTAL USERS
# ═══════════════════════════════════════════════

class PortalUserIn(BaseModel):
    project_id: str
    name: str
    email: str
    phone: str = ""

@router.get("/users")
def list_portal_users(project_id: str = None, db: Session = Depends(get_db)):
    q = db.query(ClientPortalUser)
    if project_id:
        q = q.filter(ClientPortalUser.project_id == project_id)
    return q.all()

@router.post("/users")
def create_portal_user(data: PortalUserIn, db: Session = Depends(get_db)):
    token = secrets.token_urlsafe(32)
    u = ClientPortalUser(id=new_id(), access_token=token, **data.dict())
    db.add(u); db.commit(); db.refresh(u)
    _log(db, data.project_id, "system", "ClientPortalUserCreated", "portal_user", u.id,
         {"name": data.name, "email": data.email})
    db.commit()
    return u

@router.delete("/users/{id}")
def delete_portal_user(id: str, db: Session = Depends(get_db)):
    u = db.query(ClientPortalUser).filter(ClientPortalUser.id == id).first()
    if not u: raise HTTPException(404)
    db.delete(u); db.commit()
    return {"ok": True}

@router.post("/users/{id}/reset-token")
def reset_portal_token(id: str, db: Session = Depends(get_db)):
    u = db.query(ClientPortalUser).filter(ClientPortalUser.id == id).first()
    if not u: raise HTTPException(404)
    u.access_token = secrets.token_urlsafe(32)
    db.commit(); db.refresh(u)
    return {"access_token": u.access_token}


# ═══════════════════════════════════════════════
# SELECTIONS / ALLOWANCES
# ═══════════════════════════════════════════════

class SelectionIn(BaseModel):
    project_id: str
    category: str
    item: str
    description: str = ""
    allowance: float = 0
    selected_cost: float = 0
    vendor: str = ""
    model_number: str = ""
    status: str = "pending"
    due_date: str = ""
    notes: str = ""

@router.get("/selections")
def list_selections(project_id: str = None, status: str = None, db: Session = Depends(get_db)):
    q = db.query(Selection)
    if project_id: q = q.filter(Selection.project_id == project_id)
    if status: q = q.filter(Selection.status == status)
    return q.order_by(Selection.category, Selection.item).all()

@router.get("/selections/{project_id}/summary")
def selections_summary(project_id: str, db: Session = Depends(get_db)):
    items = db.query(Selection).filter(Selection.project_id == project_id).all()
    total_allowance = sum(s.allowance or 0 for s in items)
    total_selected = sum(s.selected_cost or 0 for s in items)
    pending = [s for s in items if s.status == "pending"]
    approved = [s for s in items if s.client_approved]
    return {
        "total_allowance": round(total_allowance, 2),
        "total_selected": round(total_selected, 2),
        "total_overage": round(total_selected - total_allowance, 2),
        "pending_count": len(pending),
        "approved_count": len(approved),
        "total_count": len(items),
    }

@router.post("/selections")
def create_selection(data: SelectionIn, db: Session = Depends(get_db)):
    d = data.dict()
    d["overage"] = round(d["selected_cost"] - d["allowance"], 2)
    s = Selection(id=new_id(), **d)
    db.add(s); db.commit(); db.refresh(s)
    return s

@router.put("/selections/{id}")
def update_selection(id: str, data: SelectionIn, db: Session = Depends(get_db)):
    s = db.query(Selection).filter(Selection.id == id).first()
    if not s: raise HTTPException(404)
    for k, v in data.dict().items():
        setattr(s, k, v)
    s.overage = round((s.selected_cost or 0) - (s.allowance or 0), 2)
    db.commit(); db.refresh(s)
    return s

@router.post("/selections/{id}/approve")
def client_approve_selection(id: str, approved_by: str = "client", db: Session = Depends(get_db)):
    s = db.query(Selection).filter(Selection.id == id).first()
    if not s: raise HTTPException(404)
    s.client_approved = True
    s.client_approved_date = datetime.utcnow().strftime("%Y-%m-%d")
    s.status = "approved"
    _log(db, s.project_id, approved_by, "SelectionApproved", "selection", id,
         {"item": s.item, "selected_cost": s.selected_cost})
    db.commit(); db.refresh(s)
    return s

@router.delete("/selections/{id}")
def delete_selection(id: str, db: Session = Depends(get_db)):
    s = db.query(Selection).filter(Selection.id == id).first()
    if not s: raise HTTPException(404)
    db.delete(s); db.commit()
    return {"ok": True}


# ═══════════════════════════════════════════════
# CLIENT CO APPROVAL
# ═══════════════════════════════════════════════

@router.post("/change-orders/{co_id}/client-approve")
def client_approve_co(co_id: str, approved_by: str = "client", db: Session = Depends(get_db)):
    co = db.query(ChangeOrder).filter(ChangeOrder.id == co_id).first()
    if not co: raise HTTPException(404)
    co.status = "approved"
    co.approved_by = approved_by
    co.approved_date = datetime.utcnow().strftime("%Y-%m-%d")
    _log(db, co.project_id, approved_by, "ChangeOrderClientApproved", "change_order", co_id,
         {"title": co.title, "amount": co.amount})
    db.commit(); db.refresh(co)
    return co

@router.post("/change-orders/{co_id}/client-reject")
def client_reject_co(co_id: str, reason: str = "", db: Session = Depends(get_db)):
    co = db.query(ChangeOrder).filter(ChangeOrder.id == co_id).first()
    if not co: raise HTTPException(404)
    co.status = "rejected"
    _log(db, co.project_id, "client", "ChangeOrderClientRejected", "change_order", co_id,
         {"title": co.title, "reason": reason})
    db.commit(); db.refresh(co)
    return co


# ═══════════════════════════════════════════════
# PROJECT TIMELINE FEED (client-facing)
# ═══════════════════════════════════════════════

@router.get("/timeline/{project_id}")
def project_timeline(project_id: str, limit: int = 30, db: Session = Depends(get_db)):
    """Returns a merged timeline of daily reports + photos + COs for client portal."""
    reports = db.query(DailyReport).filter(
        DailyReport.project_id == project_id
    ).order_by(DailyReport.date.desc()).limit(limit).all()

    photos = db.query(SitePhoto).filter(
        SitePhoto.project_id == project_id,
        SitePhoto.photo_type.in_(["progress", "drone"])
    ).order_by(SitePhoto.taken_date.desc()).limit(limit).all()

    cos = db.query(ChangeOrder).filter(
        ChangeOrder.project_id == project_id
    ).order_by(ChangeOrder.created_at.desc()).limit(20).all()

    timeline = []
    for r in reports:
        timeline.append({
            "type": "daily_report",
            "date": r.date,
            "title": f"Daily Report — {r.date}",
            "summary": r.work_performed or "",
            "weather": r.weather,
            "crew_count": r.crew_count,
        })
    for p in photos:
        timeline.append({
            "type": "photo",
            "date": p.taken_date,
            "title": p.title or "Progress Photo",
            "file_path": p.file_path,
            "zone": p.zone,
        })
    for co in cos:
        timeline.append({
            "type": "change_order",
            "date": str(co.created_at.date()) if co.created_at else "",
            "title": f"Change Order #{co.number} — {co.title}",
            "amount": co.amount,
            "status": co.status,
        })

    timeline.sort(key=lambda x: x.get("date") or "", reverse=True)
    return {"timeline": timeline[:limit], "project_id": project_id}
