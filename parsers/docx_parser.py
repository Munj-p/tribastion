import docx

def parse_docx(filepath):

    doc = docx.Document(filepath)

    text = "\n".join([p.text for p in doc.paragraphs])

    return text
