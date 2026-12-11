from fastapi import APIRouter

import settings_store
from config import APP_VERSION
from whisper_service import get_whisper_status

router = APIRouter()


@router.get("/health")
async def health():
    return {
        "status": "ok",
        "version": APP_VERSION,
        "mode": "live" if settings_store.get_api_key() else "demo",
    }


@router.get("/whisper-status")
async def whisper_status():
    return get_whisper_status()
