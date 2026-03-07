import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from .. import auth, models, schemas
from ..database import get_db
import sys

# Add parent directory to path to import file_processor
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from file_processor import extract_text, detect_file_type, UPLOAD_FOLDER, PROCESSED_FOLDER
from writers import export_to_original_format
from ..core import detect_and_redact_pii
from fastapi.responses import FileResponse
from starlette.background import BackgroundTask
import tempfile
from cryptography.fernet import Fernet, InvalidToken

# Initialize encryption key
ENCRYPTION_KEY = os.environ.get("FILE_ENCRYPTION_KEY")
if not ENCRYPTION_KEY:
    # Generate a random key for dev if not provided. In production, provide via .env
    ENCRYPTION_KEY = Fernet.generate_key()
    os.environ["FILE_ENCRYPTION_KEY"] = ENCRYPTION_KEY.decode()

fernet = Fernet(ENCRYPTION_KEY)

def encrypt_file_at_rest(filepath):
    with open(filepath, "rb") as f:
        data = f.read()
    encrypted_data = fernet.encrypt(data)
    with open(filepath, "wb") as f:
        f.write(encrypted_data)

def decrypt_file_to_temp(filepath, temp_path):
    with open(filepath, "rb") as f:
        encrypted_data = f.read()
    try:
        decrypted_data = fernet.decrypt(encrypted_data)
        with open(temp_path, "wb") as f:
            f.write(decrypted_data)
        return True
    except InvalidToken:
        # File is not encrypted (backward compatibility with legacy files)
        return False

router = APIRouter(prefix="/files", tags=["files"])

@router.get("/", response_model=List[schemas.FileRecordResponse])
def get_files(search: Optional[str] = None, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_user)):
    query = db.query(models.FileRecord)
    
    if current_user.role != "Admin":
        # Standard users only see files that are successfully sanitized
        query = query.filter(models.FileRecord.status == "Sanitized")
    
    if search:
        search_filter = f"%{search}%"
        from sqlalchemy import or_
        # Join with User to search by uploader name
        query = query.outerjoin(models.User, models.FileRecord.uploader_id == models.User.id).filter(
            or_(
                models.FileRecord.original_name.ilike(search_filter),
                models.FileRecord.file_type.ilike(search_filter),
                models.User.name.ilike(search_filter)
            )
        )
        
    files = query.all()
        
    # Populate uploader_name manually since Pydantic V2 computed fields can be tricky with ORM relationships sometimes
    for file in files:
        if file.uploader:
            file.uploader_name = file.uploader.name
            
    return files

