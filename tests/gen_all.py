# -*- coding: ascii -*-
"""
Generate fixture files for MasterBuilder Playwright tests
Project: Whispering Pines Phase I
"""
import os, struct, zlib
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fixtures')
os.makedirs(OUT, exist_ok=True)
styles = getSampleStyleSheet()

def hdr(c, title, sheet):
    W, H = letter
    c.setFillColor(colors.HexColor('#1a1a2e'))
    c.rect(0, H-54, W, 54, fill=1, stroke=0)
    c.setFillColor(colors.white)
    c.setFont('Helvetica-Bold', 14)
    c.drawString(18, H-28, title)
    c.setFont('Helvetica', 9)
    c.drawString(18, H-44, 'Whispering Pines Phase I  |  4400 Whispering Pines Dr, Westfield IN 46074')
    c.setFont('Helvetica-Bold', 9)
    c.drawRightString(W-18, H-28, sheet)
    c.setFont('Helvetica', 7)
    c.drawRightString(W-18, H-44, 'Lesso Design Group  |  Rev 1  |  2025-01-15')
    c.setFillColor(colors.HexColor('#e8650a'))
    c.rect(0, H-57, W, 3, fill=1, stroke=0)

def footer(c, pg):
    W, H = letter
    c.setStrokeColor(colors.lightgrey)
    c.line(18, 30, W-18, 30)
    c.setFillColor(colors.grey)
    c.setFont('Helvetica', 7)
    c.drawString(18, 18, 'MasterBuilder Construction Management  |  CONFIDENTIAL')
    c.drawRightString(W-18, 18, 'Page %d' % pg)


