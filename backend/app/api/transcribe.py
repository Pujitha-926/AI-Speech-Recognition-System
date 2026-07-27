import os
import shutil
from typing import Optional
from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from transcriber.whisper_engine import transcribe_audio  # Your engine module

router = APIRouter(prefix="/api", tags=["Transcription"])

UPLOAD_DIR = "./uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@router.post("/transcribe")
async def transcribe_file(file: UploadFile = File(...), language: Optional[str] = Form(None)):
    # Validate file extension
    allowed_extensions = [".wav", ".mp3", ".m4a", ".ogg", ".flac"]
    file_ext = os.path.splitext(file.filename)[1].lower()
    
    if file_ext not in allowed_extensions:
        raise HTTPException(status_code=400, detail="Unsupported audio format")

    file_path = os.path.join(UPLOAD_DIR, file.filename)
    
    # Save file locally
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        result = transcribe_audio(file_path, language=language)
        return {
            "filename": file.filename,
            "text": result.get("text", ""),
            "duration": result.get("duration", 0),
            "language": result.get("language", "auto")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")