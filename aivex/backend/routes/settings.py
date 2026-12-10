import os

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import settings_store

router = APIRouter()

OPENROUTER_KEY_URL = "https://openrouter.ai/api/v1/key"


class ApiKeyPayload(BaseModel):
    api_key: str = ""


class ModelPayload(BaseModel):
    model: str = ""


def _settings_payload() -> dict:
    key = settings_store.get_api_key()
    return {
        "mode": "live" if key else "demo",
        "has_api_key": bool(key),
        "api_key_masked": settings_store.mask_key(key),
        "api_key_source": settings_store.get_api_key_source(),
        "model": settings_store.get_model(),
        "available_models": settings_store.AVAILABLE_MODELS,
    }


@router.get("/settings")
def get_settings():
    return _settings_payload()


@router.post("/settings/api-key")
def save_api_key(payload: ApiKeyPayload):
    key = payload.api_key.strip()
    if not settings_store.is_valid_key(key):
        raise HTTPException(
            status_code=400,
            detail="Ключ должен начинаться с sk-or- и быть не короче 20 символов",
        )
    settings_store.save_api_key(key)
    return _settings_payload()


@router.delete("/settings/api-key")
def delete_api_key():
    settings_store.clear_api_key()
    if settings_store.get_api_key_source() == "env":
        return {
            **_settings_payload(),
            "warning": "Ключ задан переменной окружения OPENROUTER_API_KEY и не может быть удалён из приложения",
        }
    return _settings_payload()


@router.put("/settings/model")
def save_model(payload: ModelPayload):
    try:
        settings_store.save_model(payload.model)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return _settings_payload()


@router.post("/settings/verify")
async def verify_key():
    key = settings_store.get_api_key()
    if not key:
        raise HTTPException(status_code=400, detail="Ключ не задан")

    try:
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.get(
                OPENROUTER_KEY_URL,
                headers={"Authorization": f"Bearer {key}"},
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"OpenRouter недоступен: {exc}") from exc

    if response.status_code == 401:
        return {"ok": False, "detail": "OpenRouter отклонил ключ"}
    if response.status_code != 200:
        return {"ok": False, "detail": f"OpenRouter вернул {response.status_code}"}

    data = response.json().get("data", {}) if isinstance(response.json(), dict) else {}
    return {
        "ok": True,
        "label": data.get("label"),
        "usage": data.get("usage"),
        "limit": data.get("limit"),
        "is_free_tier": data.get("is_free_tier"),
        "env": os.getenv("AIVEX_ENV", "local"),
    }
