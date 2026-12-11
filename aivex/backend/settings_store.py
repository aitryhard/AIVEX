import base64
import ctypes
import json
import os
import re
import sys
from ctypes import wintypes
from pathlib import Path

APP_NAME = "Aivex"

DEFAULT_MODEL = "openai/gpt-4o-mini"

AVAILABLE_MODELS = [
    {"id": "openai/gpt-4o-mini", "name": "GPT-4o mini", "note": "быстрый и дешёвый"},
    {"id": "openai/gpt-4o", "name": "GPT-4o", "note": "умнее, поддерживает изображения"},
    {"id": "anthropic/claude-3.5-sonnet", "name": "Claude 3.5 Sonnet", "note": "сильный в коде и тексте"},
    {"id": "google/gemini-2.0-flash-001", "name": "Gemini 2.0 Flash", "note": "быстрый и недорогой"},
]

_MODEL_RE = re.compile(r"^[a-zA-Z0-9._-]+/[a-zA-Z0-9._:-]+$")


class _DataBlob(ctypes.Structure):
    _fields_ = [
        ("cbData", wintypes.DWORD),
        ("pbData", ctypes.POINTER(ctypes.c_char)),
    ]


def _dpapi(data: bytes, protect: bool) -> bytes:
    """Encrypt/decrypt with the current Windows user account (DPAPI)."""
    if os.name != "nt":
        return data

    crypt32 = ctypes.windll.crypt32
    kernel32 = ctypes.windll.kernel32
    kernel32.LocalFree.argtypes = [ctypes.c_void_p]
    kernel32.LocalFree.restype = ctypes.c_void_p

    buffer = ctypes.create_string_buffer(data)
    blob_in = _DataBlob(len(data), ctypes.cast(buffer, ctypes.POINTER(ctypes.c_char)))
    blob_out = _DataBlob()

    if protect:
        ok = crypt32.CryptProtectData(
            ctypes.byref(blob_in), None, None, None, None, 0, ctypes.byref(blob_out)
        )
    else:
        ok = crypt32.CryptUnprotectData(
            ctypes.byref(blob_in), None, None, None, None, 0, ctypes.byref(blob_out)
        )

    if not ok:
        raise OSError("Windows DPAPI operation failed")

    try:
        return ctypes.string_at(blob_out.pbData, blob_out.cbData)
    finally:
        kernel32.LocalFree(blob_out.pbData)


def config_dir() -> Path:
    override = os.getenv("AIVEX_CONFIG_DIR")
    if override:
        return Path(override)

    if os.name == "nt":
        base = os.getenv("APPDATA") or str(Path.home() / "AppData" / "Roaming")
    elif sys.platform == "darwin":
        base = str(Path.home() / "Library" / "Application Support")
    else:
        base = os.getenv("XDG_CONFIG_HOME") or str(Path.home() / ".config")

    return Path(base) / APP_NAME


def config_path() -> Path:
    return config_dir() / "config.json"


def load_config() -> dict:
    try:
        data = json.loads(config_path().read_text(encoding="utf-8"))
    except Exception:
        return {}
    return data if isinstance(data, dict) else {}


def _save_config(data: dict) -> None:
    path = config_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    tmp.replace(path)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass


_PLACEHOLDERS = {"your-key-here", "sk-or-v1-your-key-here", "changeme"}


def _clean_key(value: str | None) -> str | None:
    if not isinstance(value, str):
        return None
    value = value.strip()
    if not value or value.lower() in _PLACEHOLDERS:
        return None
    return value


def get_api_key() -> str | None:
    env_key = _clean_key(os.getenv("OPENROUTER_API_KEY"))
    if env_key:
        return env_key

    cfg = load_config()
    encrypted = cfg.get("openrouter_api_key_enc")
    if isinstance(encrypted, str) and encrypted and os.name == "nt":
        try:
            raw = _dpapi(base64.b64decode(encrypted), protect=False)
            return _clean_key(raw.decode("utf-8", "replace"))
        except Exception:
            pass

    plain = _clean_key(cfg.get("openrouter_api_key"))
    if plain:
        # Migrate an old plaintext key to DPAPI on first read.
        save_api_key(plain)
    return plain


def get_api_key_source() -> str | None:
    if _clean_key(os.getenv("OPENROUTER_API_KEY")):
        return "env"
    if get_api_key():
        return "file"
    return None


def save_api_key(key: str) -> None:
    cfg = load_config()
    value = key.strip()

    if os.name == "nt":
        encrypted = _dpapi(value.encode("utf-8"), protect=True)
        cfg["openrouter_api_key_enc"] = base64.b64encode(encrypted).decode("ascii")
        cfg.pop("openrouter_api_key", None)
    else:
        cfg["openrouter_api_key"] = value

    _save_config(cfg)


def clear_api_key() -> None:
    cfg = load_config()
    cfg.pop("openrouter_api_key", None)
    cfg.pop("openrouter_api_key_enc", None)
    _save_config(cfg)


def mask_key(key: str | None) -> str | None:
    if not key:
        return None
    if len(key) <= 12:
        return "•" * len(key)
    return f"{key[:8]}…{key[-4:]}"


def is_valid_key(key: str) -> bool:
    key = key.strip()
    return key.startswith("sk-or-") and len(key) >= 20


def get_model() -> str:
    env_model = (os.getenv("AIVEX_MODEL") or "").strip()
    if env_model and _MODEL_RE.match(env_model):
        return env_model
    model = load_config().get("model")
    if isinstance(model, str) and _MODEL_RE.match(model.strip()):
        return model.strip()
    return DEFAULT_MODEL


def resolve_model(requested: str | None) -> str:
    if requested:
        requested = requested.strip()
        if _MODEL_RE.match(requested):
            return requested
    return get_model()


def save_model(model: str) -> str:
    model = model.strip()
    if not _MODEL_RE.match(model):
        raise ValueError("Некорректный идентификатор модели")
    cfg = load_config()
    cfg["model"] = model
    _save_config(cfg)
    return model
