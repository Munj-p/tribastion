from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List, Optional
from .. import auth, models, schemas
from ..database import get_db

router = APIRouter(prefix="/audit", tags=["audit"])

@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db), current_user: models.User = Depends(auth.get_current_active_admin)):
    total_files = db.query(models.FileRecord).count()
    pending_scans = db.query(models.FileRecord).filter(models.FileRecord.status == "Scanning").count()
    active_users = db.query(models.User).filter(models.User.role == "Standard").count()
    
    # We don't have a dedicated table for PII Entities yet, so we'll mock the breakdown for now, 
    # but we will pull the activity feed from the real AuditLog table.
    
    logs = db.query(models.AuditLog).order_by(models.AuditLog.timestamp.desc()).limit(5).all()
    activity_feed = []
    for log in logs:
        activity_feed.append({
            "id": log.id,
            "user": log.user.name if log.user else "System",
            "action": log.action,
            "resource": log.target_resource or "",
            "time": log.timestamp.strftime("%Y-%m-%d %H:%M")
        })
        
    return {
        "stats": {
            "totalFiles": total_files,
            "totalPii": total_files * 14, # Mock value representing average PII per file
            "pendingScans": pending_scans,
            "activeUsers": active_users
        },
        "activityFeed": activity_feed,
        "piiEntityBreakdown": [
            { "name": "PERSON", "value": 892, "color": "#E91E8C" },
            { "name": "EMAIL", "value": 654, "color": "#00D4FF" },
            { "name": "PHONE", "value": 512, "color": "#00C896" },
            { "name": "AADHAAR", "value": 234, "color": "#FFB347" },
            { "name": "PAN", "value": 189, "color": "#FF5A5F" }
        ]
    }

@router.get("/", response_model=List[schemas.AuditLogResponse])
def get_audit_logs(
    action: Optional[str] = None, 
    user_id: Optional[int] = None,
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(auth.get_current_active_admin)
):
    query = db.query(models.AuditLog)
    
    if action:
        query = query.filter(models.AuditLog.action.ilike(f"%{action}%"))
    if user_id:
        query = query.filter(models.AuditLog.user_id == user_id)
        
    logs = query.order_by(models.AuditLog.timestamp.desc()).offset(skip).limit(limit).all()
    
    # Populate username
    for log in logs:
        if log.user:
            log.user_name = log.user.name
        else:
            log.user_name = "System"
            
    return logs
