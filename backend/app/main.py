from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api import auth, transcribe

app = FastAPI(title="EchoScript SaaS API", version="1.0.0")

# Enable CORS for Vite frontend (default port 5173 / 3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes
app.include_router(auth.router)
app.include_router(transcribe.router)

@app.get("/")
def root():
    return {"status": "ok", "message": "EchoScript API is running"}