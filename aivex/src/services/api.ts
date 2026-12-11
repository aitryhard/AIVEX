import { API_URL } from "./config";

let tokenPromise: Promise<string> | null = null;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function loadToken(force = false): Promise<string> {
  if (!window.aivexWindow?.getBackendToken) return "";

  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (!tokenPromise || force || attempt > 0) {
      tokenPromise = window.aivexWindow
        .getBackendToken()
        .then((token) => token?.trim() ?? "")
        .catch(() => "");
    }

    const token = await tokenPromise;
    if (token) return token;

    tokenPromise = null;
    if (attempt < 5) await sleep(150);
  }

  return "";
}

/**
 * Fetch wrapper for the local backend. Adds the per-launch token that the
 * backend writes to the user profile and retries once if the token was not
 * ready yet (race between backend startup and the first request).
 */
export async function apiFetch(
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<Response> {
  const token = await loadToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("X-Aivex-Token", token);

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (response.status === 401 && retry) {
    const fresh = await loadToken(true);
    if (fresh) {
      headers.set("X-Aivex-Token", fresh);
      return fetch(`${API_URL}${path}`, { ...init, headers });
    }
  }

  return response;
}
