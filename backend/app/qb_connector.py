"""
InstallSure — QuickBooks Desktop Connector
Implements the QBWC SOAP service for QB Desktop sync.

How it works (QB Desktop production pattern):
1. Your app runs THIS web service (SOAP)
2. QB Web Connector (QBWC) runs on the QB Desktop Windows machine
3. QBWC polls this service and sends/receives qbXML
4. No inbound firewall ports required on QB machine

SOAP endpoints required by QBWC:
  - authenticate
  - sendRequestXML
  - receiveResponseXML
  - connectionError
  - getLastError
  - closeConnection

Deploy: This mounts on the main FastAPI app at /qbwc
"""
import hashlib
import json
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Request, Response, Depends, HTTPException
from sqlalchemy.orm import Session
from app.models import get_db, new_id

router = APIRouter(prefix="/qbwc", tags=["QuickBooks Desktop"])

# ── XML Templates ─────────────────────────────────────────────────────────────

SOAP_HEADER = """<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
               xmlns:xsd="http://www.w3.org/2001/XMLSchema"
               xmlns:tns="http://developer.intuit.com/">
  <soap:Body>"""

SOAP_FOOTER = """  </soap:Body>
</soap:Envelope>"""

def soap_response(action: str, content: str) -> str:
    return f"""{SOAP_HEADER}
    <tns:{action}Response>
      {content}
    </tns:{action}Response>
{SOAP_FOOTER}"""

# ── In-memory session state (replace with Redis/DB for multi-instance) ────────
_qb_sessions: dict = {}  # ticket -> {company, user, queue, pos}

def _get_pending_requests(company_id: str, db: Session) -> list:
    """
    Build the queue of qbXML requests to send to QB Desktop.
    Currently implements export-only (safest MVP per spec).
    """
    from app.models_v2 import QBSyncLog
    pending = db.query(QBSyncLog).filter(
        QBSyncLog.company_id == company_id,
        QBSyncLog.status == "pending"
    ).limit(10).all()
    requests = []
    for item in pending:
        xml = _build_qbxml_request(item)
        if xml:
            requests.append({"log_id": item.id, "xml": xml, "entity_type": item.entity_type})
    return requests

def _build_qbxml_request(sync_item) -> Optional[str]:
    """Build a qbXML request for a sync item."""
    et = sync_item.entity_type
    if et == "customer":
        return f"""<?qbxml version="16.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <CustomerQueryRq requestID="1">
      <ListID>{sync_item.qb_list_id or ''}</ListID>
    </CustomerQueryRq>
  </QBXMLMsgsRq>
</QBXML>"""
    elif et == "invoice_export":
        # A real export would pull the invoice from DB and format qbXML
        return f"""<?qbxml version="16.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <InvoiceAddRq requestID="1">
      <InvoiceAdd>
        <TxnDate>{datetime.now().strftime('%Y-%m-%d')}</TxnDate>
        <RefNumber>{sync_item.entity_id}</RefNumber>
      </InvoiceAdd>
    </InvoiceAddRq>
  </QBXMLMsgsRq>
</QBXML>"""
    return None

# ── WSDL ─────────────────────────────────────────────────────────────────────
WSDL = """<?xml version="1.0" encoding="utf-8"?>
<wsdl:definitions name="QBWebConnectorSvc"
  targetNamespace="http://developer.intuit.com/"
  xmlns:wsdl="http://schemas.xmlsoap.org/wsdl/"
  xmlns:soap="http://schemas.xmlsoap.org/wsdl/soap/"
  xmlns:tns="http://developer.intuit.com/">
  <wsdl:portType name="QBWebConnectorSvcSoap">
    <wsdl:operation name="authenticate"/>
    <wsdl:operation name="sendRequestXML"/>
    <wsdl:operation name="receiveResponseXML"/>
    <wsdl:operation name="connectionError"/>
    <wsdl:operation name="getLastError"/>
    <wsdl:operation name="closeConnection"/>
  </wsdl:portType>
</wsdl:definitions>"""

