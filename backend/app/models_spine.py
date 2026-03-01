"""
InstallSure v2 — Project Data Spine Models
Adds: CostCode, BudgetLine, Commitment, VendorBill, EventLog,
      WorkItem (unified), ClientPortalUser, Selection, Allowance,
      WorkflowTemplate, WorkflowInstance, WorkflowStep
"""
from sqlalchemy import Column, String, Float, Integer, Text, JSON, DateTime, Boolean, ForeignKey
from app.models import Base, engine, new_id
from datetime import datetime


# ─────────────────────────────────────────────
# FINANCIAL SPINE
# ─────────────────────────────────────────────

class CostCode(Base):
    __tablename__ = "cost_codes"
    id = Column(String, primary_key=True, default=new_id)
    code = Column(String, nullable=False, unique=True)   # e.g. 03-000
    description = Column(String)
    category = Column(String)                            # concrete, framing, mep, etc.
    parent_code = Column(String)                         # for nested codes
    created_at = Column(DateTime, default=datetime.utcnow)


class BudgetLine(Base):
    __tablename__ = "budget_lines"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    cost_code_id = Column(String, ForeignKey("cost_codes.id"))
    cost_code = Column(String)
    description = Column(String)
    original_amount = Column(Float, default=0)
    revised_amount = Column(Float, default=0)      # after COs
    committed_amount = Column(Float, default=0)    # sum of commitments
    actual_amount = Column(Float, default=0)       # invoiced/paid
    forecast_amount = Column(Float, default=0)
    variance = Column(Float, default=0)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


class Commitment(Base):
    __tablename__ = "commitments"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    commitment_type = Column(String, default="subcontract")  # subcontract, po
    number = Column(String)
    vendor = Column(String)
    description = Column(Text)
    original_amount = Column(Float, default=0)
    approved_cos_amount = Column(Float, default=0)
    revised_amount = Column(Float, default=0)
    invoiced_amount = Column(Float, default=0)
    retainage_pct = Column(Float, default=10)
    retainage_held = Column(Float, default=0)
    status = Column(String, default="draft")  # draft, executed, complete, void
    executed_date = Column(String)
    scope_of_work = Column(Text)
    cost_code_id = Column(String, ForeignKey("cost_codes.id"))
    line_items = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)


class VendorBill(Base):
    __tablename__ = "vendor_bills"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    commitment_id = Column(String, ForeignKey("commitments.id"))
    vendor = Column(String)
    bill_number = Column(String)
    bill_date = Column(String)
    due_date = Column(String)
    amount = Column(Float, default=0)
    retainage = Column(Float, default=0)
    net_due = Column(Float, default=0)
    status = Column(String, default="pending")  # pending, approved, paid, disputed
    cost_code_id = Column(String, ForeignKey("cost_codes.id"))
    qb_sync_status = Column(String, default="pending")  # pending, synced, error
    qb_txn_id = Column(String)
    line_items = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)


# ─────────────────────────────────────────────
# AUDIT / EVENT LOG (append-only)
# ─────────────────────────────────────────────

class EventLog(Base):
    __tablename__ = "event_log"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String)
    actor = Column(String)           # user/system name
    action = Column(String)          # DocumentUploaded, RfiAnswered, etc.
    entity_type = Column(String)     # rfi, co, task, document
    entity_id = Column(String)
    diff_hash = Column(String)       # SHA256 of payload for tamper detection
    payload = Column(JSON)           # full snapshot of change
    timestamp = Column(DateTime, default=datetime.utcnow)
    # No updates allowed — insert only


# ─────────────────────────────────────────────
# UNIFIED WORK ITEM
# ─────────────────────────────────────────────

