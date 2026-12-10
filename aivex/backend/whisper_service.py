import importlib.util
import logging
import os
import tempfile
import threading

logger = logging.getLogger("aivex")

model = None
model_loading = False
model_loaded = False
model_failed = False

_lock = threading.Lock()


def is_installed() -> bool:
    return importlib.util.find_spec("whisper") is not None


def _load_model() -> None:
    global model, model_loading, model_loaded, model_failed

    with _lock:
        if model_loading or model_loaded:
            return
        model_loading = True
        model_failed = False

    try:
        import config

        config.ensure_ffmpeg()

        import whisper

        loaded = whisper.load_model("base")
        model = loaded
        model_loaded = True
    except Exception as exc:
        logger.exception("Whisper load failed: %s", exc)
        model_failed = True
    finally:
        model_loading = False


def start_loading() -> None:
    if model_loaded or model_loading:
        return
    if not is_installed():
        global model_failed
        model_failed = True
        return
    threading.Thread(target=_load_model, daemon=True).start()


def preload_whisper() -> None:
    if os.getenv("AIVEX_PRELOAD_WHISPER", "0") == "1":
        start_loading()


async def transcribe_audio(file):
    global model

    if model is None:
        start_loading()
        if model_failed:
            return {
                "text": "Распознавание аудио недоступно в этой сборке: компонент Whisper не установлен.",
                "error": "whisper_unavailable",
            }
        return {
            "text": "Модель распознавания загружается, попробуйте через несколько секунд.",
            "loading": True,
        }

    temp_path = None
    try:
        suffix = os.path.splitext(file.filename or "")[1] or ".webm"

        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp:
            temp.write(await file.read())
            temp_path = temp.name

        result = model.transcribe(
            temp_path,
            language="ru",
            fp16=False,
            temperature=0.2,
            compression_ratio_threshold=2.0,
            logprob_threshold=-1.0,
            no_speech_threshold=0.6,
            condition_on_previous_text=False,
        )

        return {"text": result["text"]}

    except Exception as exc:
        return {"text": f"Ошибка распознавания: {exc}", "error": "transcription_failed"}

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)


def get_whisper_status():
    return {
        "available": is_installed(),
        "loaded": model_loaded,
        "loading": model_loading,
        "failed": model_failed,
    }
