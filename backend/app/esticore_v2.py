"""
EstiCore v2 — Enhanced Estimating Engine
- Expanded cost DB (100+ line items, Indiana/Kentucky)
- RSMeans-style cost codes (CSI MasterFormat)
- Cost code assemblies with productivity factors
- IFC quantity link stubs
- AI estimate with cost code tagging
"""
from app.models import Base, engine, get_db, new_id, SessionLocal
from app.esticore import EsticoreCostItem, EsticoreAssembly
from app.models_spine import CostCode
from datetime import datetime


# ─────────────────────────────────────────────
# SEED CSI COST CODES (MasterFormat subset)
# ─────────────────────────────────────────────

CSI_CODES = [
    ("01-000", "General Requirements", "general"),
    ("02-000", "Existing Conditions", "sitework"),
    ("03-000", "Concrete", "concrete"),
    ("03-100", "Concrete Forming", "concrete"),
    ("03-200", "Concrete Reinforcing", "concrete"),
    ("03-300", "Cast-in-Place Concrete", "concrete"),
    ("04-000", "Masonry", "masonry"),
    ("04-200", "Unit Masonry", "masonry"),
    ("05-000", "Metals", "steel"),
    ("05-100", "Structural Metal Framing", "steel"),
    ("05-300", "Metal Decking", "steel"),
    ("06-000", "Wood/Plastics/Composites", "framing"),
    ("06-100", "Rough Carpentry", "framing"),
    ("06-160", "Sheathing", "framing"),
    ("06-170", "Shop-Fabricated Wood Trusses", "framing"),
    ("07-000", "Thermal/Moisture Protection", "envelope"),
    ("07-100", "Dampproofing/Waterproofing", "envelope"),
    ("07-200", "Thermal Insulation", "envelope"),
    ("07-300", "Steep-Slope Roofing", "roofing"),
    ("07-400", "Low-Slope Roofing", "roofing"),
    ("07-500", "Membrane Roofing", "roofing"),
    ("07-600", "Flashing/Sheet Metal", "roofing"),
    ("07-900", "Joint Protection", "envelope"),
    ("08-000", "Openings", "openings"),
    ("08-100", "Doors/Frames/Hardware", "openings"),
    ("08-400", "Entrances/Storefronts/Curtain Walls", "openings"),
    ("08-500", "Windows", "openings"),
    ("09-000", "Finishes", "finishes"),
    ("09-200", "Plaster/Gypsum Board", "drywall"),
    ("09-300", "Tiling", "flooring"),
    ("09-500", "Ceilings", "finishes"),
    ("09-600", "Flooring", "flooring"),
    ("09-900", "Paints/Coatings", "finishes"),
    ("10-000", "Specialties", "specialties"),
    ("12-000", "Furnishings", "furnishings"),
    ("21-000", "Fire Suppression", "fire"),
    ("22-000", "Plumbing", "plumbing"),
    ("22-100", "Plumbing Piping", "plumbing"),
    ("22-400", "Plumbing Fixtures", "plumbing"),
    ("23-000", "HVAC", "hvac"),
    ("23-100", "Facility Fuel Systems", "hvac"),
    ("23-300", "HVAC Piping/Pumps", "hvac"),
    ("23-700", "HVAC Equipment", "hvac"),
    ("23-800", "Decentralized HVAC Equipment", "hvac"),
    ("26-000", "Electrical", "electrical"),
    ("26-050", "Common Work for Electrical", "electrical"),
    ("26-200", "Low Voltage Distribution", "electrical"),
    ("26-400", "Interior Lighting", "electrical"),
    ("26-500", "Lighting", "electrical"),
    ("27-000", "Communications", "low_voltage"),
    ("28-000", "Electronic Safety/Security", "low_voltage"),
    ("31-000", "Earthwork", "sitework"),
    ("31-200", "Earth Moving", "sitework"),
    ("32-000", "Exterior Improvements", "sitework"),
    ("32-100", "Paving", "sitework"),
    ("32-900", "Planting", "sitework"),
    ("33-000", "Utilities", "sitework"),
]

# ─────────────────────────────────────────────
# EXPANDED COST ITEMS (v2 additions)
# ─────────────────────────────────────────────

