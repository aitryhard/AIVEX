# Aivex desktop app

Project overview, download links and architecture: [README.md](../README.md) ·
[README.en.md](../README.en.md).

## Quick start

```bash
npm install
npm run backend:install   # backend/.venv + FastAPI/PyInstaller deps
npm run tauri             # Vite + FastAPI + Tauri window
```

The app starts in demo mode. To use a real model, open **Settings → AI** and paste an
OpenRouter key. The key is stored in `%APPDATA%/Aivex/config.json` and encrypted with DPAPI.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | frontend only (browser demo mode) |
| `npm run backend:dev` | FastAPI backend |
| `npm run backend:build` | PyInstaller build of `aivex-backend.exe` |
| `npm run backend:stage` | copy the backend into Tauri resources |
| `npm run tauri` | full desktop dev mode |
| `npm run tauri:build` | backend + NSIS installer |
| `npm run test` / `test:e2e` | Vitest / Playwright |
| `npm run typecheck` / `lint` / `format:check` | checks |

## Layout

- `src/` — React frontend (chat, history, hooks, panels, services)
- `backend/` — FastAPI app, demo responses, DPAPI storage, PyInstaller spec
- `src-tauri/` — Tauri shell, Rust commands, tray/hotkeys, installer config
- `resources/backend/` — staged backend executable (ignored by git)
- `e2e/` — Playwright tests for the browser demo

## Builds

- Lite: `npx tauri build` after `npm run backend:build`.
- Whisper: install `requirements-audio.txt`, rebuild the backend, then
  `npx tauri build --config src-tauri/tauri.whisper.conf.json`.

The release workflow builds both.
