"""
=====================================================================
Whispering Pines - EXTENDED Seed Data
Adds: Submittals, Invoices, SitePhotos, SiteCaptures, DroneMissions,
      Training Courses + Records, Messaging, Materials
=====================================================================
Run AFTER seed_whispering_pines.py:
  cd D:\INSTALLSURE\backend
  .\venv\Scripts\python.exe seed_whispering_pines_extended.py
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.chdir(os.path.dirname(os.path.abspath(__file__)))

from app.models import (
    SessionLocal, Project, Employee, PlanSheet,
    Submittal, Invoice, SitePhoto, SiteCapture, DroneMission,
    TrainingCourse, TrainingRecord, MessageChannel, Message,
    Material, new_id
)

db = SessionLocal()

# ─── LOOK UP EXISTING IDS ─────────────────────────────────────────
wp    = db.query(Project).filter(Project.name.like('%Whispering Pines%')).first()
gosh  = db.query(Project).filter(Project.name.like('%Goshen%')).first()
hotel = db.query(Project).filter(Project.name.like('%Hotel%')).first()

if not wp:
    print("ERROR: Run seed_whispering_pines.py first!")
    sys.exit(1)

wp_id    = wp.id
goshen_id = gosh.id if gosh else None
hotel_id  = hotel.id if hotel else None

emps = {e.first_name: e.id for e in db.query(Employee).all()}
e_mike    = emps.get('Mike')
e_dave    = emps.get('Dave')
e_carlos  = emps.get('Carlos')
e_jake    = emps.get('Jake')
e_sarah   = emps.get('Sarah')
e_brandon = emps.get('Brandon')
e_jose    = emps.get('Jose')
e_ryan    = emps.get('Ryan')
e_travis  = emps.get('Travis')
e_luis    = emps.get('Luis')

# Get plan sheet IDs for linking captures
plan_a10  = db.query(PlanSheet).filter(PlanSheet.sheet_number=='A1.0').first()
plan_a11  = db.query(PlanSheet).filter(PlanSheet.sheet_number=='A1.1').first()
plan_sfr1 = db.query(PlanSheet).filter(PlanSheet.sheet_number=='S-FR-01').first()

# Clear existing extended data
print("Clearing existing extended data...")
for model in [Message, MessageChannel, TrainingRecord, TrainingCourse,
              DroneMission, SiteCapture, SitePhoto, Invoice, Submittal, Material]:
    try:
        db.query(model).delete()
        db.commit()
    except Exception as ex:
        db.rollback()
        print(f"  Skip {model.__tablename__}: {ex}")

# ─── SUBMITTALS ───────────────────────────────────────────────────
print("Seeding submittals...")
submittals = [
    Submittal(id=new_id(), project_id=wp_id, number=1,
        title="Prefabricated Roof Trusses - Building A",
        description="Shop drawings for 6:12 pitch roof trusses per A1.3. Includes truss layout, connector plates, and loading diagrams. Manufacturer: 84 Lumber Truss.",
        spec_section="06 17 53",
        submitted_by="Mike Johnson - Midwest Builder Services",
        submitted_date="2026-02-05", required_date="2026-02-14",
        status="approved",
        reviewer="GMD Design Group - Donald J. McGrath AIA",
        review_date="2026-02-13",
        review_notes="Approved as submitted. Verify truss bearing dimensions at party wall per S-FR-01 note 4."),
    Submittal(id=new_id(), project_id=wp_id, number=2,
        title="LVL Beam Shop Drawings - Pearson & Pattison Models",
        description="Weyerhaeuser Parallam PSL engineered lumber submittals. LVL 3.5x11.25 garage headers and LVL 3.5x9.5 at great room openings.",
        spec_section="06 17 00",
        submitted_by="Dave Wilson - Midwest Builder Services",
        submitted_date="2026-02-10", required_date="2026-02-19",
        status="approved",
        reviewer="GMD Design Group - Donald J. McGrath AIA",
        review_date="2026-02-17",
        review_notes="Approved with comment: confirm hanger hardware matches LVL flange width. Provide USP catalog cuts."),
    Submittal(id=new_id(), project_id=wp_id, number=3,
        title="2-Hour Fire Separation Wall Assembly - UL U373",
        description="UL Design U373: 2-hr rated wood stud assembly. Includes STC rating documentation, fire caulk product data (Hilti CP 606), and installation procedure.",
        spec_section="07 84 00",
        submitted_by="Carlos Martinez - Midwest Builder Services",
        submitted_date="2026-02-12", required_date="2026-02-20",
        status="approved",
        reviewer="D.R. Horton - Jim Ekenes",
        review_date="2026-02-19",
        review_notes="Approved. Coordinate with fire inspector for pre-pour inspection. Retain all product data on site."),
    Submittal(id=new_id(), project_id=wp_id, number=4,
        title="Boracare Termite Treatment - Product Data & Application Method",
        description="Nisus Boracare product data sheet, SDS, application method statement for all sill plates and wood in contact with concrete.",
        spec_section="06 11 00",
        submitted_by="Travis Hicks - Midwest Builder Services",
        submitted_date="2026-02-15", required_date="2026-02-25",
        status="under_review",
        reviewer="D.R. Horton - Jim Ekenes",
        review_date="",
        review_notes=""),
    Submittal(id=new_id(), project_id=wp_id, number=5,
        title="Floor Joist System - TJI 210 & 360 Shop Drawings",
        description="Weyerhaeuser TJI floor joist layout drawings for all 3 lots. Includes hangers, bearing details, and cantilever conditions.",
        spec_section="06 17 20",
        submitted_by="Ryan Carter - Midwest Builder Services",
        submitted_date="2026-02-08", required_date="2026-02-15",
        status="resubmit",
        reviewer="GMD Design Group - Donald J. McGrath AIA",
        review_date="2026-02-14",
        review_notes="Revise and resubmit: cantilever at Lot 2 master bath not shown. Add detail at 2nd floor bathroom bearing wall alignment."),
    Submittal(id=new_id(), project_id=wp_id, number=6,
        title="TJI Floor Joist - Resubmittal Rev 2",
        description="Revised Weyerhaeuser TJI submittals addressing all RTC comments from SUB-005. Cantilever detail added, bearing wall alignment coordinated.",
        spec_section="06 17 20",
        submitted_by="Ryan Carter - Midwest Builder Services",
        submitted_date="2026-02-21", required_date="2026-02-26",
        status="under_review",
        reviewer="GMD Design Group - Donald J. McGrath AIA",
        review_date="",
        review_notes=""),
    Submittal(id=new_id(), project_id=wp_id, number=7,
        title="Stone Veneer - Adhered Masonry System",
        description="Boral Cultured Stone product data for front facade adhered stone veneer at masonry ledge. Color: Riverside Mossy Creek. Sample panel to follow.",
        spec_section="04 20 00",
        submitted_by="Mike Johnson - Midwest Builder Services",
        submitted_date="2026-02-22", required_date="2026-03-07",
        status="draft",
        reviewer="D.R. Horton - Jim Ekenes",
        review_date="",
        review_notes=""),
    Submittal(id=new_id(), project_id=goshen_id, number=1,
        title="Tilt-Up Concrete Mix Design - Goshen Commercial",
        description="BASF 5000 PSI mix design for tilt-up panels. Includes admixture data, aggregate source, and W/C ratio documentation.",
        spec_section="03 41 00",
        submitted_by="Dave Wilson - Midwest Builder Services",
        submitted_date="2026-02-15", required_date="2026-03-01",
        status="under_review",
        reviewer="Structural Engineer of Record",
        review_date="",
        review_notes=""),
]
db.add_all(submittals)
db.commit()
print(f"  {len(submittals)} submittals")

# ─── INVOICES ─────────────────────────────────────────────────────
print("Seeding invoices...")
invoices = [
    Invoice(id=new_id(), project_id=wp_id,
        number="INV-WP-001",
        invoice_date="2026-01-31", due_date="2026-02-28",
        client_name="D.R. Horton - North Region",
        client_email="jmekenes@drhorton.com",
        status="paid",
        subtotal=342000.00, tax_rate=0, tax_amount=0.00, total=342000.00, amount_paid=342000.00,
        line_items=[
            {"description":"Mobilization & site prep","qty":1,"unit":"LS","unit_price":18000.00,"total":18000.00},
            {"description":"Treated sill plate installation - all 36 units","qty":36,"unit":"UNIT","unit_price":840.00,"total":30240.00},
            {"description":"1st floor wall framing - Pattison 24 units (50% complete)","qty":12,"unit":"UNIT","unit_price":9200.00,"total":110400.00},
            {"description":"1st floor wall framing - Pearson 12 units (50% complete)","qty":6,"unit":"UNIT","unit_price":10400.00,"total":62400.00},
            {"description":"Temp bracing and scaffolding setup","qty":1,"unit":"LS","unit_price":22000.00,"total":22000.00},
            {"description":"Grade beam verification and layout","qty":1,"unit":"LS","unit_price":8400.00,"total":8400.00},
            {"description":"CO-001: Fire wall blocking (approved)","qty":1,"unit":"LS","unit_price":4850.00,"total":4850.00},
        ],
        notes="Application for Payment #1 - Period 2025-12-01 through 2026-01-31. Retainage 10% ($38,000) withheld per contract."),
    Invoice(id=new_id(), project_id=wp_id,
        number="INV-WP-002",
        invoice_date="2026-02-21", due_date="2026-03-21",
        client_name="D.R. Horton - North Region",
        client_email="jmekenes@drhorton.com",
        status="sent",
        subtotal=418500.00, tax_rate=0, tax_amount=0.00, total=418500.00, amount_paid=0.00,
        line_items=[
            {"description":"1st floor wall framing completion - all 36 units","qty":36,"unit":"UNIT","unit_price":4800.00,"total":172800.00},
            {"description":"2nd floor TJI floor joist system - 36 units (80% complete)","qty":29,"unit":"UNIT","unit_price":5800.00,"total":168200.00},
            {"description":"2-hr fire wall assembly - 60 LF complete","qty":60,"unit":"LF","unit_price":195.00,"total":11700.00},
            {"description":"2nd floor bearing wall framing - Lots 1-3 Bldg A (60%)","qty":1,"unit":"LS","unit_price":41400.00,"total":41400.00},
            {"description":"CO-002: LVL header upgrade (pending approval)","qty":1,"unit":"LS","unit_price":1240.00,"total":1240.00},
        ],
        notes="Application for Payment #2 - Period 2026-02-01 through 2026-02-21. Building A framing 68% complete. CO-002 included pending owner approval."),
    Invoice(id=new_id(), project_id=wp_id,
        number="INV-WP-003",
        invoice_date="2026-02-24", due_date="2026-03-24",
        client_name="D.R. Horton - North Region",
        client_email="jmekenes@drhorton.com",
        status="draft",
        subtotal=52200.00, tax_rate=0, tax_amount=0.00, total=52200.00, amount_paid=0.00,
        line_items=[
            {"description":"CO-003: Knee wall - Pearson master closets (pending)","qty":1,"unit":"LS","unit_price":3200.00,"total":3200.00},
            {"description":"Roof truss installation - Bldg A Lot 1 (100%)","qty":1,"unit":"UNIT","unit_price":14200.00,"total":14200.00},
            {"description":"Roof sheathing - Lot 1","qty":1,"unit":"UNIT","unit_price":2100.00,"total":2100.00},
            {"description":"Masonry ledge framing - Lots 1-3","qty":3,"unit":"UNIT","unit_price":1400.00,"total":4200.00},
        ],
        notes="Application for Payment #3 - Draft. Will be submitted upon CO-003 owner approval."),
    Invoice(id=new_id(), project_id=goshen_id,
        number="INV-GCC-001",
        invoice_date="2026-02-15", due_date="2026-03-15",
        client_name="Goshen Development Group",
        client_email="info@goshendev.com",
        status="overdue",
        subtotal=48000.00, tax_rate=0, tax_amount=0.00, total=48000.00, amount_paid=0.00,
        line_items=[
            {"description":"Preconstruction services - civil/soils review","qty":1,"unit":"LS","unit_price":12000.00,"total":12000.00},
            {"description":"Permit expediting and plan review coordination","qty":1,"unit":"LS","unit_price":8500.00,"total":8500.00},
            {"description":"Site layout and survey coordination","qty":1,"unit":"LS","unit_price":15000.00,"total":15000.00},
            {"description":"GC fee - mobilization retainer","qty":1,"unit":"LS","unit_price":12500.00,"total":12500.00},
        ],
        notes="Preconstruction invoice - 30 days overdue. Follow up with owner."),
]
db.add_all(invoices)
db.commit()
print(f"  {len(invoices)} invoices")

# ─── SITE PHOTOS ──────────────────────────────────────────────────
print("Seeding site photos...")
site_photos = [
    SitePhoto(id=new_id(), project_id=wp_id,
        title="Building A - Foundation before pour",
        description="Grade beams and slab forms ready for pour. All utilities in place.",
        photo_type="before", taken_date="2025-10-15", taken_by="Mike Johnson",
        zone="Building A - Foundation", tags=["foundation","pre-pour","grade-beams"]),
    SitePhoto(id=new_id(), project_id=wp_id,
        title="Building A - Slab pour complete",
        description="Monolithic slab finished and curing. Lot 1, 2, 3 all poured same day.",
        photo_type="progress", taken_date="2025-10-22", taken_by="Mike Johnson",
        zone="Building A - Foundation", tags=["slab","concrete","monolithic"]),
    SitePhoto(id=new_id(), project_id=wp_id,
        title="Lot 1 - 1st floor walls up",
        description="Pattison RH exterior walls standing. Window openings visible.",
        photo_type="progress", taken_date="2026-01-20", taken_by="Dave Wilson",
        zone="Building A - Lot 1", tags=["framing","walls","pattison"]),
    SitePhoto(id=new_id(), project_id=wp_id,
        title="Lot 2 - Pearson 1st floor complete",
        description="All 1st floor Pearson walls standing. LVL great room beam installed.",
        photo_type="progress", taken_date="2026-02-18", taken_by="Dave Wilson",
        zone="Building A - Lot 2", tags=["framing","pearson","lvl"]),
    SitePhoto(id=new_id(), project_id=wp_id,
        title="2-hr Fire Wall - Lots 1/2",
        description="UL U373 fire wall assembly in progress. Fire caulk and blocking visible.",
        photo_type="progress", taken_date="2026-02-19", taken_by="Carlos Martinez",
        zone="Building A - Party Wall", tags=["fire-wall","2hr","ul-u373"]),
    SitePhoto(id=new_id(), project_id=wp_id,
        title="Near-miss - unsecured lumber bundle",
        description="Photo taken after near-miss incident. Lumber bundle too close to deck edge. Remediated immediately.",
        photo_type="safety", taken_date="2026-02-17", taken_by="Mike Johnson",
        zone="Building A - Lot 1 - 2nd floor deck", tags=["safety","near-miss","incident"]),
    SitePhoto(id=new_id(), project_id=wp_id,
        title="D.R. Horton site walk - Jim Ekenes",
        description="Jim Ekenes reviewing RFI-001 header location on site. Header upgrade confirmed.",
        photo_type="progress", taken_date="2026-02-18", taken_by="Mike Johnson",
        zone="Building A - Lot 1", tags=["owner","rfi","walk-through"]),
    SitePhoto(id=new_id(), project_id=wp_id,
        title="Lot 3 - Garage walls framed",
        description="Garage walls framed per A1.0. 2-hr fire separation rough-framed.",
        photo_type="progress", taken_date="2026-02-16", taken_by="Jake Burns",
        zone="Building A - Lot 3", tags=["framing","garage","lot3"]),
    SitePhoto(id=new_id(), project_id=wp_id,
        title="Lot 1 - 2nd floor deck complete",
        description="TJI joist system complete, OSB sheathed and screwed. Ready for wall layout.",
        photo_type="progress", taken_date="2026-02-18", taken_by="Ryan Carter",
        zone="Building A - Lot 1", tags=["tji","deck","2nd-floor"]),
    SitePhoto(id=new_id(), project_id=goshen_id,
        title="Goshen Site - Pre-construction",
        description="Existing site before clearing. Raw land with utility markings.",
        photo_type="before", taken_date="2025-12-01", taken_by="Mike Johnson",
        zone="Full Site", tags=["pre-construction","existing","site"]),
]
db.add_all(site_photos)
db.commit()
print(f"  {len(site_photos)} site photos")

# ─── SITE CAPTURES (Visual Capture module) ────────────────────────
print("Seeding site captures...")
plan_a10_id  = plan_a10.id  if plan_a10  else None
plan_a11_id  = plan_a11.id  if plan_a11  else None
plan_sfr1_id = plan_sfr1.id if plan_sfr1 else None

site_captures = [
    SiteCapture(id=new_id(), project_id=wp_id,
        capture_type="photo",
        title="Bldg A Overview - From SW Corner",
        description="Wide-angle progress photo showing Building A lots 1-3 framing progress.",
        zone="Building A - Overview", taken_by="Mike Johnson", taken_date="2026-02-20",
        lat=41.2845, lon=-84.3521,
        tags=["overview","progress","building-a"],
        plan_sheet_id=plan_a10_id, plan_x_pct=50.0, plan_y_pct=50.0),
    SiteCapture(id=new_id(), project_id=wp_id,
        capture_type="photo",
        title="Fire Wall Assembly - Lots 1/2",
        description="Detail shot of UL U373 2-hr fire separation wall blocking and fire caulk.",
        zone="Building A - Party Wall", taken_by="Carlos Martinez", taken_date="2026-02-19",
        lat=41.2847, lon=-84.3520,
        tags=["fire-wall","detail","party-wall"],
        plan_sheet_id=plan_a11_id, plan_x_pct=48.0, plan_y_pct=32.0),
    SiteCapture(id=new_id(), project_id=wp_id,
        capture_type="drone",
        title="Aerial Survey - Building A 70% Framing",
        description="DJI Mavic 3 aerial survey showing full building A footprint with framing 70% complete.",
        zone="Building A", taken_by="Tony Lesso", taken_date="2026-02-20",
        lat=41.2845, lon=-84.3521, altitude_ft=120.0, heading_deg=270.0,
        file_url="https://drone.installsure.com/wp-bldga-2026-02-20",
        tags=["drone","aerial","survey","progress"],
        plan_sheet_id=plan_a10_id, plan_x_pct=50.0, plan_y_pct=50.0),
    SiteCapture(id=new_id(), project_id=wp_id,
        capture_type="drone",
        title="Aerial - Roof Layout Verification",
        description="Drone pass at 80ft to verify 6:12 roof truss placement on Lot 1 matches A1.3 plan.",
        zone="Building A - Roof", taken_by="Tony Lesso", taken_date="2026-02-22",
        lat=41.2845, lon=-84.3521, altitude_ft=80.0, heading_deg=0.0,
        tags=["drone","roof","truss","verification"]),
    SiteCapture(id=new_id(), project_id=wp_id,
        capture_type="panorama_360",
        title="Lot 2 - 1st Floor Interior 360",
        description="Matterport-style 360 capture of Lot 2 (Pearson) 1st floor interior before sheathing.",
        zone="Building A - Lot 2 Interior", taken_by="Sarah Thompson", taken_date="2026-02-18",
        scan_source="matterport", tags=["panorama","360","interior","pearson"]),
    SiteCapture(id=new_id(), project_id=wp_id,
        capture_type="timelapse",
        title="Building A Framing Timelapse - Week of 2/17",
        description="7-day timelapse of Building A framing progress. Camera mounted on temporary scaffold south face.",
        zone="Building A - South Face", taken_by="Mike Johnson", taken_date="2026-02-17",
        timelapse_interval_sec=900, timelapse_frame_count=672, duration_sec=45,
        tags=["timelapse","week","framing-progress"]),
    SiteCapture(id=new_id(), project_id=goshen_id,
        capture_type="drone",
        title="Goshen Site Aerial - Pre-construction",
        description="Initial site aerial survey for Goshen Commercial Center. Establishes site baseline.",
        zone="Full Site", taken_by="Tony Lesso", taken_date="2025-12-10",
        lat=41.5831, lon=-85.8355, altitude_ft=150.0, heading_deg=0.0,
        tags=["drone","pre-construction","baseline","goshen"]),
]
db.add_all(site_captures)
db.commit()
print(f"  {len(site_captures)} site captures")

# ─── DRONE MISSIONS ───────────────────────────────────────────────
print("Seeding drone missions...")
drone_missions = [
    DroneMission(id=new_id(), project_id=wp_id,
        name="WP-BldgA-Survey-01",
        mission_type="survey",
        status="completed",
        drone_id="DJI-MAVIC3-ENT-001", pilot="Tony Lesso",
        scheduled_date="2026-02-10", completed_date="2026-02-10",
        flight_time_min=22, altitude_ft=120, overlap_pct=80,
        area_acres=1.8, images_captured=247,
        waypoints=[
            {"lat":41.2843,"lon":-84.3524,"alt":120},
            {"lat":41.2843,"lon":-84.3518,"alt":120},
            {"lat":41.2847,"lon":-84.3518,"alt":120},
            {"lat":41.2847,"lon":-84.3524,"alt":120},
        ],
        notes="Initial framing progress survey. Photogrammetry model generated. Used to verify slab dimensions against A1.0."),
    DroneMission(id=new_id(), project_id=wp_id,
        name="WP-BldgA-Survey-02",
        mission_type="progress",
        status="completed",
        drone_id="DJI-MAVIC3-ENT-001", pilot="Tony Lesso",
        scheduled_date="2026-02-20", completed_date="2026-02-20",
        flight_time_min=18, altitude_ft=120, overlap_pct=75,
        area_acres=1.8, images_captured=198,
        waypoints=[
            {"lat":41.2843,"lon":-84.3524,"alt":120},
            {"lat":41.2843,"lon":-84.3518,"alt":120},
            {"lat":41.2847,"lon":-84.3518,"alt":120},
            {"lat":41.2847,"lon":-84.3524,"alt":120},
        ],
        notes="Weekly progress survey. D.R. Horton requested aerial photos for weekly report."),
    DroneMission(id=new_id(), project_id=wp_id,
        name="WP-BldgA-Roof-Inspect-01",
        mission_type="inspection",
        status="planned",
        drone_id="DJI-MAVIC3-ENT-001", pilot="Tony Lesso",
        scheduled_date="2026-03-15", completed_date="",
        flight_time_min=25, altitude_ft=80, overlap_pct=85,
        area_acres=0.8, images_captured=0,
        notes="Scheduled post-truss-set roof inspection. Verify 6:12 pitch, truss spacing, and ridge alignment before sheathing."),
    DroneMission(id=new_id(), project_id=goshen_id,
        name="GCC-Site-Survey-01",
        mission_type="survey",
        status="completed",
        drone_id="DJI-MAVIC3-ENT-001", pilot="Tony Lesso",
        scheduled_date="2025-12-10", completed_date="2025-12-10",
        flight_time_min=35, altitude_ft=150, overlap_pct=80,
        area_acres=4.2, images_captured=412,
        notes="Full site survey for Goshen Commercial Center. Photogrammetry model used for site plan verification."),
]
db.add_all(drone_missions)
db.commit()
print(f"  {len(drone_missions)} drone missions")

# ─── TRAINING COURSES ─────────────────────────────────────────────
print("Seeding training courses...")
tc_osha10  = new_id(); tc_osha30  = new_id(); tc_fall    = new_id()
tc_fork    = new_id(); tc_scaffold= new_id(); tc_firstaid= new_id()
tc_elec    = new_id(); tc_confined= new_id(); tc_framing = new_id()
tc_fire    = new_id()

courses = [
    TrainingCourse(id=tc_osha10, title="OSHA 10-Hour Construction",
        category="osha", description="10-hour OSHA outreach covering workplace hazards, PPE, fall protection, and worker rights.",
        duration_hours=10, expiry_months=0, required_trades=[]),
    TrainingCourse(id=tc_osha30, title="OSHA 30-Hour Construction",
        category="osha", description="30-hour supervisor training covering all major OSHA 1926 subparts.",
        duration_hours=30, expiry_months=0, required_trades=["superintendent","foreman","pm"]),
    TrainingCourse(id=tc_fall, title="Fall Protection - ANSI/ASSE Z359",
        category="safety", description="Harness inspection, anchor points, 100% tie-off requirements, rescue planning for work above 6 ft.",
        duration_hours=8, expiry_months=24, required_trades=[]),
    TrainingCourse(id=tc_fork, title="Forklift / Telehandler Operator",
        category="equipment", description="OSHA 1910.178 powered industrial truck certification including Lull 944B operations.",
        duration_hours=8, expiry_months=36, required_trades=[]),
    TrainingCourse(id=tc_scaffold, title="Scaffold Safety & Erection",
        category="safety", description="Supported scaffold setup, capacity, fall protection, and inspection procedures per OSHA 1926.451.",
        duration_hours=4, expiry_months=24, required_trades=["framing","general"]),
    TrainingCourse(id=tc_firstaid, title="First Aid / CPR / AED",
        category="safety", description="American Red Cross first aid, CPR, and AED certification.",
        duration_hours=8, expiry_months=24, required_trades=[]),
    TrainingCourse(id=tc_elec, title="Electrical Safety - Lockout/Tagout",
        category="trade", description="LOTO procedures, arc flash awareness, GFCIs, temporary power requirements.",
        duration_hours=4, expiry_months=0, required_trades=[]),
    TrainingCourse(id=tc_confined, title="Confined Space Entry",
        category="safety", description="Permit-required confined space procedures per OSHA 1926.1201.",
        duration_hours=4, expiry_months=24, required_trades=[]),
    TrainingCourse(id=tc_framing, title="Advanced Framing Techniques",
        category="trade", description="OVE framing, LVL beam installation, engineered lumber handling, and fire wall assembly.",
        duration_hours=8, expiry_months=0, required_trades=["framing"]),
    TrainingCourse(id=tc_fire, title="Fire Wall & Rated Assembly Installation",
        category="trade", description="UL design assembly installation, fire caulking, inspection requirements for Type VB construction.",
        duration_hours=4, expiry_months=0, required_trades=["framing","general"]),
]
db.add_all(courses)
db.commit()
print(f"  {len(courses)} training courses")

# ─── TRAINING RECORDS ─────────────────────────────────────────────
print("Seeding training records...")
records = [
    # Mike Johnson - Superintendent
    TrainingRecord(id=new_id(), employee_id=e_mike, course_id=tc_osha30,
        completed_date="2021-03-15", expiry_date="", score=94, instructor="OSHA Outreach Institute", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_mike, course_id=tc_fall,
        completed_date="2024-06-10", expiry_date="2026-06-10", score=96, instructor="Safety Training LLC", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_mike, course_id=tc_fork,
        completed_date="2023-08-15", expiry_date="2026-08-15", score=100, instructor="On-site evaluation", notes="Certified on Lull 944B"),
    TrainingRecord(id=new_id(), employee_id=e_mike, course_id=tc_firstaid,
        completed_date="2024-09-20", expiry_date="2026-09-20", score=92, instructor="American Red Cross", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_mike, course_id=tc_scaffold,
        completed_date="2022-04-08", expiry_date="2024-04-08", score=88, instructor="Safety Training LLC", notes="EXPIRED - renewal needed"),
    # Dave Wilson - Foreman
    TrainingRecord(id=new_id(), employee_id=e_dave, course_id=tc_osha10,
        completed_date="2021-06-01", expiry_date="", score=90, instructor="OSHA Outreach Institute", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_dave, course_id=tc_fork,
        completed_date="2024-02-20", expiry_date="2027-02-20", score=95, instructor="On-site evaluation", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_dave, course_id=tc_fall,
        completed_date="2024-06-10", expiry_date="2026-06-10", score=88, instructor="Safety Training LLC", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_dave, course_id=tc_framing,
        completed_date="2023-11-15", expiry_date="", score=97, instructor="Weyerhaeuser Field Rep", notes="LVL install certification"),
    # Carlos Martinez - Lead Framer
    TrainingRecord(id=new_id(), employee_id=e_carlos, course_id=tc_osha10,
        completed_date="2022-01-10", expiry_date="", score=85, instructor="OSHA Outreach Institute", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_carlos, course_id=tc_fire,
        completed_date="2026-02-10", expiry_date="", score=100, instructor="Mike Johnson - On site", notes="Completed per CO-001 fire wall scope"),
    TrainingRecord(id=new_id(), employee_id=e_carlos, course_id=tc_fall,
        completed_date="2023-03-22", expiry_date="2025-03-22", score=82, instructor="Safety Training LLC", notes="EXPIRED - renewal needed"),
    # Jake Burns - Framer
    TrainingRecord(id=new_id(), employee_id=e_jake, course_id=tc_fall,
        completed_date="2023-04-01", expiry_date="2025-04-01", score=78, instructor="Safety Training LLC", notes="EXPIRED - renewal needed"),
    # Sarah Thompson - PM
    TrainingRecord(id=new_id(), employee_id=e_sarah, course_id=tc_osha30,
        completed_date="2020-02-14", expiry_date="", score=98, instructor="OSHA Outreach Institute", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_sarah, course_id=tc_firstaid,
        completed_date="2025-01-10", expiry_date="2027-01-10", score=100, instructor="American Red Cross", notes=""),
    # Ryan Carter - Foreman
    TrainingRecord(id=new_id(), employee_id=e_ryan, course_id=tc_osha10,
        completed_date="2021-09-01", expiry_date="", score=88, instructor="OSHA Outreach Institute", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_ryan, course_id=tc_fork,
        completed_date="2022-11-10", expiry_date="2025-11-10", score=91, instructor="On-site evaluation", notes="EXPIRED - renewal needed"),
    # Luis Gomez - Framer
    TrainingRecord(id=new_id(), employee_id=e_luis, course_id=tc_osha10,
        completed_date="2023-11-01", expiry_date="", score=80, instructor="OSHA Outreach Institute", notes=""),
    TrainingRecord(id=new_id(), employee_id=e_luis, course_id=tc_framing,
        completed_date="2024-05-20", expiry_date="", score=92, instructor="Dave Wilson", notes="OVE framing field training"),
]
db.add_all(records)
db.commit()
print(f"  {len(records)} training records")

# ─── MESSAGING CHANNELS + MESSAGES ───────────────────────────────
print("Seeding messaging channels and messages...")
ch_wp_id    = new_id(); ch_gosh_id  = new_id()
ch_safety   = new_id(); ch_announce = new_id()
ch_dm_mike_dave = new_id()

channels = [
    MessageChannel(id=ch_wp_id,    project_id=wp_id,    name="#whispering-pines",   channel_type="project"),
    MessageChannel(id=ch_gosh_id,  project_id=goshen_id,name="#goshen-commercial",   channel_type="project"),
    MessageChannel(id=ch_safety,   project_id=wp_id,    name="#safety-alerts",       channel_type="project"),
    MessageChannel(id=ch_announce, project_id=None,     name="#announcements",       channel_type="announcement"),
    MessageChannel(id=ch_dm_mike_dave, project_id=wp_id,name="DM:Mike:Dave",         channel_type="dm"),
]
db.add_all(channels)
db.commit()

messages = [
    # #whispering-pines channel
    Message(id=new_id(), channel_id=ch_wp_id, sender_id=e_mike,
        sender_name="Mike Johnson",
        content="Good morning crew! Today we're pushing hard on Lot 1 2nd floor bearing walls. Dave you have the wall layout sheet? Need Lot 1 done by EOD.",
        created_at=__import__('datetime').datetime(2026,2,20,6,45,0)),
    Message(id=new_id(), channel_id=ch_wp_id, sender_id=e_dave,
        sender_name="Dave Wilson",
        content="Got it Mike. Carlos and I will split - I'll take the exterior, he takes interior bearing walls. Ryan and Jake on Lot 2 TJI finish.",
        created_at=__import__('datetime').datetime(2026,2,20,6,52,0)),
    Message(id=new_id(), channel_id=ch_wp_id, sender_id=e_carlos,
        sender_name="Carlos Martinez",
        content="Fire wall on Lot 2/3 party wall is at 36 LF now. Will finish today if lumber delivery comes before noon. Travis - need you on material staging.",
        created_at=__import__('datetime').datetime(2026,2,20,7,5,0)),
    Message(id=new_id(), channel_id=ch_wp_id, sender_id=e_travis,
        sender_name="Travis Hicks",
        content="Lumber truck just pulled up. Unloading now. Same issue as last time - studs mixed in with the 2x10s. Will sort before staging.",
        created_at=__import__('datetime').datetime(2026,2,20,7,22,0)),
    Message(id=new_id(), channel_id=ch_wp_id, sender_id=e_mike,
        sender_name="Mike Johnson",
        content="Jim Ekenes (D.R. Horton) is coming on site at 10am. Site needs to look sharp. Clean up around the Lull and make sure all openings are covered.",
        created_at=__import__('datetime').datetime(2026,2,20,7,35,0)),
    Message(id=new_id(), channel_id=ch_wp_id, sender_id=e_ryan,
        sender_name="Ryan Carter",
        content="Lot 2 TJI almost done. Last 8 joists going in now. Hitting a snag on the cantilever detail at master bath - waiting on RFI response from GMD.",
        created_at=__import__('datetime').datetime(2026,2,20,9,14,0)),
    Message(id=new_id(), channel_id=ch_wp_id, sender_id=e_mike,
        sender_name="Mike Johnson",
        content="Good walk with Jim. He approved CO-002 verbally - paperwork coming. He also wants CO-003 knee wall in all 12 Pearson units. Dave - get pricing together.",
        created_at=__import__('datetime').datetime(2026,2,20,11,45,0)),
    Message(id=new_id(), channel_id=ch_wp_id, sender_id=e_dave,
        sender_name="Dave Wilson",
        content="CO-003 scope noted. Will have numbers to Tony by tomorrow morning. Pearson closet knee wall - 3 units Building A, then 9 more later phases.",
        created_at=__import__('datetime').datetime(2026,2,20,11,52,0)),
    Message(id=new_id(), channel_id=ch_wp_id, sender_id=e_mike,
        sender_name="Mike Johnson",
        content="EOD report: Lot 1 bearing walls 90% done. Lot 2 TJI 100%. Lot 3 on track. Fire wall 36 LF done (need 80 total). Near-miss stairwell opening found at EOD - covered and secured.",
        created_at=__import__('datetime').datetime(2026,2,20,16,15,0)),
    # #safety-alerts channel
    Message(id=new_id(), channel_id=ch_safety, sender_id=e_mike,
        sender_name="Mike Johnson",
        content="SAFETY ALERT: Near-miss today - unsecured lumber bundle on Lot 1 2nd floor deck edge. No injuries but this was a close call. Toolbox talk 7am tomorrow. MANDATORY attendance all crew.",
        created_at=__import__('datetime').datetime(2026,2,17,16,30,0)),
    Message(id=new_id(), channel_id=ch_safety, sender_id=e_mike,
        sender_name="Mike Johnson",
        content="NEAR-MISS #2: Stairwell opening Lot 3 left uncovered at EOD. Found during supervisor walk. THIS CANNOT HAPPEN. All floor openings covered and screwed before anyone leaves site.",
        created_at=__import__('datetime').datetime(2026,2,20,16,5,0)),
    Message(id=new_id(), channel_id=ch_safety, sender_id=e_dave,
        sender_name="Dave Wilson",
        content="Toolbox talk done. All 9 crew present. Covered: floor opening procedures, material staging zones, end-of-shift checklist. Three new covers ordered - arrive Thursday.",
        created_at=__import__('datetime').datetime(2026,2,18,7,45,0)),
    # #announcements channel
    Message(id=new_id(), channel_id=ch_announce, sender_id=e_sarah,
        sender_name="Sarah Thompson",
        content="PAYROLL REMINDER: Timecards for 2/16-2/22 due by Friday 5pm. Overtime must be pre-approved by superintendent. Submit to payroll@midwestbuilder.com.",
        created_at=__import__('datetime').datetime(2026,2,23,8,0,0)),
    Message(id=new_id(), channel_id=ch_announce, sender_id=e_sarah,
        sender_name="Sarah Thompson",
        content="InstallSure platform is now live for all field teams. Log in at masterbuilder.app. Mike and Dave have admin access. Training sessions scheduled for next week.",
        created_at=__import__('datetime').datetime(2026,2,24,9,0,0)),
    # DM: Mike to Dave
    Message(id=new_id(), channel_id=ch_dm_mike_dave, sender_id=e_mike,
        sender_name="Mike Johnson",
        content="Dave - heads up, Defiance County inspector did a pre-walk today. He flagged the stairwell opening incident. We need to make sure that 300 log gets updated.",
        created_at=__import__('datetime').datetime(2026,2,20,17,30,0)),
    Message(id=new_id(), channel_id=ch_dm_mike_dave, sender_id=e_dave,
        sender_name="Dave Wilson",
        content="Understood. Jake's laceration - do we need to put that on the 300? First aid only right?",
        created_at=__import__('datetime').datetime(2026,2,20,17,38,0)),
    Message(id=new_id(), channel_id=ch_dm_mike_dave, sender_id=e_mike,
        sender_name="Mike Johnson",
        content="Correct, first aid only = not recordable. But document everything. Sarah is updating our incident log. The near-miss is definitely going in the system.",
        created_at=__import__('datetime').datetime(2026,2,20,17,42,0)),
]
db.add_all(messages)
db.commit()
print(f"  {len(channels)} channels, {len(messages)} messages")

# ─── MATERIALS ────────────────────────────────────────────────────
print("Seeding materials...")
materials = [
    Material(id=new_id(), project_id=wp_id,
        name="2x6 Studs - 92-5/8\" Precut",
        description="SPF #2 precut studs for interior and exterior walls.",
        category="lumber", unit="EA",
        quantity_ordered=4800, quantity_delivered=4800,
        unit_cost=3.85, total_cost=18480.00,
        vendor="Builders FirstSource - Fort Wayne",
        po_number="BFS-2026-0341",
        delivery_date="2026-01-15",
        status="delivered"),
    Material(id=new_id(), project_id=wp_id,
        name="2x10 Floor Joists - 20'",
        description="SPF #2 standard joists for areas where TJIs not spec'd.",
        category="lumber", unit="EA",
        quantity_ordered=240, quantity_delivered=240,
        unit_cost=18.50, total_cost=4440.00,
        vendor="Builders FirstSource - Fort Wayne",
        po_number="BFS-2026-0341",
        delivery_date="2026-01-15",
        status="installed"),
    Material(id=new_id(), project_id=wp_id,
        name="TJI 210 Floor Joists - 20'",
        description="Weyerhaeuser TJI 210 engineered floor joists, 2nd floor system.",
        category="lumber", unit="EA",
        quantity_ordered=420, quantity_delivered=420,
        unit_cost=42.00, total_cost=17640.00,
        vendor="Builders FirstSource - Fort Wayne",
        po_number="BFS-2026-0398",
        delivery_date="2026-02-01",
        status="installed"),
    Material(id=new_id(), project_id=wp_id,
        name="LVL 3.5x11.25 - 18'",
        description="Weyerhaeuser Parallam PSL - Pearson garage door headers.",
        category="lumber", unit="EA",
        quantity_ordered=12, quantity_delivered=12,
        unit_cost=285.00, total_cost=3420.00,
        vendor="Builders FirstSource - Fort Wayne",
        po_number="BFS-2026-0421",
        delivery_date="2026-02-16",
        status="installed"),
    Material(id=new_id(), project_id=wp_id,
        name="LVL 3.5x9.5 - 16'",
        description="Weyerhaeuser Parallam PSL - Pattison garage door headers.",
        category="lumber", unit="EA",
        quantity_ordered=24, quantity_delivered=24,
        unit_cost=263.00, total_cost=6312.00,
        vendor="Builders FirstSource - Fort Wayne",
        po_number="BFS-2026-0421",
        delivery_date="2026-02-16",
        status="delivered"),
    Material(id=new_id(), project_id=wp_id,
        name="7/16\" OSB Wall Sheathing 4x8",
        description="LP TechShield radiant barrier sheathing - all exterior walls.",
        category="lumber", unit="SHT",
        quantity_ordered=1800, quantity_delivered=1200,
        unit_cost=22.50, total_cost=27000.00,
        vendor="Builders FirstSource - Fort Wayne",
        po_number="BFS-2026-0341",
        delivery_date="2026-02-10",
        status="delivered"),
    Material(id=new_id(), project_id=wp_id,
        name="7/16\" OSB Roof Sheathing 4x8",
        description="Standard OSB roof deck sheathing per A1.3.",
        category="lumber", unit="SHT",
        quantity_ordered=600, quantity_delivered=200,
        unit_cost=22.50, total_cost=4500.00,
        vendor="Builders FirstSource - Fort Wayne",
        po_number="BFS-2026-0456",
        delivery_date="2026-03-01",
        status="ordered"),
    Material(id=new_id(), project_id=wp_id,
        name="Hilti CP 606 Fire Caulk",
        description="Single-component intumescent fire caulk for UL U373 assembly penetrations.",
        category="specialty", unit="tube",
        quantity_ordered=60, quantity_delivered=60,
        unit_cost=18.50, total_cost=1110.00,
        vendor="Hilti Corporation",
        po_number="HILTI-2026-112",
        delivery_date="2026-02-11",
        status="installed"),
    Material(id=new_id(), project_id=wp_id,
        name="Nisus Boracare - 1 Gallon",
        description="Borate preservative/termiticide for all sill plates and concrete-contact framing.",
        category="specialty", unit="GAL",
        quantity_ordered=18, quantity_delivered=0,
        unit_cost=89.00, total_cost=1602.00,
        vendor="Nisus Corporation",
        po_number="NISUS-2026-087",
        delivery_date="2026-03-01",
        status="ordered"),
    Material(id=new_id(), project_id=wp_id,
        name="USP LVL Beam Hangers",
        description="USP Structural Connectors LVL-compatible beam hangers for Pearson and Pattison headers.",
        category="hardware", unit="EA",
        quantity_ordered=144, quantity_delivered=144,
        unit_cost=24.50, total_cost=3528.00,
        vendor="Builders FirstSource - Fort Wayne",
        po_number="BFS-2026-0421",
        delivery_date="2026-02-16",
        status="installed"),
    Material(id=new_id(), project_id=wp_id,
        name="Prefab Roof Trusses - Pattison 6:12",
        description="84 Lumber prefabricated roof trusses, 6:12 pitch, Pattison model layout per A1.3.",
        category="lumber", unit="SET",
        quantity_ordered=24, quantity_delivered=6,
        unit_cost=8200.00, total_cost=49200.00,
        vendor="84 Lumber Truss Plant - Columbus OH",
        po_number="84L-2026-0889",
        delivery_date="2026-02-22",
        status="delivered"),
    Material(id=new_id(), project_id=wp_id,
        name="Prefab Roof Trusses - Pearson 6:12",
        description="84 Lumber prefabricated roof trusses, 6:12 pitch, Pearson model with two separate attic areas per A1.3.",
        category="lumber", unit="SET",
        quantity_ordered=12, quantity_delivered=0,
        unit_cost=9400.00, total_cost=112800.00,
        vendor="84 Lumber Truss Plant - Columbus OH",
        po_number="84L-2026-0889",
        delivery_date="2026-03-07",
        status="ordered"),
]
db.add_all(materials)
db.commit()
print(f"  {len(materials)} materials")

# ─── FINAL SUMMARY ────────────────────────────────────────────────
print("\n" + "="*60)
print("EXTENDED SEED COMPLETE")
print("="*60)
print(f"  Submittals:       {len(submittals)}")
print(f"  Invoices:         {len(invoices)}")
print(f"  Site Photos:      {len(site_photos)}")
print(f"  Site Captures:    {len(site_captures)}")
print(f"  Drone Missions:   {len(drone_missions)}")
print(f"  Training Courses: {len(courses)}")
print(f"  Training Records: {len(records)}")
print(f"  Msg Channels:     {len(channels)}")
print(f"  Messages:         {len(messages)}")
print(f"  Materials:        {len(materials)}")
print(f"\nAll modules now populated for testing.")
db.close()
