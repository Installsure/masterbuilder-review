"""
Esticore - AI-Powered Estimating Engine
Adds to existing MasterBuilder backend:
- Material cost database (Indiana/Kentucky market rates)
- Labor cost database by trade
- AI-generated estimates from description
- Assembly templates (framing, foundation, MEP, etc.)
"""
from sqlalchemy import Column, String, Float, Integer, Text, JSON, DateTime, Boolean
from app.models import Base, engine, get_db, new_id, SessionLocal
from datetime import datetime

class EsticoreCostItem(Base):
    __tablename__ = "esticore_cost_items"
    id = Column(String, primary_key=True, default=new_id)
    category = Column(String)       # framing, concrete, electrical, plumbing, etc
    subcategory = Column(String)
    description = Column(String, nullable=False)
    unit = Column(String)           # SF, LF, EA, CY, TON, etc
    labor_unit = Column(Float, default=0)
    material_unit = Column(Float, default=0)
    region = Column(String, default="Indiana")
    updated_at = Column(DateTime, default=datetime.utcnow)

class EsticoreAssembly(Base):
    __tablename__ = "esticore_assemblies"
    id = Column(String, primary_key=True, default=new_id)
    name = Column(String, nullable=False)
    category = Column(String)
    description = Column(Text)
    items = Column(JSON)  # list of {cost_item_id, qty, unit}
    created_at = Column(DateTime, default=datetime.utcnow)

def create_esticore_tables():
    Base.metadata.create_all(bind=engine)
    print("Esticore tables created.")

def seed_cost_database():
    db = SessionLocal()
    if db.query(EsticoreCostItem).count() > 0:
        db.close(); return
    items = [
        # CONCRETE
        ("concrete","foundation","Concrete footings - continuous","LF",2.50,18.00),
        ("concrete","foundation","Concrete slab on grade - 4 inch","SF",1.20,4.50),
        ("concrete","foundation","Concrete foundation wall - 8 inch","SF",3.50,22.00),
        ("concrete","flatwork","Concrete sidewalk - 4 inch","SF",1.00,4.00),
        ("concrete","flatwork","Concrete driveway - 6 inch","SF",1.50,6.50),
        # FRAMING
        ("framing","lumber","2x6 wall framing - 16 OC","SF",1.80,3.20),
        ("framing","lumber","2x4 wall framing - 16 OC","SF",1.40,2.40),
        ("framing","roof","Roof framing - trusses","SF",1.60,5.50),
        ("framing","lumber","Floor framing - TJI joists","SF",1.20,4.80),
        ("framing","sheathing","OSB wall sheathing - 7/16","SF",0.60,1.10),
        ("framing","sheathing","OSB roof sheathing - 1/2","SF",0.55,1.05),
        # ROOFING
        ("roofing","shingles","Asphalt shingles - architectural 30yr","SQ",45.00,185.00),
        ("roofing","membrane","TPO membrane roofing - 60mil","SF",2.80,6.50),
        ("roofing","insulation","Rigid roof insulation - 4 inch","SF",0.90,3.20),
        ("roofing","flashing","Metal flashing - valleys/ridges","LF",4.50,8.00),
        # EXTERIOR
        ("exterior","siding","LP SmartSide siding","SF",2.20,4.80),
        ("exterior","siding","Brick veneer","SF",6.50,18.00),
        ("exterior","windows","Vinyl window - double hung","EA",85.00,320.00),
        ("exterior","doors","Exterior fiberglass door - 3068","EA",120.00,680.00),
        ("exterior","insulation","Spray foam insulation - 2 inch","SF",0.80,2.40),
        # DRYWALL
        ("drywall","walls","5/8 drywall - walls","SF",0.65,0.55),
        ("drywall","ceiling","5/8 drywall - ceiling","SF",0.85,0.55),
        ("drywall","finishing","Drywall finishing - tape/mud/paint","SF",1.20,0.45),
        # ELECTRICAL
        ("electrical","rough","Electrical rough-in - commercial","SF",3.50,2.80),
        ("electrical","rough","Electrical rough-in - residential","SF",2.20,1.80),
        ("electrical","panel","200A main panel","EA",180.00,850.00),
        ("electrical","devices","Receptacle/switch rough and finish","EA",22.00,18.00),
        ("electrical","lighting","LED recessed light - 6 inch","EA",45.00,85.00),
        # PLUMBING
        ("plumbing","rough","Plumbing rough-in per fixture","EA",280.00,420.00),
        ("plumbing","fixtures","Toilet - floor mount","EA",95.00,380.00),
        ("plumbing","fixtures","Lavatory faucet","EA",65.00,180.00),
        ("plumbing","water_heater","Water heater - 50 gal gas","EA",220.00,680.00),
        # HVAC
        ("hvac","ductwork","Sheet metal ductwork - supply","LB",5.50,4.20),
        ("hvac","equipment","RTU - 5 ton commercial","EA",800.00,4200.00),
        ("hvac","equipment","Split system AC - 3 ton residential","EA",650.00,3200.00),
        ("hvac","insulation","Duct insulation - R6","LF",2.20,1.80),
        # FLOORING
        ("flooring","carpet","Carpet - commercial grade","SY",8.50,22.00),
        ("flooring","LVP","LVP flooring - 5mm","SF",2.20,3.80),
        ("flooring","tile","Ceramic tile - 12x12","SF",6.50,4.50),
        ("flooring","concrete","Polished concrete floor","SF",3.50,1.20),
        # STEEL
        ("steel","structural","Structural steel - W8 beam","LF",18.00,42.00),
        ("steel","misc","Misc steel - angle/plate","LB",2.80,1.20),
        ("steel","deck","Metal deck - 3 inch","SF",1.80,4.20),
    ]
    for cat, sub, desc, unit, labor, mat in items:
        db.add(EsticoreCostItem(id=new_id(), category=cat, subcategory=sub,
            description=desc, unit=unit, labor_unit=labor, material_unit=mat))
    db.commit()
    db.close()
    print(f"Esticore: seeded {len(items)} cost items")

if __name__ == "__main__":
    create_esticore_tables()
    seed_cost_database()
    print("Esticore database ready")
