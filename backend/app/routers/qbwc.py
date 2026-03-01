"""
QuickBooks Desktop QBWC SOAP Service
Pattern: QBWC (on user's Windows machine) polls THIS service via SOAP.
We speak qbXML back. Export-only MVP (invoices, bills, POs, vendors, customers/jobs).
"""
from fastapi import APIRouter, Request, Response, Depends
from sqlalchemy.orm import Session
from app.models import get_db, new_id, Project, Invoice
from app.models_spine import VendorBill, Commitment, QBSyncLog
from datetime import datetime
import xml.etree.ElementTree as ET

router = APIRouter(prefix="/api/qb", tags=["quickbooks"])

# ─────────────────────────────────────────────────────────
# QBWC SOAP ENDPOINT
# QBWC calls: authenticate, sendRequestXML, receiveResponseXML,
#             getLastError, closeConnection
# ─────────────────────────────────────────────────────────

QBWC_APP_ID = "InstallSure"
QBWC_APP_NAME = "InstallSure Construction Management"
QBWC_VERSION = "2.0"

# In-memory queue for pending QB requests (per session)
_qb_sessions: dict = {}   # ticket -> {company_id, queue: [xml_str], cursor: 0}


def _soap_envelope(body: str) -> str:
    return f"""<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
               xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <soap:Body>{body}</soap:Body>
</soap:Envelope>"""


def _build_invoice_qbxml(invoice, project_name: str) -> str:
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<?qbxml version="16.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <InvoiceAddRq requestID="{invoice.id}">
      <InvoiceAdd>
        <CustomerRef><FullName>{project_name}</FullName></CustomerRef>
        <TxnDate>{invoice.invoice_date or datetime.utcnow().strftime("%Y-%m-%d")}</TxnDate>
        <RefNumber>{invoice.number}</RefNumber>
        <Memo>{(invoice.notes or "")[:100]}</Memo>
        {"".join(f"<InvoiceLineAdd><Desc>{(li.get('description','')[:100])}</Desc><Amount>{li.get('amount',0)}</Amount></InvoiceLineAdd>" for li in (invoice.line_items or []))}
      </InvoiceAdd>
    </InvoiceAddRq>
  </QBXMLMsgsRq>
</QBXML>"""


def _build_bill_qbxml(bill: VendorBill) -> str:
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<?qbxml version="16.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <BillAddRq requestID="{bill.id}">
      <BillAdd>
        <VendorRef><FullName>{(bill.vendor or "")[:41]}</FullName></VendorRef>
        <TxnDate>{bill.bill_date or datetime.utcnow().strftime("%Y-%m-%d")}</TxnDate>
        <RefNumber>{bill.bill_number or ""}</RefNumber>
        <Memo>InstallSure Bill {bill.id[:8]}</Memo>
        <ExpenseLineAdd>
          <Amount>{bill.amount}</Amount>
          <Memo>{bill.vendor or ""}</Memo>
        </ExpenseLineAdd>
      </BillAdd>
    </BillAddRq>
  </QBXMLMsgsRq>
</QBXML>"""


