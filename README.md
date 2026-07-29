# 🎙️ EchoScript — Speech Recognition Platform

EchoScript is an AI-powered speech recognition platform that converts audio files and live recordings into text using **OpenAI Whisper**.

## ✨ Key Features

- Audio upload with drag & drop
- Live audio recording
- Whisper AI transcription
- Automatic/manual language detection
- Copy and download transcripts
- Transcription history
- Analytics and dashboard statistics
- Profile and settings
- Dark mode
- Loading states and error handling

## 🛠️ Tech Stack

**Frontend:** React, Vite, JavaScript, CSS, Lucide React

**Backend:** Python, FastAPI, Uvicorn, OpenAI Whisper, SQLite, FFmpeg

## 🏗️ Architecture

```text
React Frontend
      │
      │ REST API
      ▼
FastAPI Backend
      │
      ├── Whisper AI
      ├── SQLite
      └── FFmpeg
```

## 📁 Project Structure

```text
whisper-deck-project/
├── backend/
│   ├── Fastapi_app.py
│   ├── requirements.txt
│   └── ...
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   └── package.json
└── README.md
```

## 🚀 Setup

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
brew install ffmpeg
uvicorn Fastapi_app:app --reload --port 8000
```

Backend: `http://127.0.0.1:8000`

API Docs: `http://127.0.0.1:8000/docs`

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## 🔌 Main API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/transcribe` | Transcribe audio |
| GET | `/dashboard-stats` | Dashboard statistics |
| GET | `/history` | Get transcription history |
| DELETE | `/history/{id}` | Delete history item |
| DELETE | `/history/clear/all` | Clear all history |
| GET | `/analytics` | Get analytics |
| GET/PUT | `/profile` | Manage profile |
| GET/PUT | `/settings` | Manage settings |

## 🎙️ Transcription Workflow

```text
Upload / Record Audio
        ↓
React Frontend
        ↓
FastAPI /transcribe
        ↓
Whisper AI
        ↓
Transcript
        ↓
Copy / Download / History
```

## 🌍 Supported Languages

- Auto Detect
- English
- German
- French
- Spanish

## ⚠️ Troubleshooting

**Backend connection error:**

```bash
uvicorn Fastapi_app:app --reload --port 8000
```

Check:

`http://127.0.0.1:8000/docs`

**FFmpeg error:**

```bash
ffmpeg -version
```

On macOS:

```bash
brew install ffmpeg
```

**Microphone not working:**  
Allow microphone access for `localhost` in the browser and reload the application.

## 📌 Project Status

- ✅ React Dashboard
- ✅ FastAPI Backend
- ✅ Whisper AI Transcription
- ✅ Audio Upload & Drag & Drop
- ✅ Live Recording
- ✅ Language Detection
- ✅ Transcript Copy & Download
- ✅ History Management
- ✅ Analytics
- ✅ Profile & Settings
- ✅ Dark Mode
- ✅ Error Handling

## 🔮 Future Improvements

- User authentication
- More language support
- Timestamped transcripts
- SRT/VTT export
- PDF/DOCX export
- Speaker diarization
- Real-time transcription
- Docker deployment
- PostgreSQL production database

## 👨‍💻 Project

**EchoScript — AI-powered Speech Recognition Platform**

Built with **React + FastAPI + OpenAI Whisper + SQLite**.
