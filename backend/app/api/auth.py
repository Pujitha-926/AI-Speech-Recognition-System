from fastapi import APIRouter, HTTPException, status, Depends
from pydantic import BaseModel, EmailStr
from app.core.security import hash_password, verify_password, create_access_token

router = APIRouter(prefix="/auth", tags=["Authentication"])

# In-memory mock database (Replace with SQLAlchemy / PostgreSQL)
db_users = {}

class UserSignup(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

@router.post("/signup")
def signup(user: UserSignup):
    if user.email in db_users:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    db_users[user.email] = {
        "name": user.name,
        "email": user.email,
        "password": hash_password(user.password)
    }
    
    token = create_access_token({"sub": user.email})
    return {"access_token": token, "token_type": "bearer", "user": {"name": user.name, "email": user.email}}

@router.post("/login")
def login(credentials: UserLogin):
    user = db_users.get(credentials.email)
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    token = create_access_token({"sub": credentials.email})
    return {"access_token": token, "token_type": "bearer", "user": {"name": user["name"], "email": user["email"]}}

@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest):
    # Check if user exists (silently succeed if not to prevent enumeration)
    user = db_users.get(payload.email)
    if user:
        # TODO: Send email using SendGrid/SMTP in background task
        print(f"[AUTH] Password reset email sent to: {payload.email}")
    
    return {"message": "If the email exists, a reset link has been sent."}