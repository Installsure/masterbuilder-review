"""MasterBuilder - All Database Models"""
from sqlalchemy import create_engine, Column, String, Integer, Float, Boolean, Text, DateTime, ForeignKey, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import uuid, os
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./data/masterbuilder.db")

# Build engine — PostgreSQL needs no connect_args, SQLite needs check_same_thread
if DATABASE_URL.startswith("postgresql"):
    engine = create_engine(DATABASE_URL, pool_pre_ping=True, pool_size=10, max_overflow=20)
else:
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def new_id():
    return str(uuid.uuid4())

# ============================================================
# PROJECTS
# ============================================================
class Project(Base):
    __tablename__ = "projects"
    id = Column(String, primary_key=True, default=new_id)
    name = Column(String, nullable=False)
    address = Column(String)
    city = Column(String)
    state = Column(String, default="IN")
    status = Column(String, default="active")  # active, completed, on_hold, bidding
    type = Column(String)  # commercial, residential, industrial
    value = Column(Float, default=0)
    start_date = Column(String)
    end_date = Column(String)
    superintendent = Column(String)
    pm = Column(String)
    client = Column(String)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# ============================================================
# EMPLOYEES
# ============================================================
class Employee(Base):
    __tablename__ = "employees"
    id = Column(String, primary_key=True, default=new_id)
    first_name = Column(String, nullable=False)
    last_name = Column(String, nullable=False)
    email = Column(String)
    phone = Column(String)
    role = Column(String)  # superintendent, pm, foreman, laborer, etc
    trade = Column(String)  # framing, electrical, plumbing, etc
    pay_rate = Column(Float, default=0)
    pay_type = Column(String, default="hourly")  # hourly, salary
    active = Column(Boolean, default=True)
    hire_date = Column(String)
    certifications = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# TASKS
# ============================================================
class Task(Base):
    __tablename__ = "tasks"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    title = Column(String, nullable=False)
    description = Column(Text)
    status = Column(String, default="open")  # open, in_progress, review, done
    priority = Column(String, default="medium")  # low, medium, high, urgent
    assignee_id = Column(String, ForeignKey("employees.id"))
    due_date = Column(String)
    completed_at = Column(DateTime)
    trade = Column(String)
    tags = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

# ============================================================
# RFIs
# ============================================================
class RFI(Base):
    __tablename__ = "rfis"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    number = Column(Integer)
    subject = Column(String, nullable=False)
    question = Column(Text)
    answer = Column(Text)
    status = Column(String, default="open")  # open, answered, closed
    priority = Column(String, default="medium")
    submitted_by = Column(String)
    assigned_to = Column(String)
    due_date = Column(String)
    answered_date = Column(String)
    responded_by = Column(String)
    spec_section = Column(String)
    drawing_ref = Column(String)
    cost_impact = Column(Boolean, default=False)
    schedule_impact = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# CHANGE ORDERS
# ============================================================
class ChangeOrder(Base):
    __tablename__ = "change_orders"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    number = Column(Integer)
    title = Column(String, nullable=False)
    description = Column(Text)
    status = Column(String, default="pending")  # pending, approved, rejected, void
    amount = Column(Float, default=0)
    labor_cost = Column(Float, default=0)
    material_cost = Column(Float, default=0)
    markup_pct = Column(Float, default=15)
    submitted_by = Column(String)
    approved_by = Column(String)
    submitted_date = Column(String)
    approved_date = Column(String)
    reason = Column(String)  # owner_request, differing_conditions, design_error
    line_items = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# TIME ENTRIES
# ============================================================
class TimeEntry(Base):
    __tablename__ = "time_entries"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    employee_id = Column(String, ForeignKey("employees.id"))
    date = Column(String, nullable=False)
    clock_in = Column(String)
    clock_out = Column(String)
    hours = Column(Float, default=0)
    overtime_hours = Column(Float, default=0)
    trade = Column(String)
    cost_code = Column(String)
    notes = Column(Text)
    gps_lat = Column(Float)
    gps_lng = Column(Float)
    approved = Column(Boolean, default=False)
    approved_by = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# SAFETY
