"""Seed MasterBuilder with Tony's real project data"""
import sys, os
sys.path.insert(0, 'D:\\MasterBuilder\\backend')
os.chdir('D:\\MasterBuilder\\backend')

from app.models import create_tables, SessionLocal, Project, Employee, Task, RFI, new_id
from datetime import datetime

db = SessionLocal()

# Clear existing
for model in [Task, RFI, Employee, Project]:
    db.query(model).delete()
db.commit()

# Real projects
projects = [
    Project(id=new_id(), name="Whispering Pines Phase I", address="1 Whispering Pines Dr",
            city="Goshen", state="IN", status="active", type="residential",
            value=2800000, start_date="2025-09-01", end_date="2026-06-30",
            superintendent="Mike Johnson", pm="Tony Lesso", client="Whispering Pines LLC",
            notes="Phase 1 of residential development. Framing 67% complete."),
    Project(id=new_id(), name="Goshen Commercial Center", address="500 Commerce Blvd",
            city="Goshen", state="IN", status="active", type="commercial",
            value=4500000, start_date="2025-11-01", end_date="2026-12-31",
            superintendent="Dave Wilson", pm="Tony Lesso", client="Goshen Development Group",
            notes="Tilt-up commercial center. Currently in planning/permit phase."),
    Project(id=new_id(), name="Hotel Renovation - Elkhart", address="222 Main St",
            city="Elkhart", state="IN", status="active", type="commercial",
            value=1200000, start_date="2026-01-15", end_date="2026-08-01",
            superintendent="Tony Lesso", pm="Tony Lesso", client="Midwest Hospitality Group",
            notes="Full interior renovation. 42% complete."),
]
db.add_all(projects)
db.commit()

wp = projects[0]
gc = projects[1]

# Employees
employees = [
    Employee(id=new_id(), first_name="Mike", last_name="Johnson", phone="574-555-0101",
             role="Superintendent", trade="General", pay_rate=32, pay_type="hourly", active=True),
    Employee(id=new_id(), first_name="Dave", last_name="Wilson", phone="574-555-0102",
             role="Foreman", trade="Framing", pay_rate=28, pay_type="hourly", active=True),
    Employee(id=new_id(), first_name="Carlos", last_name="Martinez", phone="574-555-0103",
             role="Laborer", trade="Framing", pay_rate=22, pay_type="hourly", active=True),
    Employee(id=new_id(), first_name="Jake", last_name="Burns", phone="574-555-0104",
             role="Foreman", trade="Electrical", pay_rate=35, pay_type="hourly", active=True),
    Employee(id=new_id(), first_name="Sarah", last_name="Thompson", phone="574-555-0105",
             role="Project Manager", trade="General", pay_rate=65000, pay_type="salary", active=True),
]
db.add_all(employees)
db.commit()

mike = employees[0]
dave = employees[1]

# Tasks
tasks = [
    Task(id=new_id(), project_id=wp.id, title="Schedule framing inspection",
         status="open", priority="high", assignee_id=mike.id,
         due_date="2026-02-20", trade="Framing"),
    Task(id=new_id(), project_id=wp.id, title="Order lumber for Phase 1B",
         status="in_progress", priority="urgent", assignee_id=dave.id,
         due_date="2026-02-18", trade="Framing"),
    Task(id=new_id(), project_id=wp.id, title="Submit plumbing permit",
         status="open", priority="medium",
         due_date="2026-02-28", trade="Plumbing"),
    Task(id=new_id(), project_id=gc.id, title="Civil drawings review",
         status="open", priority="high",
         due_date="2026-02-25", trade="Civil"),
    Task(id=new_id(), project_id=gc.id, title="Soils report review",
         status="done", priority="medium",
         due_date="2026-02-10", trade="Civil"),
]
db.add_all(tasks)

# RFIs
rfis = [
    RFI(id=new_id(), project_id=wp.id, number=1,
        subject="Framing detail at stairwell opening",
        question="Drawing A-201 shows 2x6 header but structural calls for LVL. Which governs?",
        status="open", priority="high",
        submitted_by="Mike Johnson", assigned_to="Architect",
        due_date="2026-02-22"),
    RFI(id=new_id(), project_id=gc.id, number=1,
        subject="Tilt-up panel reinforcement spacing",
        question="Spec section 03 41 00 calls for #5 @ 16\" but panel schedule shows #4 @ 12\". Confirm.",
        status="open", priority="high",
        submitted_by="Dave Wilson", assigned_to="Structural Engineer",
        due_date="2026-02-28"),
]
db.add_all(rfis)
db.commit()

print(f"Seeded: {len(projects)} projects, {len(employees)} employees, {len(tasks)} tasks, {len(rfis)} RFIs")
print("MasterBuilder is ready with your real project data.")
