from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String, default="Standard")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    files = relationship("FileRecord", back_populates="uploader")
    audit_logs = relationship("AuditLog", back_populates="user")

class FileRecord(Base):
    __tablename__ = "file_records"

    id = Column(Integer, primary_key=True, index=True)
    original_name = Column(String, index=True)
    sanitized_name = Column(String, index=True, nullable=True)
    file_type = Column(String)
    uploader_id = Column(Integer, ForeignKey("users.id"))
    status = Column(String) # Uploaded, Scanning, Sanitized, Error
    vt_score = Column(Float, nullable=True) # VirusTotal malicious score ratio
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    uploader = relationship("User", back_populates="files")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Nullable for system actions or failed logins
    action = Column(String) # e.g., File Upload, PII Scan, Download Sanitized, User Created
    target_resource = Column(String, nullable=True)
    ip_address = Column(String, nullable=True)
    result = Column(String) # Success, Failed

    user = relationship("User", back_populates="audit_logs")