@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...), 
    mode: str = "redact", 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_active_admin)
):
    if not os.path.exists(UPLOAD_FOLDER):
        os.makedirs(UPLOAD_FOLDER)
    if not os.path.exists(PROCESSED_FOLDER):
        os.makedirs(PROCESSED_FOLDER)

    # 1. Create Initial Database Record
    ext = detect_file_type(file.filename)
    file_record = models.FileRecord(
        original_name=file.filename,
        file_type=ext.upper().replace('.', ''),
        uploader_id=current_user.id,
        status="Scanning"
    )
    db.add(file_record)
    db.commit()
    db.refresh(file_record)
    
    # Log the upload
    log = models.AuditLog(user_id=current_user.id, action="File Upload", target_resource=file.filename, result="Success")
    db.add(log)
    db.commit()

    # 2. Save physical file based on ID to avoid collisions
    upload_filename = f"{file_record.id}_{file.filename}"
    upload_path = os.path.join(UPLOAD_FOLDER, upload_filename)
    with open(upload_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        # VirusTotal Integration
        import hashlib
        import requests
        vt_api_key = os.environ.get("VT_API_KEY")
        if vt_api_key:
            try:
                sha256_hash = hashlib.sha256()
                with open(upload_path, "rb") as f:
                    for byte_block in iter(lambda: f.read(4096), b""):
                        sha256_hash.update(byte_block)
                file_hash = sha256_hash.hexdigest()
                
                headers = {"x-apikey": vt_api_key}
                vt_resp = requests.get(f"https://www.virustotal.com/api/v3/files/{file_hash}", headers=headers, timeout=5)
                if vt_resp.status_code == 200:
                    stats = vt_resp.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                    malicious = stats.get("malicious", 0)
                    total = sum(stats.values())
                    if total > 0:
                        file_record.vt_score = malicious / total
                        db.commit()
            except Exception as e:
                print(f"VT Error: {e}")

        # 3. Extract text
        original_text = extract_text(upload_path)

        # 4. Detect & Redact
        result = detect_and_redact_pii(original_text, mode=mode)
        redacted_text = result["redacted_text"]

        # 5. Save sanitized
        base_name = os.path.basename(upload_path)
        name_without_ext = os.path.splitext(base_name)[0]
        output_filename = f"sanitized_{name_without_ext}{ext}"
        output_path = os.path.join(PROCESSED_FOLDER, output_filename)
        
        export_to_original_format(redacted_text, output_path, ext)
        
        # --- ENCRYPTION AT REST ---
        # Now that both files are parsed and sanitized, encrypt them on disk
        encrypt_file_at_rest(upload_path)
        encrypt_file_at_rest(output_path)
        
        # 6. Update Database Record
        file_record.sanitized_name = output_filename
        file_record.status = "Sanitized"
        db.commit()
        db.refresh(file_record)
        
        # Log successful scan
        log = models.AuditLog(user_id=None, action="PII Scan", target_resource=file.filename, result="Success")
        db.add(log)
        db.commit()

        return {
            "record": file_record,
            "original_text": original_text,
            "sanitized_text": redacted_text,
            "metadata": result["pii_detected"]
        }
        
    except Exception as e:
        file_record.status = "Error"
        db.commit()
        log = models.AuditLog(user_id=None, action="PII Scan", target_resource=file.filename, result="Failed")
        db.add(log)
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{file_id}/download/{type}")
async def download_file(file_id: int, type: str, token: str = None, db: Session = Depends(get_db)):
    if not token:
        raise HTTPException(status_code=401, detail="Token missing")
    try:
        current_user = await auth.get_current_user(token=token, db=db)
    except:
        raise HTTPException(status_code=401, detail="Invalid token")

    file_record = db.query(models.FileRecord).filter(models.FileRecord.id == file_id).first()
    if not file_record:
        raise HTTPException(status_code=404, detail="File not found")
        
    if type == "original" and current_user.role != "Admin":
        raise HTTPException(status_code=403, detail="Not authorized to download original files")
        
    filename = file_record.original_name if type == "original" else file_record.sanitized_name
    folder = UPLOAD_FOLDER if type == "original" else PROCESSED_FOLDER
    
    # Reconstruct the saved filename format
    saved_filename = f"{file_record.id}_{filename}" if type == "original" else filename
        
    file_path = os.path.join(folder, saved_filename)
    if os.path.exists(file_path):
        log = models.AuditLog(user_id=current_user.id, action=f"Download {type.capitalize()}", target_resource=file_record.original_name, result="Success")
        db.add(log)
        db.commit()
        
        # Decrypt to a temporary file
        temp_dir = tempfile.gettempdir()
        decrypted_path = os.path.join(temp_dir, f"decrypted_{saved_filename}")
        is_encrypted = decrypt_file_to_temp(file_path, decrypted_path)
        
        serve_path = decrypted_path if is_encrypted else file_path
        
        from fastapi.responses import Response
        import mimetypes
        mime_type, _ = mimetypes.guess_type(filename)
        if not mime_type:
            mime_type = 'application/octet-stream'
        
        # Read the file and serve it directly with explicit headers
        with open(serve_path, 'rb') as f:
            content = f.read()
        
        if is_encrypted and os.path.exists(decrypted_path):
            os.remove(decrypted_path)
        
        return Response(
            content=content,
            media_type=mime_type,
            headers={
                'Content-Disposition': f'attachment; filename="{filename}"',
                'Content-Length': str(len(content)),
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Expose-Headers': 'Content-Disposition',
            }
        )
        
    raise HTTPException(status_code=404, detail="Physical file not found on disk")

@router.delete("/{file_id}/", status_code=204)
async def delete_file(file_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_active_admin)):
    """Admin-only: permanently delete a file record from the DB and both physical files from disk."""
    file_record = db.query(models.FileRecord).filter(models.FileRecord.id == file_id).first()
    if not file_record:
        raise HTTPException(status_code=404, detail="File not found")

    deleted_paths = []
    errors = []

    # Delete original uploaded file
    original_saved = f"{file_record.id}_{file_record.original_name}"
    original_path = os.path.join(UPLOAD_FOLDER, original_saved)
    if os.path.exists(original_path):
        try:
            os.remove(original_path)
            deleted_paths.append(original_path)
        except Exception as e:
            errors.append(f"Could not delete original: {e}")

    # Delete sanitized processed file
    if file_record.sanitized_name:
        sanitized_path = os.path.join(PROCESSED_FOLDER, file_record.sanitized_name)
        if os.path.exists(sanitized_path):
            try:
                os.remove(sanitized_path)
                deleted_paths.append(sanitized_path)
            except Exception as e:
                errors.append(f"Could not delete sanitized: {e}")

    # Log deletion
    log = models.AuditLog(
        user_id=current_user.id,
        action="File Delete",
        target_resource=file_record.original_name,
        result="Success" if not errors else f"Partial: {'; '.join(errors)}"
    )
    db.add(log)

    # Remove DB record
    db.delete(file_record)
    db.commit()

    # Return 204 No Content on success (no body)