# ============================================================
class SafetyIncident(Base):
    __tablename__ = "safety_incidents"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    type = Column(String)  # near_miss, first_aid, recordable, fatality
    severity = Column(String, default="low")  # low, medium, high, critical
    title = Column(String, nullable=False)
    description = Column(Text)
    injured_employee_id = Column(String, ForeignKey("employees.id"))
    witnesses = Column(JSON)
    date = Column(String)
    time = Column(String)
    location = Column(String)
    root_cause = Column(Text)
    corrective_action = Column(Text)
    osha_recordable = Column(Boolean, default=False)
    status = Column(String, default="open")  # open, investigating, closed
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# PLANS/BLUEPRINTS
# ============================================================
class PlanSheet(Base):
    __tablename__ = "plan_sheets"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    name = Column(String, nullable=False)
    sheet_number = Column(String)
    discipline = Column(String)  # architectural, structural, mep, civil
    revision = Column(String, default="0")
    file_path = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

class PlanTag(Base):
    __tablename__ = "plan_tags"
    id = Column(String, primary_key=True, default=new_id)
    plan_sheet_id = Column(String, ForeignKey("plan_sheets.id"))
    x_pct = Column(Float)
    y_pct = Column(Float)
    title = Column(String)
    description = Column(Text)
    category = Column(String)  # rfi, issue, info, punch
    status = Column(String, default="open")
    assigned_to = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# ESTIMATING
# ============================================================
class Estimate(Base):
    __tablename__ = "estimates"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    name = Column(String, nullable=False)
    status = Column(String, default="draft")  # draft, submitted, approved
    total = Column(Float, default=0)
    labor_total = Column(Float, default=0)
    material_total = Column(Float, default=0)
    overhead_pct = Column(Float, default=10)
    profit_pct = Column(Float, default=10)
    line_items = Column(JSON)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# DAILY REPORTS
# ============================================================
class DailyReport(Base):
    __tablename__ = "daily_reports"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    date = Column(String, nullable=False)
    weather = Column(String)
    temperature = Column(Integer)
    crew_count = Column(Integer, default=0)
    work_performed = Column(Text)
    delays = Column(Text)
    visitors = Column(Text)
    equipment = Column(JSON)
    subcontractors = Column(JSON)
    photos = Column(JSON)
    superintendent_id = Column(String, ForeignKey("employees.id"))
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# AI CHAT HISTORY
# ============================================================
class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id = Column(String, primary_key=True, default=new_id)
    session_id = Column(String)
    role = Column(String)  # user, assistant
    content = Column(Text)
    context = Column(String)  # project_id or "general"
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# MESSAGING
# ============================================================
class MessageChannel(Base):
    __tablename__ = "message_channels"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    name = Column(String, nullable=False)  # e.g. '#whispering-pines' or 'DM:emp1:emp2'
    channel_type = Column(String, default="project")  # project, dm, announcement
    created_at = Column(DateTime, default=datetime.utcnow)

class Message(Base):
    __tablename__ = "messages"
    id = Column(String, primary_key=True, default=new_id)
    channel_id = Column(String, ForeignKey("message_channels.id"))
    sender_id = Column(String, ForeignKey("employees.id"))
    sender_name = Column(String)  # denormalized for speed
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# TRAINING
# ============================================================
class TrainingCourse(Base):
    __tablename__ = "training_courses"
    id = Column(String, primary_key=True, default=new_id)
    title = Column(String, nullable=False)
    category = Column(String)  # osha, trade, equipment, safety
    description = Column(Text)
    duration_hours = Column(Float, default=1)
    expiry_months = Column(Integer, default=0)  # 0 = no expiry
    required_trades = Column(JSON)  # ['framing','electrical'] or []
    created_at = Column(DateTime, default=datetime.utcnow)

class TrainingRecord(Base):
    __tablename__ = "training_records"
    id = Column(String, primary_key=True, default=new_id)
    employee_id = Column(String, ForeignKey("employees.id"))
    course_id = Column(String, ForeignKey("training_courses.id"))
    completed_date = Column(String)
    expiry_date = Column(String)
    score = Column(Integer)  # quiz score 0-100
    instructor = Column(String)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# SITE PHOTOS / DRONE
# ============================================================
class SitePhoto(Base):
    __tablename__ = "site_photos"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    title = Column(String)
    description = Column(Text)
    photo_type = Column(String, default="progress")  # progress, drone, before, after, safety
    file_path = Column(String)
    taken_date = Column(String)
    taken_by = Column(String)
    zone = Column(String)
    tags = Column(JSON)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# ACCOUNTING
