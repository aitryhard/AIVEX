import importlib.util
import sys
from pathlib import Path

from PyInstaller.utils.hooks import collect_data_files


def _tbb_binaries():
    folder = Path(sys.prefix) / "Library" / "bin"
    if not folder.exists():
        return []
    return [(str(path), ".") for path in folder.glob("*.dll")]


def _whisper_datas():
    if importlib.util.find_spec("whisper") is None:
        return []
    data = collect_data_files("whisper", include_py_files=False)
    if importlib.util.find_spec("imageio_ffmpeg") is not None:
        data += collect_data_files("imageio_ffmpeg")
    return data


hiddenimports = [
    "routes.health",
    "routes.chat",
    "routes.audio",
    "routes.settings",
    "whisper_service",
    "config",
    "models",
    "prompts",
    "demo",
    "settings_store",
]

if importlib.util.find_spec("whisper") is not None:
    hiddenimports.extend(
        [
            "whisper",
            "tiktoken",
            "tiktoken_ext",
            "tiktoken_ext.openai_public",
            "imageio_ffmpeg",
        ]
    )

a = Analysis(
    ["main.py"],
    pathex=[],
    binaries=_tbb_binaries(),
    datas=[("routes", "routes")] + _whisper_datas(),
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=["tensorboard", "tensorflow", "matplotlib", "pip", "setuptools", "wheel"],
    noarchive=False,
    optimize=2,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name="aivex-backend",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
