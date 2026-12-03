from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings

from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.creators import router as creators_router
from app.api.v1.albums import router as albums_router
from app.api.v1 import songs


app = FastAPI(
    title=settings.APP_NAME,
    description="Music Streaming Application Backend",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://music-app-jbha.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router, prefix="/api/v1")
app.include_router(users_router, prefix="/api/v1")
app.include_router(creators_router, prefix="/api/v1")
app.include_router(albums_router, prefix="/api/v1")


@app.get("/")
def home():

    return {
        "message": "Music Streaming API is running"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy"
    }

app.include_router(
    songs.router,
    prefix="/api/v1",
)