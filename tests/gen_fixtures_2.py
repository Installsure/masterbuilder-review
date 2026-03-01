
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
