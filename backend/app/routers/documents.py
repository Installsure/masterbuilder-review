"""
Document Control (CDE) Router — v2
Covers: DocumentVersions, sheet sets, revision sets, transmittals
"""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from pathlib import Path
from datetime import datetime
import hashlib, os
from app.models import get_db, new_id
from app.models_spine import DocumentVersion, EventLog
import json

router = APIRouter(prefix="/api/v2/docs", tags=["document_control"])

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./uploads"))


def _log(db, project_id, actor, action, entity_type, entity_id, payload):
    raw = json.dumps(payload, default=str)
    h = hashlib.sha256(raw.encode()).hexdigest()
    db.add(EventLog(project_id=project_id, actor=actor, action=action,
                    entity_type=entity_type, entity_id=entity_id,
                    diff_hash=h, payload=payload))


@router.get("/{project_id}")
def list_documents(project_id: str, discipline: str = None,
                   current_only: bool = True, db: Session = Depends(get_db)):
    q = db.query(DocumentVersion).filter(DocumentVersion.project_id == project_id)
    if discipline: q = q.filter(DocumentVersion.discipline == discipline)
    if current_only: q = q.filter(DocumentVersion.is_current == True)
    return q.order_by(DocumentVersion.created_at.desc()).all()


@router.get("/{project_id}/{document_id}/versions")
def list_versions(project_id: str, document_id: str, db: Session = Depends(get_db)):
    return db.query(DocumentVersion).filter(
        DocumentVersion.project_id == project_id,
        DocumentVersion.document_id == document_id
    ).order_by(DocumentVersion.created_at.desc()).all()


@router.post("/{project_id}/upload")
async def upload_document(project_id: str, discipline: str = "architectural",
                          sheet_set: str = "", uploaded_by: str = "system",
                          file: UploadFile = File(...),
                          db: Session = Depends(get_db)):
    content = await file.read()
    sha = hashlib.sha256(content).hexdigest()
    filename = file.filename or "document"

    # Check if this is a new version of an existing document (same filename)
    existing = db.query(DocumentVersion).filter(
        DocumentVersion.project_id == project_id,
        DocumentVersion.filename == filename,
        DocumentVersion.is_current == True
    ).first()

    document_id = existing.document_id if existing else new_id()
    version_label = str(int(existing.version_label or "1") + 1) if existing else "1"

    # Supersede old version
    if existing:
        existing.is_current = False
        db.commit()

    # Store file
    dest = UPLOAD_DIR / "docs" / project_id
    dest.mkdir(parents=True, exist_ok=True)
    fname = f"{sha[:12]}_{filename}"
    (dest / fname).write_bytes(content)
    size_mb = round(len(content) / 1_000_000, 3)

    dv = DocumentVersion(
        id=new_id(), project_id=project_id, document_id=document_id,
        filename=filename, version_label=version_label,
        discipline=discipline, sheet_set=sheet_set,
        file_path=f"docs/{project_id}/{fname}", file_size_mb=size_mb,
        sha256=sha, uploaded_by=uploaded_by, is_current=True,
        supersedes_id=existing.id if existing else None
    )
    db.add(dv); db.commit(); db.refresh(dv)
    _log(db, project_id, uploaded_by, "DocumentUploaded", "document",
         dv.id, {"filename": filename, "version": version_label, "sha256": sha})
    db.commit()
    return dv


@router.delete("/{doc_version_id}")
def delete_document_version(doc_version_id: str, db: Session = Depends(get_db)):
    dv = db.query(DocumentVersion).filter(DocumentVersion.id == doc_version_id).first()
    if not dv: raise HTTPException(404)
    # Restore previous version as current if this was current
    if dv.is_current and dv.supersedes_id:
        prev = db.query(DocumentVersion).filter(
            DocumentVersion.id == dv.supersedes_id
        ).first()
        if prev:
            prev.is_current = True
    db.delete(dv); db.commit()
    return {"ok": True}
