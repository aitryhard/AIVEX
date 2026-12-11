# Aivex

[Русская версия](README.md)

A small AI assistant for Windows that stays in its own always-on-top window. It works with
your OpenRouter key, and without a key it starts in demo mode, so the interface can be
explored right after installation.

## Download

Latest release: [Releases](https://github.com/aitryhard/AIVEX/releases/latest).

Two installers are published:

- `Aivex_2.0.1_x64-setup.exe` — lightweight, around 16 MB. Chat, themes, profiles, Screen Peek.
- `Aivex_2.0.1-whisper_x64-setup.exe` — includes local Whisper for system audio
  transcription. The installer is much larger; the `base` model (~140 MB) is downloaded
  on first use.

Each `.exe` has a matching `.sha256` file. To verify a download:

```powershell
Get-FileHash .\Aivex_2.0.1_x64-setup.exe -Algorithm SHA256
Get-Content .\Aivex_2.0.1_x64-setup.exe.sha256
```

The hashes must match. The installer is not code-signed yet, so SmartScreen may ask for
confirmation. Windows 10/11 with WebView2 is required.

## Modes

**Demo.** Responses are generated locally. Themes, profiles, Markdown, chat history and the
general layout can be tested without an account or an internet connection.

**Live.** Paste an OpenRouter key in `Settings → AI`. The key is stored on the machine in an
encrypted form (Windows DPAPI) and is only sent in requests to OpenRouter. The same panel
lets you pick a model or enter a custom one.

## Features

- streaming chat with Markdown and syntax highlighting;
- Quick, Detailed, Tutor and Code profiles, plus custom prompts;
- images from the clipboard, drag-and-drop or a file picker;
- Screen Peek: periodically captures the screen and looks for tasks or questions;
- chat history with search;
- 8 themes and a colour editor;
- tray support, launch at login and global hotkeys;
- update checks through GitHub Releases in settings.

### Hotkeys

| Keys | Action |
|---|---|
| `Ctrl+Shift+A` | toggle Screen Peek |
| `Ctrl+Shift+Space` | show or hide the window |

Closing the window hides it to the tray. Use the tray menu to quit completely.

## Architecture

```
Tauri 2 (Rust)
  └── React 19 + Vite + Tailwind
        └── HTTP 127.0.0.1:<port>
              └── FastAPI (Python)
                    ├── OpenRouter API
                    ├── Whisper (optional)
                    └── %APPDATA%/Aivex/config.json
```

The backend starts with the app, listens on `127.0.0.1` only and requires a local token.
It picks a free port automatically if 8000 is taken. The installer ships a PyInstaller
build of the backend, so users do not need Python installed.

The cloud service from the first version (activation, subscriptions, YooKassa, Telegram bot)
lives in [`server/`](server) as an optional module and is not used by the desktop app.

## Stack

- Tauri 2, Rust
- React 19, TypeScript, Vite, Tailwind CSS 4
- FastAPI, Python 3.12
- OpenRouter
- Whisper (optional build)
- GitHub Actions

## Development

Requirements: Node.js 20+, Python 3.12, Rust with MSVC and WebView2.

```bash
git clone https://github.com/aitryhard/AIVEX.git
cd AIVEX/aivex

npm install
npm run backend:install
npm run tauri
```

Common commands:

```bash
npm run dev            # frontend only, demo mode
npm run backend:dev    # FastAPI only
npm run test           # Vitest
npm run test:e2e       # Playwright
npm run typecheck
npm run lint
npm run tauri:build    # backend + installer
```

Backend tests:

```bash
cd backend
.venv\Scripts\python -m pytest
```

## Limitations

- The installer is not signed (CI can sign it when a certificate is configured).
- Updates are checked manually; installation uses the downloaded installer.
- Screen Peek captures the primary monitor.
- Audio works only in the Whisper build.

## License

MIT. See [LICENSE](LICENSE).
