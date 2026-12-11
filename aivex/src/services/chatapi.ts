import { ENDPOINTS } from "./endpoints";
import { apiFetch } from "./api";
import { getCachedAiSettings } from "./aiSettings";
import { buildDemoResponse, DEMO_LATENCY_MS } from "./demoResponses";
import type { ChatResponse } from "../types";

const ERROR_MESSAGES: Record<string, string> = {
  invalid_api_key: "OpenRouter отклонил ключ. Проверьте его в Настройках → AI.",
  insufficient_credits: "На ключе OpenRouter закончились средства.",
  too_many_requests: "Слишком много запросов. Подождите немного.",
  server_unreachable: "Сервер недоступен. Проверьте подключение к интернету.",
  server_timeout: "Сервер не отвечает. Попробуйте позже.",
  server_error: "Ошибка сервера. Попробуйте позже.",
  openrouter_unavailable: "OpenRouter временно недоступен. Попробуйте позже.",
  openrouter_bad_response: "OpenRouter вернул неожиданный ответ.",
};

class ChatApiError extends Error {
  partial: string;

  constructor(message: string, partial = "") {
    super(message);
    this.name = "ChatApiError";
    this.partial = partial;
  }
}

export { ChatApiError };

export function friendlyError(code: string): string {
  return ERROR_MESSAGES[code] || code;
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    function onAbort() {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    }
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

type StreamEvent =
  | { type: "meta"; demo: boolean; model: string }
  | { type: "delta"; text: string }
  | { type: "error"; error: string }
  | { type: "done" };

export interface ChatStreamMeta {
  demo: boolean;
  model: string;
}

export async function sendChatRequest({
  text,
  profile,
  images,
  customPrompt,
  history,
  signal,
  model,
}: {
  text: string;
  profile: string;
  images?: string[];
  customPrompt?: string | null;
  history: { role: string; content: string }[];
  signal: AbortSignal;
  model?: string;
}): Promise<ChatResponse> {
  const selectedModel = model || getCachedAiSettings().model;

  try {
    const response = await apiFetch(ENDPOINTS.CHAT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        profile,
        images,
        custom_prompt: customPrompt,
        history,
        model: selectedModel,
      }),
      signal,
    });

    if (!response.ok) {
      if (response.status === 401 && !window.aivexWindow) {
        throw new TypeError(
          "Local backend is not available in the browser demo",
        );
      }
      const errorText = await response.text();
      throw new ChatApiError(errorText || `HTTP ${response.status}`);
    }

    const data: ChatResponse = await response.json();

    if (data.error) {
      throw new ChatApiError(friendlyError(data.error));
    }

    return data;
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    if (error instanceof ChatApiError) throw error;

    await delay(DEMO_LATENCY_MS, signal);
    return {
      response: buildDemoResponse({ text, images }),
      demo: true,
      offline: true,
      model: "demo/local",
    };
  }
}

function demoChunks(text: string): string[] {
  const parts = text.match(/\S+\s*/g) || [text];
  const chunks: string[] = [];
  let current = "";
  for (const part of parts) {
    current += part;
    if (current.length >= 28) {
      chunks.push(current);
      current = "";
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

export async function sendChatStream({
  text,
  profile,
  images,
  customPrompt,
  history,
  signal,
  model,
  onDelta,
  onMeta,
}: {
  text: string;
  profile: string;
  images?: string[];
  customPrompt?: string | null;
  history: { role: string; content: string }[];
  signal: AbortSignal;
  model?: string;
  onDelta: (text: string) => void;
  onMeta?: (meta: ChatStreamMeta) => void;
}): Promise<ChatResponse> {
  const selectedModel = model || getCachedAiSettings().model;

  try {
    const response = await apiFetch(ENDPOINTS.CHAT_STREAM, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text,
        profile,
        images,
        custom_prompt: customPrompt,
        history,
        model: selectedModel,
      }),
      signal,
    });

    if (!response.ok) {
      if (response.status === 401 && !window.aivexWindow) {
        throw new TypeError(
          "Local backend is not available in the browser demo",
        );
      }
      const errorText = await response.text();
      throw new ChatApiError(errorText || `HTTP ${response.status}`);
    }

    if (!response.body) {
      throw new ChatApiError("Сервер не вернул поток данных");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let full = "";
    let demo = false;
    let finalModel = selectedModel;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let boundary = buffer.indexOf("\n\n");
      while (boundary !== -1) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);

        for (const line of block.split("\n")) {
          if (!line.startsWith("data:")) continue;
          const raw = line.slice(5).trim();
          if (!raw) continue;

          let event: StreamEvent;
          try {
            event = JSON.parse(raw) as StreamEvent;
          } catch {
            continue;
          }

          if (event.type === "meta") {
            demo = event.demo;
            finalModel = event.model;
            onMeta?.({ demo, model: finalModel });
          } else if (event.type === "delta") {
            full += event.text;
            onDelta(event.text);
          } else if (event.type === "error") {
            throw new ChatApiError(friendlyError(event.error), full);
          }
        }

        boundary = buffer.indexOf("\n\n");
      }
    }

    return { response: full, demo, model: finalModel };
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    if (error instanceof ChatApiError) throw error;

    // Backend is unreachable: stream a local demo response.
    const response = buildDemoResponse({ text, images });
    onMeta?.({ demo: true, model: "demo/local" });
    for (const chunk of demoChunks(response)) {
      await delay(14, signal);
      onDelta(chunk);
    }

    return {
      response,
      demo: true,
      offline: true,
      model: "demo/local",
    };
  }
}