def make_a1():
    path = os.path.join(OUT, 'whispering_pines_a1_floor_plan.pdf')
    c = canvas.Canvas(path, pagesize=letter)
    W, H = letter
    hdr(c, 'FLOOR PLAN - BUILDING A, LEVEL 1', 'A1.0')
    bx, by, bw, bh = 60, 90, 450, 340
    c.setLineWidth(3)
    c.setStrokeColor(colors.black)
    c.rect(bx, by, bw, bh, fill=0, stroke=1)
    c.setLineWidth(1.5)
    for x in [bx+150, bx+300]:
        c.line(x, by, x, by+bh)
    c.line(bx, by+170, bx+bw, by+170)
    rooms = [
        (bx+5, by+175, 140, 250, '101', 'OFFICE 1 285SF'),
        (bx+155, by+175, 140, 250, '102', 'CONFERENCE 312SF'),
        (bx+305, by+175, 200, 250, '103', 'LOBBY 490SF'),
        (bx+5, by+5, 140, 165, '104', 'OFFICE 2 285SF'),
        (bx+155, by+5, 140, 165, '105', 'BREAK ROOM 280SF'),
        (bx+305, by+5, 200, 165, '106', 'STORAGE 360SF'),
    ]
    for rx, ry, rw, rh, rnum, lbl in rooms:
        c.setFillColor(colors.HexColor('#f0f4ff'))
        c.rect(rx, ry, rw-4, rh-4, fill=1, stroke=0)
        c.setFillColor(colors.black)
        c.setFont('Helvetica-Bold', 9)
        cx_ = rx + (rw-4)//2
        c.drawCentredString(cx_, ry+(rh-4)//2+4, rnum)
        c.setFont('Helvetica', 7)
        c.drawCentredString(cx_, ry+(rh-4)//2-8, lbl)
    c.setFont('Helvetica', 7)
    c.setFillColor(colors.HexColor('#0066cc'))
    c.drawCentredString(bx+bw//2, by-30, "150'-0\"  OVERALL BUILDING WIDTH")
    c.setFont('Helvetica-Bold', 8)
    c.setFillColor(colors.black)
    c.drawString(18, 75, 'GENERAL NOTES:')
    notes = [
        '1. ALL FRAMING 2x6 @ 16" O.C. UNLESS NOTED.',
        '2. EXTERIOR WALLS: R-21 BATT + 2" RIGID INSULATION.',
        '3. LOBBY FLOOR: POLISHED CONCRETE PER SPEC 09 64 00.',
        '4. SEE A2.0 ELEVATIONS, S1.0 STRUCTURAL.',
    ]
    c.setFont('Helvetica', 7)
    for i, n in enumerate(notes):
        c.drawString(18, 63-i*9, n)
    c.setFont('Helvetica-Bold', 8)
    c.drawString(bx, by-48, 'SCALE: 1/8" = 1\'-0"')
    footer(c, 1)
    c.save()
    print('  OK ' + path)

def make_a2():
    path = os.path.join(OUT, 'whispering_pines_a2_elevations.pdf')
    c = canvas.Canvas(path, pagesize=letter)
    W, H = letter
    hdr(c, 'EXTERIOR ELEVATIONS - BUILDING A', 'A2.0')
    c.setFont('Helvetica-Bold', 9)
    c.setFillColor(colors.black)
    c.drawCentredString(W/2, H-80, 'NORTH ELEVATION')
    bx, by, bw, bh = 80, 320, 440, 200
    c.setLineWidth(2)
    c.setStrokeColor(colors.black)
    c.rect(bx, by, bw, bh, fill=0, stroke=1)
    c.setLineWidth(0.8)
    for wx, wy, ww, wh in [(100,400,80,60),(200,400,80,60),(320,400,80,60),(420,400,80,60)]:
        c.setFillColor(colors.HexColor('#ddeeff'))
        c.rect(wx, wy, ww, wh, fill=1, stroke=1)
        c.setFillColor(colors.black)
        c.line(wx+ww//2, wy, wx+ww//2, wy+wh)
        c.line(wx, wy+wh//2, wx+ww, wy+wh//2)
    c.setFillColor(colors.HexColor('#c8a56a'))
    c.rect(230, 320, 60, 90, fill=1, stroke=1)
    c.setFillColor(colors.black)
    c.setFont('Helvetica', 6)
    c.drawCentredString(260, 360, 'ENTRY DOOR')
    c.setLineWidth(2)
    c.line(bx, by+bh, W/2-20, by+bh+30)
    c.line(W/2-20, by+bh+30, bx+bw, by+bh)
    for label, y in [('T.O.PARAPET +18-0', by+bh), ('2ND FL +10-0', by+bh//2), ('1ST FL 0-0', by)]:
        c.setStrokeColor(colors.HexColor('#cc0000'))
        c.setLineWidth(0.5)
        c.line(bx-30, y, bx, y)
        c.setFillColor(colors.HexColor('#cc0000'))
        c.setFont('Helvetica', 6)
        c.drawRightString(bx-32, y-3, label)
    notes = [
        '1. EXTERIOR CLADDING: HARDIEBOARD LAP SIDING, ARCTIC WHITE, SPEC 07 46 33.',
        '2. WINDOWS: ANDERSEN 400 SERIES LOW-E GLASS. SEE SCHEDULE WS1.0.',
        '3. ENTRY DOORS 100/101: HOLLOW METAL LEVER HARDWARE PER 08 71 00.',
        '4. DOORS 115/116 ADA ROUTE: CONFIRM CLOSER SPEC - SEE RFI-002.',
    ]
    c.setFont('Helvetica-Bold', 8)
    c.setFillColor(colors.black)
    c.drawString(18, 75, 'ELEVATION NOTES:')
    c.setFont('Helvetica', 7)
    for i, n in enumerate(notes):
        c.drawString(18, 63-i*9, n)
    footer(c, 1)
    c.save()
    print('  OK ' + path)

def make_s1():
    path = os.path.join(OUT, 'whispering_pines_s1_foundation.pdf')
    c = canvas.Canvas(path, pagesize=letter)
    W, H = letter
    hdr(c, 'FOUNDATION PLAN & STRUCTURAL NOTES', 'S1.0')
    c.setLineWidth(0.3)
    c.setStrokeColor(colors.HexColor('#aabbcc'))
    for i, x in enumerate([90, 240, 390, 510]):
        c.line(x, 90, x, H-75)
        c.setFont('Helvetica-Bold', 9)
        c.setFillColor(colors.HexColor('#0055aa'))
        c.drawCentredString(x, H-72, str(i+1))
    for i, y in enumerate([130, 260, 390]):
        c.line(60, y, W-30, y)
        c.setFont('Helvetica-Bold', 9)
        c.setFillColor(colors.HexColor('#0055aa'))
        c.drawString(50, y-3, chr(65+i))
    c.setLineWidth(1.5)
    c.setStrokeColor(colors.black)
    for fx, fy in [(90,130),(90,260),(90,390),(240,130),(240,260),(240,390),(390,130),(390,260),(390,390),(510,130),(510,260),(510,390)]:
        c.rect(fx-14, fy-14, 28, 28, fill=0, stroke=1)
        c.setFont('Helvetica', 5)
        c.setFillColor(colors.black)
        c.drawCentredString(fx, fy-3, '24x24')
    c.setLineWidth(2)
    c.setStrokeColor(colors.HexColor('#555'))
    c.line(90, 130, 510, 130)
    c.line(90, 390, 510, 390)
    c.line(90, 130, 90, 390)
    c.line(510, 130, 510, 390)
    c.setFont('Helvetica-Bold', 7)
    c.setFillColor(colors.HexColor('#cc0000'))
    c.drawString(120, 266, '** W8x31 (SEE RFI-001: VERIFY vs. W10x33 IN CALC SHEET) **')
    c.setFont('Helvetica-Bold', 9)
    c.setFillColor(colors.black)
    c.drawString(18, 115, 'COLUMN SCHEDULE')
    data = [
        ['MARK','SIZE','HEIGHT','BASE PLATE','ANCHOR BOLTS'],
        ['C1','HSS 6x6x3/8','11-0','12x12x3/4','4 @ 3/4 Dia'],
        ['C2','HSS 6x6x3/8','11-0','12x12x3/4','4 @ 3/4 Dia'],
        ['C3','HSS 8x8x1/2','18-0','14x14x1','4 @ 7/8 Dia'],
    ]
    tbl = Table(data, colWidths=[50,80,60,80,80])
    tbl.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#1a1a2e')),
        ('TEXTCOLOR',(0,0),(-1,0),colors.white),
        ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),
        ('FONTSIZE',(0,0),(-1,-1),7),
        ('GRID',(0,0),(-1,-1),0.3,colors.grey),
        ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#f5f5f5')]),
    ]))
    tbl.wrapOn(c, W-36, 200)
    tbl.drawOn(c, 18, 45)
    footer(c, 1)
    c.save()
    print('  OK ' + path)

def make_e1():
    path = os.path.join(OUT, 'whispering_pines_e1_electrical.pdf')
    c = canvas.Canvas(path, pagesize=letter)
    W, H = letter
    hdr(c, 'ELECTRICAL PLAN - LEVEL 1', 'E1.0')
    c.setFont('Helvetica-Bold', 11)
    c.setFillColor(colors.black)
    c.drawString(18, H-80, 'PANEL SCHEDULE - PANEL "A" (200A, 120/208V, 3-Phase)')
    data = [
        ['CKT','DESCRIPTION','LOAD VA','BKR','CKT','DESCRIPTION','LOAD VA','BKR'],
        ['1','RECEPTS OFFICE 101','1800','20A','2','RECEPTS OFFICE 102','1800','20A'],
        ['3','LIGHTING NORTH WING','1440','20A','4','LIGHTING SOUTH WING','1440','20A'],
        ['5','HVAC UNIT 1','6000','30A','6','HVAC UNIT 2','6000','30A'],
        ['7','BREAK ROOM APPLIANCES','3600','20A','8','BREAK ROOM LIGHTING','720','20A'],
        ['9','LOBBY RECEPTACLES','1800','20A','10','LOBBY LIGHTING','960','20A'],
        ['11','EMERGENCY EXIT','360','15A','12','EXTERIOR LIGHTING','800','20A'],
        ['13','SPARE','--','20A','14','SPARE','--','20A'],
    ]
    tbl = Table(data, colWidths=[25,115,55,35,25,115,55,35])
    tbl.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#1a1a2e')),
        ('TEXTCOLOR',(0,0),(-1,0),colors.white),
        ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),
        ('FONTSIZE',(0,0),(-1,-1),6.5),
        ('GRID',(0,0),(-1,-1),0.3,colors.grey),
        ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#f0f4ff')]),
        ('ALIGN',(2,0),(-1,-1),'CENTER'),
    ]))
    tbl.wrapOn(c, W-36, 400)
    tbl.drawOn(c, 18, H-280)
    notes = [
        '1. ALL WIRING: COPPER THWN-2 IN EMT CONDUIT UNLESS NOTED.',
        '2. GFCI PROTECTION AT ALL WET LOCATIONS PER NEC 210.8.',
        '3. ARC FAULT PROTECTION IN ALL SLEEPING ROOMS PER NEC 210.12.',
        '4. COORDINATE UTILITY TRANSFORMER WITH IPL PRIOR TO ROUGH-IN.',
        '5. ALL WORK PER 2023 NEC AND WESTFIELD ELECTRICAL CODE.',
    ]
    c.setFont('Helvetica-Bold', 8)
    c.setFillColor(colors.black)
    c.drawString(18, 160, 'ELECTRICAL NOTES:')
    c.setFont('Helvetica', 7)
    for i, n in enumerate(notes):
        c.drawString(18, 148-i*10, n)
    footer(c, 1)
    c.save()
    print('  OK ' + path)

