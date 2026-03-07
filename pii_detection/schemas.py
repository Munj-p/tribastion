from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime

# --- Token Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

# --- User Schemas ---
class UserBase(BaseModel):
    name: str
    email: EmailStr
    role: str = "Standard"

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True

# --- FileRecord Schemas ---
class FileRecordBase(BaseModel):
    original_name: str
    file_type: str
    status: str

class FileRecordResponse(FileRecordBase):
    id: int
    sanitized_name: Optional[str]
    uploader_id: int
    vt_score: Optional[float]
    created_at: datetime
    uploader_name: Optional[str] = None # Calculated field to send frontend username

    class Config:
        from_attributes = True

# --- AuditLog Schemas ---
class AuditLogResponse(BaseModel):
    id: int
    timestamp: datetime
    user_id: Optional[int]
    action: str
    target_resource: Optional[str]
    ip_address: Optional[str]
    result: str
    user_name: Optional[str] = None # Calculated field

    class Config:
        from_attributes = True

# --- PII Schemas ---
class DetectRequest(BaseModel):
    text: str
    mode: str = "redact" # redact, mask, tokenize

class PiiEntity(BaseModel):
    type: str
    value: str

class DetectResponse(BaseModel):
    pii_detected: List[PiiEntity]
    redacted_text: str
