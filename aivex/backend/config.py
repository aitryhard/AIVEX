import os
import sys
import logging
import shutil
import tempfile
import urllib.request
import zipfile
from pathlib import Path

from dotenv import load_dotenv

APP_VERSION = "2.0.0"


def resource_path(relative_path):
    if hasattr(sys, "_MEIPASS"):
        return Path(sys._MEIPASS) / relative_path

    return Path(__file__).parent / relative_path


class LogWriter:
    def __init__(self, logger, level):
        self.logger = logger
        self.level = level
        self.buffer = ""

    def write(self, message):
        if message.strip():
            self.logger.log(self.level, message.strip())

    def flush(self):
        pass


def env_path():
    if hasattr(sys, "_MEIPASS"):
        return Path(sys.executable).parent / ".env"
    return Path(__file__).parent / ".env"


FFMPEG_DIR = resource_path("ffmpeg")
FFMPEG_EXE = FFMPEG_DIR / "ffmpeg.exe"

_FFMPEG_URL = "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip"


def _ffmpeg_from_imageio():
    try:
        import imageio_ffmpeg

        exe = Path(imageio_ffmpeg.get_ffmpeg_exe())
        if not exe.exists():
            return False

        # Whisper calls plain `ffmpeg`, while wheel binaries have versioned
        # names. Copy it once to a stable directory and put that on PATH.
        target_dir = Path(tempfile.gettempdir()) / "aivex-ffmpeg"
        target_dir.mkdir(parents=True, exist_ok=True)
        target = target_dir / "ffmpeg.exe"
        if not target.exists() or target.stat().st_size != exe.stat().st_size:
            shutil.copy2(exe, target)

        os.environ["PATH"] = str(target_dir) + os.pathsep + os.environ.get("PATH", "")
        return True
    except Exception as exc:
        logging.getLogger("aivex").exception("Could not prepare ffmpeg: %s", exc)
    return False


def ensure_ffmpeg():
    if FFMPEG_EXE.exists():
        os.environ["PATH"] = str(FFMPEG_DIR) + os.pathsep + os.environ.get("PATH", "")
        return True

    if _ffmpeg_from_imageio():
        return True

    print("FFmpeg not found, downloading...")
    try:
        FFMPEG_DIR.mkdir(parents=True, exist_ok=True)
        zip_path = FFMPEG_DIR / "ffmpeg.zip"
        urllib.request.urlretrieve(_FFMPEG_URL, zip_path)
        with zipfile.ZipFile(zip_path, "r") as z:
            for member in z.infolist():
                if member.filename.endswith("ffmpeg.exe"):
                    member.filename = os.path.basename(member.filename)
                    z.extract(member, FFMPEG_DIR)
                    break
        zip_path.unlink()
        if FFMPEG_EXE.exists():
            os.environ["PATH"] = str(FFMPEG_DIR) + os.pathsep + os.environ.get("PATH", "")
            print(f"FFmpeg downloaded: {FFMPEG_EXE}")
            return True
    except Exception as e:
        print(f"Failed to download ffmpeg: {e}")

    return False


# FFmpeg is downloaded lazily, only when audio transcription is actually used.
# This keeps the first launch fast and offline-friendly.

loaded = load_dotenv(env_path())
if not loaded:
    print("INFO: .env not found, using environment variables and app config")
