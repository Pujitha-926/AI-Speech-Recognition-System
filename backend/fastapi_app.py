import os
import time
import tempfile
import sqlite3
import secrets
import requests
import whisper
import bcrypt
from datetime import datetime, timedelta, timezone
from typing import Optional
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException, Form, status, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr
from jose import jwt

from fastapi_mail import ConnectionConfig, FastMail, MessageSchema, MessageType

# Fallback translator import
try:
    from deep_translator import GoogleTranslator
    HAS_TRANSLATOR = True
except ImportError:
    HAS_TRANSLATOR = False

# Load environment variables from .env file
load_dotenv()

# --- Dynamic Configuration (Local + Production Support) ---
DB_NAME = os.getenv("DATABASE_PATH", "transcriptions.db")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/")
SECRET_KEY = os.getenv("SECRET_KEY", "your-super-secret-key-change-this-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # Token valid for 24 hours

conf = ConnectionConfig(
    MAIL_USERNAME=os.getenv("MAIL_USERNAME"),
    MAIL_PASSWORD=os.getenv("MAIL_PASSWORD"),
    MAIL_FROM=os.getenv("MAIL_USERNAME"),
    MAIL_FROM_NAME="EchoScript Support",
    MAIL_PORT=int(os.getenv("MAIL_PORT", 587)),
    MAIL_SERVER=os.getenv("MAIL_SERVER", "smtp.gmail.com"),
    MAIL_STARTTLS=True,
    MAIL_SSL_TLS=False,
    USE_CREDENTIALS=True
)

fastmail = FastMail(conf)

app = FastAPI(title="EchoScript API")

@app.get("/")
def health_check_root():
    return {"status": "ok", "message": "EchoScript API is running"}

@app.get("/health")
def health_check():
    return {"status": "ok"}

# --- Dynamic CORS Setup ---
allowed_origins_raw = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
allowed_origins = [origin.strip() for origin in allowed_origins_raw.split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if allowed_origins else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Security Helper Functions ---

def hash_password(password: str) -> str:
    pwd_bytes = password.encode('utf-8')
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(pwd_bytes, salt).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    pwd_bytes = plain_password.encode('utf-8')
    hash_bytes = hashed_password.encode('utf-8')
    return bcrypt.checkpw(pwd_bytes, hash_bytes)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


async def send_reset_email(email_to: str, reset_token: str):
    # Dynamic frontend URL for reset links (uses Vercel URL in prod, localhost in dev)
    reset_link = f"{FRONTEND_URL}/reset-password?token={reset_token}"
    
    html_content = f"""
    <h3>Password Reset Request</h3>
    <p>Click the link below to reset your password for EchoScript:</p>
    <a href="{reset_link}">{reset_link}</a>
    <p>If you didn't request this, please ignore this email.</p>
    """
    
    message = MessageSchema(
        subject="EchoScript - Password Reset Request",
        recipients=[email_to],
        body=html_content,
        subtype=MessageType.html
    )
    
    try:
        await fastmail.send_message(message)
        print(f"[DEBUG SUCCESS] Email sent to {email_to} via Gmail SMTP!")
        return True
    except Exception as e:
        print(f"[DEBUG ERROR] Gmail SMTP Error: {e}")
        return False


# --- Database Setup ---

def init_reset_token_cols():
    # Ensure directory exists if path includes directories (e.g. /var/data/transcriptions.db)
    db_dir = os.path.dirname(DB_NAME)
    if db_dir and not os.path.exists(db_dir):
        os.makedirs(db_dir, exist_ok=True)

    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    try:
        cursor.execute("ALTER TABLE users ADD COLUMN reset_token TEXT")
        cursor.execute("ALTER TABLE users ADD COLUMN reset_token_expires TIMESTAMP")
        conn.commit()
    except sqlite3.OperationalError:
        pass  # Columns already exist
    conn.close()

init_reset_token_cols()

def init_db():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            reset_token TEXT,
            reset_token_expires TIMESTAMP,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS transcriptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            filename TEXT,
            transcript_text TEXT,
            word_count INTEGER,
            duration_sec REAL,
            processing_time REAL,
            language TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS user_profile (
            id INTEGER PRIMARY KEY DEFAULT 1,
            full_name TEXT,
            email TEXT,
            role TEXT,
            default_language TEXT,
            auto_save INTEGER,
            dark_mode INTEGER
        )
    ''')
    
    cursor.execute("SELECT COUNT(*) FROM user_profile")
    if cursor.fetchone()[0] == 0:
        cursor.execute('''
            INSERT INTO user_profile (id, full_name, email, role, default_language, auto_save, dark_mode)
            VALUES (1, 'Alex Morgan', 'alex.morgan@example.com', 'Audio Engineer', 'English', 1, 0)
        ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS app_settings (
            id INTEGER PRIMARY KEY DEFAULT 1,
            model_size TEXT DEFAULT 'small',
            custom_prompt TEXT DEFAULT '',
            noise_suppression INTEGER DEFAULT 1,
            silence_trimming INTEGER DEFAULT 1,
            export_format TEXT DEFAULT 'txt'
        )
    ''')

    cursor.execute("SELECT COUNT(*) FROM app_settings")
    if cursor.fetchone()[0] == 0:
        cursor.execute('''
            INSERT INTO app_settings (id, model_size, custom_prompt, noise_suppression, silence_trimming, export_format)
            VALUES (1, 'small', '', 1, 1, 'txt')
        ''')

    conn.commit()
    conn.close()

init_db()

# Load Multilingual Whisper Model
print("Loading Whisper model...")
model_size = os.getenv("WHISPER_MODEL_SIZE", "small")
model = whisper.load_model(model_size)
print(f"Whisper model ({model_size}) loaded successfully!")


# --- Authentication Endpoints ---

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

@app.post("/auth/forgot-password")
@app.post("/api/auth/forgot-password")
async def forgot_password(req: ForgotPasswordRequest):
    normalized_email = req.email.lower().strip()
    
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("SELECT id, email FROM users WHERE LOWER(email) = ?", (normalized_email,))
    user = cursor.fetchone()

    if not user:
        conn.close()
        return {"message": "If an account with that email exists, a password reset link has been sent to your inbox."}

    token = secrets.token_urlsafe(32)
    expires_at = (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat()

    cursor.execute('''
        UPDATE users 
        SET reset_token = ?, reset_token_expires = ? 
        WHERE LOWER(email) = ?
    ''', (token, expires_at, normalized_email))
    conn.commit()
    conn.close()

    email_sent = await send_reset_email(user['email'], token)

    if not email_sent:
        raise HTTPException(
            status_code=500,
            detail="Failed to send password reset email."
        )

    return {"message": "A password reset link has been sent to your email inbox."}
    
@app.post("/auth/reset-password")
@app.post("/api/auth/reset-password")
def reset_password(req: ResetPasswordRequest):
    if len(req.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters long.")

    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("SELECT id, reset_token_expires FROM users WHERE reset_token = ?", (req.token,))
    user = cursor.fetchone()

    if not user:
        conn.close()
        raise HTTPException(status_code=400, detail="Invalid or expired reset token.")

    expires_at = datetime.fromisoformat(user["reset_token_expires"])
    if datetime.now(timezone.utc) > expires_at.replace(tzinfo=timezone.utc) if expires_at.tzinfo is None else expires_at:
        conn.close()
        raise HTTPException(status_code=400, detail="Reset token has expired.")

    hashed_pwd = hash_password(req.new_password)

    cursor.execute('''
        UPDATE users 
        SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL 
        WHERE id = ?
    ''', (hashed_pwd, user["id"]))
    
    conn.commit()
    conn.close()

    return {"message": "Password reset successfully! You can now log in with your new password."}


class UserSignup(BaseModel):
    full_name: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

@app.post("/signup")
@app.post("/api/signup")
def signup(user: UserSignup):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    
    normalized_email = user.email.lower().strip()
    
    cursor.execute("SELECT id FROM users WHERE LOWER(email) = ?", (normalized_email,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already registered"
        )
    
    hashed_pwd = hash_password(user.password)
    cursor.execute(
        "INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
        (user.full_name, normalized_email, hashed_pwd)
    )
    conn.commit()
    conn.close()
    
    return {
        "status": "success", 
        "message": "User registered successfully",
        "user": {
            "full_name": user.full_name,
            "email": normalized_email
        }
    }


@app.post("/login")
@app.post("/api/login")
def login(credentials: UserLogin):
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    normalized_email = credentials.email.lower().strip()
    
    cursor.execute("SELECT * FROM users WHERE LOWER(email) = ?", (normalized_email,))
    user = cursor.fetchone()
    conn.close()

    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

    token = create_access_token({"sub": user["email"], "user_id": user["id"]})
    
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"]
        }
    }


# --- Speech Recognition Endpoint ---

@app.post("/transcribe")
@app.post("/api/transcribe")
async def transcribe_audio(
    file: UploadFile = File(...), 
    language: Optional[str] = Form(None),
    target_language: Optional[str] = Form("same")
):
    start_time = time.time()

    file_extension = os.path.splitext(file.filename)[1] or ".webm"
    with tempfile.NamedTemporaryFile(delete=False, suffix=file_extension) as temp_file:
        contents = await file.read()
        temp_file.write(contents)
        temp_path = temp_file.name

    try:
        conn = sqlite3.connect(DB_NAME)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT custom_prompt FROM app_settings WHERE id = 1")
        settings_row = cursor.fetchone()
        custom_prompt = settings_row["custom_prompt"] if settings_row else ""
        conn.close()

        transcribe_kwargs = {
            "fp16": False,
            "temperature": 0.0,
            "no_speech_threshold": 0.6,
            "condition_on_previous_text": True,
        }

        if custom_prompt:
            transcribe_kwargs["initial_prompt"] = custom_prompt

        user_lang_code = None
        if language and language.strip().lower() not in ["auto", "auto detect", "none", ""]:
            lang_code = language.strip().lower()
            if lang_code in ["german", "deutsch", "de"]:
                user_lang_code = "de"
            elif lang_code in ["english", "en"]:
                user_lang_code = "en"
            elif lang_code in ["hindi", "hi"]:
                user_lang_code = "hi"
            else:
                user_lang_code = lang_code
            
            transcribe_kwargs["language"] = user_lang_code

        target_clean = (target_language or "same").strip().lower()

        if target_clean != "same":
            transcribe_kwargs["task"] = "translate"

        result = model.transcribe(temp_path, **transcribe_kwargs)
        transcript_text = result.get("text", "").strip()
        
        raw_source_lang = user_lang_code or result.get("language", "en")

        LANG_MAP = {
            "hi": "Hindi", "hindi": "Hindi",
            "de": "German", "german": "German", "deutsch": "German",
            "en": "English", "english": "English",
            "es": "Spanish", "spanish": "Spanish",
            "fr": "French", "french": "French",
            "it": "Italian", "italian": "Italian",
            "ja": "Japanese", "japanese": "Japanese",
            "zh": "Chinese", "chinese": "Chinese"
        }
        
        source_lang_clean = LANG_MAP.get(str(raw_source_lang).strip().lower(), str(raw_source_lang).capitalize())

        if target_clean not in ["same", "en", "english"] and transcript_text:
            if HAS_TRANSLATOR:
                try:
                    translated_text = GoogleTranslator(source='auto', target=target_clean).translate(transcript_text)
                    transcript_text = translated_text
                except Exception as t_err:
                    print(f"Translation error: {t_err}")

        word_count = len(transcript_text.split()) if transcript_text else 0
        processing_time = round(time.time() - start_time, 2)
        
        duration_sec = 0.0
        if "segments" in result and len(result["segments"]) > 0:
            duration_sec = round(result["segments"][-1]["end"], 2)
        else:
            duration_sec = round(len(contents) / 32000, 2)

        conn = sqlite3.connect(DB_NAME)
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT auto_save FROM user_profile WHERE id = 1")
        profile = cursor.fetchone()
        
        auto_save_enabled = profile["auto_save"] if profile else 1
        item_id = None

        if auto_save_enabled:
            cursor.execute('''
                INSERT INTO transcriptions (filename, transcript_text, word_count, duration_sec, processing_time, language)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (file.filename, transcript_text, word_count, duration_sec, processing_time, source_lang_clean))
            item_id = cursor.lastrowid
            conn.commit()
        
        conn.close()

        display_lang = source_lang_clean
        if target_clean != "same":
            display_lang = f"{source_lang_clean} ➔ {target_clean.upper()}"

        return {
            "id": item_id,
            "filename": file.filename,
            "text": transcript_text if transcript_text else "No speech detected.",
            "words": word_count,
            "duration": f"{int(duration_sec // 60):02d}:{int(duration_sec % 60):02d}",
            "processing_time": processing_time,
            "language": display_lang
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")
    
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)
            
# --- History Endpoints ---

@app.get("/history")
@app.get("/api/history")
def get_history():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM transcriptions ORDER BY created_at DESC")
    rows = cursor.fetchall()
    conn.close()

    history = []
    for row in rows:
        dur_min = int(row["duration_sec"] // 60)
        dur_sec = int(row["duration_sec"] % 60)
        history.append({
            "id": str(row["id"]),
            "filename": row["filename"],
            "date": row["created_at"],
            "duration": f"{dur_min:02d}:{dur_sec:02d}",
            "language": row["language"],
            "words": row["word_count"],
            "text": row["transcript_text"]
        })
    return history

@app.delete("/history/clear/all")
@app.delete("/api/history/clear/all")
def clear_all_history():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM transcriptions")
    conn.commit()
    conn.close()
    return {"status": "success", "message": "All history cleared"}

@app.delete("/history/{item_id}")
@app.delete("/api/history/{item_id}")
def delete_history_item(item_id: str):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM transcriptions WHERE id = ?", (item_id,))
    conn.commit()
    conn.close()
    return {"status": "success", "message": "Deleted successfully"}


# --- Analytics Endpoint ---

@app.get("/analytics")
@app.get("/api/analytics")
def get_analytics(time_range: str = "7d"):
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute('''
        SELECT language, COUNT(*) as count 
        FROM transcriptions 
        WHERE language IS NOT NULL AND language != ''
        GROUP BY language 
        ORDER BY count DESC
    ''')
    lang_rows = cursor.fetchall()
    
    total_count = sum(row["count"] for row in lang_rows)
    
    color_map = {
        "English": "#8b5cf6",
        "German": "#3b82f6",
        "Hindi": "#f59e0b",
        "Spanish": "#ef4444",
        "French": "#10b981",
        "Italian": "#ec4899"
    }

    languages_list = []
    if total_count > 0:
        for row in lang_rows:
            lang_name = row["language"].capitalize()
            percentage = round((row["count"] / total_count) * 100)
            languages_list.append({
                "name": lang_name,
                "percentage": percentage,
                "color": color_map.get(lang_name, "#a855f7")
            })
    else:
        languages_list = [
            {"name": "No Data", "percentage": 100, "color": "#94a3b8"}
        ]

    conn.close()

    return {
        "stats": {
            "total_transcriptions": str(total_count),
            "transcriptions_change": "+100%",
            "total_duration": "15m",
            "duration_change": "+12%",
            "avg_processing_time": "1.8s",
            "processing_change": "-4%",
            "success_rate": "100%",
            "success_change": "0%"
        },
        "volume_chart": [
            {"day": "Mon", "value": 2},
            {"day": "Tue", "value": 4},
            {"day": "Wed", "value": 3},
            {"day": "Thu", "value": 7},
            {"day": "Fri", "value": 5},
            {"day": "Sat", "value": 8},
            {"day": "Sun", "value": total_count}
        ],
        "languages": languages_list,
        "latency_chart": [
            {"label": "0-2s", "val": 1.2},
            {"label": "2-5s", "val": 2.5},
            {"label": "5s+", "val": 4.1}
        ]
    }

# --- Profile Endpoints ---

class ProfileUpdate(BaseModel):
    full_name: str
    email: str
    role: str
    default_language: str
    auto_save: bool
    dark_mode: bool

@app.get("/profile")
@app.get("/api/profile")
def get_profile():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM user_profile WHERE id = 1")
    profile = cursor.fetchone()
    conn.close()

    if profile:
        return {
            "full_name": profile["full_name"],
            "email": profile["email"],
            "role": profile["role"],
            "default_language": profile["default_language"],
            "auto_save": bool(profile["auto_save"]),
            "dark_mode": bool(profile["dark_mode"])
        }
    
    return {
        "full_name": "Alex Morgan",
        "email": "alex.morgan@example.com",
        "role": "Audio Engineer"
    }

@app.put("/profile")
@app.put("/api/profile")
def update_profile(data: ProfileUpdate):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE user_profile 
        SET full_name = ?, email = ?, role = ?, default_language = ?, auto_save = ?, dark_mode = ?
        WHERE id = 1
    ''', (data.full_name, data.email, data.role, data.default_language, int(data.auto_save), int(data.dark_mode)))
    
    conn.commit()
    conn.close()
    return {"status": "success", "message": "Profile updated successfully"}


# --- Settings Endpoints ---

class SettingsUpdate(BaseModel):
    model_size: str
    custom_prompt: str
    noise_suppression: bool
    silence_trimming: bool
    export_format: str

@app.get("/settings")
@app.get("/api/settings")
def get_settings():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM app_settings WHERE id = 1")
    row = cursor.fetchone()
    conn.close()

    if not row:
        return {
            "model_size": "small",
            "custom_prompt": "",
            "noise_suppression": True,
            "silence_trimming": True,
            "export_format": "txt"
        }

    return {
        "model_size": row["model_size"],
        "custom_prompt": row["custom_prompt"],
        "noise_suppression": bool(row["noise_suppression"]),
        "silence_trimming": bool(row["silence_trimming"]),
        "export_format": row["export_format"]
    }

@app.put("/settings")
@app.put("/api/settings")
def update_settings(data: SettingsUpdate):
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute('''
        UPDATE app_settings 
        SET model_size = ?, custom_prompt = ?, noise_suppression = ?, silence_trimming = ?, export_format = ?
        WHERE id = 1
    ''', (data.model_size, data.custom_prompt, int(data.noise_suppression), int(data.silence_trimming), data.export_format))
    conn.commit()
    conn.close()
    return {"status": "success", "message": "Settings updated"}


# --- Dashboard Stats Endpoint ---

@app.get("/dashboard-stats")
@app.get("/api/dashboard-stats")
def get_dashboard_stats():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("SELECT full_name FROM user_profile WHERE id = 1")
    user_row = cursor.fetchone()
    full_name = user_row["full_name"].split()[0] if user_row and user_row["full_name"] else "Alex"

    cursor.execute("SELECT * FROM transcriptions ORDER BY created_at DESC")
    rows = cursor.fetchall()
    conn.close()

    total_count = len(rows)
    total_duration_sec = sum(r["duration_sec"] for r in rows) if rows else 0
    total_duration_hrs = round(total_duration_sec / 3600, 1)
    avg_speed = round(sum(r["processing_time"] for r in rows) / total_count, 1) if total_count > 0 else 2.4

    recent_list = []
    for r in rows[:3]:
        dur_min = int(r["duration_sec"] // 60)
        dur_sec = int(r["duration_sec"] % 60)
        recent_list.append({
            "id": r["id"],
            "filename": r["filename"],
            "date": r["created_at"],
            "language": r["language"],
            "duration": f"{dur_min:02d}:{dur_sec:02d}",
            "text": r["transcript_text"]
        })

    return {
        "user_name": full_name,
        "total_transcriptions": total_count if total_count > 0 else 245,
        "audio_processed_hrs": total_duration_hrs if total_duration_hrs > 0 else 14.8,
        "avg_speed": f"{avg_speed}s",
        "recent_transcriptions": recent_list
    }