class WorkItem(Base):
    """Universal work item: extends Task/RFI/Submittal/CO with type tag."""
    __tablename__ = "work_items"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    item_type = Column(String, nullable=False)  # ISSUE, RFI, SUBMITTAL, TASK, CO
    title = Column(String, nullable=False)
    description = Column(Text)
    status = Column(String, default="open")
    priority = Column(String, default="medium")
    assignee_id = Column(String)
    assignee_name = Column(String)
    due_date = Column(String)
    closed_at = Column(DateTime)
    # Sheet pin
    plan_sheet_id = Column(String, ForeignKey("plan_sheets.id"))
    pin_x = Column(Float)
    pin_y = Column(Float)
    # Model pin (BIM)
    ifc_guid = Column(String)
    ifc_viewpoint = Column(JSON)   # {camera, sectionPlanes}
    photos = Column(JSON)
    tags = Column(JSON)
    workflow_instance_id = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# ─────────────────────────────────────────────
# WORKFLOW ENGINE
# ─────────────────────────────────────────────

class WorkflowTemplate(Base):
    __tablename__ = "workflow_templates"
    id = Column(String, primary_key=True, default=new_id)
    name = Column(String, nullable=False)
    item_type = Column(String)       # RFI, SUBMITTAL, CO, etc.
    steps = Column(JSON)             # [{name, role, action_options, sla_days}]
    created_at = Column(DateTime, default=datetime.utcnow)


class WorkflowInstance(Base):
    __tablename__ = "workflow_instances"
    id = Column(String, primary_key=True, default=new_id)
    template_id = Column(String, ForeignKey("workflow_templates.id"))
    entity_type = Column(String)
    entity_id = Column(String)
    project_id = Column(String, ForeignKey("projects.id"))
    current_step = Column(Integer, default=0)
    status = Column(String, default="active")  # active, complete, rejected, escalated
    due_date = Column(String)
    started_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime)
    history = Column(JSON, default=list)  # [{step, actor, action, ts, notes}]


# ─────────────────────────────────────────────
# CLIENT PORTAL (Residential OS)
# ─────────────────────────────────────────────

class ClientPortalUser(Base):
    __tablename__ = "client_portal_users"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    name = Column(String)
    email = Column(String, nullable=False, unique=True)
    phone = Column(String)
    access_token = Column(String)
    active = Column(Boolean, default=True)
    last_login = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)


class Selection(Base):
    """Homeowner selections (fixtures, finishes, appliances)."""
    __tablename__ = "selections"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    category = Column(String)       # flooring, cabinets, fixtures, appliances, etc.
    item = Column(String, nullable=False)
    description = Column(Text)
    allowance = Column(Float, default=0)     # budgeted amount
    selected_cost = Column(Float, default=0) # actual selected cost
    overage = Column(Float, default=0)       # selected_cost - allowance
    vendor = Column(String)
    model_number = Column(String)
    status = Column(String, default="pending")  # pending, selected, approved, ordered
    client_approved = Column(Boolean, default=False)
    client_approved_date = Column(String)
    due_date = Column(String)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)


# ─────────────────────────────────────────────
# QB DESKTOP SYNC LOG
# ─────────────────────────────────────────────

class QBSyncLog(Base):
    __tablename__ = "qb_sync_logs"
    id = Column(String, primary_key=True, default=new_id)
    company_id = Column(String)
    sync_type = Column(String)       # export_invoice, export_bill, export_po, import_payment
    entity_type = Column(String)
    entity_id = Column(String)
    qb_txn_id = Column(String)
    status = Column(String)          # success, error, pending
    error_msg = Column(Text)
    request_xml = Column(Text)
    response_xml = Column(Text)
    synced_at = Column(DateTime, default=datetime.utcnow)


# ─────────────────────────────────────────────
# DOCUMENT / CDE
# ─────────────────────────────────────────────

class DocumentVersion(Base):
    __tablename__ = "document_versions"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    document_id = Column(String, nullable=False)   # logical doc grouping
    filename = Column(String)
    version_label = Column(String, default="1")
    discipline = Column(String)  # architectural, structural, mep, civil
    sheet_set = Column(String)
    file_path = Column(String)
    file_size_mb = Column(Float)
    sha256 = Column(String)
    uploaded_by = Column(String)
    is_current = Column(Boolean, default=True)
    supersedes_id = Column(String)   # previous version id
    tags = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)


def create_spine_tables():
    Base.metadata.create_all(bind=engine)
    print("InstallSure v2 spine tables created.")