def make_m1():
    path = os.path.join(OUT, 'whispering_pines_m1_mechanical.pdf')
    c = canvas.Canvas(path, pagesize=letter)
    W, H = letter
    hdr(c, 'MECHANICAL PLAN & HVAC SCHEDULE', 'M1.0')
    c.setFont('Helvetica-Bold', 11)
    c.setFillColor(colors.black)
    c.drawString(18, H-80, 'HVAC EQUIPMENT SCHEDULE')
    data = [
        ['TAG','DESCRIPTION','CFM','TONS','MFR/MODEL','REMARKS'],
        ['AHU-1','Air Handler Unit','3200','10','Carrier 50XC','Serves North Wing'],
        ['AHU-2','Air Handler Unit','2800','8.5','Carrier 50XC','Serves South Wing'],
        ['EF-1','Exhaust Fan - Break Room','400','--','Greenheck SP-110','Interlocked w/ cooking'],
        ['EF-2','Exhaust Fan - Toilets','150','--','Broan 503','CFM per code min'],
        ['HRV-1','Heat Recovery Ventilator','600','--','Lifebreath 195ECM','ASHRAE 62.1'],
    ]
    tbl = Table(data, colWidths=[40,120,50,40,110,100])
    tbl.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#1a1a2e')),
        ('TEXTCOLOR',(0,0),(-1,0),colors.white),
        ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),
        ('FONTSIZE',(0,0),(-1,-1),7),
        ('GRID',(0,0),(-1,-1),0.3,colors.grey),
        ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#f0fff0')]),
    ]))
    tbl.wrapOn(c, W-36, 300)
    tbl.drawOn(c, 18, H-280)
    notes = [
        '1. ALL DUCTWORK: GALVANIZED STEEL SEALED PER SMACNA STANDARDS.',
        '2. INSULATE ALL SUPPLY DUCTS: 1.5" DUCT WRAP R-6 MIN.',
        '3. BALANCE ALL SYSTEMS AFTER INSTALLATION. PROVIDE TEST/BALANCE REPORT.',
        '4. EQUIPMENT SIZED PER ENERGY CALC REPORT EC-001. VERIFY PRIOR TO ORDER.',
    ]
    c.setFont('Helvetica-Bold', 8)
    c.setFillColor(colors.black)
    c.drawString(18, 160, 'MECHANICAL NOTES:')
    c.setFont('Helvetica', 7)
    for i, n in enumerate(notes):
        c.drawString(18, 148-i*10, n)
    footer(c, 1)
    c.save()
    print('  OK ' + path)


