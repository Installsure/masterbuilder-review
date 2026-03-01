"""
Chamberlain Knowledge Base & Vault API Routes
Adds to main.py via include_router
"""
import os, uuid, hashlib, json
from pathlib import Path
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, Query
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel

UPLOAD_DIR = Path(__file__).parent.parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

router = APIRouter(prefix="/api/knowledge", tags=["knowledge"])

# ── Models ─────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    messages: list
    project_id: Optional[str] = None
    session_id: Optional[str] = None

class AnswerRequest(BaseModel):
    answer: str
    answer_type: str = "quick_click"
    apply_as_rule: bool = False

# ── Document Ingest ────────────────────────────────────────────────
@router.post("/ingest")
async def ingest_document(
    project_id: str,
    file: UploadFile = File(...),
):
    """Upload + index a document into the project knowledge base."""
    from app.document_ingest import extract, detect_doc_type
    from app.vector_store import index_document, delete_document
    from app.vault import VaultFile, VaultBase
    from app.models import get_engine

    content = await file.read()
    sha = hashlib.sha256(content).hexdigest()
    filename = file.filename or "document"
    ext = Path(filename).suffix.lower()
    mime = file.content_type or "application/octet-stream"

    # Store file
    dest = UPLOAD_DIR / f"{sha[:16]}_{filename}"
    dest.write_bytes(content)

    # Extract text pages
    pages = extract(filename, content)
    doc_type = detect_doc_type(filename, pages[0]["text"] if pages else "")

    # Record in vault DB
    engine = get_engine()
    VaultBase.metadata.create_all(engine)
    doc_id = str(uuid.uuid4())

    # Index all pages into vector store
    total_chunks = 0
    for page_info in pages:
        if page_info.get("text", "").strip():
            chunks = index_document(
                project_id=project_id,
                doc_id=doc_id,
                filename=filename,
                doc_type=doc_type,
                text=page_info["text"],
                page=page_info.get("page", 1),
                extra_meta={"sha256": sha}
            )
            total_chunks += chunks

    return {
        "doc_id": doc_id,
        "filename": filename,
        "doc_type": doc_type,
        "sha256": sha,
        "pages_processed": len(pages),
        "chunks_indexed": total_chunks,
        "status": "indexed",
    }

@router.get("/documents")
async def list_documents(project_id: str = Query(...)):
    """List all indexed documents for a project."""
    from app.vector_store import collection_stats, _get_collection
    col = _get_collection()
    try:
        results = col.get(where={"project_id": project_id})
        # Build unique file list from metadata
        seen = {}
        for meta in (results.get("metadatas") or []):
            did = meta.get("doc_id", "")
            if did not in seen:
                seen[did] = {
                    "doc_id": did,
                    "filename": meta.get("filename", ""),
                    "doc_type": meta.get("doc_type", ""),
                }
        files = list(seen.values())
        stats = collection_stats(project_id)
        return {"documents": files, "total_chunks": stats["chunk_count"]}
    except Exception:
        return {"documents": [], "total_chunks": 0}

@router.delete("/documents/{doc_id}")
async def delete_document_endpoint(doc_id: str):
    """Remove a document from the knowledge base."""
    from app.vector_store import delete_document
    delete_document(doc_id)
    return {"deleted": doc_id}

@router.get("/search")
async def search_knowledge(
    project_id: str = Query(...),
    q: str = Query(...),
    n: int = Query(5),
):
    """Direct semantic search — returns relevant chunks with sources."""
    from app.vector_store import search
    hits = search(project_id, q, n_results=n)
    return {"query": q, "results": hits}

# ── Vault Routes ───────────────────────────────────────────────────
vault_router = APIRouter(prefix="/api/vault", tags=["vault"])

@vault_router.get("/stats/{project_id}")
async def vault_stats(project_id: str):
    """Get knowledge base stats for a project."""
    from app.vector_store import collection_stats
    stats = collection_stats(project_id)
    return {"project_id": project_id, **stats}

# ── Nexus Question Routes ──────────────────────────────────────────
nexus_router = APIRouter(prefix="/api/nexus", tags=["nexus"])

@nexus_router.post("/runs")
async def create_run(project_id: str, name: str = "New Takeoff Run"):
    """Start a new Nexus takeoff run."""
    from app.vault import NexusRun, VaultBase
    from app.models import get_engine
    engine = get_engine()
    VaultBase.metadata.create_all(engine)
    run = NexusRun(id=str(uuid.uuid4()), project_id=project_id, name=name)
    from sqlalchemy.orm import sessionmaker
    S = sessionmaker(bind=engine)()
    S.add(run); S.commit()
    return {"run_id": run.id, "status": run.status, "name": run.name}

@nexus_router.get("/runs/{project_id}")
async def list_runs(project_id: str):
    from app.vault import NexusRun, VaultBase
    from app.models import get_engine
    from sqlalchemy.orm import sessionmaker
    engine = get_engine(); VaultBase.metadata.create_all(engine)
    S = sessionmaker(bind=engine)()
    runs = S.query(NexusRun).filter(NexusRun.project_id == project_id).order_by(NexusRun.created_at.desc()).all()
    return [{"id": r.id, "name": r.name, "status": r.status, "created_at": str(r.created_at), "question_count": r.question_count, "answered_count": r.answered_count} for r in runs]

