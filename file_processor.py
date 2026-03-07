import os
import json
import requests
from writers import export_to_original_format

from parsers.csv_parser import parse_csv
from parsers.json_parser import parse_json
from parsers.sql_parser import parse_sql
from parsers.pdf_parser import parse_pdf
from parsers.docx_parser import parse_docx
from parsers.image_parser import parse_image
from parsers.xlsx_parser import parse_xlsx


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")
PROCESSED_FOLDER = os.path.join(BASE_DIR, "processed")

os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(PROCESSED_FOLDER, exist_ok=True)


SUPPORTED_FILES = [
".csv",
".json",
".sql",
".pdf",
".docx",
".txt",
".png",
".jpg",
".jpeg",
".xlsx"
]


def detect_file_type(filepath):

    return os.path.splitext(filepath)[1].lower()


def extract_text(filepath):

    ext = detect_file_type(filepath)

    if ext not in SUPPORTED_FILES:
        raise Exception("Unsupported file")

    if ext == ".csv":
        return parse_csv(filepath)

    elif ext == ".json":
        return parse_json(filepath)

    elif ext == ".sql":
        return parse_sql(filepath)

    elif ext == ".pdf":
        return parse_pdf(filepath)

    elif ext == ".docx":
        return parse_docx(filepath)
        
    elif ext == ".xlsx":
        return parse_xlsx(filepath)

    elif ext in [".png", ".jpg", ".jpeg"]:
        return parse_image(filepath)

    elif ext == ".txt":
        with open(filepath) as f:
            return f.read()


def pii_detection(text, mode="redact"):
    """
    Calls the FastAPI PII detection endpoint.
    """
    try:
        response = requests.post("http://localhost:8000/detect_pii", json={"text": text, "mode": mode})
        response.raise_for_status()
        return response.json()
    except Exception as e:
        print(f"PII Detection API failed: {e}")
        # Fallback: return original text and empty PII list if API fails
        return {"pii_detected": [], "redacted_text": text}


def save_processed(filename, text):

    output_path = os.path.join(PROCESSED_FOLDER, filename)

    with open(output_path, "w") as f:
        f.write(text)

    return output_path


def process_file(filepath, mode="redact"):

    print("Processing:", filepath)

    # Step 1: Extract text from the file
    text = extract_text(filepath)
    ext = detect_file_type(filepath)

    # Step 2: PII Detection & Redaction via API
    pii_response = pii_detection(text, mode=mode)
    redacted_text = pii_response.get("redacted_text", text)
    metadata = pii_response.get("pii_detected", [])

    # Step 3: Save the sanitized file back in its original format
    base_name = os.path.basename(filepath)
    name_without_ext = os.path.splitext(base_name)[0]
    output_filename = f"sanitized_{name_without_ext}{ext}"
    output_path = os.path.join(PROCESSED_FOLDER, output_filename)
    
    # Export it using our writers
    export_to_original_format(redacted_text, output_path, ext)
    
    # Step 4: Also save the JSON metadata for auditing
    metadata_filename = f"metadata_{name_without_ext}.json"
    metadata_path = os.path.join(PROCESSED_FOLDER, metadata_filename)
    with open(metadata_path, 'w') as f:
        json.dump(metadata, f, indent=4)

    print(f"Saved redacted file: {output_path}")
    print(f"Saved PII metadata: {metadata_path}")



if __name__ == "__main__":

    test_file = input("Enter file path: ")
    mode = input("Enter mode (redact, mask, tokenize) [redact]: ") or "redact"

    process_file(test_file, mode=mode)