def make_subcontract_bid():
    path = os.path.join(OUT, 'whispering_pines_subcontract_bid.pdf')
    doc = SimpleDocTemplate(path, pagesize=letter,
                            leftMargin=0.75*inch, rightMargin=0.75*inch,
                            topMargin=1.2*inch, bottomMargin=0.75*inch)
    style_h1 = ParagraphStyle('h1', parent=styles['Heading1'], textColor=colors.HexColor('#1a1a2e'), fontSize=14)
    style_h2 = ParagraphStyle('h2', parent=styles['Heading2'], textColor=colors.HexColor('#e8650a'), fontSize=11)
    style_n  = ParagraphStyle('n', parent=styles['Normal'], fontSize=8, leading=12)
    story = [
        Paragraph('SUBCONTRACTOR BID PROPOSAL', style_h1),
        Paragraph('Whispering Pines Phase I - Building A', style_h2),
        Spacer(1, 0.1*inch),
        Paragraph('Project: Whispering Pines Phase I, Building A', style_n),
        Paragraph('Owner: Whispering Pines LLC', style_n),
        Paragraph('GC: Lesso Construction, LLC (DBA MasterBuilder)', style_n),
        Paragraph('Bid Date: February 10, 2025  |  Bid Valid: 30 Days', style_n),
        Paragraph('Scope: Framing &amp; Rough Carpentry - Division 06 10 00', style_n),
        Spacer(1, 0.15*inch),
        Paragraph('BID BREAKDOWN', style_h2),
    ]
    bid_data = [
        ['ITEM','DESCRIPTION','QTY','UNIT','UNIT COST','TOTAL'],
        ['1','2x6 Ext. Wall Framing @ 16OC','14200','LF','$4.80','$68,160'],
        ['2','2x4 Int. Partition Framing','8600','LF','$3.20','$27,520'],
        ['3','Engineered LVL Headers & Beams','186','EA','$145','$26,970'],
        ['4','Floor Sheathing 3/4 T&G','6800','SF','$2.10','$14,280'],
        ['5','Roof Sheathing 5/8 CDX','7200','SF','$1.95','$14,040'],
        ['6','Hardware, Fasteners, Misc.','1','LS','$4,200','$4,200'],
        ['','','','','SUBTOTAL','$155,170'],
        ['','','','','OVERHEAD (12%)','$18,620'],
        ['','','','','PROFIT (8%)','$13,831'],
        ['','','','','TOTAL BID','$187,621'],
    ]
    tbl = Table(bid_data, colWidths=[30, 175, 45, 40, 70, 70])
    tbl.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#1a1a2e')),
        ('TEXTCOLOR',(0,0),(-1,0),colors.white),
        ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),
        ('FONTSIZE',(0,0),(-1,-1),8),
        ('GRID',(0,0),(-1,-1),0.3,colors.grey),
        ('ROWBACKGROUNDS',(0,1),(-1,-4),[colors.white,colors.HexColor('#f5f5f5')]),
        ('FONTNAME',(0,-3),(-1,-1),'Helvetica-Bold'),
        ('BACKGROUND',(0,-1),(-1,-1),colors.HexColor('#fff3e0')),
        ('ALIGN',(4,0),(-1,-1),'RIGHT'),
    ]))
    story.append(tbl)
    story.append(Spacer(1, 0.2*inch))
    story.append(Paragraph('TERMS & CONDITIONS', style_h2))
    for t in [
        '1. Payment terms: Net 30 from approved pay app.',
        '2. Schedule: 12 weeks from NTP. Milestones per master schedule.',
        '3. Insurance: $2M GL, $1M workers comp. Lesso Construction as additional insured.',
        '4. Inclusions: All labor, equipment, and material per scope.',
        '5. Exclusions: Foundation, concrete, MEP, windows, exterior doors.',
    ]:
        story.append(Paragraph(t, style_n))
    doc.build(story)
    print('  OK ' + path)

