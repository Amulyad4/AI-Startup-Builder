from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from app.api.routes import router as startup_router
from app.api.auth_routes import router as auth_router
from app.database import engine, Base, SessionLocal
from app.llm.gemini import get_current_api_key

# Create DB tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="AI Startup Builder API",
    description="Multi-agent intelligent platform for startup ideation",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router, prefix="/api/auth", tags=["Authentication"])
app.include_router(startup_router, tags=["Startup Blueprint"])

@app.get("/")
async def root():
    return {"message": "Welcome to AI Startup Builder API"}


@app.get("/health")
async def health():
    db_ok = False
    db = SessionLocal()
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    finally:
        db.close()

    return {
        "status": "ok" if db_ok and bool(get_current_api_key()) else "degraded",
        "database": db_ok,
        "gemini_configured": bool(get_current_api_key()),
    }
