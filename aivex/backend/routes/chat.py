import asyncio
import json
import logging
import re

import httpx
from fastapi import APIRouter
from fastapi.responses import StreamingResponse

import settings_store
from demo import build_demo_response
from models import ChatRequest
from prompts import SYSTEM_PROMPTS

router = APIRouter()
logger = logging.getLogger("aivex")

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
MAX_HISTORY = 12


def _system_prompt(payload: ChatRequest) -> str:
    if payload.custom_prompt and payload.custom_prompt.strip():
        return payload.custom_prompt.strip()
    return SYSTEM_PROMPTS.get(payload.profile, SYSTEM_PROMPTS["Tutor"])


def _build_messages(payload: ChatRequest) -> list[dict]:
    messages: list[dict] = [{"role": "system", "content": _system_prompt(payload)}]

    for item in payload.history[-MAX_HISTORY:]:
        if item.role in ("user", "assistant") and item.content:
            messages.append({"role": item.role, "content": item.content})

    images = [image for image in payload.images if image]
    if images:
        content: list[dict] = []
        if payload.text:
            content.append({"type": "text", "text": payload.text})
        for image in images:
            content.append({"type": "image_url", "image_url": {"url": image}})
        messages.append({"role": "user", "content": content})
    else:
        messages.append({"role": "user", "content": payload.text or "Пустой запрос"})

    return messages


def _error_from_status(status: int, detail: str) -> str:
    if status == 401:
        return "invalid_api_key"
    if status == 402:
        return "insufficient_credits"
    if status == 429:
        return "too_many_requests"
    if status >= 500:
        return "openrouter_unavailable"
    return detail or f"openrouter_error_{status}"


def _sse(payload: dict) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


def _demo_chunks(text: str) -> list[str]:
    parts = re.findall(r"\S+\s*", text)
    chunks: list[str] = []
    current = ""
    for part in parts:
        current += part
        if len(current) >= 28:
            chunks.append(current)
            current = ""
    if current:
        chunks.append(current)
    return chunks or [text]


@router.post("/chat")
async def chat(payload: ChatRequest):
    api_key = settings_store.get_api_key()
    model = settings_store.resolve_model(payload.model)

    if not api_key:
        return {
            "response": build_demo_response(payload),
            "demo": True,
            "model": "demo/local",
        }

    try:
        async with httpx.AsyncClient(timeout=180) as client:
            response = await client.post(
                OPENROUTER_URL,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "HTTP-Referer": "https://github.com/aitryhard/AIVEX",
                    "X-Title": "Aivex",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model,
                    "messages": _build_messages(payload),
                    "max_tokens": 4096,
                },
            )
    except httpx.TimeoutException:
        logger.warning("OpenRouter timeout for model %s", model)
        return {"error": "server_timeout"}
    except httpx.HTTPError as exc:
        logger.warning("OpenRouter connection error: %s", exc)
        return {"error": "server_unreachable"}

    if response.status_code != 200:
        detail = ""
        try:
            body = response.json()
            detail = body.get("error", {}).get("message") or body.get("detail") or ""
        except Exception:
            detail = response.text[:200]
        logger.warning("OpenRouter %s: %s", response.status_code, detail)
        return {"error": _error_from_status(response.status_code, detail)}

    try:
        data = response.json()
        content = data["choices"][0]["message"]["content"] or ""
    except (KeyError, IndexError, TypeError, ValueError):
        logger.exception("Unexpected OpenRouter response")
        return {"error": "openrouter_bad_response"}

    return {"response": content, "demo": False, "model": model}


@router.post("/chat/stream")
async def chat_stream(payload: ChatRequest):
    api_key = settings_store.get_api_key()
    model = settings_store.resolve_model(payload.model)

    if not api_key:
        return StreamingResponse(
            _demo_stream(payload),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    return StreamingResponse(
        _openrouter_stream(payload, api_key, model),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


async def _demo_stream(payload: ChatRequest):
    yield _sse({"type": "meta", "demo": True, "model": "demo/local"})
    text = build_demo_response(payload)
    for chunk in _demo_chunks(text):
        yield _sse({"type": "delta", "text": chunk})
        await asyncio.sleep(0.012)
    yield _sse({"type": "done"})


async def _openrouter_stream(payload: ChatRequest, api_key: str, model: str):
    yield _sse({"type": "meta", "demo": False, "model": model})

    try:
        async with httpx.AsyncClient(timeout=180) as client:
            async with client.stream(
                "POST",
                OPENROUTER_URL,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "HTTP-Referer": "https://github.com/aitryhard/AIVEX",
                    "X-Title": "Aivex",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model,
                    "messages": _build_messages(payload),
                    "max_tokens": 4096,
                    "stream": True,
                },
            ) as response:
                if response.status_code != 200:
                    body = (await response.aread()).decode("utf-8", "replace")
                    detail = body[:200]
                    try:
                        parsed = json.loads(body)
                        detail = (
                            parsed.get("error", {}).get("message")
                            or parsed.get("detail")
                            or detail
                        )
                    except Exception:
                        pass
                    yield _sse(
                        {"type": "error", "error": _error_from_status(response.status_code, detail)}
                    )
                    return

                async for line in response.aiter_lines():
                    if not line or not line.startswith("data:"):
                        continue
                    data = line[5:].strip()
                    if not data or data == "[DONE]":
                        continue
                    try:
                        event = json.loads(data)
                        choices = event.get("choices") or []
                        if not choices:
                            continue
                        delta = choices[0].get("delta") or {}
                        text = delta.get("content")
                        if text:
                            yield _sse({"type": "delta", "text": text})
                    except json.JSONDecodeError:
                        continue

        yield _sse({"type": "done"})

    except httpx.TimeoutException:
        yield _sse({"type": "error", "error": "server_timeout"})
    except httpx.HTTPError as exc:
        logger.warning("OpenRouter stream error: %s", exc)
        yield _sse({"type": "error", "error": "server_unreachable"})
    except Exception:
        logger.exception("Unexpected stream error")
        yield _sse({"type": "error", "error": "server_error"})
