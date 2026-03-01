"""
=====================================================================
Whispering Pines Phase I - Defiance, Ohio
Client: D.R. Horton (North Region)
Framing Contractor: Midwest Builder Services
Project Designer: GMD Design Group (#GMD21038.II)
Contact: Jim Ekenes, jmekenes@drhorton.com, 574-480-6444
=====================================================================
Run from D:\\INSTALLSURE\\backend:
  cd D:\\INSTALLSURE\\backend && .\\venv\\Scripts\\python.exe seed_whispering_pines.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.chdir(os.path.dirname(os.path.abspath(__file__)))

from app.models import (
    SessionLocal, Project, Employee, Task, RFI, ChangeOrder,
    TimeEntry, SafetyIncident, PlanSheet, Estimate, DailyReport, new_id
)

db = SessionLocal()

print("Clearing existing data...")
for model in [DailyReport, TimeEntry, SafetyIncident, Estimate,
              PlanSheet, ChangeOrder, RFI, Task, Employee, Project]:
    try:
        db.query(model).delete()
    except Exception as e:
        print(f"  Skip {model.__tablename__}: {e}")
db.commit()

# ─── PROJECTS ─────────────────────────────────────────────────────
wp_id     = new_id()
goshen_id = new_id()
hotel_id  = new_id()

projects = [
    Project(id=wp_id,
        name="Whispering Pines Phase I",
        address="3200 Whispering Pines Blvd", city="Defiance", state="OH",
        status="active", type="residential", value=4850000,
        start_date="2025-08-15", end_date="2026-09-30",
        superintendent="Mike Johnson", pm="Tony Lesso",
        client="D.R. Horton - North Region",
        notes="36-unit townhome development, Pattison & Pearson models. "
              "Building A: 3 lots (Pattison RH/Pearson RH/Pattison RH). "
              "Framing sub: Midwest Builder Services. "
              "Designer: GMD Design Group #GMD21038.II. "
              "GC Contact: Jim Ekenes jmekenes@drhorton.com 574-480-6444. "
              "Type VB construction. 2-hr dwelling separation per RCO R302.2.2. "
              "6:12 roof pitch. Monolithic slab foundation."),
    Project(id=goshen_id,
        name="Goshen Commercial Center",
        address="500 Commerce Blvd", city="Goshen", state="IN",
        status="active", type="commercial", value=4500000,
        start_date="2025-11-01", end_date="2026-12-31",
        superintendent="Dave Wilson", pm="Tony Lesso",
        client="Goshen Development Group",
        notes="Tilt-up commercial center. Currently in planning/permit phase."),
    Project(id=hotel_id,
        name="Hotel Renovation - Elkhart",
        address="222 Main St", city="Elkhart", state="IN",
        status="active", type="commercial", value=1200000,
        start_date="2026-01-15", end_date="2026-08-01",
        superintendent="Tony Lesso", pm="Tony Lesso",
        client="Midwest Hospitality Group",
        notes="Full interior renovation. 42% complete."),
]
db.add_all(projects)
db.commit()
print(f"  {len(projects)} projects")

# ─── EMPLOYEES ────────────────────────────────────────────────────
e_mike    = new_id(); e_dave    = new_id(); e_carlos  = new_id()
e_jake    = new_id(); e_sarah   = new_id(); e_brandon = new_id()
e_jose    = new_id(); e_ryan    = new_id(); e_travis  = new_id()
e_luis    = new_id()

employees = [
    Employee(id=e_mike,   first_name="Mike",    last_name="Johnson",
        email="mike@midwestbuilder.com",    phone="419-555-0101",
        role="Superintendent", trade="General",  pay_rate=32,    pay_type="hourly",
        active=True, hire_date="2020-03-15", certifications=["OSHA 30","First Aid","Scaffold Safety"]),
    Employee(id=e_dave,   first_name="Dave",    last_name="Wilson",
        email="dave@midwestbuilder.com",    phone="419-555-0102",
        role="Foreman",        trade="Framing",  pay_rate=28,    pay_type="hourly",
        active=True, hire_date="2021-06-01", certifications=["OSHA 10","Forklift"]),
    Employee(id=e_carlos, first_name="Carlos",  last_name="Martinez",
        email="carlos@midwestbuilder.com",  phone="419-555-0103",
        role="Lead Framer",    trade="Framing",  pay_rate=24,    pay_type="hourly",
        active=True, hire_date="2022-01-10", certifications=["OSHA 10"]),
    Employee(id=e_jake,   first_name="Jake",    last_name="Burns",
        email="jake@midwestbuilder.com",    phone="419-555-0104",
        role="Framer",         trade="Framing",  pay_rate=22,    pay_type="hourly",
        active=True, hire_date="2023-04-01", certifications=[]),
    Employee(id=e_sarah,  first_name="Sarah",   last_name="Thompson",
        email="sarah@midwestbuilder.com",   phone="419-555-0105",
        role="Project Manager",trade="General",  pay_rate=65000, pay_type="salary",
        active=True, hire_date="2019-11-15", certifications=["PMP","OSHA 30"]),
    Employee(id=e_brandon,first_name="Brandon", last_name="Lee",
        email="brandon@midwestbuilder.com", phone="419-555-0106",
        role="Framer",         trade="Framing",  pay_rate=21,    pay_type="hourly",
        active=True, hire_date="2023-08-01", certifications=[]),
    Employee(id=e_jose,   first_name="Jose",    last_name="Ramirez",
        email="jose@midwestbuilder.com",    phone="419-555-0107",
        role="Framer",         trade="Framing",  pay_rate=21,    pay_type="hourly",
        active=True, hire_date="2024-01-15", certifications=[]),
    Employee(id=e_ryan,   first_name="Ryan",    last_name="Carter",
        email="ryan@midwestbuilder.com",    phone="419-555-0108",
        role="Foreman",        trade="Framing",  pay_rate=27,    pay_type="hourly",
        active=True, hire_date="2021-09-01", certifications=["OSHA 10"]),
    Employee(id=e_travis, first_name="Travis",  last_name="Hicks",
        email="travis@midwestbuilder.com",  phone="419-555-0109",
        role="Laborer",        trade="General",  pay_rate=18,    pay_type="hourly",
        active=True, hire_date="2024-03-01", certifications=[]),
    Employee(id=e_luis,   first_name="Luis",    last_name="Gomez",
        email="luis@midwestbuilder.com",    phone="419-555-0110",
        role="Framer",         trade="Framing",  pay_rate=22,    pay_type="hourly",
        active=True, hire_date="2023-11-01", certifications=["OSHA 10"]),
]
db.add_all(employees)
db.commit()
print(f"  {len(employees)} employees")

# ─── TASKS ────────────────────────────────────────────────────────
tasks = [
    Task(id=new_id(), project_id=wp_id,
        title="Frame Building A Lot 1 - Pattison RH 2nd floor",
        description="Complete 2nd floor framing per plan A1.2. Verify 8'-1\" stair opening per structural note.",
        status="in_progress", priority="high", assignee_id=e_dave,
        due_date="2026-02-28", trade="Framing"),
    Task(id=new_id(), project_id=wp_id,
        title="Install roof trusses - Bldg A Lots 1 & 3 (Pattison)",
        description="6:12 pitch per A1.6.3/A1.6.4. Fire retardant plywood min 4'-0\" each side tenant separation.",
        status="open", priority="high", assignee_id=e_carlos,
        due_date="2026-03-07", trade="Framing"),
    Task(id=new_id(), project_id=wp_id,
        title="Install roof trusses - Bldg A Lot 2 (Pearson)",
        description="6:12 pitch per A1.6.1. Two separate attic areas required. Coordinate roof height diff Pearson vs Pattison.",
        status="open", priority="high", assignee_id=e_ryan,
        due_date="2026-03-10", trade="Framing"),
    Task(id=new_id(), project_id=wp_id,
        title="Frame garage walls - All 3 lots Building A",
        description="Per A1.0 slab plan. 2-hr fire separation garage/house per keynote 1. 1-5/8\" solid core door required.",
        status="open", priority="medium", assignee_id=e_jake,
        due_date="2026-02-25", trade="Framing"),
    Task(id=new_id(), project_id=wp_id,
        title="Verify grade beams under all load-bearing walls",
        description="Per slab plan: locate grade beams under ALL load bearing walls before concrete pour.",
        status="done", priority="urgent", assignee_id=e_mike,
        due_date="2026-02-10", trade="Concrete"),
    Task(id=new_id(), project_id=wp_id,
        title="Schedule framing inspection - Defiance County",
        description="Contact Defiance County Building Dept to schedule rough framing inspection. All rough-in trades must be complete.",
        status="open", priority="high", assignee_id=e_mike,
        due_date="2026-03-15", trade="Framing"),
    Task(id=new_id(), project_id=wp_id,
        title="Order LVL headers - Pearson model Lot 2",
        description="Per A1.1: 22x10 LVL header at garage, 20x10 LVL at great room. Call Builders FirstSource.",
        status="in_progress", priority="urgent", assignee_id=e_dave,
        due_date="2026-02-24", trade="Framing"),
    Task(id=new_id(), project_id=wp_id,
        title="Boracare termite treatment - all sill plates",
        description="Per general notes: apply Boracare to all framing in contact with concrete per product specs.",
        status="open", priority="medium", assignee_id=e_travis,
        due_date="2026-03-01", trade="Framing"),
    Task(id=new_id(), project_id=wp_id,
        title="Install 2-hr dwelling separation walls - Building A",
        description="Per FP-1 & FP-2: 2-hr UL U373 fire rated assembly. Fire caulk both sides. No attic penetrations.",
        status="in_progress", priority="urgent", assignee_id=e_carlos,
        due_date="2026-02-26", trade="Framing"),
    Task(id=new_id(), project_id=wp_id,
        title="Masonry ledge framing - all front elevations",
        description="Per A1.0: masonry ledge at front of all units for adhered stone veneer. Coordinate with mason.",
        status="open", priority="medium", assignee_id=e_jose,
        due_date="2026-03-05", trade="Masonry"),
    Task(id=new_id(), project_id=goshen_id,
        title="Civil drawings review - Goshen Commercial",
        description="Review civil site plan C-1.0 thru C-4.0 for utility conflicts.",
        status="open", priority="high", assignee_id=e_sarah,
        due_date="2026-02-25", trade="Civil"),
    Task(id=new_id(), project_id=goshen_id,
        title="Soils report review - Goshen Commercial",
        description="Geotechnical report received. Confirm 2,500 psf bearing for tilt-up footings.",
        status="done", priority="medium", assignee_id=e_mike,
        due_date="2026-02-10", trade="Civil"),
]
db.add_all(tasks)
db.commit()
print(f"  {len(tasks)} tasks")

# ─── RFIS ─────────────────────────────────────────────────────────
rfis = [
    RFI(id=new_id(), project_id=wp_id, number=1,
        subject="LVL vs 2x6 header - stairwell opening Building A",
        question="Drawing A1.1 shows 2x6 header at stairwell. Structural plan shows LVL 3.5x11.25 at same location. Which governs?",
        status="open", priority="high",
        submitted_by="Mike Johnson - Midwest Builder Services",
        assigned_to="GMD Design Group - Donald J. McGrath AIA",
        due_date="2026-02-28", spec_section="06 11 00", drawing_ref="A1.1 / S-FR-01",
        cost_impact=False, schedule_impact=True),
    RFI(id=new_id(), project_id=wp_id, number=2,
        subject="Garage slab slope direction - Lot 1 grade conflict",
        question="A1.0 notes: slope garage floor 1/8\" per foot toward door. Civil grading shows Lot 1 finish pad conflicts. Confirm slope and drainage solution.",
        answer="Confirmed slope toward door. Civil engineer revising Lot 1 finish pad elevation. See revised C-3.1 Rev 2 issued 2/18/26.",
        status="answered", priority="medium",
        submitted_by="Dave Wilson - Midwest Builder Services",
        assigned_to="D.R. Horton - Jim Ekenes",
        due_date="2026-02-20", answered_date="2026-02-18",
        responded_by="Jim Ekenes, D.R. Horton",
        spec_section="03 30 00", drawing_ref="A1.0 / C-3.1",
        cost_impact=False, schedule_impact=False),
    RFI(id=new_id(), project_id=wp_id, number=3,
        subject="2-hr fire wall termination at Pattison/Pearson roof height change",
        question="FP-1 detail 4 shows fire wall to roof deck. Pearson roof ~18\" lower than Pattison at ridge. How does 2-hr wall terminate at height transition?",
        status="open", priority="urgent",
        submitted_by="Mike Johnson - Midwest Builder Services",
        assigned_to="GMD Design Group - Donald J. McGrath AIA",
        due_date="2026-02-24", spec_section="07 84 00", drawing_ref="FP-1 Det.4 / A3.1",
        cost_impact=True, schedule_impact=True),
    RFI(id=new_id(), project_id=wp_id, number=4,
        subject="Attic access panel location not dimensioned - Pearson model",
        question="Key note 8 on A1.2: attic access = 22x30 panel, 30\" clearance above. Pearson has full attic. Panel location not dimensioned. Confirm before drywall.",
        status="open", priority="medium",
        submitted_by="Carlos Martinez - Midwest Builder Services",
        assigned_to="D.R. Horton - Jim Ekenes",
        due_date="2026-03-01", spec_section="06 11 00", drawing_ref="A1.2 Pearson",
        cost_impact=False, schedule_impact=False),
    RFI(id=new_id(), project_id=wp_id, number=5,
        subject="Front porch column type and size - Pattison end units",
        question="A1.1 end unit shows 8\" box column. Elevation A1.6 shows decorative column with stone base. Is this box column with stone wrap or structural post? Need size and spec.",
        status="open", priority="low",
        submitted_by="Dave Wilson - Midwest Builder Services",
        assigned_to="GMD Design Group - Donald J. McGrath AIA",
        due_date="2026-03-07", spec_section="06 11 00", drawing_ref="A1.1 / A1.6.1",
        cost_impact=True, schedule_impact=False),
    RFI(id=new_id(), project_id=goshen_id, number=1,
        subject="Tilt-up panel reinforcement - spec vs panel schedule conflict",
        question="Spec 03 41 00 calls for #5 @ 16\" EW but panel schedule S-P-01 shows #4 @ 12\" EW. Significant cost and weight difference. Confirm before ordering.",
        status="open", priority="high",
        submitted_by="Dave Wilson - Midwest Builder Services",
        assigned_to="Structural Engineer of Record",
        due_date="2026-02-28", spec_section="03 41 00", drawing_ref="S-P-01",
        cost_impact=True, schedule_impact=True),
]
db.add_all(rfis)
db.commit()
print(f"  {len(rfis)} RFIs")

# ─── CHANGE ORDERS ────────────────────────────────────────────────
cos = [
    ChangeOrder(id=new_id(), project_id=wp_id, number=1,
        title="Additional blocking - fire separation wall Building A",
        description="D.R. Horton directed continuous blocking at all floor lines within 2-hr fire separation wall assembly. Required by Defiance County inspector. Not on original drawings.",
        status="approved", amount=4850.00, labor_cost=2400.00, material_cost=1820.00, markup_pct=15,
        submitted_by="Mike Johnson - Midwest Builder Services",
        approved_by="Jim Ekenes - D.R. Horton",
        submitted_date="2026-02-12", approved_date="2026-02-16",
        reason="owner_request",
        line_items=[
            {"description":"2x6 blocking (80 LF)","qty":80,"unit":"LF","unit_price":2.28,"total":182.40},
            {"description":"2x8 blocking (200 LF)","qty":200,"unit":"LF","unit_price":3.19,"total":638.00},
            {"description":"Framing labor","qty":16,"unit":"HR","unit_price":28.00,"total":448.00},
            {"description":"Hilti CP 606 fire caulk","qty":12,"unit":"tube","unit_price":18.50,"total":222.00},
        ]),
    ChangeOrder(id=new_id(), project_id=wp_id, number=2,
        title="Upgrade garage door header - Pattison Lot 1 (LVL per RFI-001)",
        description="Per RFI-001 resolution: upgrade garage door header from 2x6 architectural to LVL 3.5x11.25 per structural. Includes hanger hardware.",
        status="pending", amount=1240.00, labor_cost=560.00, material_cost=518.00, markup_pct=15,
        submitted_by="Mike Johnson - Midwest Builder Services",
        approved_by="", submitted_date="2026-02-20", approved_date="",
        reason="design_error",
        line_items=[
            {"description":"LVL 3.5x11.25 x 18'","qty":1,"unit":"EA","unit_price":285.00,"total":285.00},
            {"description":"LVL 3.5x11.25 x 16'","qty":1,"unit":"EA","unit_price":263.00,"total":263.00},
            {"description":"USP LVL hanger hardware","qty":4,"unit":"EA","unit_price":24.50,"total":98.00},
            {"description":"Remove/reinstall labor","qty":8,"unit":"HR","unit_price":28.00,"total":224.00},
        ]),
    ChangeOrder(id=new_id(), project_id=wp_id, number=3,
        title="Owner-directed knee wall - Pearson master closet",
        description="D.R. Horton requested 3'-6\" knee wall in master bedroom closet of all Pearson models for improved shelf space. Not in original scope.",
        status="pending", amount=3200.00, labor_cost=1680.00, material_cost=1100.00, markup_pct=15,
        submitted_by="Dave Wilson - Midwest Builder Services",
        approved_by="", submitted_date="2026-02-22", approved_date="",
        reason="owner_request",
        line_items=[
            {"description":"2x4 framing material","qty":120,"unit":"LF","unit_price":1.85,"total":222.00},
            {"description":"OSB sheathing 7/16\"","qty":4,"unit":"SHT","unit_price":28.50,"total":114.00},
            {"description":"Framing labor (3 units)","qty":24,"unit":"HR","unit_price":28.00,"total":672.00},
        ]),
]
db.add_all(cos)
db.commit()
print(f"  {len(cos)} change orders")

# ─── TIME ENTRIES ─────────────────────────────────────────────────
time_entries = [
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_mike,    date="2026-02-18", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="General", cost_code="01-000", notes="Supervision - Building A", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_dave,    date="2026-02-18", clock_in="07:00", clock_out="16:00", hours=8.0,  overtime_hours=0.5, trade="Framing", cost_code="06-100", notes="1st floor walls Lot 1", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_carlos,  date="2026-02-18", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="Fire wall blocking", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_jake,    date="2026-02-18", clock_in="07:15", clock_out="15:30", hours=7.75, trade="Framing", cost_code="06-100", notes="Garage framing Lot 2", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_brandon, date="2026-02-18", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="Lot 1 - 2nd floor deck", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_jose,    date="2026-02-18", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="Lot 3 wall framing", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_ryan,    date="2026-02-18", clock_in="07:00", clock_out="16:30", hours=8.0,  overtime_hours=1.0, trade="Framing", cost_code="06-100", notes="Lot 2 floor joist system", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_travis,  date="2026-02-18", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="General", cost_code="01-500", notes="Material handling/cleanup", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_luis,    date="2026-02-18", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="Header installation Lots 1&3", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_mike,    date="2026-02-19", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="General", cost_code="01-000", notes="Inspection prep, GC coordination", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_dave,    date="2026-02-19", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="2nd floor deck Lot 1 continued", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_carlos,  date="2026-02-19", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-150", notes="2-hr wall assembly Lot 1/2 party wall", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_ryan,    date="2026-02-19", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="Lot 2 2nd floor walls start", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_jake,    date="2026-02-19", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="Exterior wall sheathing Lots 1-3", approved=True),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_mike,    date="2026-02-20", clock_in="07:00", clock_out="16:00", hours=8.5,  trade="General", cost_code="01-000", notes="D.R. Horton site walk - Jim Ekenes on site", approved=False),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_dave,    date="2026-02-20", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="Lot 1 2nd floor bearing walls", approved=False),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_carlos,  date="2026-02-20", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-150", notes="Fire wall Lot 2/3 party wall", approved=False),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_brandon, date="2026-02-20", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="Window rough openings all lots", approved=False),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_jose,    date="2026-02-20", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="Framing", cost_code="06-100", notes="Exterior walls Lot 3 2nd floor", approved=False),
    TimeEntry(id=new_id(), project_id=wp_id, employee_id=e_travis,  date="2026-02-20", clock_in="07:00", clock_out="15:30", hours=8.0,  trade="General", cost_code="01-500", notes="Lumber delivery offload and sort", approved=False),
]
db.add_all(time_entries)
db.commit()
print(f"  {len(time_entries)} time entries")

# ─── SAFETY ───────────────────────────────────────────────────────
safety = [
    SafetyIncident(id=new_id(), project_id=wp_id,
        type="near_miss", severity="medium",
        title="Near miss - unsecured lumber bundle on 2nd floor deck",
        description="Bundle of 2x6 studs staged too close to edge of Lot 1 2nd floor deck. Bundle shifted and came within 2 feet of falling. Crew was below. No injuries.",
        witnesses=["Brandon Lee","Travis Hicks"],
        date="2026-02-17", time="09:45",
        location="Building A - Lot 1 - 2nd floor deck east edge",
        root_cause="No designated staging zones on elevated deck. No toe boards or guardrail on open deck edge.",
        corrective_action="Install toe boards at all open deck edges. Designate material staging zones. Toolbox talk conducted 2/18/26.",
        osha_recordable=False, status="closed"),
    SafetyIncident(id=new_id(), project_id=wp_id,
        type="first_aid", severity="low",
        title="Minor laceration - nail gun ricochet",
        description="Jake Burns received minor laceration to left forearm. Framing nail glanced off lumber knot and grazed arm. Wound cleaned and dressed on site. Jake continued working.",
        witnesses=["Dave Wilson"],
        date="2026-02-19", time="13:20",
        location="Building A - Lot 2 - 1st floor garage wall",
        root_cause="Nail gun contact shoe not fully seated when trigger pulled. Lumber knot deflected nail.",
        corrective_action="Review nail gun safety at AM huddle. Ensure full contact before firing. First aid kit restocked.",
        osha_recordable=False, status="closed",
        injured_employee_id=e_jake),
    SafetyIncident(id=new_id(), project_id=wp_id,
        type="near_miss", severity="high",
        title="Fall hazard - missing stairwell opening cover",
        description="Stairwell rough opening on Lot 3 2nd floor left uncovered at end of shift. No barrier placed. Found during supervisor EOD walk. No injury.",
        witnesses=["Mike Johnson"],
        date="2026-02-20", time="15:45",
        location="Building A - Lot 3 - 2nd floor stairwell opening",
        root_cause="No end-of-shift procedure for covering floor openings. Opening cover in use elsewhere.",
        corrective_action="Immediate: cover with 3/4\" plywood screwed in place. Purchased 3 additional covers. End-of-shift checklist created. Foreman walk-through required.",
        osha_recordable=False, status="investigating"),
]
db.add_all(safety)
db.commit()
print(f"  {len(safety)} safety incidents")

# ─── PLAN SHEETS ──────────────────────────────────────────────────
plans = [
    PlanSheet(id=new_id(), project_id=wp_id, name="Site Plan - Overall",                   sheet_number="C-1.0",   discipline="civil",         revision="2"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Foundation/Slab Plan - Building A",     sheet_number="A1.0",   discipline="architectural", revision="1"),
    PlanSheet(id=new_id(), project_id=wp_id, name="1st Floor Plan - Pattison Model",       sheet_number="A1.1",   discipline="architectural", revision="1"),
    PlanSheet(id=new_id(), project_id=wp_id, name="2nd Floor Plan - Pattison & Pearson",   sheet_number="A1.2",   discipline="architectural", revision="1"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Roof Plan - Building A",                sheet_number="A1.3",   discipline="architectural", revision="0"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Front & Rear Elevations - Pattison",    sheet_number="A1.6.1", discipline="architectural", revision="0"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Front & Rear Elevations - Pearson",     sheet_number="A1.6.2", discipline="architectural", revision="0"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Side Elevations - Pattison RH/LH",      sheet_number="A1.6.3", discipline="architectural", revision="0"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Side Elevations - Pearson",             sheet_number="A1.6.4", discipline="architectural", revision="0"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Wall Sections - Type VB",               sheet_number="A3.1",   discipline="architectural", revision="0"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Fire Protection Plan FP-1 - Pattison",  sheet_number="FP-1",   discipline="structural",    revision="0"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Fire Protection Plan FP-2 - Pearson",   sheet_number="FP-2",   discipline="structural",    revision="0"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Structural Framing Plan - 1st Floor",   sheet_number="S-FR-01",discipline="structural",    revision="1"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Structural Framing Plan - 2nd Floor",   sheet_number="S-FR-02",discipline="structural",    revision="0"),
    PlanSheet(id=new_id(), project_id=wp_id, name="Foundation Plan - Building A",          sheet_number="S-FD-01",discipline="structural",    revision="1"),
]
db.add_all(plans)
db.commit()
print(f"  {len(plans)} plan sheets")

# ─── ESTIMATES ────────────────────────────────────────────────────
estimates = [
    Estimate(id=new_id(), project_id=wp_id,
        name="Whispering Pines Ph.I - Framing Bid - Buildings A-D",
        status="approved",
        labor_total=1840000.00, material_total=1620000.00,
        overhead_pct=10, profit_pct=8, total=4094400.00,
        notes="Approved scope: rough framing all 36 units. Excludes trim, windows, doors. D.R. Horton PO #DRH-2025-0891.",
        line_items=[
            {"csi":"06 11 00","description":"Sill plate & treated lumber - all units","qty":36,"unit":"UNIT","unit_price":840.00,"total":30240.00},
            {"csi":"06 11 10","description":"1st floor wall framing - Pattison (24 units)","qty":24,"unit":"UNIT","unit_price":9200.00,"total":220800.00},
            {"csi":"06 11 10","description":"1st floor wall framing - Pearson (12 units)","qty":12,"unit":"UNIT","unit_price":10400.00,"total":124800.00},
            {"csi":"06 11 20","description":"Floor joist/TJI system - 2nd floor","qty":36,"unit":"UNIT","unit_price":5800.00,"total":208800.00},
            {"csi":"06 11 10","description":"2nd floor wall framing - Pattison","qty":24,"unit":"UNIT","unit_price":8600.00,"total":206400.00},
            {"csi":"06 11 10","description":"2nd floor wall framing - Pearson","qty":12,"unit":"UNIT","unit_price":9400.00,"total":112800.00},
            {"csi":"06 17 53","description":"Prefab roof truss set - all units (6:12 pitch)","qty":36,"unit":"UNIT","unit_price":14200.00,"total":511200.00},
            {"csi":"06 16 00","description":"Roof sheathing 7/16\" OSB","qty":36,"unit":"UNIT","unit_price":2100.00,"total":75600.00},
            {"csi":"06 16 10","description":"Wall sheathing 7/16\" OSB","qty":36,"unit":"UNIT","unit_price":1800.00,"total":64800.00},
            {"csi":"07 84 00","description":"2-hr fire separation wall assembly","qty":33,"unit":"LF-WALL","unit_price":4200.00,"total":138600.00},
            {"csi":"06 11 00","description":"Headers, beams, LVL - all units","qty":36,"unit":"UNIT","unit_price":3200.00,"total":115200.00},
            {"csi":"01 50 00","description":"Temporary bracing, scaffolding, equipment","qty":1,"unit":"LS","unit_price":48000.00,"total":48000.00},
        ]),
    Estimate(id=new_id(), project_id=wp_id,
        name="CO-002 Estimate - LVL Header Upgrade per RFI-001",
        status="submitted",
        labor_total=560.00, material_total=518.00,
        overhead_pct=10, profit_pct=10, total=1240.00,
        notes="Change order estimate for LVL header upgrade per RFI-001 resolution. Structural governs over architectural.",
        line_items=[
            {"csi":"06 17 00","description":"LVL 3.5x11.25 x 18' (Pearson garage)","qty":1,"unit":"EA","unit_price":285.00,"total":285.00},
            {"csi":"06 17 00","description":"LVL 3.5x11.25 x 16' (Pattison garage)","qty":1,"unit":"EA","unit_price":263.00,"total":263.00},
            {"csi":"06 05 23","description":"USP LVL hanger hardware","qty":4,"unit":"EA","unit_price":24.50,"total":98.00},
            {"csi":"06 11 00","description":"Remove/reinstall framing labor (8 hrs @ $28)","qty":8,"unit":"HR","unit_price":28.00,"total":224.00},
        ]),
]
db.add_all(estimates)
db.commit()
print(f"  {len(estimates)} estimates")

# ─── DAILY REPORTS ────────────────────────────────────────────────
daily_reports = [
    DailyReport(id=new_id(), project_id=wp_id,
        date="2026-02-18", weather="Partly cloudy", temperature=38, crew_count=9,
        superintendent_id=e_mike,
        work_performed="Building A Lot 1: Completed 2nd floor deck (TJI joists + OSB). Began 2nd floor bearing wall layout. "
                       "Lot 2 (Pearson): 1st floor wall framing 75% complete. "
                       "Lot 3: Completed garage walls, began 1st floor exterior framing. "
                       "Fire separation Lots 1/2: blocking installed per CO-001.",
        delays="30-min delay AM - material sorting after lumber delivery.",
        visitors="Jim Ekenes (D.R. Horton) 10:00 AM - reviewed RFI-001 header question on site.",
        equipment=["Lull 944B telehandler","2x framing crews","Nail guns x8"],
        subcontractors=[{"name":"None on site","trade":"N/A"}]),
    DailyReport(id=new_id(), project_id=wp_id,
        date="2026-02-19", weather="Overcast, light wind", temperature=35, crew_count=8,
        superintendent_id=e_mike,
        work_performed="Lot 1: 2nd floor bearing wall framing 60% complete. Window rough openings being set. "
                       "Lot 2: 1st floor wall framing complete. Floor joist layout begun. "
                       "Lot 3: 1st floor exterior walls 50% complete. "
                       "Fire wall Lots 1/2: UL U373 assembly begun, 24 LF complete. "
                       "First aid incident: Jake Burns minor laceration - treated on site, returned to work.",
        delays="None",
        visitors="None",
        equipment=["Lull 944B telehandler","Scaffolding - Building A east face"],
        subcontractors=[]),
    DailyReport(id=new_id(), project_id=wp_id,
        date="2026-02-20", weather="Clear, cold", temperature=32, crew_count=9,
        superintendent_id=e_mike,
        work_performed="Lot 1: 2nd floor bearing walls 90% complete. Stair rough opening framed. "
                       "Lot 2: Floor joist/TJI system 70% complete. LVL beam set at great room per CO-002 scope. "
                       "Lot 3: 1st floor walls complete. Began floor deck. "
                       "Safety concern EOD: stairwell opening Lot 3 uncovered - immediately remediated.",
        delays="Near-miss investigation took 45 min of supervisor time EOD.",
        visitors="Jim Ekenes (D.R. Horton) AM - discussed CO-002 and CO-003. Defiance County Inspector pre-walk.",
        equipment=["Lull 944B telehandler","Man lift 30' articulating"],
        subcontractors=[{"name":"Defiance County Inspector","trade":"Building Dept - pre-inspection walk"}]),
]
db.add_all(daily_reports)
db.commit()
print(f"  {len(daily_reports)} daily reports")

print("\n" + "="*60)
print("WHISPERING PINES SEED COMPLETE")
print("="*60)
print(f"  Project:       Whispering Pines Phase I, Defiance OH")
print(f"  Client:        D.R. Horton - North Region")
print(f"  Contractor:    Midwest Builder Services")
print(f"  Projects:      {len(projects)}")
print(f"  Employees:     {len(employees)}")
print(f"  Tasks:         {len(tasks)}")
print(f"  RFIs:          {len(rfis)}")
print(f"  Change Orders: {len(cos)}")
print(f"  Time Entries:  {len(time_entries)}")
print(f"  Safety:        {len(safety)}")
print(f"  Plan Sheets:   {len(plans)}")
print(f"  Estimates:     {len(estimates)}")
print(f"  Daily Reports: {len(daily_reports)}")