def make_submittal():
    path = os.path.join(OUT, 'whispering_pines_submittal_windows.pdf')
    doc = SimpleDocTemplate(path, pagesize=letter,
                            leftMargin=0.75*inch, rightMargin=0.75*inch,
                            topMargin=1.2*inch, bottomMargin=0.75*inch)
    style_h1 = ParagraphStyle('h1', parent=styles['Heading1'], textColor=colors.HexColor('#1a1a2e'), fontSize=14)
    style_h2 = ParagraphStyle('h2', parent=styles['Heading2'], textColor=colors.HexColor('#e8650a'), fontSize=11)
    style_n  = ParagraphStyle('n',  parent=styles['Normal'], fontSize=8, leading=12)
    story = [
        Paragraph('SUBMITTAL TRANSMITTAL', style_h1),
        Paragraph('Project: Whispering Pines Phase I  |  Submittal S-004', style_h2),
        Spacer(1, 0.1*inch),
        Paragraph('Spec Section: 08 51 13 - Aluminum Windows', style_n),
        Paragraph('Submitted By: Carlos Reyes, Foreman  |  Date: 2025-01-28', style_n),
        Paragraph('To: Lesso Design Group (Architect of Record)', style_n),
        Paragraph('Status: SUBMITTED - AWAITING REVIEW', style_n),
        Spacer(1, 0.15*inch),
        Paragraph('WINDOW SCHEDULE', style_h2),
    ]
    win_data = [
        ['MARK','QTY','SIZE WxH','TYPE','GLAZING','SERIES','U-VALUE'],
        ['W1','8','3-0x4-0','Fixed','Low-E Triple','Andersen 400','0.22'],
        ['W2','12','3-0x5-0','Dbl-Hung','Low-E Triple','Andersen 400','0.22'],
        ['W3','4','5-0x4-0','Picture','Low-E Triple','Andersen 400','0.20'],
        ['W4','2','6-0x6-8','Sliding','Low-E Dbl','Andersen 200','0.28'],
    ]
    tbl = Table(win_data, colWidths=[35,30,80,70,80,90,55])
    tbl.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#1a1a2e')),
        ('TEXTCOLOR',(0,0),(-1,0),colors.white),
        ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),
        ('FONTSIZE',(0,0),(-1,-1),7.5),
        ('GRID',(0,0),(-1,-1),0.3,colors.grey),
        ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#eef4ff')]),
    ]))
    story.append(tbl)
    story.append(Spacer(1, 0.2*inch))
    story.append(Paragraph('CONTRACTOR CERTIFIES: Submitted items comply with contract documents.', style_n))
    doc.build(story)
    print('  OK ' + path)

