"""
Persistent Memory Module - Cognito-style cross-session memory for Chamberlain
Stores facts, preferences, and context that persist across all conversations.
Attached to users/projects so Chamberlain remembers what matters.
"""
import json
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, JSON, Boolean
from app.models import Base, SessionLocal, engine, new_id


class MemoryRecord(Base):
    __tablename__ = "memory_records"
    id = Column(String, primary_key=True, default=new_id)
    scope = Column(String, nullable=False)  # "global", "project:<id>", "user:<id>"
    key = Column(String, nullable=False)    # e.g. "tony_preference", "whispering_pines_context"
    value = Column(Text, nullable=False)    # stored as JSON string
    source = Column(String)                 # "manual", "extracted", "learned"
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    active = Column(Boolean, default=True)


def create_memory_table():
    Base.metadata.create_all(bind=engine, tables=[MemoryRecord.__table__])


# ---- Core operations ----

def remember(scope: str, key: str, value, source: str = "manual"):
    """Store or update a memory fact."""
    db = SessionLocal()
    try:
        existing = db.query(MemoryRecord).filter(
            MemoryRecord.scope == scope,
            MemoryRecord.key == key,
            MemoryRecord.active == True
        ).first()
        val_str = json.dumps(value) if not isinstance(value, str) else value
        if existing:
            existing.value = val_str
            existing.source = source
            existing.updated_at = datetime.utcnow()
        else:
            db.add(MemoryRecord(
                id=new_id(), scope=scope, key=key,
                value=val_str, source=source
            ))
        db.commit()
        return True
    finally:
        db.close()


def recall(scope: str, key: str = None):
    """Retrieve memories. If key is None, returns all for scope."""
    db = SessionLocal()
    try:
        q = db.query(MemoryRecord).filter(
            MemoryRecord.scope == scope,
            MemoryRecord.active == True
        )
        if key:
            q = q.filter(MemoryRecord.key == key)
        records = q.all()
        result = {}
        for r in records:
            try:
                result[r.key] = json.loads(r.value)
            except Exception:
                result[r.key] = r.value
        return result
    finally:
        db.close()


def forget(scope: str, key: str):
    """Soft-delete a memory."""
    db = SessionLocal()
    try:
        r = db.query(MemoryRecord).filter(
            MemoryRecord.scope == scope,
            MemoryRecord.key == key
        ).first()
        if r:
            r.active = False
            db.commit()
        return True
    finally:
        db.close()


def recall_all_for_context(project_id: str = None) -> str:
    """
    Build a memory context block for injection into Chamberlain prompts.
    Pulls global memories + project-specific memories.
    Returns formatted string for system prompt injection.
    """
    lines = []

    # Global memories (company-wide, user preferences)
    global_mem = recall("global")
    if global_mem:
        lines.append("PERSISTENT MEMORY (global):")
        for k, v in global_mem.items():
            lines.append(f"  - {k}: {v}")

    # Project-specific memories
    if project_id:
        proj_mem = recall(f"project:{project_id}")
        if proj_mem:
            lines.append(f"PERSISTENT MEMORY (this project):")
            for k, v in proj_mem.items():
                lines.append(f"  - {k}: {v}")

    if lines:
        return "\n<persistent_memory>\n" + "\n".join(lines) + "\n</persistent_memory>"
    return ""


def extract_and_store_memories(conversation_text: str, project_id: str = None):
    """
    Auto-extract memorable facts from conversation and store them.
    Called after each chat session to learn from interactions.
    Simple keyword extraction - can be upgraded with Claude later.
    """
    facts = []

    # Look for explicit memory triggers
    triggers = [
        "remember that", "don't forget", "always", "never", "prefer",
        "our standard", "company policy", "we always", "we never",
        "Tony wants", "owner requires", "spec requires"
    ]

    lines = conversation_text.lower().split(".")
    for line in lines:
        for trigger in triggers:
            if trigger in line and len(line) > 20:
                facts.append(line.strip())
                break

    # Store extracted facts
    for i, fact in enumerate(facts[:5]):  # cap at 5 per session
        scope = f"project:{project_id}" if project_id else "global"
        key = f"extracted_{datetime.utcnow().strftime('%Y%m%d%H%M')}_{i}"
        remember(scope, key, fact, source="extracted")

    return len(facts)


# Seed some baseline memories for Tony/MasterBuilder
def seed_default_memories():
    """Set up baseline institutional memory."""
    defaults = [
        ("global", "company_name", "Lesso Contracting"),
        ("global", "owner_name", "Tony Lesso"),
        ("global", "primary_markets", "Indiana and Kentucky construction"),
        ("global", "standard_markup", "15-18% overhead and profit"),
        ("global", "standard_pay_schedule", "Net 30, retainage 10% until substantial completion"),
        ("global", "safety_standard", "OSHA 1926 construction standards, daily JHA required"),
        ("global", "active_markets", ["commercial", "residential", "municipal"]),
        ("global", "ai_persona", "Chamberlain - construction management assistant for MasterBuilder"),
    ]
    for scope, key, value in defaults:
        existing = recall(scope, key)
        if not existing.get(key):
            remember(scope, key, value, source="seed")
