"""
Document Ingest Engine
Handles: PDF, DOCX, XLSX, TXT, images (OCR stub), IFC (stub)
Extracts clean text, returns pages for indexing
"""
import io, re
from pathlib import Path

def extract_pdf(file_bytes: bytes) -> list[dict]:
    """Extract pages from PDF. Returns [{page, text}]."""
    try:
        import pdfplumber
        pages = []
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for i, page in enumerate(pdf.pages):
                text = page.extract_text() or ""
                # also grab any table data
                tables = page.extract_tables() or []
                for tbl in tables:
                    for row in tbl:
                        if row:
                            text += "\n" + " | ".join(str(c) for c in row if c)
                if text.strip():
                    pages.append({"page": i + 1, "text": text.strip()})
        return pages or [{"page": 1, "text": ""}]
    except Exception as e:
        return [{"page": 1, "text": f"[PDF extract failed: {e}]"}]

def extract_docx(file_bytes: bytes) -> list[dict]:
    """Extract paragraphs from Word doc as a single page."""
    try:
        from docx import Document
        doc = Document(io.BytesIO(file_bytes))
        paras = [p.text for p in doc.paragraphs if p.text.strip()]
        # also grab tables
        for tbl in doc.tables:
            for row in tbl.rows:
                row_text = " | ".join(c.text for c in row.cells if c.text.strip())
                if row_text:
                    paras.append(row_text)
        return [{"page": 1, "text": "\n".join(paras)}]
    except Exception as e:
        return [{"page": 1, "text": f"[DOCX extract failed: {e}]"}]

def extract_xlsx(file_bytes: bytes) -> list[dict]:
    """Extract sheets from Excel. Each sheet = one page."""
    try:
        import openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(file_bytes), read_only=True, data_only=True)
        pages = []
        for i, ws in enumerate(wb.worksheets):
            rows = []
            for row in ws.iter_rows(values_only=True):
                cells = [str(c) for c in row if c is not None and str(c).strip()]
                if cells:
                    rows.append(" | ".join(cells))
            if rows:
                pages.append({"page": i + 1, "text": f"Sheet: {ws.title}\n" + "\n".join(rows)})
        return pages or [{"page": 1, "text": ""}]
    except Exception as e:
        return [{"page": 1, "text": f"[XLSX extract failed: {e}]"}]

def extract_txt(file_bytes: bytes) -> list[dict]:
    """Plain text files."""
    try:
        text = file_bytes.decode("utf-8", errors="replace")
        return [{"page": 1, "text": text}]
    except Exception as e:
        return [{"page": 1, "text": f"[TXT extract failed: {e}]"}]

def extract_csv(file_bytes: bytes) -> list[dict]:
    """CSV as single text page."""
    try:
        import csv
        rows = []
        reader = csv.reader(io.StringIO(file_bytes.decode("utf-8", errors="replace")))
        for row in reader:
            if any(c.strip() for c in row):
                rows.append(" | ".join(row))
        return [{"page": 1, "text": "\n".join(rows)}]
    except Exception as e:
        return [{"page": 1, "text": f"[CSV extract failed: {e}]"}]

def extract_image(file_bytes: bytes) -> list[dict]:
    """Image files — OCR stub (returns placeholder until pytesseract is configured)."""
    return [{"page": 1, "text": "[Image file — visual content, no OCR text available]"}]

EXTRACTORS = {
    ".pdf":  extract_pdf,
    ".docx": extract_docx,
    ".doc":  extract_docx,
    ".xlsx": extract_xlsx,
    ".xls":  extract_xlsx,
    ".txt":  extract_txt,
    ".csv":  extract_csv,
    ".png":  extract_image,
    ".jpg":  extract_image,
    ".jpeg": extract_image,
    ".webp": extract_image,
    ".ifc":  extract_txt,   # IFC is ASCII text — will get field-level extraction in Phase 2
}

def extract(filename: str, file_bytes: bytes) -> list[dict]:
    """Dispatch to correct extractor by file extension."""
    ext = Path(filename).suffix.lower()
    fn = EXTRACTORS.get(ext, extract_txt)
    pages = fn(file_bytes)
    # Annotate with source filename
    for p in pages:
        p["filename"] = filename
    return pages

def detect_doc_type(filename: str, text_sample: str = "") -> str:
    """Classify document type from filename and content hints."""
    name = filename.lower()
    if any(k in name for k in ["spec","specification","division","section"]):
        return "specification"
    if any(k in name for k in ["schedule","sched","gantt"]):
        return "schedule"
    if any(k in name for k in ["estimate","bid","quote","takeoff"]):
        return "estimate"
    if any(k in name for k in ["contract","agreement","scope"]):
        return "contract"
    if any(k in name for k in ["rfi","request for info"]):
        return "rfi"
    if any(k in name for k in ["plan","floor","elevation","section","detail","roof","site","civil","architectural","structural","mechanical","electrical","plumbing"]):
        return "drawing"
    if any(k in name for k in ["report","daily","weekly","log"]):
        return "report"
    if name.endswith((".xlsx",".xls",".csv")):
        return "spreadsheet"
    if name.endswith(".ifc"):
        return "bim_model"
    return "document"
