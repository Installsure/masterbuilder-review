"""
EstiCore Phase 1 — Document Vault + Plan Indexing + Question Engine
Implements: immutable vault, plan sheet extraction, confidence-gated questions
"""
import uuid, hashlib, json
from datetime import datetime
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, Text, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import Session

VaultBase = declarative_base()

class VaultFile(VaultBase):
    """Immutable document vault — write-once, never mutate."""
    __tablename__ = "vault_files"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String, nullable=False, index=True)
    filename = Column(String, nullable=False)
    stored_path = Column(String, nullable=False)
    sha256 = Column(String, nullable=False, unique=True)
    mime_type = Column(String)
    file_size = Column(Integer)
    doc_type = Column(String)         # drawing / specification / schedule / contract / report
    run_id = Column(String)           # processing run ID
    indexed = Column(Boolean, default=False)
    chunk_count = Column(Integer, default=0)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    uploaded_by = Column(String, default="Tony Lesso")

class PlanSheet(VaultBase):
    """Individual sheets extracted from a plan set."""
    __tablename__ = "plan_sheets"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    vault_file_id = Column(String, nullable=False, index=True)
    project_id = Column(String, nullable=False, index=True)
    page_number = Column(Integer, default=1)
    sheet_number = Column(String)     # e.g. "A1.0", "S2.1"
    sheet_type = Column(String)       # architectural / structural / civil / mep / roof
    sheet_title = Column(String)
    scale = Column(String)
    thumbnail_path = Column(String)
    extracted_text = Column(Text)
    status = Column(String, default="indexed")  # indexed / processing / error

class NexusRun(VaultBase):
    """A takeoff run against a set of vault files."""
    __tablename__ = "nexus_runs"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String, nullable=False, index=True)
    name = Column(String)
    status = Column(String, default="setup")   # setup / growing / questions / quantifying / complete / error
    rulepack_version = Column(String, default="1.0")
    created_by = Column(String, default="Tony Lesso")
    created_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime)
    question_count = Column(Integer, default=0)
    answered_count = Column(Integer, default=0)
    # Outputs (required to mark complete)
    lumber_output = Column(JSON)
    labor_output = Column(JSON)
    bid_output = Column(JSON)
    proof_pack_path = Column(String)
    summary = Column(Text)

class NexusQuestion(VaultBase):
    """Human-in-the-loop question — Nexus asks, John answers."""
    __tablename__ = "nexus_questions"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    run_id = Column(String, nullable=False, index=True)
    project_id = Column(String, nullable=False)
    question_type = Column(String)    # wall_type / height / shear / roof_system / opening_type
    prompt_text = Column(Text)
    sheet_ref = Column(String)        # which sheet this question is about
    location_hint = Column(String)    # x,y or grid reference
    confidence = Column(Float)        # Nexus confidence score (0-1)
    confidence_gate = Column(Float)   # threshold that triggered this question
    # Answer choices for quick-click UI
    options = Column(JSON)            # [{"label": "W1 2x6 Ext", "value": "W1_2x6"}, ...]
    status = Column(String, default="open")   # open / answered / skipped
    answer = Column(Text)
    answer_type = Column(String)      # quick_click / voice / markup
    apply_as_rule = Column(Boolean, default=False)
    answered_at = Column(DateTime)
    answered_by = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)

class NexusRule(VaultBase):
    """Learned rules from John's answers — applied in future runs."""
    __tablename__ = "nexus_rules"
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String, nullable=False, index=True)
    scope = Column(String, default="project")   # object / sheet / project / company
    rule_type = Column(String)                   # wall_type / height / shear / spacing
    condition = Column(Text)                     # "line_style = dashed AND near_label = SW"
    action = Column(Text)                        # "wall_type = W2_shear_2x6"
    confidence_boost = Column(Float, default=0.15)
    source_question_id = Column(String)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

