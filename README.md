# FILE: README.md
# 🔐 StegoVault — Image Steganography for Data Privacy and Security

> **Final Year Major Project** — Hybrid Cryptography + LSB Image Steganography  
> Hide AES-256-GCM encrypted secrets inside images, extract and decrypt them with a password.

---

## 📐 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  React + Vite Frontend (port 5173)                              │
│  Pages: Login · Register · Encode · Decode · History · Metrics  │
└────────────────────────┬────────────────────────────────────────┘
                         │ HTTP (REST, multipart/form-data)
                         │ Authorization: Bearer <JWT>
┌────────────────────────▼────────────────────────────────────────┐
│  FastAPI Backend (port 8000)                                    │
│  /auth  /encode  /decode  /jobs  /download                      │
│                                                                  │
│  ┌─────────────┐  ┌───────────────────┐  ┌──────────────────┐  │
│  │  crypto.py  │  │ steganography.py  │  │ image_metrics.py │  │
│  │ AES-256-GCM │  │  LSB embed/extract│  │  PSNR · MSE      │  │
│  │ PBKDF2-SHA  │  │  Payload header   │  │  Histograms      │  │
│  └─────────────┘  └───────────────────┘  └──────────────────┘  │
└────────────────────────┬────────────────────────────────────────┘
                         │ SQLAlchemy ORM
          ┌──────────────┴──────────────┐
          ▼                             ▼
  MySQL Database                  File Storage
  users, jobs, artifacts,         storage/uploads/
  metrics, audit_logs             storage/outputs/
```

See `docs/architecture.mermaid` for the full diagram (render with Mermaid Live Editor).

---

## 🔒 Security Design

### Cryptography Pipeline

```
Password ──PBKDF2-HMAC-SHA256──► 256-bit AES key
         (310,000 iterations)     │
         16-byte random salt ─────┘
                                  │
Plaintext ──────────────────► AES-256-GCM ──► ciphertext + auth tag
                              12-byte nonce
```

### Payload Header Format

```
Offset  Size    Field
──────  ──────  ─────────────────────────────
0       4       Magic bytes: b'STGX'
4       1       Version: 0x01
5       1       Payload type: 0x01=TEXT, 0x02=FILE
6       2       Filename length (uint16, big-endian)
8       fn_len  Original filename (UTF-8)
8+fn    4       Encrypted payload length (uint32, big-endian)
12+fn   N       Encrypted payload = salt(16) + nonce(12) + tag+ciphertext
```

### LSB Steganography

- Each pixel channel (R, G, B) has its least significant bit overwritten with 1 payload bit
- Alpha channel is **preserved unchanged** for RGBA images
- A 1920×1080 PNG can hold ≈ 777 KB of payload
- Visual change is imperceptible (PSNR typically > 50 dB)

---

## 🗂️ Project Structure

```
steganography-project/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, routes
│   │   ├── config.py            # Settings (pydantic-settings)
│   │   ├── database.py          # SQLAlchemy engine + session
│   │   ├── models/
│   │   │   └── models.py        # User, Job, Artifact, Metrics, AuditLog
│   │   ├── schemas/
│   │   │   └── schemas.py       # Pydantic request/response models
│   │   ├── routers/
│   │   │   ├── auth.py          # POST /auth/register, /auth/login, GET /auth/me
│   │   │   ├── encode.py        # POST /encode
│   │   │   ├── decode.py        # POST /decode
│   │   │   ├── jobs.py          # GET /jobs, /jobs/{id}
│   │   │   └── download.py      # GET /download/{artifact_id}
│   │   ├── core/
│   │   │   ├── security.py      # JWT, password hashing, get_current_user
│   │   │   ├── crypto.py        # AES-256-GCM encrypt/decrypt
│   │   │   ├── steganography.py # LSB embed/extract + payload builder
│   │   │   └── image_metrics.py # PSNR, MSE, histogram
│   │   └── utils/
│   │       ├── storage.py       # File I/O helpers
│   │       └── audit.py         # Audit log writer
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/
│   │       └── 0001_initial_schema.py
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx              # Routing
│   │   ├── index.css            # Tailwind + custom CSS
│   │   ├── api/
│   │   │   └── client.js        # Axios API client
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # JWT auth state
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── FileDropzone.jsx
│   │   └── pages/
│   │       ├── Login.jsx
│   │       ├── Register.jsx
│   │       ├── Encode.jsx
│   │       ├── Decode.jsx
│   │       ├── History.jsx
│   │       └── MetricsDashboard.jsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
├── docs/
│   └── architecture.mermaid
└── README.md
```

---

## 🚀 Setup & Run

### Prerequisites

- Python 3.11+
- Node.js 18+
- MySQL 8.0+

### 1. Database Setup

```sql
CREATE DATABASE steganodb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'stegouser'@'localhost' IDENTIFIED BY 'yourpassword';
GRANT ALL PRIVILEGES ON steganodb.* TO 'stegouser'@'localhost';
FLUSH PRIVILEGES;
```

### 2. Backend

```bash
cd backend

