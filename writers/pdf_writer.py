from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter

def write_pdf(text: str, output_filepath: str):
    c = canvas.Canvas(output_filepath, pagesize=letter)
    width, height = letter
    
    textobject = c.beginText()
    textobject.setTextOrigin(10, height - 20)
    textobject.setFont("Helvetica", 10)
    
    for line in text.split("\n"):
        # Very basic pagination check
        if textobject.getY() < 20: 
            c.drawText(textobject)
            c.showPage()
            textobject = c.beginText()
            textobject.setTextOrigin(10, height - 20)
            textobject.setFont("Helvetica", 10)
        
        # Reportlab does not auto wrap well in basic text objects, but for simple text dumps it's okay
        textobject.textLine(line[:120]) # basic truncate to fit page width
        
    c.drawText(textobject)
    c.save()
