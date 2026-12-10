import { ENDPOINTS } from "./endpoints";
import { apiFetch } from "./api";
import type { ChatResponse } from "../types";

export async function transcribeAudio(blob: Blob): Promise<ChatResponse> {
  const formData = new FormData();
  formData.append("file", blob, "desktop-audio.webm");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);

  try {
    const response = await apiFetch(ENDPOINTS.TRANSCRIBE_AUDIO, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText);
    }

    return response.json();
  } finally {
    clearTimeout(timer);
  }
}