@router.post("/qbwc")
async def qbwc_soap(request: Request, db: Session = Depends(get_db)):
    """SOAP endpoint — QBWC polls this on the schedule set in .qwc file."""
    body = await request.body()
    body_str = body.decode("utf-8", errors="replace")

    # Detect which SOAP method was called
    if "authenticate" in body_str:
        ticket = new_id()
        # Extract credentials from SOAP
        _qb_sessions[ticket] = {"cursor": 0, "queue": [], "company_id": "default"}
        soap_resp = f"""<authenticateResponse>
      <authenticateResult><string>{ticket}</string><string></string></authenticateResult>
    </authenticateResponse>"""
        return Response(content=_soap_envelope(soap_resp), media_type="text/xml")

    elif "sendRequestXML" in body_str:
        # Parse ticket from SOAP
        try:
            root = ET.fromstring(body_str)
            ns = {"s": "http://schemas.xmlsoap.org/soap/envelope/"}
            ticket_el = root.find(".//{*}ticket")
            ticket = ticket_el.text if ticket_el is not None else ""
        except Exception:
            ticket = ""

        session = _qb_sessions.get(ticket, {"cursor": 0, "queue": []})

        # Build queue on first call
        if not session.get("queue"):
            queue = []
            # Pending invoices
            pending_invs = db.query(Invoice).filter(
                Invoice.status.in_(["sent", "draft"])
            ).limit(10).all()
            for inv in pending_invs:
                proj = db.query(Project).filter(Project.id == inv.project_id).first()
                pname = proj.name if proj else inv.project_id
                queue.append(("invoice", inv.id, _build_invoice_qbxml(inv, pname)))
            # Pending bills
            pending_bills = db.query(VendorBill).filter(
                VendorBill.qb_sync_status == "pending"
            ).limit(10).all()
            for bill in pending_bills:
                queue.append(("bill", bill.id, _build_bill_qbxml(bill)))

            session["queue"] = queue
            _qb_sessions[ticket] = session

        cursor = session.get("cursor", 0)
        if cursor < len(session["queue"]):
            _, _, xml_str = session["queue"][cursor]
            pct = int((cursor / max(len(session["queue"]), 1)) * 100)
            soap_resp = f"""<sendRequestXMLResponse>
        <sendRequestXMLResult>{xml_str}</sendRequestXMLResult>
      </sendRequestXMLResponse>"""
            return Response(content=_soap_envelope(soap_resp), media_type="text/xml")
        else:
            # All done
            soap_resp = """<sendRequestXMLResponse>
        <sendRequestXMLResult></sendRequestXMLResult>
      </sendRequestXMLResponse>"""
            return Response(content=_soap_envelope(soap_resp), media_type="text/xml")

    elif "receiveResponseXML" in body_str:
        # Parse ticket and response from QBWC
        try:
            root = ET.fromstring(body_str)
            ticket_el = root.find(".//{*}ticket")
            ticket = ticket_el.text if ticket_el is not None else ""
            response_el = root.find(".//{*}response")
            resp_xml = response_el.text if response_el is not None else ""
        except Exception:
            ticket = ""; resp_xml = ""

        session = _qb_sessions.get(ticket, {"cursor": 0, "queue": []})
        cursor = session.get("cursor", 0)
        queue = session.get("queue", [])

        if cursor < len(queue):
            entity_type, entity_id, _ = queue[cursor]
            # Parse QB txn ID from response
            qb_txn_id = ""
            try:
                resp_root = ET.fromstring(resp_xml)
                txn_el = resp_root.find(".//{*}TxnID")
                if txn_el is not None:
                    qb_txn_id = txn_el.text or ""
            except Exception:
                pass

            # Log sync result
            db.add(QBSyncLog(
                id=new_id(), sync_type=f"export_{entity_type}",
                entity_type=entity_type, entity_id=entity_id,
                qb_txn_id=qb_txn_id, status="success",
                response_xml=resp_xml[:2000]
            ))
            # Mark entity as synced
            if entity_type == "invoice":
                inv = db.query(Invoice).filter(Invoice.id == entity_id).first()
                if inv: inv.status = "sent"
            elif entity_type == "bill":
                bill = db.query(VendorBill).filter(VendorBill.id == entity_id).first()
                if bill:
                    bill.qb_sync_status = "synced"
                    bill.qb_txn_id = qb_txn_id
            db.commit()
            session["cursor"] = cursor + 1
            _qb_sessions[ticket] = session

        remaining = max(0, len(queue) - session.get("cursor", 0))
        pct = 100 if remaining == 0 else int((session.get("cursor", 0) / max(len(queue), 1)) * 100)
        soap_resp = f"""<receiveResponseXMLResponse>
      <receiveResponseXMLResult>{pct}</receiveResponseXMLResult>
    </receiveResponseXMLResponse>"""
        return Response(content=_soap_envelope(soap_resp), media_type="text/xml")

    elif "getLastError" in body_str:
        soap_resp = """<getLastErrorResponse>
      <getLastErrorResult></getLastErrorResult>
    </getLastErrorResponse>"""
        return Response(content=_soap_envelope(soap_resp), media_type="text/xml")

    elif "closeConnection" in body_str:
        try:
            root = ET.fromstring(body_str)
            ticket_el = root.find(".//{*}ticket")
            if ticket_el is not None and ticket_el.text in _qb_sessions:
                del _qb_sessions[ticket_el.text]
        except Exception:
            pass
        soap_resp = """<closeConnectionResponse>
      <closeConnectionResult>OK</closeConnectionResult>
    </closeConnectionResponse>"""
        return Response(content=_soap_envelope(soap_resp), media_type="text/xml")

    return Response(content=_soap_envelope("<error>Unknown SOAP method</error>"), media_type="text/xml")


