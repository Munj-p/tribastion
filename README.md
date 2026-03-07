# PII SafeGuard

**PII SafeGuard** is a comprehensive, full-stack cybersecurity command center designed to automatically detect, redact, and securely store sensitive Personally Identifiable Information (PII) from user-uploaded documents.

Built with **FastAPI** on the backend and **React** (Vite + TailwindCSS) on the frontend, it provides a premium, role-based access control (RBAC) environment for security operators to manage data compliance.

---

## 🏗️ System Architecture

The application is split into two primary domains communicating via RESTful JSON APIs running over local HTTPS.

### Backend (`/`)
- **Framework**: FastAPI (Python 3.12)
- **Database**: SQLite (`pii_safeguard.db`) managed via SQLAlchemy.
- **Security**: `passlib` (Bcrypt) for hashing, `python-jose` for JWT, `cryptography` for encryption-at-rest.
- **Core Engine**: Microsoft Presidio for high-accuracy PII detection.

### Frontend (`/pii-safeguard-ui/`)
- **Framework**: React 19 + Vite
- **Styling**: TailwindCSS v4 + Lucide Icons.
- **Animation**: Framer Motion for cybersecurity-themed transitions.

---

## 🚀 Getting Started (End-to-End Setup)

Follow these steps to deploy a local instance of PII SafeGuard.

### 1. Prerequisites
- **Node.js** (v18+)
- **Python** (v3.12+)
- **Tesseract OCR**: Required for image-based PII detection.
  - Linux: `sudo apt install tesseract-ocr`
  - macOS: `brew install tesseract`

### 2. Security Infrastructure (SSL Certificates)
The platform requires HTTPS for secure browser APIs (Clipboard, Crypto). Generate self-signed certificates in the root directory:

```bash
openssl req -x509 -newkey rsa:4096 -keyout cert.key -out cert.crt -days 365 -nodes -subj "/C=US/ST=State/L=City/O=Organization/OU=Unit/CN=localhost"
```

### 3. Backend Setup

```bash
# Create a virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Download SpaCy NLP model
python3 -m spacy download en_core_web_sm

# Configure Environment
cp .env.example .env
```

### 4. Environment Configuration

Edit the `.env` file with the following required security and integration keys:

#### 🔐 JWT Authentication
Generate a secure secret key for signing session tokens:
```bash
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```
Paste the output into `JWT_SECRET`.

#### 🛡️ VirusTotal Integration (Optional)
Used for automated malware scanning of uploaded files.
1. Sign up/Log in at [VirusTotal](https://www.virustotal.com/gui/join-us).
2. Navigate to your **API Key** section.
3. Paste the key into `VT_API_KEY`.

#### 🔑 File Encryption-at-Rest
Documents are encrypted before storage. Generate a 32-byte Fernet key:
```bash
python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```
Paste the output into `FILE_ENCRYPTION_KEY`.

#### 📧 SMTP Configuration (Email Sharing)
Used to send redacted documents via the "Email Sharing" feature.
- **Host**: e.g., `smtp.gmail.com`
- **Port**: `587` (TLS)
- **User**: Your email address.
- **Password**: If using Gmail, generate an [App Password](https://myaccount.google.com/apppasswords).

### 5. Initialize & Start Backend

```bash
# Initialize Database (Creates tables and default Admin)
python3 init_db.py

# Start the API
uvicorn pii_detection.api:app --reload --host 0.0.0.0 --port 8000 --ssl-keyfile cert.key --ssl-certfile cert.crt
```

### 6. Start Frontend

```bash
cd pii-safeguard-ui

# Install Node dependencies
npm install

# Start the Frontend
npm run dev -- --host --port 5173
```

---

## 🔒 Access Credentials

Access the platform at `https://localhost:5173`.

- **Admin Access**: `admin@piisafeguard.com` / `admin`
- **Standard Access**: `standard@piisafeguard.com` / `standard`

*(Note: Standard users can be managed via the Identity Control panel in the Admin dashboard)*

---

## 🧬 PII Processing Modes

The platform supports three transformation modes, selectable during file upload:

| Mode | Description | Example |
|------|-------------|---------|
| **Redact** | Replaces PII with entity-type labels | `My name is [PERSON]` |
| **Mask** | Partially obfuscates, preserving format hints | `r***@example.com`, `98******10` |
| **Tokenize** | Replaces with unique, consistent tokens | `TOKEN_707B6A1C` |

---

## 📂 Project Cleanup & Deployment
- Temporary uploads are stored in `/uploads`.
- Sanitized results are stored in `/processed`.
- Both directories are included in `.gitignore` to prevent sensitive data leaks.
- Always use `init_db.py` to reset the environment for testing.