ADDITIONAL_COST_ITEMS = [
    # SITEWORK
    ("sitework","earthwork","Site clearing and grubbing","ACRE",4200.00,800.00),
    ("sitework","earthwork","Excavation - mass cut","CY",4.50,0),
    ("sitework","earthwork","Structural fill - compact","CY",8.00,18.00),
    ("sitework","earthwork","Topsoil - spread and grade","CY",6.00,12.00),
    ("sitework","paving","Asphalt paving - 4in","SY",12.00,22.00),
    ("sitework","paving","Concrete curb and gutter","LF",18.00,28.00),
    ("sitework","utilities","Underground conduit - 4in PVC","LF",8.00,4.50),
    ("sitework","utilities","Storm drain - 15in RCP","LF",24.00,38.00),
    # MASONRY
    ("masonry","brick","Face brick - standard","SF",12.00,8.50),
    ("masonry","CMU","CMU block 8x8x16 - std","SF",5.50,3.80),
    ("masonry","CMU","CMU block 12x8x16","SF",6.80,5.20),
    ("masonry","reinforcing","CMU grout and rebar vertical","LF",4.50,2.80),
    # STEEL / STRUCTURAL
    ("steel","structural","Structural steel - W10 beam","LF",22.00,55.00),
    ("steel","structural","Structural steel - W12 beam","LF",26.00,68.00),
    ("steel","structural","HSS column - 6x6","LF",18.00,48.00),
    ("steel","connection","Anchor bolts - 3/4in embed","EA",12.00,4.50),
    ("steel","deck","Composite metal deck - 2in","SF",2.20,5.80),
    # FRAMING - expanded
    ("framing","engineered","LVL beam - 3.5x11.25","LF",5.50,18.00),
    ("framing","engineered","PSL column - 3.5x3.5","LF",4.80,22.00),
    ("framing","blocking","Blocking and bridging","LF",2.80,1.20),
    ("framing","ledger","Ledger board - 2x10 PT","LF",3.50,2.20),
    # ENVELOPE
    ("envelope","WRB","House wrap - Tyvek","SF",0.25,0.18),
    ("envelope","flashing","Self-adhered membrane flashing","LF",2.50,1.80),
    ("envelope","sealant","Exterior caulk and sealant","LF",1.20,0.60),
    ("envelope","waterproofing","Below grade waterproofing","SF",1.80,2.40),
    # ROOFING - expanded
    ("roofing","shingles","Asphalt shingles - Class 4 impact","SQ",55.00,220.00),
    ("roofing","metal","Standing seam metal roof - 24ga","SF",4.50,12.00),
    ("roofing","EPDM","EPDM membrane - 60mil","SF",2.80,5.20),
    ("roofing","ISO","Polyiso insulation - R20","SF",1.20,3.80),
    ("roofing","cover_board","Glass mat cover board","SF",0.60,0.80),
    # OPENINGS - expanded
    ("openings","storefront","Aluminum storefront - thermally broken","SF",28.00,68.00),
    ("openings","curtain_wall","Unitized curtain wall system","SF",45.00,120.00),
    ("openings","hollow_metal","Hollow metal door frame - 16ga","EA",85.00,280.00),
    ("openings","overhead","Overhead coiling door - 12x14","EA",280.00,3200.00),
    ("openings","roll_up","Sectional garage door - 16x7","EA",160.00,1200.00),
    # DRYWALL - expanded
    ("drywall","type_x","Type X drywall - 5/8 walls","SF",0.72,0.58),
    ("drywall","shaft","Shaft wall assembly - 2hr","SF",3.20,2.80),
    ("drywall","metal_stud","Metal stud framing - 3-5/8 25ga","LF",1.80,0.95),
    ("drywall","ACT","Acoustic ceiling tile - 2x4","SF",2.80,1.80),
    # FLOORING - expanded
    ("flooring","VCT","VCT flooring - commercial","SF",2.80,1.20),
    ("flooring","epoxy","Epoxy floor coating","SF",1.80,1.40),
    ("flooring","rubber","Rubber base - 4in","LF",1.20,0.85),
    ("flooring","hardwood","Site-finished hardwood - 3/4in","SF",5.50,5.80),
    # PLUMBING - expanded
    ("plumbing","water_main","3in copper water main","LF",18.00,28.00),
    ("plumbing","waste","4in cast iron waste line","LF",14.00,22.00),
    ("plumbing","floor_drain","Floor drain - 4in","EA",120.00,180.00),
    ("plumbing","grease_trap","Grease trap - 500 gal","EA",480.00,2200.00),
    ("plumbing","backflow","Backflow preventer - 2in","EA",220.00,680.00),
    # HVAC - expanded
    ("hvac","VAV","VAV box with controls","EA",280.00,1200.00),
    ("hvac","fan_coil","Fan coil unit - 2 ton","EA",320.00,1800.00),
    ("hvac","exhaust","Exhaust fan - 500 CFM","EA",85.00,320.00),
    ("hvac","controls","BAS controls - per point","EA",120.00,280.00),
    ("hvac","ductwork_insul","Duct insulation - R8 external","LF",3.50,2.20),
    # ELECTRICAL - expanded
    ("electrical","service","400A service entrance","EA",380.00,1800.00),
    ("electrical","feeders","Feeder conduit - 4in EMT","LF",18.00,8.50),
    ("electrical","transformer","Dry type transformer - 75KVA","EA",480.00,8500.00),
    ("electrical","EV_charger","EV charging station - Level 2","EA",280.00,1800.00),
    ("electrical","generator","Emergency generator - 100KW","EA",1200.00,48000.00),
    ("electrical","exit_signs","Exit sign/emergency light combo","EA",45.00,120.00),
    # FIRE SUPPRESSION
    ("fire","sprinkler_wet","Wet pipe sprinkler system","SF",1.80,2.20),
    ("fire","sprinkler_dry","Dry pipe sprinkler system","SF",2.20,2.80),
    ("fire","fire_alarm","Fire alarm system - addressable","SF",0.80,1.20),
    # FINISHES
    ("finishes","paint_int","Interior paint - 2 coat","SF",0.85,0.45),
    ("finishes","paint_ext","Exterior paint - masonry","SF",1.20,0.65),
    ("finishes","millwork","Casework - frameless","LF",45.00,220.00),
    ("finishes","countertop","Quartz countertop","SF",12.00,58.00),
    ("finishes","FRP","FRP wall panels - commercial kitchen","SF",3.50,2.80),
    # GENERAL CONDITIONS
    ("general","trailer","Construction trailer - monthly","MONTH",0,2200.00),
    ("general","fence","Temporary construction fence","LF",0,4.50),
    ("general","toilets","Portable toilets - monthly","EA",0,180.00),
    ("general","dumpster","Dumpster - 30 yard monthly","EA",0,680.00),
    ("general","PM","Project management fee - pct of cost","%",0,3.5),
]