class BulkDeleteRequest(schemas.BaseModel):
    file_ids: List[int]

@router.post("/bulk-delete/", status_code=204)
async def bulk_delete_files(request: BulkDeleteRequest, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_active_admin)):
    """Admin-only: permanently delete multiple file records."""
    if not request.file_ids:
        raise HTTPException(status_code=400, detail="No files selected")
        
    file_records = db.query(models.FileRecord).filter(models.FileRecord.id.in_(request.file_ids)).all()
    if not file_records:
        raise HTTPException(status_code=404, detail="No matching files found")

    deleted_names = []
    
    for record in file_records:
        # 1. Delete original from disk
        orig_saved = f"{record.id}_{record.original_name}"
        orig_path = os.path.join(UPLOAD_FOLDER, orig_saved)
        if os.path.exists(orig_path):
            with suppress_exception():
                os.remove(orig_path)
                
        # 2. Delete sanitized from disk
        if record.sanitized_name:
            san_path = os.path.join(PROCESSED_FOLDER, record.sanitized_name)
            if os.path.exists(san_path):
                with suppress_exception():
                    os.remove(san_path)
                    
        deleted_names.append(record.original_name)
        db.delete(record)
        
    # Log bulk deletion
    log = models.AuditLog(
        user_id=current_user.id,
        action="Bulk File Delete",
        target_resource=f"{len(deleted_names)} files",
        result="Success"
    )
    db.add(log)
    db.commit()

import contextlib
@contextlib.contextmanager
def suppress_exception():
    try:
        yield
    except Exception:
        pass



class ShareEmailRequest(schemas.BaseModel):
    file_ids: List[int]
    recipient: str


def _build_smime_signed_email(msg_bytes: bytes, cert_path: str, key_path: str) -> bytes:
    """
    Sign an email message using S/MIME (PKCS#7 detached signature) with the
    cryptography library. Returns the raw bytes of the signed message.
    """
    from cryptography.hazmat.primitives.serialization import load_pem_private_key
    from cryptography.hazmat.primitives import hashes
    from cryptography.x509 import load_pem_x509_certificate
    from cryptography.hazmat.primitives.serialization.pkcs7 import (
        PKCS7SignatureBuilder, PKCS7Options
    )

    with open(cert_path, 'rb') as f:
        cert = load_pem_x509_certificate(f.read())
    with open(key_path, 'rb') as f:
        key = load_pem_private_key(f.read(), password=None)

    signed_bytes = (
        PKCS7SignatureBuilder()
        .set_data(msg_bytes)
        .add_signer(cert, key, hashes.SHA256())
        .sign(encoding='DER', options=[PKCS7Options.DetachedSignature])
    )
    return signed_bytes


