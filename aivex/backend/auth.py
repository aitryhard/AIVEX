import os
import secrets
from pathlib import Path

import settings_store

TOKEN_ENV = "AIVEX_BACKEND_TOKEN"


def token_path() -> Path:
    return settings_store.config_dir() / "backend.token"


def _write_token(token: str) -> None:
    path = token_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(token, encoding="utf-8")
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass


def ensure_token() -> str:
    env_token = (os.getenv(TOKEN_ENV) or "").strip()
    if env_token:
        _write_token(env_token)
        return env_token

    try:
        token = token_path().read_text(encoding="utf-8").strip()
        if token:
            return token
    except OSError:
        pass

    token = secrets.token_urlsafe(32)
    _write_token(token)
    return token


TOKEN = ensure_token()


def is_valid(value: str | None) -> bool:
    if not value:
        return False
    return secrets.compare_digest(value, TOKEN)