def make_daily_report():
    path = os.path.join(OUT, 'whispering_pines_daily_report_20250214.pdf')
    doc = SimpleDocTemplate(path, pagesize=letter,
                            leftMargin=0.75*inch, rightMargin=0.75*inch,
                            topMargin=1.2*inch, bottomMargin=0.75*inch)
    style_h1 = ParagraphStyle('h1', parent=styles['Heading1'], textColor=colors.HexColor('#1a1a2e'), fontSize=14)
    style_h2 = ParagraphStyle('h2', parent=styles['Heading2'], textColor=colors.HexColor('#e8650a'), fontSize=11)
    style_n  = ParagraphStyle('n',  parent=styles['Normal'], fontSize=9, leading=13)
    story = [
        Paragraph('DAILY FIELD REPORT', style_h1),
        Paragraph('Project: Whispering Pines Phase I  |  Date: February 14, 2025', style_h2),
        Paragraph('Superintendent: Mike Henderson  |  Weather: Partly Cloudy, 38F', style_n),
        Spacer(1, 0.15*inch),
        Paragraph('CREW ON SITE', style_h2),
    ]
    crew = [
        ['NAME','TRADE','HOURS','LOCATION'],
        ['Mike Henderson','Superintendent','10','All Areas'],
        ['Carlos Reyes','Electrical Foreman','9','Rooms 103-106'],
        ['Jake Torres','Framing','9','2nd Floor North'],
        ['Dan Kowalski','Framing','9','2nd Floor North'],
        ['Luis Morales','Framing','8','Corridor'],
        ['Tom Beckwith','Plumber','8','Mechanical Room'],
    ]
    t = Table(crew, colWidths=[130, 100, 55, 145])
    t.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#1a1a2e')),
        ('TEXTCOLOR',(0,0),(-1,0),colors.white),
        ('FONTNAME',(0,0),(-1,0),'Helvetica-Bold'),
        ('FONTSIZE',(0,0),(-1,-1),8),
        ('GRID',(0,0),(-1,-1),0.3,colors.grey),
        ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.whitesmoke]),
    ]))
    story.extend([t, Spacer(1, 0.15*inch)])
    story.append(Paragraph('WORK PERFORMED TODAY', style_h2))
    for w in [
        'Completed 2x6 framing on north wall, rooms 201-209. 85% complete on level 2.',
        'Electrical rough-in: conduit run from panel A to rooms 103-106. All EMT.',
        'Plumber set 3" PVC stack in mechanical room. Waiting on permit inspection.',
        'Foundation inspection with county completed. PASSED. Paperwork filed.',
        'RFI-001 (beam size) sent to architect. Response requested by 02/20.',
    ]:
        story.append(Paragraph('- ' + w, style_n))
    story.append(Spacer(1, 0.15*inch))
    story.append(Paragraph('ISSUES / DELAYS', style_h2))
    story.append(Paragraph('4-hour delay AM: framing lumber delivery arrived at 11:00. Credit requested from Builders Supply Co.', style_n))
    story.append(Paragraph('RFI-002 (door hardware ADA) critical - need response before door frames ordered. Deadline 02/22.', style_n))
    story.append(Spacer(1, 0.15*inch))
    story.append(Paragraph('NEXT DAY PLAN', style_h2))
    story.append(Paragraph('Complete level 2 north wing framing. Start south wing framing crew setup.', style_n))
    story.append(Paragraph('Electrical: rooms 107-110 conduit. Site safety walk at 7:00 AM - all trades required.', style_n))
    doc.build(story)
    print('  OK ' + path)

