import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { BackendRestartInfo } from "../types";

export async function initTauriBridge(): Promise<void> {
  if (!window.__TAURI_INTERNALS__) return;

  let prevClipboardUrl: string | null = null;

  window.aivexWindow = {
    minimize: () => invoke("minimize"),
    maximize: () => invoke("maximize"),
    close: () => invoke("close"),

    getVersion: () => invoke("get_version"),

    getAlwaysOnTop: () => invoke("get_always_on_top"),
    setAlwaysOnTop: (v: boolean) => invoke("set_always_on_top", { value: v }),

    resizeWindow: (w: number, h: number) =>
      invoke("resize_window", { width: w, height: h }),
    resetWindowSize: () => invoke("reset_window_size"),

    saveTextFile: (c: string, n: string) =>
      invoke("save_text_file", { content: c, name: n }),
    openExternal: (url: string) => invoke("open_external", { url }),
    openFile: (p: string) => invoke("open_external", { url: p }),

    getClipboardText: async () => {
      try {
        const { readText } =
          await import("@tauri-apps/plugin-clipboard-manager");
        return await readText();
      } catch {
        return "";
      }
    },
    getClipboardImage: async () => {
      try {
        const { readImage } =
          await import("@tauri-apps/plugin-clipboard-manager");
        const img = await readImage();
        const buf = await img.rgba();
        const blob = new Blob([buf as unknown as BlobPart], {
          type: "image/png",
        });
        if (prevClipboardUrl) URL.revokeObjectURL(prevClipboardUrl);
        prevClipboardUrl = URL.createObjectURL(blob);
        return prevClipboardUrl;
      } catch {
        return null;
      }
    },

    restartBackend: () => invoke("restart_backend"),
    importJSON: () => invoke("import_json"),

    captureScreen: () => invoke("capture_screen"),
    getScreenSize: () => invoke("get_screen_size"),

    getAutostart: () => invoke("get_autostart"),
    setAutostart: (enabled: boolean) => invoke("set_autostart", { enabled }),
    getBackendToken: () => invoke("get_backend_token"),
    getBackendPort: () => invoke("get_backend_port"),
    quit: () => invoke("quit"),

    startAudioCapture: () => invoke("start_audio_capture"),
    stopAudioCapture: () => invoke("stop_audio_capture"),

    onBackendRestart: (cb) => {
      const p = listen<BackendRestartInfo>("backend-restarting", (event) =>
        cb(null, event.payload),
      );
      return () => {
        p.then((fn: UnlistenFn) => fn());
      };
    },
    onScreenPeekToggle: (cb) => {
      const p = listen("screen-peek-toggle", () => cb());
      return () => {
        p.then((fn: UnlistenFn) => fn());
      };
    },
    onBeforeMinimize: () => () => {},
    onRestore: () => () => {},
    completeMinimize: () => {},
  };
}
