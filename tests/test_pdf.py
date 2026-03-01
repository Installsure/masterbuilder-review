from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas

c = canvas.Canvas(r"D:\INSTALLSURE\tests\fixtures\test_real.pdf", pagesize=letter)
w, h = letter
c.setFont("Helvetica-Bold", 16)
c.drawString(72, h-72, "TEST PDF - REAL CONTENT")
c.setFont("Helvetica", 12)
for i in range(40):
    c.drawString(72, h-100-(i*20), f"Line {i+1}: This is real content for line number {i+1} in the test PDF document.")
c.save()

import os
size = os.path.getsize(r"D:\INSTALLSURE\tests\fixtures\test_real.pdf")
print(f"Test PDF size: {size} bytes")
