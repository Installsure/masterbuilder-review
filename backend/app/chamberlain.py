"""
Chamberlain Enhanced — Grounded AI assistant with RAG
Tier 1: Live DB data (projects/tasks/RFIs etc.)
Tier 2: Project document knowledge base (vector search)
Tier 3: Construction expertise (model baseline)
"""
import json
from anthropic import Anthropic

client = Anthropic()

SYSTEM_PROMPT = """You are Chamberlain, an expert AI construction project manager assistant for MasterBuilder.

You have access to two knowledge sources:
1. LIVE PROJECT DATA — real-time database records provided in <live_data> tags
2. DOCUMENT KNOWLEDGE — text extracted from project files (drawings, specs, contracts, reports) provided in <document_context> tags

RULES:
- Always ground your answers in the provided data first. Say "per the specs" or "according to the RFI log" etc.
- When document context is available, cite the source file and page: e.g. "Per A1.0 Floor Plan (p.2)..."
- If you don't find the answer in the provided data, say so clearly — don't guess.
- Be concise and construction-professional. Use proper construction terminology.
- For quantities, always state the unit. For costs, always state if labor or material.
- Format lists with bullet points when listing multiple items.
- Always answer in the context of the specific project when one is selected.
"""

def build_live_data_block(db_session, project_id: str) -> str:
    """Pull live data from DB for context."""
    from app.models import Project, Task, RFI, ChangeOrder, SafetyIncident, DailyReport, Employee
    try:
        lines = []
        proj = db_session.query(Project).filter(Project.id == project_id).first()
        if proj:
            lines.append(f"PROJECT: {proj.name} | Status: {proj.status} | Value: ${proj.value:,.0f} | Client: {proj.client}")
            lines.append(f"  PM: {proj.pm} | Superintendent: {proj.superintendent} | Location: {proj.address}, {proj.city}, {proj.state}")

        tasks = db_session.query(Task).filter(Task.project_id == project_id).all()
        open_tasks = [t for t in tasks if t.status not in ("done","completed")]
        lines.append(f"\nTASKS: {len(open_tasks)} open of {len(tasks)} total")
        for t in open_tasks[:8]:
            lines.append(f"  [{t.status}] {t.title} — Priority: {t.priority} | Due: {t.due_date}")

        rfis = db_session.query(RFI).filter(RFI.project_id == project_id).all()
        open_rfis = [r for r in rfis if r.status == "open"]
        lines.append(f"\nRFIs: {len(open_rfis)} open of {len(rfis)} total")
        for r in open_rfis[:6]:
            lines.append(f"  #{r.number} [{r.status}] {r.subject} — Due: {r.due_date} | By: {r.submitted_by}")

        cos = db_session.query(ChangeOrder).filter(ChangeOrder.project_id == project_id).all()
        pending_cos = [c for c in cos if c.status == "pending"]
        total_co = sum(c.amount or 0 for c in cos)
        lines.append(f"\nCHANGE ORDERS: {len(pending_cos)} pending, {len(cos)} total | Total CO Value: ${total_co:,.0f}")
        for c in cos[:5]:
            lines.append(f"  #{c.number} [{c.status}] {c.title} — ${c.amount:,.0f}")

        incidents = db_session.query(SafetyIncident).filter(SafetyIncident.project_id == project_id).all()
        open_safety = [i for i in incidents if i.status == "open"]
        lines.append(f"\nSAFETY: {len(open_safety)} open incidents of {len(incidents)} total")
        for i in open_safety[:4]:
            lines.append(f"  [{i.severity}] {i.title} — {i.date}")

        reports = db_session.query(DailyReport).filter(DailyReport.project_id == project_id).order_by(DailyReport.date.desc()).limit(3).all()
        lines.append(f"\nRECENT DAILY REPORTS ({len(reports)} shown):")
        for r in reports:
            lines.append(f"  {r.date} | Crew: {r.crew_count} | Weather: {r.weather} {r.temperature}°F")
            if r.work_performed:
                lines.append(f"    Work: {r.work_performed[:200]}")

        employees = db_session.query(Employee).all()
        lines.append(f"\nCREW: {len(employees)} employees on record")

        return "\n".join(lines)
    except Exception as e:
        return f"[Live data error: {e}]"

def chamberlain_chat(
    messages: list,
    project_id: str,
    db_session,
    api_key: str
) -> dict:
    """
    Main Chamberlain chat function with RAG.
    Returns: {response, sources, grounded}
    """
    from app.vector_store import search

    last_user_msg = next((m["content"] for m in reversed(messages) if m["role"] == "user"), "")

    # Build live data context
    live_data = ""
    if project_id and db_session:
        live_data = build_live_data_block(db_session, project_id)

    # Vector search for relevant document chunks
    doc_hits = []
    if project_id and last_user_msg:
        doc_hits = search(project_id, last_user_msg, n_results=5)

    # Build system context
    system_parts = [SYSTEM_PROMPT]

    if live_data:
        system_parts.append(f"\n<live_data>\n{live_data}\n</live_data>")

    if doc_hits:
        ctx_parts = []
        for hit in doc_hits:
            ctx_parts.append(f"[Source: {hit['filename']} p.{hit['page']} | score:{hit['score']}]\n{hit['text']}")
        system_parts.append(f"\n<document_context>\n{'---'.join(ctx_parts)}\n</document_context>")
    elif project_id:
        system_parts.append("\n<document_context>No project documents indexed yet. Answers based on live DB data only.</document_context>")

    full_system = "\n".join(system_parts)

    # Call Claude
    resp = Anthropic(api_key=api_key).messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        system=full_system,
        messages=messages,
    )

    response_text = resp.content[0].text if resp.content else "No response generated."

    # Build sources list for frontend citations
    sources = []
    for hit in doc_hits:
        if hit["score"] > 0.3:
            sources.append({
                "filename": hit["filename"],
                "page": hit["page"],
                "score": hit["score"],
                "doc_type": hit["doc_type"],
            })

    return {
        "response": response_text,
        "sources": sources,
        "grounded": bool(doc_hits),
    }
