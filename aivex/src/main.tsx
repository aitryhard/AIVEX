import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import ErrorBoundary from "./components/ErrorBoundary";
import { initTauriBridge } from "./services/tauriBridge";
import { setApiPort } from "./services/config";

window.onerror = (
  msg: string | Event,
  source?: string,
  line?: number,
  col?: number,
  error?: Error,
) => {
  console.error("GLOBAL ERROR:", msg, "AT", source, line, col, error);
};

window.onunhandledrejection = (event: PromiseRejectionEvent) => {
  console.error("UNHANDLED REJECTION:", event.reason);
};

async function boot() {
  if (window.__TAURI_INTERNALS__) {
    document.documentElement.classList.add("tauri");
  }

  try {
    await initTauriBridge();

    if (window.aivexWindow?.getBackendPort) {
      const port = await window.aivexWindow.getBackendPort();
      setApiPort(port);
    }
  } catch (e) {
    console.error("Tauri bridge init failed:", e);
  }

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
}

boot();
