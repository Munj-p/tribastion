from .pdf_writer import write_pdf
from .docx_writer import write_docx
from .csv_writer import write_csv
from .sql_writer import write_sql
from .txt_writer import write_txt
from .xlsx_writer import write_xlsx
from .image_writer import write_image

# Map extensions to their writer functions
WRITERS = {
    ".pdf": write_pdf,
    ".docx": write_docx,
    ".csv": write_csv,
    ".sql": write_sql,
    ".txt": write_txt,
    ".xlsx": write_xlsx,
    ".png": write_image,
    ".jpg": write_image,
    ".jpeg": write_image,
}

def export_to_original_format(text: str, output_filepath: str, ext: str):
    writer = WRITERS.get(ext)
    if writer:
        writer(text, output_filepath)
    else:
        # Fallback to pure text
        write_txt(text, output_filepath)
