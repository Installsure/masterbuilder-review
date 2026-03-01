"""One-time script: insert Esticore routes into main.py before __main__ block"""
import os

path = os.path.join(os.path.dirname(__file__), "main.py")
content = open(path).read()

# Skip if already patched
if "/api/esticore/costs" in content:
    print("Already patched")
    exit()

ROUTES = '''

# ============================================================
# ESTICORE - Cost Database & AI Estimating
# ============================================================
import sqlalchemy as _sa
from app.esticore import EsticoreCostItem as _ECI

@app.get("/api/esticore/costs")
def get_cost_items(category: str = None, db: Session = Depends(get_db)):
    q = db.query(_ECI)
    if category:
        q = q.filter(_ECI.category == category)
    return q.order_by(_ECI.category, _ECI.description).all()

@app.get("/api/esticore/categories")
def get_categories(db: Session = Depends(get_db)):
    rows = db.execute(_sa.text("SELECT DISTINCT category FROM esticore_cost_items ORDER BY category")).fetchall()
    return [r[0] for r in rows]

class EsticoreEstimateIn(BaseModel):
    project_id: str
    name: str
    description: str = ""
    area_sf: float = 0
    overhead_pct: float = 10
    profit_pct: float = 10
    line_items: list = []
    notes: str = ""

@app.post("/api/esticore/quick-estimate")
async def quick_estimate(data: EsticoreEstimateIn, db: Session = Depends(get_db)):
    costs = db.query(_ECI).limit(40).all()
    cost_summary = "\\n".join([
        f"{c.category}/{c.description}: labor=${c.labor_unit}/{c.unit} mat=${c.material_unit}/{c.unit}"
        for c in costs
    ])
    prompt = f"""You are a construction estimator for Indiana/Kentucky.
Project: {data.name}
Description: {data.description}
Area: {data.area_sf} SF

Sample cost database:
{cost_summary}

Return ONLY a JSON array of line items, no commentary:
[{{"description":"item","qty":0,"unit":"SF","labor":0,"material":0}}]"""
    try:
        import json as _json
        resp = anthropic_client.messages.create(
            model="claude-haiku-4-5-20251001", max_tokens=1500,
            messages=[{"role": "user", "content": prompt}]
        )
        text = resp.content[0].text.strip()
        if text.startswith("```"):
            text = text.split("\\n", 1)[1].rsplit("```", 1)[0]
        items = _json.loads(text)
        labor = sum(float(i.get("labor", 0)) for i in items)
        mat = sum(float(i.get("material", 0)) for i in items)
        sub = labor + mat
        total = sub * (1 + data.overhead_pct / 100) * (1 + data.profit_pct / 100)
        return {"line_items": items, "labor_total": round(labor, 2),
                "material_total": round(mat, 2), "subtotal": round(sub, 2), "total": round(total, 2)}
    except Exception as e:
        raise HTTPException(500, f"Esticore AI error: {str(e)}")

@app.post("/api/esticore/estimate")
def save_esticore_estimate(data: EsticoreEstimateIn, db: Session = Depends(get_db)):
    from app.models import Estimate
    import uuid
    labor = sum(float(i.get("labor", 0)) for i in data.line_items)
    mat = sum(float(i.get("material", 0)) for i in data.line_items)
    sub = labor + mat
    total = sub * (1 + data.overhead_pct / 100) * (1 + data.profit_pct / 100)
    e = Estimate(
        id=str(uuid.uuid4()), project_id=data.project_id, name=data.name,
        status="draft", total=round(total, 2), labor_total=round(labor, 2),
        material_total=round(mat, 2), overhead_pct=data.overhead_pct,
        profit_pct=data.profit_pct, line_items=data.line_items, notes=data.notes
    )
    db.add(e); db.commit(); db.refresh(e)
    return e

'''

MAIN_BLOCK = '\nif __name__ == "__main__":\n    import uvicorn\n    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)\n'

new_content = content.replace(MAIN_BLOCK, ROUTES + MAIN_BLOCK)
open(path, 'w').write(new_content)
print("Esticore routes inserted. Lines:", len(new_content.splitlines()))
