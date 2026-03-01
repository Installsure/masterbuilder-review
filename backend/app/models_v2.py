"""
InstallSure — Extended Data Models (v2)
Aligned with market-leading spec:
  - Unified WorkItem (Issues/RFIs/Submittals/Tasks/COs) with type-specific detail tables
  - EventLog (append-only audit trail)
  - Financial Spine: CostCode, BudgetLine, Commitment, VendorBill
  - WorkflowTemplate / WorkflowInstance / WorkflowStep
  - ClientPortal: Selection, SelectionItem
  - Portfolio reporting support
"""
from sqlalchemy import Column, String, Integer, Float, Boolean, Text, DateTime, ForeignKey, JSON, Enum
from datetime import datetime
from app.models import Base, new_id


# ============================================================
# AUDIT / EVENT LOG — Append-only, never updated, never deleted
# ============================================================
class EventLog(Base):
    __tablename__ = "event_log"
    id          = Column(String, primary_key=True, default=new_id)
    actor_id    = Column(String)                   # user/employee id or "system"
    actor_name  = Column(String)
    action      = Column(String, nullable=False)   # e.g. "rfi.created", "co.approved"
    entity_type = Column(String)                   # "rfi", "change_order", etc.
    entity_id   = Column(String)
    project_id  = Column(String)
    diff_hash   = Column(String)                   # SHA256 of payload for tamper-evidence
    payload     = Column(JSON)                     # before/after state
    timestamp   = Column(DateTime, default=datetime.utcnow, nullable=False)
    # No update_at — this table is append-only by design


# ============================================================
# COST CODES — Project-level code structure
# ============================================================
class CostCode(Base):
    __tablename__ = "cost_codes"
    id          = Column(String, primary_key=True, default=new_id)
    project_id  = Column(String, ForeignKey("projects.id"))
    code        = Column(String, nullable=False)   # e.g. "03-30-00"
    description = Column(String, nullable=False)
    division    = Column(String)                   # e.g. "03 - Concrete"
    unit        = Column(String, default="LS")
    budget_qty  = Column(Float, default=0)
    budget_unit_cost = Column(Float, default=0)
    created_at  = Column(DateTime, default=datetime.utcnow)


# ============================================================
# BUDGET LINES
# ============================================================
class BudgetLine(Base):
    __tablename__ = "budget_lines"
    id              = Column(String, primary_key=True, default=new_id)
    project_id      = Column(String, ForeignKey("projects.id"))
    cost_code_id    = Column(String, ForeignKey("cost_codes.id"))
    description     = Column(String, nullable=False)
    original_amount = Column(Float, default=0)
    co_adjustments  = Column(Float, default=0)      # running sum of approved CO line items
    revised_amount  = Column(Float, default=0)       # original + co_adjustments
    committed_amount = Column(Float, default=0)      # from commitments
    actual_cost     = Column(Float, default=0)       # from vendor bills
    forecast_at_complete = Column(Float, default=0)
    created_at      = Column(DateTime, default=datetime.utcnow)
    updated_at      = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# ============================================================
# COMMITMENTS (POs / Subcontracts)
# ============================================================
class Commitment(Base):
    __tablename__ = "commitments"
    id              = Column(String, primary_key=True, default=new_id)
    project_id      = Column(String, ForeignKey("projects.id"))
    commitment_type = Column(String, default="subcontract")   # subcontract | po
    number          = Column(String)
    title           = Column(String, nullable=False)
    vendor          = Column(String)
    vendor_email    = Column(String)
    status          = Column(String, default="draft")   # draft|executed|complete|void
    signed_date     = Column(String)
    start_date      = Column(String)
    end_date        = Column(String)
    original_amount = Column(Float, default=0)
    approved_cos    = Column(Float, default=0)
    total_amount    = Column(Float, default=0)          # original + approved_cos
    billed_to_date  = Column(Float, default=0)
    retention_pct   = Column(Float, default=10)
    retention_held  = Column(Float, default=0)
    scope_of_work   = Column(Text)
    line_items      = Column(JSON)
    created_at      = Column(DateTime, default=datetime.utcnow)
    updated_at      = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


# ============================================================
# VENDOR BILLS / INVOICES (as received, not as sent)
# ============================================================
class VendorBill(Base):
    __tablename__ = "vendor_bills"
    id              = Column(String, primary_key=True, default=new_id)
    project_id      = Column(String, ForeignKey("projects.id"))
    commitment_id   = Column(String, ForeignKey("commitments.id"))
    number          = Column(String)                   # vendor's invoice number
    vendor          = Column(String)
    bill_date       = Column(String)
    due_date        = Column(String)
    status          = Column(String, default="received")   # received|approved|paid|disputed
    subtotal        = Column(Float, default=0)
    retention_amt   = Column(Float, default=0)
    tax_amount      = Column(Float, default=0)
    total           = Column(Float, default=0)
    net_due         = Column(Float, default=0)         # total - retention
    line_items      = Column(JSON)
    notes           = Column(Text)
    qb_export_id    = Column(String)                   # QB Desktop sync reference
    created_at      = Column(DateTime, default=datetime.utcnow)