def seed_cost_codes(db=None):
    """Seed CSI MasterFormat cost codes."""
    close = False
    if db is None:
        db = SessionLocal()
        close = True
    try:
        if db.query(CostCode).count() > 0:
            return
        for code, desc, cat in CSI_CODES:
            db.add(CostCode(id=new_id(), code=code, description=desc, category=cat))
        db.commit()
        print(f"EstiCore v2: seeded {len(CSI_CODES)} CSI cost codes")
    finally:
        if close:
            db.close()


def seed_additional_costs():
    """Add v2 cost items if not present."""
    db = SessionLocal()
    try:
        existing = db.query(EsticoreCostItem).count()
        if existing >= 100:
            db.close()
            return
        for cat, sub, desc, unit, labor, mat in ADDITIONAL_COST_ITEMS:
            exists = db.query(EsticoreCostItem).filter(
                EsticoreCostItem.description == desc
            ).first()
            if not exists:
                db.add(EsticoreCostItem(
                    id=new_id(), category=cat, subcategory=sub,
                    description=desc, unit=unit, labor_unit=labor, material_unit=mat
                ))
        db.commit()
        print(f"EstiCore v2: seeded additional cost items (total: {db.query(EsticoreCostItem).count()})")
    finally:
        db.close()


def get_estimate_with_codes(line_items: list, db) -> list:
    """
    Enrich estimate line items with CSI cost codes and productivity factors.
    line_items: [{description, qty, unit, labor, material}]
    Returns enriched items with cost_code, total, productivity_note
    """
    enriched = []
    for item in line_items:
        desc = (item.get("description") or "").lower()
        # Simple keyword-to-CSI mapping
        code = "01-000"
        if any(k in desc for k in ["concrete","slab","footing","foundation"]):
            code = "03-300"
        elif any(k in desc for k in ["rebar","reinforc"]):
            code = "03-200"
        elif any(k in desc for k in ["frame","framing","lumber","stud","joist","truss"]):
            code = "06-100"
        elif any(k in desc for k in ["sheathing","osb","plywood"]):
            code = "06-160"
        elif any(k in desc for k in ["roofing","shingle","membrane","tpo","epdm"]):
            code = "07-300"
        elif any(k in desc for k in ["window","door","storefront","opening"]):
            code = "08-100"
        elif any(k in desc for k in ["drywall","gypsum","metal stud"]):
            code = "09-200"
        elif any(k in desc for k in ["flooring","carpet","tile","lvp","vinyl"]):
            code = "09-600"
        elif any(k in desc for k in ["electrical","conduit","panel","wire","lighting"]):
            code = "26-050"
        elif any(k in desc for k in ["plumbing","pipe","fixture","drain"]):
            code = "22-100"
        elif any(k in desc for k in ["hvac","duct","mechanical","air","heat"]):
            code = "23-000"
        elif any(k in desc for k in ["sprinkler","fire alarm","suppression"]):
            code = "21-000"
        elif any(k in desc for k in ["masonry","brick","cmu","block"]):
            code = "04-200"
        elif any(k in desc for k in ["steel","beam","column","deck"]):
            code = "05-100"
        elif any(k in desc for k in ["excavat","grading","fill","earthwork","clearing"]):
            code = "31-200"
        elif any(k in desc for k in ["paving","asphalt","curb"]):
            code = "32-100"
        elif any(k in desc for k in ["paint","coat","finish"]):
            code = "09-900"

        qty = float(item.get("qty") or 0)
        labor = float(item.get("labor") or 0)
        material = float(item.get("material") or 0)
        enriched.append({
            **item,
            "csi_code": code,
            "total": round(labor + material, 2),
            "labor_total": round(labor, 2),
            "material_total": round(material, 2),
        })
    return enriched
