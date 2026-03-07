import os
import sys
from dotenv import load_dotenv

load_dotenv()
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request
from fastapi.responses import JSONResponse
from .database import engine, Base
from .routers import auth, users, files, audit
from . import schemas

# Add parent directory to path to import file_processor
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="PII Detection API")

# Add CORS middleware for the React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        response.headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self' 'unsafe-inline'; object-src 'none';"
        return response

class LimitUploadSizeMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, max_upload_size: int):
        super().__init__(app)
        self.max_upload_size = max_upload_size

    async def dispatch(self, request: Request, call_next):
        if request.url.path == "/files/upload" and request.method == "POST":
            # Protect against buffer overflows by limiting content length
            content_length = request.headers.get("content-length")
            if content_length and int(content_length) > self.max_upload_size:
                return JSONResponse(
                    status_code=413,
                    content={"detail": f"Payload Too Large. Max size is {self.max_upload_size // (1024 * 1024)}MB"}
                )
        return await call_next(request)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(LimitUploadSizeMiddleware, max_upload_size=50 * 1024 * 1024) # 50 MB limit

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(files.router)
app.include_router(audit.router)

@app.post("/detect_pii", response_model=schemas.DetectResponse)
def detect_pii_endpoint(request: schemas.DetectRequest):
    from .core import detect_and_redact_pii
    result = detect_and_redact_pii(request.text, mode=request.mode)
    return result

@app.get("/")
def read_root():
    return {"message": "Welcome to PII Safeguard API"}
