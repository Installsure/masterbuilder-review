"""
EstiCore Phase 1 — Plan Vault + Question Engine + Assembly Engine + Proof Pack
Matches the Nexus/EstiCore design spec exactly:
  - Immutable document vault with SHA256
  - Plan sheet indexing
  - Confidence-gated Question cards
  - Assembly + Rulepack quantity engine
  - Proof pack generator
"""
import json, hashlib, uuid
from datetime import datetime
from pathlib import Path
from sqlalchemy import Column, String, Float, Integer, Text, JSON, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.models import Base, engine, SessionLocal, new_id


# ─── Vault / Files ──────────────────────────────────────────────────────────
class VaultFile(Base):
    __tablename__ = "vault_files"
    id           = Column(String, primary_key=True, default=new_id)
    project_id   = Column(String, nullable=False, index=True)
    original_name = Column(String)
    stored_path  = Column(String)           # path on disk (never mutated)
    sha256       = Column(String)
    size_bytes   = Column(Integer, default=0)
    mime         = Column(String, default="application/pdf")
    file_type    = Column(String, default="blueprint")  # blueprint|spec|addendum|structural
    created_at   = Column(DateTime, default=datetime.utcnow)
    sheets       = relationship("PlanSheet2", back_populates="vault_file", cascade="all,delete")

class PlanSheet2(Base):
    __tablename__ = "plan_sheets2"
    id           = Column(String, primary_key=True, default=new_id)
    vault_file_id = Column(String, ForeignKey("vault_files.id"))
    project_id   = Column(String, nullable=False, index=True)
    page_number  = Column(Integer, default=1)
    sheet_number = Column(String)           # A1.0, S2.1, etc
    sheet_type   = Column(String)           # architectural|structural|roof|electrical
    title        = Column(String)
    thumbnail_path = Column(String)
    extracted_text = Column(Text)
    scale_estimate = Column(Float)          # feet per inch
    status       = Column(String, default="indexed")
    vault_file   = relationship("VaultFile", back_populates="sheets")
    inferences   = relationship("InferenceObject", back_populates="sheet", cascade="all,delete")


# ─── Inference Objects (walls, openings, roof) ───────────────────────────────
class InferenceObject(Base):
    __tablename__ = "inference_objects"
    id           = Column(String, primary_key=True, default=new_id)
    sheet_id     = Column(String, ForeignKey("plan_sheets2.id"))
    project_id   = Column(String, nullable=False, index=True)
    run_id       = Column(String, index=True)
    object_type  = Column(String)           # wall|opening|roof|annotation
    geometry     = Column(JSON)             # {centerline:[[x,y],[x,y]], thickness, height, length_ft}
    properties   = Column(JSON)             # {wall_type, stud_spacing, shear, plate_count}
    confidence   = Column(Float, default=0.5)
    verified     = Column(Boolean, default=False)
    created_at   = Column(DateTime, default=datetime.utcnow)
    sheet        = relationship("PlanSheet2", back_populates="inferences")
    questions    = relationship("NexusQuestion", back_populates="object", cascade="all,delete")


# ─── Question Engine ─────────────────────────────────────────────────────────
class NexusQuestion(Base):
    __tablename__ = "nexus_questions"
    id             = Column(String, primary_key=True, default=new_id)
    project_id     = Column(String, nullable=False, index=True)
    run_id         = Column(String, index=True)
    object_id      = Column(String, ForeignKey("inference_objects.id"))
    question_type  = Column(String)         # wall_type|height|shear|roof_system|opening_type
    prompt_text    = Column(Text)
    confidence_at_trigger = Column(Float)
    highlight_geometry = Column(JSON)       # region to highlight in viewer
    quick_options  = Column(JSON)           # list of one-click answers
    status         = Column(String, default="open")   # open|answered|skipped
    created_at     = Column(DateTime, default=datetime.utcnow)
    answered_at    = Column(DateTime)
    answered_by    = Column(String, default="Tony Lesso")
    answer_payload = Column(JSON)           # structured answer
    creates_rule   = Column(Boolean, default=False)
    object         = relationship("InferenceObject", back_populates="questions")