@router.get("/service.wsdl")
async def get_wsdl():
    return Response(content=WSDL, media_type="text/xml")

# ── SOAP Endpoint ─────────────────────────────────────────────────────────────
@router.post("/service.asmx")
async def qbwc_soap(request: Request, db: Session = Depends(get_db)):
    """Main SOAP endpoint that QBWC calls."""
    body = await request.body()
    body_str = body.decode("utf-8", errors="replace")

    # Parse SOAPAction from headers
    soap_action = request.headers.get("SOAPAction", "").strip('"')

    if "authenticate" in soap_action or "authenticate" in body_str:
        return await _handle_authenticate(body_str, db)
    elif "sendRequestXML" in soap_action or "sendRequestXML" in body_str:
        return await _handle_send_request(body_str, db)
    elif "receiveResponseXML" in soap_action or "receiveResponseXML" in body_str:
        return await _handle_receive_response(body_str, db)
    elif "closeConnection" in soap_action or "closeConnection" in body_str:
        return await _handle_close(body_str)
    elif "connectionError" in soap_action or "connectionError" in body_str:
        return await _handle_error(body_str)
    elif "getLastError" in soap_action or "getLastError" in body_str:
        return Response(content=soap_response("getLastError", "<message>No error</message>"), media_type="text/xml")

    return Response(content=soap_response("unknown", "<error>Unknown action</error>"), media_type="text/xml")


async def _handle_authenticate(body: str, db: Session) -> Response:
    """QBWC authenticate call — validate credentials and return session ticket."""
    import re
    user_match = re.search(r"<strUserName>(.*?)</strUserName>", body)
    pass_match = re.search(r"<strPassword>(.*?)</strPassword>", body)
    username = user_match.group(1) if user_match else ""
    password = pass_match.group(1) if pass_match else ""

    # Simple credential check — in production, store hashed credentials per company
    expected_user = "installsure"
    expected_pass = "qbwc2024!"  # Change in production; load from env

    if username == expected_user and password == expected_pass:
        ticket = new_id()
        company_id = "default"
        _qb_sessions[ticket] = {
            "company": company_id, "user": username,
            "queue": _get_pending_requests(company_id, db), "pos": 0
        }
        content = f"<authenticateResult><string>{ticket}</string><string></string></authenticateResult>"
    else:
        content = '<authenticateResult><string></string><string>nvu</string></authenticateResult>'

    return Response(content=soap_response("authenticate", content), media_type="text/xml")


async def _handle_send_request(body: str, db: Session) -> Response:
    """Return the next qbXML request from the queue."""
    import re
    t_match = re.search(r"<ticket>(.*?)</ticket>", body)
    ticket = t_match.group(1) if t_match else ""
    session = _qb_sessions.get(ticket, {})
    queue = session.get("queue", [])
    pos = session.get("pos", 0)

    if pos < len(queue):
        xml = queue[pos]["xml"]
        session["pos"] = pos  # advance after receive
        return Response(content=soap_response("sendRequestXML", f"<sendRequestXMLResult>{xml}</sendRequestXMLResult>"), media_type="text/xml")
    else:
        # No more requests — return empty to signal done
        return Response(content=soap_response("sendRequestXML", "<sendRequestXMLResult></sendRequestXMLResult>"), media_type="text/xml")


