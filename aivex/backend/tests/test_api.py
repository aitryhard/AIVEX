import os
import sys
import tempfile
from pathlib import Path

import httpx
import pytest
import respx

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

# Keep tests away from the real user config.
os.environ["AIVEX_CONFIG_DIR"] = tempfile.mkdtemp(prefix="aivex-test-")
os.environ.pop("OPENROUTER_API_KEY", None)

from fastapi.testclient import TestClient  # noqa: E402

import auth  # noqa: E402
import main  # noqa: E402
import settings_store  # noqa: E402

client = TestClient(main.app, headers={"x-aivex-token": auth.TOKEN})


@pytest.fixture(autouse=True)
def clean_config():
    yield
    config = Path(os.environ["AIVEX_CONFIG_DIR"]) / "config.json"
    if config.exists():
        config.unlink()


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["mode"] == "demo"


def test_api_requires_local_token():
    response = TestClient(main.app).get("/settings")
    assert response.status_code == 401


def test_placeholder_env_key_is_ignored(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "your-key-here")
    assert settings_store.get_api_key() is None
    assert client.get("/settings").json()["mode"] == "demo"


def test_settings_defaults_to_demo():
    response = client.get("/settings")
    assert response.status_code == 200
    data = response.json()
    assert data["mode"] == "demo"
    assert data["has_api_key"] is False
    assert data["model"] == "openai/gpt-4o-mini"


def test_chat_returns_demo_without_key():
    response = client.post(
        "/chat",
        json={"text": "Привет", "profile": "Tutor", "history": []},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["demo"] is True
    assert data["model"] == "demo/local"
    assert "Aivex" in data["response"]


def test_rejects_invalid_key():
    response = client.post("/settings/api-key", json={"api_key": "bad"})
    assert response.status_code == 400


def test_saves_and_clears_key():
    key = "sk-or-v1-" + "a" * 32
    response = client.post("/settings/api-key", json={"api_key": key})
    assert response.status_code == 200
    data = response.json()
    assert data["mode"] == "live"
    assert data["has_api_key"] is True
    assert data["api_key_masked"].startswith("sk-or-v1")
    assert key not in data["api_key_masked"]

    response = client.delete("/settings/api-key")
    assert response.status_code == 200
    assert response.json()["mode"] == "demo"


def test_model_validation():
    response = client.put("/settings/model", json={"model": "<script>"})
    assert response.status_code == 400

    response = client.put("/settings/model", json={"model": "openai/gpt-4o"})
    assert response.status_code == 200
    assert response.json()["model"] == "openai/gpt-4o"


@pytest.mark.skipif(os.name != "nt", reason="DPAPI is Windows-only")
def test_key_is_not_stored_in_plaintext():
    key = "sk-or-v1-" + "b" * 32
    client.post("/settings/api-key", json={"api_key": key})

    raw = settings_store.config_path().read_text(encoding="utf-8")
    assert key not in raw
    assert "openrouter_api_key_enc" in raw


OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"


@respx.mock
def test_live_chat_uses_openrouter(monkeypatch):
    monkeypatch.setattr(settings_store, "get_api_key", lambda: "sk-or-v1-test")
    route = respx.post(OPENROUTER_URL).mock(
        return_value=httpx.Response(
            200,
            json={"choices": [{"message": {"content": "real answer"}}]},
        )
    )

    response = client.post("/chat", json={"text": "hi", "profile": "Tutor"})

    assert response.status_code == 200
    assert response.json() == {
        "response": "real answer",
        "demo": False,
        "model": "openai/gpt-4o-mini",
    }
    assert route.called


@respx.mock
def test_live_chat_maps_openrouter_errors(monkeypatch):
    monkeypatch.setattr(settings_store, "get_api_key", lambda: "sk-or-v1-test")
    respx.post(OPENROUTER_URL).mock(
        return_value=httpx.Response(401, json={"error": {"message": "bad key"}})
    )

    response = client.post("/chat", json={"text": "hi"})

    assert response.status_code == 200
    assert response.json()["error"] == "invalid_api_key"


@respx.mock
def test_streaming_chat_forwards_deltas(monkeypatch):
    monkeypatch.setattr(settings_store, "get_api_key", lambda: "sk-or-v1-test")
    body = (
        'data: {"choices":[{"delta":{"content":"Hel"}}]}\n\n'
        'data: {"choices":[{"delta":{"content":"lo"}}]}\n\n'
        "data: [DONE]\n\n"
    )
    respx.post(OPENROUTER_URL).mock(
        return_value=httpx.Response(
            200,
            content=body.encode("utf-8"),
            headers={"content-type": "text/event-stream"},
        )
    )

    with client.stream(
        "POST", "/chat/stream", json={"text": "hi", "profile": "Tutor"}
    ) as response:
        text = "".join(response.iter_text())

    assert '"type": "meta"' in text
    assert '"text": "Hel"' in text
    assert '"text": "lo"' in text
    assert '"type": "done"' in text