# ──────────────────────────────────────────────────────────────────
# DEFAULT RULEPACK
# ──────────────────────────────────────────────────────────────────
DEFAULT_RULEPACK = {
    "version": "1.0",
    "confidence_gates": {
        "wall_type":    0.85,
        "shear":        0.90,
        "roof_edge":    0.80,
        "composite_wall": 0.75,
        "opening_type": 0.80,
    },
    "defaults": {
        "wall_height_ft":      9.0,
        "stud_spacing_in":    16,
        "exterior_wall_type": "2x6",
        "interior_wall_type": "2x4",
        "waste_factor_lumber": 0.10,
        "waste_factor_sheathing": 0.05,
        "roof_system":         "truss",
    },
    "assemblies": {
        "W1_2x6_Ext": {
            "studs_per_lf":    0.75,
            "plates":          3,
            "sheathing_sf_per_lf": 9.0,
            "labor_lf":        4.20,
        },
        "W2_2x6_Ext_Shear": {
            "studs_per_lf":    0.75,
            "plates":          3,
            "sheathing_sf_per_lf": 9.0,
            "shear_nailing": True,
            "labor_lf":        5.80,
        },
        "W3_2x4_Int": {
            "studs_per_lf":    0.75,
            "plates":          3,
            "sheathing_sf_per_lf": 0,
            "labor_lf":        2.80,
        },
        "Opening_Door": {
            "header_bf":       12,
            "king_studs":      2,
            "jack_studs":      2,
            "cripples_per_ft": 0.75,
            "labor_ea":        85,
        },
        "Opening_Window": {
            "header_bf":       8,
            "king_studs":      2,
            "jack_studs":      2,
            "cripples_per_ft": 0.75,
            "labor_ea":        65,
        },
    }
}

def get_rulepack(run_id: str = None) -> dict:
    """Return rulepack — project overrides in future versions."""
    return DEFAULT_RULEPACK

def compute_assembly_quantities(
    walls: list[dict],
    openings: list[dict],
    rulepack: dict
) -> dict:
    """
    walls: [{type, length_lf, height_ft}]
    openings: [{type, width_ft, wall_type}]
    Returns: lumber, labor, bid breakdown
    """
    defaults = rulepack["defaults"]
    assemblies = rulepack["assemblies"]
    waste_lbr = defaults["waste_factor_lumber"]
    waste_sth = defaults["waste_factor_sheathing"]

    # Lumber totals
    studs_total, plates_bf, sheathing_sf, header_bf = 0, 0, 0, 0
    labor_total = 0.0

    for wall in walls:
        wtype = wall.get("type", f"W1_2x6_Ext")
        asm = assemblies.get(wtype, assemblies["W1_2x6_Ext"])
        lf = wall.get("length_lf", 0)
        ht = wall.get("height_ft", defaults["wall_height_ft"])

        studs = int(lf * asm["studs_per_lf"] + 0.5) + 4  # corners/intersections
        studs_total += studs
        plates_bf += lf * asm["plates"]
        sheathing_sf += lf * asm.get("sheathing_sf_per_lf", ht) * (1 + waste_sth)
        labor_total += lf * asm["labor_lf"]

    for op in openings:
        otype = op.get("type", "Opening_Door")
        asm = assemblies.get(otype, assemblies["Opening_Door"])
        header_bf += asm["header_bf"] * (1 + waste_lbr)
        studs_total += asm["king_studs"] + asm["jack_studs"]
        labor_total += asm["labor_ea"]

    lumber = {
        "studs_ea":      studs_total,
        "plates_lf":     round(plates_bf),
        "sheathing_sf":  round(sheathing_sf),
        "header_bf":     round(header_bf),
    }

    labor = {
        "framing_hrs":   round(labor_total / 45, 1),   # $45/hr production rate
        "labor_cost":    round(labor_total, 0),
    }

    mat_cost = (studs_total * 9.50) + (plates_bf * 0.65) + (sheathing_sf * 0.85) + (header_bf * 1.20)
    bid = {
        "material_cost": round(mat_cost, 0),
        "labor_cost":    round(labor_total, 0),
        "subtotal":      round(mat_cost + labor_total, 0),
    }

    return {"lumber": lumber, "labor": labor, "bid": bid}