@nexus_router.get("/questions/{run_id}")
async def get_questions(run_id: str, status: str = None):
    from app.vault import NexusQuestion, VaultBase
    from app.models import get_engine
    from sqlalchemy.orm import sessionmaker
    engine = get_engine(); VaultBase.metadata.create_all(engine)
    S = sessionmaker(bind=engine)()
    q = S.query(NexusQuestion).filter(NexusQuestion.run_id == run_id)
    if status:
        q = q.filter(NexusQuestion.status == status)
    questions = q.order_by(NexusQuestion.created_at).all()
    return [{"id": q.id, "type": q.question_type, "prompt": q.prompt_text, "confidence": q.confidence, "options": q.options, "status": q.status, "answer": q.answer, "sheet_ref": q.sheet_ref} for q in questions]

@nexus_router.post("/questions/{question_id}/answer")
async def answer_question(question_id: str, req: AnswerRequest):
    from app.vault import NexusQuestion, NexusRule, NexusRun, VaultBase
    from app.models import get_engine
    from sqlalchemy.orm import sessionmaker
    engine = get_engine(); VaultBase.metadata.create_all(engine)
    S = sessionmaker(bind=engine)()
    q = S.query(NexusQuestion).filter(NexusQuestion.id == question_id).first()
    if not q:
        raise HTTPException(404, "Question not found")
    q.answer = req.answer
    q.answer_type = req.answer_type
    q.apply_as_rule = req.apply_as_rule
    q.status = "answered"
    q.answered_at = datetime.utcnow()
    q.answered_by = "Tony Lesso"

    # Optionally create a rule
    if req.apply_as_rule:
        rule = NexusRule(
            id=str(uuid.uuid4()),
            project_id=q.project_id,
            rule_type=q.question_type,
            condition=f"similar_to_question_{q.id}",
            action=req.answer,
            source_question_id=q.id,
        )
        S.add(rule)

    # Update run answered count
    run = S.query(NexusRun).filter(NexusRun.id == q.run_id).first()
    if run:
        answered = S.query(NexusQuestion).filter(NexusQuestion.run_id == q.run_id, NexusQuestion.status == "answered").count()
        run.answered_count = answered + 1

    S.commit()
    return {"question_id": question_id, "status": "answered", "rule_created": req.apply_as_rule}

@nexus_router.post("/runs/{run_id}/seed-questions")
async def seed_demo_questions(run_id: str, project_id: str):
    """Seed demo questions for testing the question engine UI."""
    from app.vault import NexusQuestion, NexusRun, VaultBase
    from app.vault import DEFAULT_RULEPACK
    from app.models import get_engine
    from sqlalchemy.orm import sessionmaker
    engine = get_engine(); VaultBase.metadata.create_all(engine)
    S = sessionmaker(bind=engine)()

    demo_questions = [
        {
            "question_type": "wall_type",
            "prompt_text": "Hey Tony — I'm not sure what wall type this is on grid line A. It's an exterior line but I don't see a legend match. Is it W1 (2x6 ext) or W2 (2x6 shear)?",
            "sheet_ref": "A1.0",
            "confidence": 0.72,
            "confidence_gate": 0.85,
            "options": [
                {"label": "W1 — 2x6 Ext (standard)", "value": "W1_2x6_Ext"},
                {"label": "W2 — 2x6 Ext Shear both sides", "value": "W2_2x6_Ext_Shear"},
                {"label": "W3 — 2x4 Interior", "value": "W3_2x4_Int"},
                {"label": "Other / Mark up", "value": "markup"},
            ],
        },
        {
            "question_type": "height",
            "prompt_text": "Wall height on the north elevation — I see a note that says '9'-0\" plate' but the section cut shows 10'. Which is correct for Building A?",
            "sheet_ref": "A3.1",
            "confidence": 0.68,
            "confidence_gate": 0.85,
            "options": [
                {"label": "9'-0\" plate height", "value": "9.0"},
                {"label": "10'-0\" plate height", "value": "10.0"},
                {"label": "Verify on structural", "value": "verify"},
            ],
        },
        {
            "question_type": "shear",
            "prompt_text": "This wall segment on grid B is marked 'S' — is that a shear wall? I need to know whether to apply blocking + special nailing pattern.",
            "sheet_ref": "S2.1",
            "confidence": 0.61,
            "confidence_gate": 0.90,
            "options": [
                {"label": "Yes — shear wall, both sides", "value": "shear_both"},
                {"label": "Yes — shear wall, one side", "value": "shear_one"},
                {"label": "No — standard framing", "value": "no_shear"},
            ],
        },
        {
            "question_type": "roof_system",
            "prompt_text": "Roof system type — I see roof framing lines but can't determine truss vs rafter from this sheet. What's the system for Building A?",
            "sheet_ref": "A5.0",
            "confidence": 0.58,
            "confidence_gate": 0.80,
            "options": [
                {"label": "Engineered trusses", "value": "truss"},
                {"label": "Conventional rafters", "value": "rafter"},
                {"label": "Hybrid (trusses + ridge beam)", "value": "hybrid"},
            ],
        },
    ]

    created = []
    for q in demo_questions:
        question = NexusQuestion(
            id=str(uuid.uuid4()),
            run_id=run_id,
            project_id=project_id,
            **q,
        )
        S.add(question)
        created.append(question.id)

    # Update run question count
    run = S.query(NexusRun).filter(NexusRun.id == run_id).first()
    if run:
        run.question_count = len(created)
        run.status = "questions"
    S.commit()
    return {"created": len(created), "question_ids": created}