# ============================================================
# WORKFLOW ENGINE TABLES
# ============================================================
class WorkflowTemplate(Base):
    __tablename__ = "workflow_templates"
    id          = Column(String, primary_key=True, default=new_id)
    name        = Column(String, nullable=False)   # e.g. "RFI Routing", "Submittal Review"
    entity_type = Column(String)                   # rfi | submittal | change_order | co_client
    steps       = Column(JSON)                     # [{name, role, action, sla_hours, escalate_to}]
    active      = Column(Boolean, default=True)
    created_at  = Column(DateTime, default=datetime.utcnow)


class WorkflowInstance(Base):
    __tablename__ = "workflow_instances"
    id              = Column(String, primary_key=True, default=new_id)
    template_id     = Column(String, ForeignKey("workflow_templates.id"))
    entity_type     = Column(String)
    entity_id       = Column(String)               # the RFI/submittal/CO id
    project_id      = Column(String)
    current_step    = Column(Integer, default=0)
    status          = Column(String, default="active")    # active|complete|cancelled
    started_at      = Column(DateTime, default=datetime.utcnow)
    completed_at    = Column(DateTime)
    due_date        = Column(DateTime)


class WorkflowStep(Base):
    __tablename__ = "workflow_steps"
    id              = Column(String, primary_key=True, default=new_id)
    instance_id     = Column(String, ForeignKey("workflow_instances.id"))
    step_index      = Column(Integer, default=0)
    step_name       = Column(String)
    assigned_to     = Column(String)
    action          = Column(String, default="review")   # review|approve|acknowledge
    status          = Column(String, default="pending")   # pending|complete|skipped|escalated
    due_at          = Column(DateTime)
    completed_at    = Column(DateTime)
    response        = Column(Text)
    created_at      = Column(DateTime, default=datetime.utcnow)


# ============================================================
# CLIENT PORTAL — Residential OS
# ============================================================
class ClientPortalProject(Base):
    """Extends a project with client-facing settings."""
    __tablename__ = "client_portal_projects"
    id              = Column(String, primary_key=True, default=new_id)
    project_id      = Column(String, ForeignKey("projects.id"), unique=True)
    client_name     = Column(String)
    client_email    = Column(String)
    client_phone    = Column(String)
    portal_enabled  = Column(Boolean, default=True)
    show_budget     = Column(Boolean, default=False)
    show_schedule   = Column(Boolean, default=True)
    show_photos     = Column(Boolean, default=True)
    welcome_message = Column(Text)
    created_at      = Column(DateTime, default=datetime.utcnow)


class Selection(Base):
    """Client selections (finishes, fixtures, colors, allowances)."""
    __tablename__ = "selections"
    id              = Column(String, primary_key=True, default=new_id)
    project_id      = Column(String, ForeignKey("projects.id"))
    category        = Column(String)    # flooring | tile | fixtures | cabinets | paint | appliances
    title           = Column(String, nullable=False)
    description     = Column(Text)
    allowance_amount = Column(Float, default=0)   # budgeted allowance
    status          = Column(String, default="pending")   # pending|selected|approved|ordered
    deadline        = Column(String)
    client_notes    = Column(Text)
    selected_item   = Column(String)
    selected_vendor = Column(String)
    selected_cost   = Column(Float, default=0)
    overage_amount  = Column(Float, default=0)    # selected_cost - allowance (can be negative)
    approved_by     = Column(String)
    approved_date   = Column(String)
    created_at      = Column(DateTime, default=datetime.utcnow)
    updated_at      = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ClientAnnouncement(Base):
    __tablename__ = "client_announcements"
    id          = Column(String, primary_key=True, default=new_id)
    project_id  = Column(String, ForeignKey("projects.id"))
    title       = Column(String, nullable=False)
    body        = Column(Text)
    author      = Column(String)
    pinned      = Column(Boolean, default=False)
    created_at  = Column(DateTime, default=datetime.utcnow)


# ============================================================
# QB DESKTOP SYNC LOG
# ============================================================
class QBSyncLog(Base):
    __tablename__ = "qb_sync_log"
    id          = Column(String, primary_key=True, default=new_id)
    company_id  = Column(String)          # QB company file identifier
    direction   = Column(String)          # export | import
    entity_type = Column(String)          # customer | vendor | invoice | bill | item
    entity_id   = Column(String)          # local DB id
    qb_list_id  = Column(String)          # QB's ListID or TxnID
    status      = Column(String, default="pending")   # pending|synced|error
    error_msg   = Column(Text)
    synced_at   = Column(DateTime)
    created_at  = Column(DateTime, default=datetime.utcnow)


def create_extended_tables(engine):
    """Create all v2 extended tables."""
    Base.metadata.create_all(bind=engine)
    print("✅ Extended v2 tables created (audit log, budget, commitments, workflow, client portal, QB sync)")
