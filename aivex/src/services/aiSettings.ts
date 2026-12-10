import { apiFetch } from "./api";

export interface AiModel {
  id: string;
  name: string;
  note: string;
}

export interface AiSettings {
  mode: "live" | "demo";
  has_api_key: boolean;
  api_key_masked: string | null;
  api_key_source?: "env" | "file" | null;
  model: string;
  available_models: AiModel[];
}

export const DEFAULT_MODELS: AiModel[] = [
  { id: "openai/gpt-4o-mini", name: "GPT-4o mini", note: "быстрый и дешёвый" },
  {
    id: "openai/gpt-4o",
    name: "GPT-4o",
    note: "умнее, поддерживает изображения",
  },
  {
    id: "anthropic/claude-3.5-sonnet",
    name: "Claude 3.5 Sonnet",
    note: "сильный в коде и тексте",
  },
  {
    id: "google/gemini-2.0-flash-001",
    name: "Gemini 2.0 Flash",
    note: "быстрый и недорогой",
  },
];

export const DEMO_SETTINGS: AiSettings = {
  mode: "demo",
  has_api_key: false,
  api_key_masked: null,
  api_key_source: null,
  model: "openai/gpt-4o-mini",
  available_models: DEFAULT_MODELS,
};

let cached: AiSettings | null = null;
let backendReachable = false;

export function getCachedAiSettings(): AiSettings {
  return cached ?? DEMO_SETTINGS;
}

export function isBackendReachable(): boolean {
  return backendReachable;
}

export function isDemoMode(): boolean {
  return getCachedAiSettings().mode === "demo";
}

function withTimeout(ms: number): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, cleanup: () => clearTimeout(timer) };
}

async function request(path: string, init?: RequestInit): Promise<AiSettings> {
  const { signal, cleanup } = withTimeout(12000);
  try {
    const response = await apiFetch(path, { ...init, signal });
    const text = await response.text();
    const data = text ? JSON.parse(text) : {};

    if (!response.ok) {
      throw new Error(data.detail || text || `HTTP ${response.status}`);
    }

    cached = data as AiSettings;
    backendReachable = true;
    return cached;
  } finally {
    cleanup();
  }
}

export async function fetchAiSettings(): Promise<AiSettings> {
  try {
    return await request("/settings");
  } catch {
    backendReachable = false;
    cached = DEMO_SETTINGS;
    return DEMO_SETTINGS;
  }
}

export async function saveApiKey(apiKey: string): Promise<AiSettings> {
  return request("/settings/api-key", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ api_key: apiKey }),
  });
}

export async function clearApiKey(): Promise<AiSettings> {
  return request("/settings/api-key", { method: "DELETE" });
}

export async function saveModel(model: string): Promise<AiSettings> {
  return request("/settings/model", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model }),
  });
}

export interface VerifyResult {
  ok: boolean;
  detail?: string;
  label?: string;
}

export async function verifyApiKey(): Promise<VerifyResult> {
  try {
    return (await request("/settings/verify", {
      method: "POST",
    })) as unknown as VerifyResult;
  } catch (error) {
    return { ok: false, detail: (error as Error).message };
  }
}