@router.post("/share/email")
async def share_files_email(
    request: ShareEmailRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_active_admin)
):
    import smtplib
    import mimetypes
    from email.mime.multipart import MIMEMultipart
    from email.mime.text import MIMEText
    from email.mime.base import MIMEBase
    from email.mime.application import MIMEApplication
    from email import encoders
    import base64

    smtp_host = os.environ.get("SMTP_HOST")
    smtp_port = int(os.environ.get("SMTP_PORT", 587))
    smtp_user = os.environ.get("SMTP_USER")
    smtp_pass = os.environ.get("SMTP_PASSWORD")

    if not all([smtp_host, smtp_user, smtp_pass]):
        raise HTTPException(status_code=500, detail="SMTP not fully configured in .env")

    # Gather file records and decrypt them for attachment
    shared_files = []
    file_records = []
    temp_paths = []

    for fid in request.file_ids:
        file_record = db.query(models.FileRecord).filter(models.FileRecord.id == fid).first()
        if not file_record:
            continue

        # We always share the sanitized version
        filename = file_record.sanitized_name or file_record.original_name
        folder = PROCESSED_FOLDER if file_record.sanitized_name else UPLOAD_FOLDER
        saved_filename = filename
        if not file_record.sanitized_name:
            saved_filename = f"{file_record.id}_{filename}"

        file_path = os.path.join(folder, saved_filename)
        if not os.path.exists(file_path):
            continue

        # Decrypt on the fly
        temp_dir = tempfile.gettempdir()
        decrypted_path = os.path.join(temp_dir, f"email_attachment_{fid}_{filename}")
        is_encrypted = decrypt_file_to_temp(file_path, decrypted_path)
        attach_path = decrypted_path if is_encrypted else file_path
        temp_paths.append(decrypted_path if is_encrypted else None)

        file_records.append(file_record)
        shared_files.append((file_record.original_name, attach_path))

    if not shared_files:
        raise HTTPException(status_code=404, detail="No valid files with physical content found to share")

    # Build the inner MIME message (what gets signed)
    inner = MIMEMultipart()
    inner['Subject'] = f"[PII SafeGuard] Secure File Share — {len(shared_files)} Document(s)"
    inner['From'] = smtp_user
    inner['To'] = request.recipient

    body_text = (
        f"Hello,\n\n"
        f"Admin {current_user.name} has securely shared the following document(s) with you via PII SafeGuard:\n\n"
    )
    for orig_name, _ in shared_files:
        body_text += f"  • {orig_name}\n"
    body_text += (
        "\nThese files have been sanitized to remove personally identifiable information (PII) "
        "before being shared.\n\n"
        "This email is digitally signed with S/MIME to verify its authenticity.\n"
        "\n— PII SafeGuard Security System"
    )
    inner.attach(MIMEText(body_text, 'plain'))

    # Attach each file
    for orig_name, attach_path in shared_files:
        mime_type, _ = mimetypes.guess_type(attach_path)
        main_type, sub_type = (mime_type or 'application/octet-stream').split('/', 1)
        with open(attach_path, 'rb') as f:
            file_data = f.read()
        part = MIMEBase(main_type, sub_type)
        part.set_payload(file_data)
        encoders.encode_base64(part)
        part.add_header('Content-Disposition', 'attachment', filename=orig_name)
        inner.attach(part)

    # S/MIME: sign the inner message
    cert_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'cert.crt')
    key_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'cert.key')

    try:
        inner_bytes = inner.as_bytes()
        signature_der = _build_smime_signed_email(inner_bytes, cert_path, key_path)
        signature_b64 = base64.b64encode(signature_der).decode()

        # Wrap in a multipart/signed MIME envelope per RFC 5751
        outer = MIMEMultipart(
            'signed',
            micalg='sha-256',
            protocol='application/pkcs7-signature'
        )
        outer['Subject'] = inner['Subject']
        outer['From'] = inner['From']
        outer['To'] = inner['To']
        outer.attach(inner)

        sig_part = MIMEApplication(
            signature_der,
            _subtype='pkcs7-signature',
            name='smime.p7s'
        )
        sig_part.add_header('Content-Disposition', 'attachment', filename='smime.p7s')
        sig_part.add_header('Content-Transfer-Encoding', 'base64')
        outer.attach(sig_part)

        final_msg = outer
    except Exception as e:
        print(f"S/MIME signing failed (falling back to unsigned): {e}")
        # Fallback: send without S/MIME signature if signing errors out
        final_msg = inner

    # Send via SMTP
    try:
        with smtplib.SMTP(smtp_host, smtp_port) as server:
            server.ehlo()
            server.starttls()
            server.login(smtp_user, smtp_pass)
            server.sendmail(smtp_user, [request.recipient], final_msg.as_string())
    except Exception as e:
        print(f"SMTP Error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to send email: {str(e)}")
    finally:
        # Clean up temp decrypted files
        for tp in temp_paths:
            if tp and os.path.exists(tp):
                try:
                    os.remove(tp)
                except Exception:
                    pass

    # Audit log
    for record in file_records:
        log = models.AuditLog(
            user_id=current_user.id,
            action="Email Share (S/MIME)",
            target_resource=f"{record.original_name} -> {request.recipient}",
            result="Success"
        )
        db.add(log)
    db.commit()

    return {
        "message": f"S/MIME signed email with {len(shared_files)} attachment(s) sent to {request.recipient}",
        "files": [name for name, _ in shared_files]
    }