# ============================================================
class Invoice(Base):
    __tablename__ = "invoices"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    number = Column(String)
    invoice_date = Column(String)
    due_date = Column(String)
    client_name = Column(String)
    client_email = Column(String)
    status = Column(String, default="draft")  # draft, sent, paid, overdue
    subtotal = Column(Float, default=0)
    tax_rate = Column(Float, default=0)
    tax_amount = Column(Float, default=0)
    total = Column(Float, default=0)
    amount_paid = Column(Float, default=0)
    line_items = Column(JSON)
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# SUBMITTALS
# ============================================================
class Submittal(Base):
    __tablename__ = "submittals"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    number = Column(Integer)
    title = Column(String, nullable=False)
    description = Column(Text)
    spec_section = Column(String)
    submitted_by = Column(String)
    submitted_date = Column(String)
    required_date = Column(String)
    status = Column(String, default="draft")  # draft, submitted, under_review, approved, rejected, resubmit
    reviewer = Column(String)
    review_date = Column(String)
    review_notes = Column(Text)
    file_path = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# MATERIALS
# ============================================================
class Material(Base):
    __tablename__ = "materials"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"))
    name = Column(String, nullable=False)
    description = Column(Text)
    category = Column(String)  # lumber, concrete, steel, electrical, plumbing
    unit = Column(String)  # SF, LF, EA, CY, TON
    quantity_ordered = Column(Float, default=0)
    quantity_delivered = Column(Float, default=0)
    unit_cost = Column(Float, default=0)
    total_cost = Column(Float, default=0)
    vendor = Column(String)
    po_number = Column(String)
    delivery_date = Column(String)
    status = Column(String, default="pending")  # pending, ordered, delivered, installed
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# SITE CAPTURES — Photos, Drone, Panorama, Scans, Timelapses
# ============================================================
class SiteCapture(Base):
    __tablename__ = "site_captures"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    capture_type = Column(String, nullable=False)  # photo, drone, panorama_360, scan_3d, timelapse
    title = Column(String, nullable=False)
    description = Column(Text)
    file_path = Column(String)           # local upload path
    file_url = Column(String)            # external URL (DJI cloud, Matterport, etc.)
    thumbnail_path = Column(String)
    zone = Column(String)                # site zone / area label
    taken_by = Column(String)
    taken_date = Column(String)
    lat = Column(Float)
    lon = Column(Float)
    altitude_ft = Column(Float)          # for drone
    heading_deg = Column(Float)          # for drone
    scan_source = Column(String)         # matterport, revit, lidar, photogrammetry
    scan_format = Column(String)         # .pts, .e57, .rcp, .ply, .xyz
    timelapse_interval_sec = Column(Integer)   # seconds between frames
    timelapse_frame_count = Column(Integer)
    duration_sec = Column(Integer)       # total video/timelapse duration
    file_size_mb = Column(Float)
    tags = Column(JSON)                  # e.g. ["framing","north-wall"]
    plan_sheet_id = Column(String, ForeignKey("plan_sheets.id"))  # link to blueprint
    plan_x_pct = Column(Float)           # pin position on blueprint
    plan_y_pct = Column(Float)
    created_at = Column(DateTime, default=datetime.utcnow)

# ============================================================
# DRONE MISSIONS
# ============================================================
class DroneMission(Base):
    __tablename__ = "drone_missions"
    id = Column(String, primary_key=True, default=new_id)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    name = Column(String, nullable=False)
    mission_type = Column(String, default="survey")  # survey, inspection, 3d_scan, progress, thermal
    status = Column(String, default="planned")        # planned, active, completed, failed
    drone_id = Column(String)            # tail number / serial
    pilot = Column(String)
    scheduled_date = Column(String)
    completed_date = Column(String)
    flight_time_min = Column(Integer)
    altitude_ft = Column(Float, default=120)
    overlap_pct = Column(Integer, default=75)
    area_acres = Column(Float)
    images_captured = Column(Integer, default=0)
    waypoints = Column(JSON)             # list of {lat, lon, alt} waypoints
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

def create_tables():
    import os
    os.makedirs("data", exist_ok=True)
    Base.metadata.create_all(bind=engine)
    print("All tables created.")

if __name__ == "__main__":
    create_tables()
