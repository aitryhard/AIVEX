import os
import threading
import logging
import sys
from contextlib import asynccontextmanager
from logging.handlers import RotatingFileHandler
from pathlib import Path

import config
from config import APP_VERSION

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import auth

# Windowed PyInstaller builds have no stdout/stderr. Keep logging file-only
# and give uvicorn usable streams until it is told not to configure logging.
if getattr(sys, "frozen", False):
    if sys.stdout is None:
        sys.stdout = open(os.devnull, "w")
    if sys.stderr is None:
        sys.stderr = open(os.devnull, "w")

from routes.health import router as health_router
from routes.chat import router as chat_router
from routes.audio import router as audio_router
from routes.settings import router as settings_router
from whisper_service import preload_whisper

log_dir = Path(sys.executable).parent if getattr(sys, "frozen", False) else Path(__file__).parent
log_path = log_dir / "aivex-backend.log"

handler = RotatingFileHandler(log_path, maxBytes=5*1024*1024, backupCount=3)
logging.basicConfig(
    handlers=[handler],
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("aivex")

@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Backend starting...")
    threading.Thread(target=preload_whisper, daemon=True).start()
    yield


app = FastAPI(title="Aivex API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    # The backend only listens on 127.0.0.1, but WebView2 and the Vite dev
    # server use different origins. Allow local and Tauri origins only.
    allow_origin_regex=r"^(https?://(localhost|127\.0\.0\.1)(:\d+)?|https?://tauri\.localhost|tauri://localhost|null)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def require_local_token(request: Request, call_next):
    if request.method == "OPTIONS":
        return await call_next(request)

    if request.url.path in {"/health", "/docs", "/openapi.json", "/redoc"}:
        return await call_next(request)

    if not auth.is_valid(request.headers.get("x-aivex-token")):
        return JSONResponse({"detail": "invalid_token"}, status_code=401)

    return await call_next(request)


app.include_router(health_router)
app.include_router(chat_router)
app.include_router(audio_router)
app.include_router(settings_router)


if __name__ == "__main__":
    import uvicorn

    try:
        try:
            port = int(os.getenv("AIVEX_PORT", "8000"))
        except ValueError:
            port = 8000

        logger.info("Aivex backend v%s starting on 127.0.0.1:%s", APP_VERSION, port)

        uvicorn.run(
            app,
            host="127.0.0.1",
            port=port,
            reload=False,
            log_level="warning",
            log_config=None,
            access_log=False,
        )
    except Exception as e:
        logger.error(f"Failed to start: {e}", exc_info=True)
        sys.exit(1)