# Copy and configure environment
cp .env.example .env
# Edit .env: set DATABASE_URL and SECRET_KEY

# Create virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run Alembic migrations
alembic upgrade head

# Start server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API docs available at: http://localhost:8000/docs

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App available at: http://localhost:5173

---

## 🎯 Demo Workflow

1. **Register** a new account at `/register`
2. **Login** at `/login`
3. **Encode**: Upload a PNG cover image → choose Text or File input → enter a strong password → click "Encrypt & Embed" → download the stego PNG
4. **Decode**: Upload the stego PNG → enter the same password → receive the original message or file
5. **History**: View all past jobs with status, type, and download links
6. **Metrics**: Inspect PSNR, MSE, embedding ratio, and channel histograms

---

## 📊 Evaluation Metrics

| Metric | Description | Expected Range (LSB) |
|--------|-------------|---------------------|
| PSNR   | Peak Signal-to-Noise Ratio (dB) | > 50 dB (imperceptible) |
| MSE    | Mean Squared Error per pixel | < 0.1 |
| Embed Ratio | payload / capacity | depends on image size |
| Histogram | Per-channel pixel distribution | Near-identical to original |

---

## 🧪 Module Explanations (for Viva)

### `crypto.py`
Implements **AES-256-GCM** authenticated encryption.  
Key derivation uses **PBKDF2-HMAC-SHA256** with 310,000 iterations and a 16-byte random salt — making brute-force attacks computationally infeasible. GCM mode provides both confidentiality and integrity (via authentication tag), so any tampering is detected during decryption.

### `steganography.py`
Implements **LSB (Least Significant Bit)** steganography.  
Each pixel channel is modified by replacing its LSB with 1 bit of the encrypted payload. A structured 12-byte header with magic bytes, version, payload type, filename length, and payload length enables robust extraction and validation. Alpha channels are preserved to maintain transparency.

### `image_metrics.py`
Computes **PSNR** and **MSE** between original and stego images to quantify imperceptibility. Per-channel histograms (R, G, B) are computed for visual comparison. A PSNR > 40 dB indicates the stego image is virtually indistinguishable from the original.

### JWT Authentication
Uses **HS256-signed JWTs** with configurable expiry. Passwords are hashed with **bcrypt** (work factor auto-adjusted). The `get_current_user` dependency protects all sensitive endpoints.

---

## ⚠️ Limitations & Recommendations

- **PNG strongly recommended** over JPEG — JPEG's lossy compression destroys LSB data
- **Max payload size**: 200 KB by default (configurable via `MAX_PAYLOAD_BYTES` in `.env`)
- **No multi-bit LSB**: Only 1 LSB per channel is used for maximum imperceptibility
- This project is for **educational purposes** — production use requires additional hardening

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts, Framer Motion |
| Backend | Python 3.11, FastAPI, Uvicorn |
| Auth | JWT (python-jose), bcrypt (passlib) |
| Cryptography | AES-256-GCM via `cryptography` library |
| Steganography | NumPy + Pillow LSB manipulation |
| Database | MySQL 8, SQLAlchemy 2, Alembic |
| Storage | Local filesystem (UUID-named files) |