# ─── Rule Overrides ──────────────────────────────────────────────────────────
class RuleOverride(Base):
    __tablename__ = "rule_overrides"
    id          = Column(String, primary_key=True, default=new_id)
    project_id  = Column(String, nullable=False, index=True)
    scope       = Column(String, default="project")  # object|sheet|project|global
    condition   = Column(JSON)              # {pattern: "line_style==dash", field: "wall_type"}
    action      = Column(JSON)             # {set_wall_type: "W2", set_height: 9}
    created_from_question_id = Column(String)
    created_at  = Column(DateTime, default=datetime.utcnow)
    active      = Column(Boolean, default=True)


# ─── Grow Run ────────────────────────────────────────────────────────────────
class GrowRun(Base):
    __tablename__ = "grow_runs"
    id              = Column(String, primary_key=True, default=new_id)
    project_id      = Column(String, nullable=False, index=True)
    vault_file_id   = Column(String)
    status          = Column(String, default="pending")  # pending|growing|questions|quantifying|complete|failed
    rulepack_version = Column(String, default="1.0")
    assumptions     = Column(JSON)          # locked defaults used
    geometry_summary = Column(JSON)         # walls_lf, openings_count, roof_sf
    created_at      = Column(DateTime, default=datetime.utcnow)
    completed_at    = Column(DateTime)
    proof_pack_path = Column(String)
    # outputs (must ALL be present for run to be "complete")
    lumber_takeoff  = Column(JSON)
    hardware_takeoff = Column(JSON)
    labor_summary   = Column(JSON)
    bid_summary     = Column(JSON)


# ─── Assembly Definitions ────────────────────────────────────────────────────
WALL_ASSEMBLIES = {
    "W1_2x4_INT": {
        "description": "2x4 Interior Wall, 16\" OC",
        "studs_per_lf": 0.75,
        "plates": 3,
        "sheathing_sf_per_lf": 0,
        "blocking_lf_per_lf": 0.5,
        "labor_per_lf": 2.20,
        "shear": False
    },
    "W2_2x6_EXT": {
        "description": "2x6 Exterior Wall, 16\" OC",
        "studs_per_lf": 0.75,
        "plates": 3,
        "sheathing_sf_per_lf": 16,       # both faces, 8ft plate
        "blocking_lf_per_lf": 0.5,
        "batt_insulation_sf_per_lf": 8,
        "labor_per_lf": 3.80,
        "shear": False
    },
    "W3_2x6_EXT_SHEAR": {
        "description": "2x6 Exterior Wall, Shear Both Sides",
        "studs_per_lf": 0.75,
        "plates": 3,
        "sheathing_sf_per_lf": 16,
        "shear_sheathing_sf_per_lf": 16, # structural sheathing both sides
        "blocking_lf_per_lf": 1.0,
        "hold_downs_per_100lf": 4,
        "labor_per_lf": 5.50,
        "shear": True
    },
    "W4_2x4_INT_SHEAR": {
        "description": "2x4 Interior Shear Wall",
        "studs_per_lf": 0.75,
        "plates": 3,
        "sheathing_sf_per_lf": 8,
        "blocking_lf_per_lf": 1.0,
        "labor_per_lf": 4.20,
        "shear": True
    }
}

OPENING_ASSEMBLIES = {
    "DOOR_3068": {"king_studs": 2, "jack_studs": 2, "cripples": 4, "header_lf": 3.5, "labor_ea": 2.5},
    "DOOR_3668": {"king_studs": 2, "jack_studs": 2, "cripples": 4, "header_lf": 4.0, "labor_ea": 2.8},
    "WINDOW_3040": {"king_studs": 2, "jack_studs": 2, "cripples": 6, "header_lf": 3.5, "sill_lf": 3.5, "labor_ea": 2.2},
    "WINDOW_4040": {"king_studs": 2, "jack_studs": 2, "cripples": 6, "header_lf": 4.5, "sill_lf": 4.5, "labor_ea": 2.5},
    "WINDOW_6040": {"king_studs": 2, "jack_studs": 4, "cripples": 6, "header_lf": 6.5, "sill_lf": 6.5, "labor_ea": 3.0}
}

# Waste factors by category
WASTE_FACTORS = {
    "studs": 1.10,       # 10% waste
    "plates": 1.12,
    "sheathing": 1.08,
    "blocking": 1.15,
    "hardware": 1.05
}

