from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from .. import auth, models, schemas
from ..database import get_db
from sqlalchemy.orm import joinedload

router = APIRouter(prefix="/users", tags=["users"])

@router.get("/me", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(auth.get_current_user)):
    return current_user

@router.get("/", response_model=List[schemas.UserResponse])
def read_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_active_admin)):
    users = db.query(models.User).offset(skip).limit(limit).all()
    return users

@router.post("/", response_model=schemas.UserResponse)
def create_user(user: schemas.UserCreate, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_active_admin)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = auth.get_password_hash(user.password)
    db_user = models.User(name=user.name, email=user.email, password_hash=hashed_password, role=user.role)
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    log = models.AuditLog(user_id=current_user.id, action="User Created", target_resource=user.email, result="Success")
    db.add(log)
    db.commit()
    
    return db_user
    
@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_user(user_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_active_admin)):
    import os
    from .files import UPLOAD_FOLDER, PROCESSED_FOLDER

    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if db_user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    if db_user.role == "Admin":
        raise HTTPException(status_code=400, detail="Administrative accounts cannot be terminated remotely")
        
    user_email = db_user.email

    # 1. Handle associated files (Cascade Cleanup)
    user_files = db.query(models.FileRecord).filter(models.FileRecord.uploader_id == user_id).all()
    for file in user_files:
        # Delete original from disk
        original_saved = f"{file.id}_{file.original_name}"
        original_path = os.path.join(UPLOAD_FOLDER, original_saved)
        if os.path.exists(original_path):
            try:
                os.remove(original_path)
            except Exception:
                pass
        
        # Delete sanitized from disk
        if file.sanitized_name:
            sanitized_path = os.path.join(PROCESSED_FOLDER, file.sanitized_name)
            if os.path.exists(sanitized_path):
                try:
                    os.remove(sanitized_path)
                except Exception:
                    pass
        
        db.delete(file)

    # 2. Anonymize Audit Logs
    db.query(models.AuditLog).filter(models.AuditLog.user_id == user_id).update({"user_id": None})
    
    # 3. Delete the user
    db.delete(db_user)
    db.commit()
    
    log = models.AuditLog(user_id=current_user.id, action="User Deleted", target_resource=user_email, result="Success")
    db.add(log)
    db.commit()
    
    return None
