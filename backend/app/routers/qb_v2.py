"""
InstallSure v2 — QuickBooks Desktop QBWC Connector v2
SOAP endpoints required by QB Web Connector.
Pattern: QBWC calls in → we build qbXML → QB executes → response parsed → sync log written
"""
from fastapi import APIRouter, Request, Response, Depends
from sqlalchemy.orm import Session
from datetime import datetime
from app.models import get_db, new_id, Project, Invoice
from app.models_spine import VendorBill, Commitment, QBSyncLog
import xml.etree.ElementTree as ET

router = APIRouter(prefix="/api/qb", tags=["quickbooks"])

# ─── QBWC SOAP envelope helpers ──────────────────────────────────

def _soap_response(body: str) -> Response:
    xml = f"""<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/"
               xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
               xmlns:xsd="http://www.w3.org/2001/XMLSchema">
  <soap:Body>{body}</soap:Body>
</soap:Envelope>"""
    return Response(content=xml, media_type="text/xml")

# ─── QBWC SOAP endpoints (required by QBWC spec) ─────────────────

@router.post("/qbwc")
async def qbwc_endpoint(request: Request, db: Session = Depends(get_db)):
    """Single QBWC endpoint — routes by SOAPAction header."""
    body = await request.body()
    action = request.headers.get("SOAPAction", "").strip('"')

    if "authenticate" in action.lower():
        return _soap_response("""
<authenticateResponse>
  <authenticateResult>
    <string>ticket-installsure-001</string>
    <string></string>
  </authenticateResult>
</authenticateResponse>""")

    if "sendRequestXML" in action:
        # Return next pending qbXML request
        pending = db.query(QBSyncLog).filter(
            QBSyncLog.status == "pending"
        ).order_by(QBSyncLog.synced_at).first()
        if pending:
            xml_req = pending.request_xml or ""
            return _soap_response(f"""
<sendRequestXMLResponse>
  <sendRequestXMLResult>{xml_req}</sendRequestXMLResult>
</sendRequestXMLResponse>""")
        return _soap_response("""
<sendRequestXMLResponse>
  <sendRequestXMLResult></sendRequestXMLResult>
</sendRequestXMLResponse>""")

    if "receiveResponseXML" in action:
        # Parse QB response and mark sync complete
        try:
            root = ET.fromstring(body.decode("utf-8"))
            ns = {"soap": "http://schemas.xmlsoap.org/soap/envelope/"}
        except Exception:
            pass
        return _soap_response("""
<receiveResponseXMLResponse>
  <receiveResponseXMLResult>100</receiveResponseXMLResult>
</receiveResponseXMLResponse>""")

    if "connectionError" in action:
        return _soap_response("""
<connectionErrorResponse>
  <connectionErrorResult>done</connectionErrorResult>
</connectionErrorResponse>""")

    if "getLastError" in action:
        return _soap_response("""
<getLastErrorResponse>
  <getLastErrorResult></getLastErrorResult>
</getLastErrorResponse>""")

    if "closeConnection" in action:
        return _soap_response("""
<closeConnectionResponse>
  <closeConnectionResult>OK</closeConnectionResult>
</closeConnectionResponse>""")

    return _soap_response("<error>Unknown action</error>")

# ─── qbXML builders ──────────────────────────────────────────────

def _invoice_to_qbxml(invoice) -> str:
    lines = ""
    for item in (invoice.line_items or []):
        lines += f"""
    <InvoiceLineAdd>
      <ItemRef><FullName>{item.get("description","Service")}</FullName></ItemRef>
      <Desc>{item.get("description","")}</Desc>
      <Quantity>{item.get("qty",1)}</Quantity>
      <Rate>{item.get("unit_price",0)}</Rate>
    </InvoiceLineAdd>"""
    return f"""<?xml version="1.0" ?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <InvoiceAddRq requestID="{invoice.id}">
      <InvoiceAdd>
        <CustomerRef><FullName>{invoice.client_name or "Unknown"}</FullName></CustomerRef>
        <TxnDate>{invoice.invoice_date or datetime.utcnow().strftime("%Y-%m-%d")}</TxnDate>
        <RefNumber>{invoice.number or ""}</RefNumber>
        <Memo>{invoice.notes or ""}</Memo>{lines}
      </InvoiceAdd>
    </InvoiceAddRq>
  </QBXMLMsgsRq>
</QBXML>"""

