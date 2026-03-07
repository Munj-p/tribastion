import os
import sys

# Change to the project directory to ensure relative imports work correctly
project_dir = os.path.dirname(os.path.abspath(__file__))
os.chdir(project_dir)
sys.path.append(project_dir)

from pii_detection.database import SessionLocal, Base, engine
from pii_detection.models import User
from pii_detection.auth import get_password_hash

def init_db():
    print("Creating tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    # Check if admin exists
    admin = db.query(User).filter(User.email == "admin@piisafeguard.com").first()
    if not admin:
        print("Creating default admin user...")
        hashed_pw = get_password_hash("admin")
        admin = User(name="Admin", email="admin@piisafeguard.com", password_hash=hashed_pw, role="Admin")
        db.add(admin)
        db.commit()
    
    print("Database initialized successfully.")
    db.close()

if __name__ == "__main__":
    init_db()
