import docx

def write_docx(text: str, output_filepath: str):
    doc = docx.Document()
    
    # Simple strategy: splits the entire string by newlines and add as paragraphs
    for line in text.split("\n"):
        doc.add_paragraph(line)
        
    doc.save(output_filepath)