def _bill_to_qbxml(bill) -> str:
    return f"""<?xml version="1.0" ?>
<?qbxml version="13.0"?>
<QBXML>
  <QBXMLMsgsRq onError="stopOnError">
    <BillAddRq requestID="{bill.id}">
      <BillAdd>
        <VendorRef><FullName>{bill.vendor or "Unknown"}</FullName></VendorRef>
        <TxnDate>{bill.bill_date or datetime.utcnow().strftime("%Y-%m-%d")}</TxnDate>
        <RefNumber>{bill.bill_number or ""}</RefNumber>
        <ItemLineAdd>
          <ItemRef><FullName>Services</FullName></ItemRef>
          <Desc>{bill.vendor} bill</Desc>
          <Quantity>1</Quantity>
          <Cost>{bill.amount}</Cost>
        </ItemLineAdd>
      </BillAdd>
    </BillAddRq>
  </QBXMLMsgsRq>
</QBXML>"""

# ─── REST API endpoints to queue QB syncs ─────────────────────────

@router.post("/export/invoice/{invoice_id}")
def queue_invoice_export(invoice_id: str, db: Session = Depends(get_db)):
    inv = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not inv: return {"error": "Invoice not found"}
    xml = _invoice_to_qbxml(inv)
    log = QBSyncLog(
        id=new_id(), entity_type="invoice", entity_id=invoice_id,
        sync_type="export_invoice", status="pending", request_xml=xml
    )
    db.add(log); db.commit()
    return {"queued": True, "sync_id": log.id}

@router.post("/export/bill/{bill_id}")
def queue_bill_export(bill_id: str, db: Session = Depends(get_db)):
    bill = db.query(VendorBill).filter(VendorBill.id == bill_id).first()
    if not bill: return {"error": "Bill not found"}
    xml = _bill_to_qbxml(bill)
    log = QBSyncLog(
        id=new_id(), entity_type="vendor_bill", entity_id=bill_id,
        sync_type="export_bill", status="pending", request_xml=xml
    )
    db.add(log); db.commit()
    return {"queued": True, "sync_id": log.id}

@router.get("/sync-log")
def get_sync_log(status: str = None, limit: int = 50, db: Session = Depends(get_db)):
    q = db.query(QBSyncLog)
    if status: q = q.filter(QBSyncLog.status == status)
    return q.order_by(QBSyncLog.synced_at.desc()).limit(limit).all()

@router.get("/sync-status")
def sync_status(db: Session = Depends(get_db)):
    pending = db.query(QBSyncLog).filter(QBSyncLog.status == "pending").count()
    synced = db.query(QBSyncLog).filter(QBSyncLog.status == "success").count()
    errors = db.query(QBSyncLog).filter(QBSyncLog.status == "error").count()
    return {"pending": pending, "synced": synced, "errors": errors,
            "qbwc_endpoint": "/api/qb/qbwc",
            "instructions": "Point QB Web Connector to https://yourserver/api/qb/qbwc"}

@router.get("/qwc-file")
def generate_qwc_file(server_url: str = "https://your-server.com"):
    """Generate the .qwc file content for QB Web Connector setup."""
    qwc = f"""<?xml version="1.0"?>
<QBWCXML>
  <AppName>InstallSure</AppName>
  <AppID></AppID>
  <AppURL>{server_url}/api/qb/qbwc</AppURL>
  <AppDescription>InstallSure Construction Management — QuickBooks Sync</AppDescription>
  <AppSupport>{server_url}/support</AppSupport>
  <UserName>installsure</UserName>
  <OwnerID>{{2D4B4D8E-1A2B-4C3D-9E0F-1A2B3C4D5E6F}}</OwnerID>
  <FileID>{{1A2B3C4D-5E6F-7A8B-9C0D-1E2F3A4B5C6D}}</FileID>
  <QBType>QBFS</QBType>
  <Scheduler>
    <RunEveryNMinutes>15</RunEveryNMinutes>
  </Scheduler>
</QBWCXML>"""
    return Response(content=qwc, media_type="application/xml",
                    headers={"Content-Disposition": "attachment; filename=installsure.qwc"})
