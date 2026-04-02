from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import socketio

from app.config import settings
from app.database import engine, Base
from app.socket.manager import sio
import app.socket.events  # noqa: F401 - register event handlers
import app.models  # noqa: F401 - register all ORM models

from app.routers import receipt, allocation, inventory, postal, documents

# 前端編譯檔路徑（打包發布時由 build_package.bat 複製進來）
STATIC_DIR = Path(__file__).parent.parent / "static"


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 啟動時自動建立所有資料表（若不存在）
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield


app = FastAPI(title="禮物卡理貨及庫存管理系統", version="3.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── REST API 路由（必須在 StaticFiles 之前註冊）──────────────────────────
app.include_router(receipt.router, prefix="/api")
app.include_router(allocation.router, prefix="/api")
app.include_router(inventory.router, prefix="/api")
app.include_router(postal.router, prefix="/api")
app.include_router(documents.router, prefix="/api")


@app.get("/api/health")
async def health():
    return {"status": "ok"}


# ── 前端靜態檔案（打包模式才掛載）────────────────────────────────────────
if STATIC_DIR.exists():
    # 掛載 /assets 讓 JS/CSS 有正確 Content-Type
    assets_dir = STATIC_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    @app.get("/{full_path:path}")
    async def serve_frontend(full_path: str):
        """Catch-all：回傳 index.html 支援 React Router 前端路由"""
        file_path = STATIC_DIR / full_path
        if file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(STATIC_DIR / "index.html")


# ── Socket.IO（必須是最外層 ASGI）────────────────────────────────────────
socket_app = socketio.ASGIApp(sio, other_asgi_app=app)

# 啟動指令：uvicorn app.main:socket_app --host 127.0.0.1 --port 8000