# ─────────────────────────────────────────────────────────
# QB STATUS + SYNC LOG ENDPOINTS (for UI)
# ─────────────────────────────────────────────────────────

@router.get("/status")
def qb_status(db: Session = Depends(get_db)):
    """Show pending items and recent sync log for the QB dashboard."""
    pending_inv = db.query(Invoice).filter(Invoice.status == "draft").count()
    pending_bills = db.query(VendorBill).filter(VendorBill.qb_sync_status == "pending").count()
    recent_logs = db.query(QBSyncLog).order_by(QBSyncLog.synced_at.desc()).limit(20).all()
    return {
        "pending_invoices": pending_inv,
        "pending_bills": pending_bills,
        "active_sessions": len(_qb_sessions),
        "recent_syncs": [
            {"id": l.id, "sync_type": l.sync_type, "entity_type": l.entity_type,
             "entity_id": l.entity_id, "status": l.status,
             "qb_txn_id": l.qb_txn_id, "synced_at": str(l.synced_at)}
            for l in recent_logs
        ]
    }

@router.get("/sync-logs")
def get_sync_logs(entity_type: str = None, status: str = None,
                  db: Session = Depends(get_db)):
    q = db.query(QBSyncLog)
    if entity_type: q = q.filter(QBSyncLog.entity_type == entity_type)
    if status: q = q.filter(QBSyncLog.status == status)
    return q.order_by(QBSyncLog.synced_at.desc()).limit(100).all()


@router.post("/manual-sync")
def manual_sync_trigger(entity_type: str, entity_id: str, db: Session = Depends(get_db)):
    """Manually mark entity for QB sync (resets sync status)."""
    if entity_type == "bill":
        bill = db.query(VendorBill).filter(VendorBill.id == entity_id).first()
        if bill:
            bill.qb_sync_status = "pending"
            db.commit()
            return {"queued": True, "entity": entity_id}
    return {"queued": False, "error": "Entity not found"}


@router.get("/qwc-file")
def download_qwc_file(app_url: str = "http://localhost:8000"):
    """Generate the .qwc file contents for QBWC installer."""
    qwc = f"""<?xml version="1.0"?>
<QBWCXML>
  <AppName>{QBWC_APP_NAME}</AppName>
  <AppID>{QBWC_APP_ID}</AppID>
  <AppURL>{app_url}/api/qb/qbwc</AppURL>
  <AppDescription>InstallSure construction management QuickBooks sync</AppDescription>
  <AppSupport>https://installsure.com/support</AppSupport>
  <UserName>installsure</UserName>
  <OwnerID>{{8B1E5170-F9A3-4B3B-9A12-1234567890AB}}</OwnerID>
  <FileID>{{9A2E6270-1AB4-5C4C-AB23-2345678901BC}}</FileID>
  <QBType>QBFS</QBType>
  <Scheduler>
    <RunEveryNMinutes>15</RunEveryNMinutes>
  </Scheduler>
</QBWCXML>"""
    return Response(content=qwc, media_type="application/xml",
                    headers={"Content-Disposition": "attachment; filename=installsure.qwc"})