def make_png(filename, width, height, r, g, b):
    path = os.path.join(OUT, filename)
    def chunk(name, data):
        c_len = struct.pack('>I', len(data))
        c_crc = struct.pack('>I', zlib.crc32(name + data) & 0xffffffff)
        return c_len + name + data + c_crc
    pixels = []
    for y in range(height):
        row = []
        for x in range(width):
            br = min(255, r + (x * 40) // width)
            bg = min(255, g + (y * 30) // height)
            bb = min(255, b)
            if height//2 - 8 < y < height//2 + 8 and width//4 < x < 3*width//4:
                row.extend([255, 255, 255])
            else:
                row.extend([br, bg, bb])
        pixels.append(bytes([0] + row))
    raw = b''.join(pixels)
    compressed = zlib.compress(raw)
    sig = b'\x89PNG\r\n\x1a\n'
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0)
    ihdr = chunk(b'IHDR', ihdr_data)
    idat = chunk(b'IDAT', compressed)
    iend = chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(sig + ihdr + idat + iend)
    print('  OK ' + path + ' (%d bytes)' % os.path.getsize(path))

print('\nGenerating MasterBuilder fixture files...\n')
make_a1()
make_a2()
make_s1()
make_e1()
make_m1()
make_subcontract_bid()
make_submittal()
make_daily_report()
make_png('site_photo_foundation.png', 320, 240, 100, 80, 60)
make_png('site_photo_framing.png', 320, 240, 80, 110, 80)
make_png('site_photo_concrete.png', 320, 240, 130, 130, 130)
print('\nAll fixtures generated successfully!\n')