# Default rulepack (matches design spec defaults)
DEFAULT_RULEPACK = {
    "wall_height_ft": 9,
    "stud_spacing_in": 16,
    "default_ext_wall": "W2_2x6_EXT",
    "default_int_wall": "W1_2x4_INT",
    "shear_confidence_gate": 0.90,
    "wall_type_confidence_gate": 0.85,
    "roof_confidence_gate": 0.80,
    "stud_size_ext": "2x6",
    "stud_size_int": "2x4",
    "region": "Indiana",
    "lumber_price_multiplier": 1.0,
    "labor_rate_multiplier": 1.0
}


# ─── Quantity Engine ─────────────────────────────────────────────────────────
def run_assembly_engine(walls_lf_by_type: dict, openings: list,
                        roof_sf: float, rulepack: dict = None) -> dict:
    """
    Pure function: geometry → quantities → lumber, hardware, labor, bid
    Matches the 'deterministic' requirement from the design spec.
    """
    rp = {**DEFAULT_RULEPACK, **(rulepack or {})}
    lumber = {}
    hardware = {}
    labor_hours = 0.0

    # --- Walls ---
    for wall_type, lf in walls_lf_by_type.items():
        asm = WALL_ASSEMBLIES.get(wall_type, WALL_ASSEMBLIES["W2_2x6_EXT"])
        height = rp["wall_height_ft"]
        spacing = rp["stud_spacing_in"]

        studs = int((lf * 12 / spacing + 3) * asm["studs_per_lf"] * WASTE_FACTORS["studs"])
        plates_lf = lf * asm["plates"] * WASTE_FACTORS["plates"]
        sheathing = lf * asm.get("sheathing_sf_per_lf", 0) * WASTE_FACTORS["sheathing"]
        shear_sheathing = lf * asm.get("shear_sheathing_sf_per_lf", 0) * WASTE_FACTORS["sheathing"]
        blocking = lf * asm.get("blocking_lf_per_lf", 0) * WASTE_FACTORS["blocking"]
        hold_downs = int(lf / 100 * asm.get("hold_downs_per_100lf", 0))

        stud_key = f"Studs_{rp['stud_size_ext'] if 'EXT' in wall_type else rp['stud_size_int']}_8ft"
        lumber[stud_key] = lumber.get(stud_key, 0) + studs
        lumber["Plate_2x4_LF"] = lumber.get("Plate_2x4_LF", 0) + plates_lf
        if sheathing > 0:
            lumber["OSB_Sheathing_SF"] = lumber.get("OSB_Sheathing_SF", 0) + sheathing
        if shear_sheathing > 0:
            lumber["Shear_OSB_SF"] = lumber.get("Shear_OSB_SF", 0) + shear_sheathing
        if blocking > 0:
            lumber["Blocking_LF"] = lumber.get("Blocking_LF", 0) + blocking
        if hold_downs > 0:
            hardware["Hold_Down_HDU5"] = hardware.get("Hold_Down_HDU5", 0) + hold_downs

        labor_hours += lf * asm["labor_per_lf"] / 8.0

    # --- Openings ---
    for opening in openings:
        otype = opening.get("type", "DOOR_3068")
        qty = opening.get("qty", 1)
        asm = OPENING_ASSEMBLIES.get(otype, OPENING_ASSEMBLIES["DOOR_3068"])
        lumber["Stud_2x6_King_Jack"] = lumber.get("Stud_2x6_King_Jack", 0) + (asm["king_studs"] + asm["jack_studs"]) * qty
        lumber["Cripples_2x4"] = lumber.get("Cripples_2x4", 0) + asm["cripples"] * qty
        lumber["Header_LVL_LF"] = lumber.get("Header_LVL_LF", 0) + asm["header_lf"] * qty
        labor_hours += asm["labor_ea"] * qty

    # --- Roof ---
    if roof_sf > 0:
        trusses = int(roof_sf / 2 / 24 * 12)  # 24" OC
        roof_sheathing = roof_sf * 1.12
        lumber["Roof_Truss_EA"] = lumber.get("Roof_Truss_EA", 0) + trusses
        lumber["Roof_OSB_SF"] = lumber.get("Roof_OSB_SF", 0) + roof_sheathing
        hardware["Truss_Clip_H2_5"] = hardware.get("Truss_Clip_H2_5", 0) + trusses * 2
        labor_hours += roof_sf * 0.025

    # --- Hardware package ---
    # Framing clips (per 50 LF wall)
    total_wall_lf = sum(walls_lf_by_type.values())
    hardware["Framing_Clip_A35"] = hardware.get("Framing_Clip_A35", 0) + int(total_wall_lf / 50 * 6)
    hardware["LedgerLOK_Screw_Box"] = hardware.get("LedgerLOK_Screw_Box", 0) + int(total_wall_lf / 200)
    hardware["Nails_16d_LB"] = hardware.get("Nails_16d_LB", 0) + int(total_wall_lf * 0.8)

    # --- Costs ---
    lumber_cost = sum([
        lumber.get("Studs_2x6_8ft", 0) * 8.50,
        lumber.get("Studs_2x4_8ft", 0) * 5.20,
        lumber.get("Stud_2x6_King_Jack", 0) * 8.50,
        lumber.get("Cripples_2x4", 0) * 5.20,
        lumber.get("Plate_2x4_LF", 0) * 0.42,
        lumber.get("OSB_Sheathing_SF", 0) * 0.68,
        lumber.get("Shear_OSB_SF", 0) * 0.88,
        lumber.get("Blocking_LF", 0) * 0.42,
        lumber.get("Header_LVL_LF", 0) * 14.50,
        lumber.get("Roof_Truss_EA", 0) * 320.0,
        lumber.get("Roof_OSB_SF", 0) * 0.68,
    ])
    hardware_cost = sum([
        hardware.get("Hold_Down_HDU5", 0) * 28.50,
        hardware.get("Truss_Clip_H2_5", 0) * 4.80,
        hardware.get("Framing_Clip_A35", 0) * 1.20,
        hardware.get("LedgerLOK_Screw_Box", 0) * 38.00,
        hardware.get("Nails_16d_LB", 0) * 1.85,
    ])
    labor_cost = labor_hours * 55.0  # $55/hr Indiana framing rate

    return {
        "lumber": lumber,
        "hardware": hardware,
        "labor_hours": round(labor_hours, 1),
        "lumber_cost": round(lumber_cost, 2),
        "hardware_cost": round(hardware_cost, 2),
        "labor_cost": round(labor_cost, 2),
        "subtotal": round(lumber_cost + hardware_cost + labor_cost, 2),
    }