async def _handle_receive_response(body: str, db: Session) -> Response:
    """Process the QB response and update sync log."""
    import re
    from app.models_v2 import QBSyncLog

    t_match = re.search(r"<ticket>(.*?)</ticket>", body)
    ticket = t_match.group(1) if t_match else ""
    session = _qb_sessions.get(ticket, {})
    queue = session.get("queue", [])
    pos = session.get("pos", 0)

    # Mark this item synced
    if pos < len(queue):
        log_id = queue[pos].get("log_id")
        if log_id:
            log = db.query(QBSyncLog).filter(QBSyncLog.id == log_id).first()
            if log:
                log.status = "synced"
                log.synced_at = datetime.utcnow()
                db.commit()
        session["pos"] = pos + 1

    # Return percent complete
    total = len(queue)
    done = session.get("pos", 1)
    pct = int((done / max(total, 1)) * 100)
    return Response(content=soap_response("receiveResponseXML", f"<receiveResponseXMLResult>{pct}</receiveResponseXMLResult>"), media_type="text/xml")


async def _handle_close(body: str) -> Response:
    """QBWC is closing the connection."""
    import re
    t_match = re.search(r"<ticket>(.*?)</ticket>", body)
    ticket = t_match.group(1) if t_match else ""
    _qb_sessions.pop(ticket, None)
    return Response(content=soap_response("closeConnection", "<closeConnectionResult>OK</closeConnectionResult>"), media_type="text/xml")


async def _handle_error(body: str) -> Response:
    return Response(content=soap_response("connectionError", "<connectionErrorResult>done</connectionErrorResult>"), media_type="text/xml")


# ── REST helpers (used by admin UI) ──────────────────────────────────────────
from pydantic import BaseModel

class QBSyncRequest(BaseModel):
    company_id: str = "default"
    entity_type: str    # customer | vendor | invoice_export | bill | item
    entity_id: str

@router.post("/api/sync/queue")
def queue_sync(data: QBSyncRequest, db: Session = Depends(get_db)):
    """Queue an entity for export to QB Desktop."""
    from app.models_v2 import QBSyncLog
    item = QBSyncLog(
        id=new_id(), company_id=data.company_id,
        direction="export", entity_type=data.entity_type,
        entity_id=data.entity_id, status="pending"
    )
    db.add(item); db.commit(); db.refresh(item)
    return {"queued": True, "log_id": item.id}

@router.get("/api/sync/log")
def get_sync_log(company_id: str = "default", db: Session = Depends(get_db)):
    """Get QB sync history."""
    from app.models_v2 import QBSyncLog
    logs = db.query(QBSyncLog).filter(
        QBSyncLog.company_id == company_id
    ).order_by(QBSyncLog.created_at.desc()).limit(100).all()
    return logs

@router.get("/api/sync/status")
def sync_status(db: Session = Depends(get_db)):
    """Get current sync queue status."""
    from app.models_v2 import QBSyncLog
    pending = db.query(QBSyncLog).filter(QBSyncLog.status == "pending").count()
    synced = db.query(QBSyncLog).filter(QBSyncLog.status == "synced").count()
    errors = db.query(QBSyncLog).filter(QBSyncLog.status == "error").count()
    return {"pending": pending, "synced": synced, "errors": errors, "sessions_active": len(_qb_sessions)}

@router.get("/api/sync/qwc-file")
def download_qwc_file(company_name: str = "InstallSure Inc", host: str = "localhost:8000"):
    """Generate the .qwc file for QBWC installation."""
    qwc = f"""<?xml version="1.0"?>
<QBWCXML>
  <AppName>InstallSure MasterBuilder</AppName>
  <AppID></AppID>
  <AppURL>http://{host}/qbwc/service.asmx</AppURL>
  <AppDescription>InstallSure construction management - QuickBooks sync</AppDescription>
  <AppSupport>http://{host}/support</AppSupport>
  <UserName>installsure</UserName>
  <OwnerID>{{{new_id()}}}</OwnerID>
  <FileID>{{{new_id()}}}</FileID>
  <QBType>QBFS</QBType>
  <Scheduler>
    <RunEveryNMinutes>60</RunEveryNMinutes>
  </Scheduler>
</QBWCXML>"""
    return Response(content=qwc, media_type="text/xml",
                    headers={"Content-Disposition": "attachment; filename=installsure.qwc"})