def generate_proof_pack(run: GrowRun, questions: list, rulepack: dict, project_name: str) -> dict:
    """
    Generates the 'contractor-defensible' proof pack dict.
    Every run MUST produce this to be marked complete.
    """
    return {
        "run_id": run.id,
        "project": project_name,
        "generated_at": datetime.utcnow().isoformat(),
        "rulepack_version": run.rulepack_version,
        "assumptions": rulepack,
        "questions_asked": len(questions),
        "questions_answered": sum(1 for q in questions if q.get("status") == "answered"),
        "questions_skipped": sum(1 for q in questions if q.get("status") == "skipped"),
        "geometry_summary": run.geometry_summary or {},
        "lumber_takeoff": run.lumber_takeoff or {},
        "hardware_takeoff": run.hardware_takeoff or {},
        "labor_summary": run.labor_summary or {},
        "bid_summary": run.bid_summary or {},
        "defensibility_score": _compute_defensibility(questions),
        "warnings": _compute_warnings(run, questions),
    }


def _compute_defensibility(questions: list) -> float:
    """Score 0-100: how defensible is this estimate?"""
    if not questions:
        return 85.0  # no questions = simple project, assume ok
    answered = sum(1 for q in questions if q.get("status") == "answered")
    ratio = answered / len(questions)
    return round(50 + ratio * 50, 1)


def _compute_warnings(run: GrowRun, questions: list) -> list:
    warnings = []
    open_q = [q for q in questions if q.get("status") == "open"]
    if open_q:
        warnings.append(f"{len(open_q)} unanswered questions — estimate confidence reduced")
    if not run.lumber_takeoff:
        warnings.append("Lumber takeoff missing — run may be incomplete")
    geo = run.geometry_summary or {}
    if geo.get("walls_lf", 0) == 0:
        warnings.append("No walls detected — check plan upload")
    return warnings


def create_nexus_tables():
    Base.metadata.create_all(bind=engine)
    print("Nexus/EstiCore Phase 1 tables created.")
