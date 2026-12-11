import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("./config", () => ({ API_URL: "http://127.0.0.1:8000" }));
vi.mock("./endpoints", () => ({
  ENDPOINTS: { CHAT: "/chat", CHAT_STREAM: "/chat/stream" },
}));

const module = await import("./chatapi");

const signal = new AbortController().signal;

async function call(
  overrides: Partial<Parameters<typeof module.sendChatRequest>[0]> = {},
) {
  return module.sendChatRequest({
    text: "Hi",
    profile: "Tutor",
    images: [],
    customPrompt: null,
    history: [],
    signal,
    ...overrides,
  });
}

describe("sendChatRequest", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {});
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          response: "Hello",
          demo: false,
          model: "openai/gpt-4o-mini",
        }),
    }) as unknown as typeof globalThis.fetch;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the selected model and no device_id", async () => {
    await call({ model: "openai/gpt-4o-mini" });

    const body = JSON.parse(
      (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0][1].body,
    );
    expect(body.text).toBe("Hi");
    expect(body.device_id).toBeUndefined();
    expect(body.model).toBe("openai/gpt-4o-mini");
  });

  it("passes through the demo flag from the backend", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({ response: "Demo", demo: true, model: "demo/local" }),
    });

    const result = await call({ text: "Show me demo mode" });
    expect(result.demo).toBe(true);
    expect(result.response).toBe("Demo");
  });

  it("throws on non-ok HTTP status", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
      text: () => Promise.resolve("Server crash"),
    });

    await expect(call({ text: "X" })).rejects.toThrow("Server crash");
  });

  it("maps backend error codes to Russian messages", async () => {
    (globalThis.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ error: "invalid_api_key" }),
    });

    await expect(call({ text: "Y" })).rejects.toThrow(
      "OpenRouter отклонил ключ. Проверьте его в Настройках → AI.",
    );
  });

  it("falls back to a local demo response when the backend is unreachable", async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(
        new TypeError("Failed to fetch"),
      ) as unknown as typeof globalThis.fetch;

    const result = await call({ text: "Привет" });
    expect(result.demo).toBe(true);
    expect(result.offline).toBe(true);
    expect(result.response).toContain("Aivex");
  });
});

function sseResponse(events: object[]) {
  const encoder = new TextEncoder();
  const chunks = events.map((event) =>
    encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
  );

  return {
    ok: true,
    body: new ReadableStream({
      start(controller) {
        chunks.forEach((chunk) => controller.enqueue(chunk));
        controller.close();
      },
    }),
  };
}

async function stream(
  overrides: Partial<Parameters<typeof module.sendChatStream>[0]> = {},
) {
  return module.sendChatStream({
    text: "Hi",
    profile: "Tutor",
    images: [],
    customPrompt: null,
    history: [],
    signal,
    onDelta: () => {},
    ...overrides,
  });
}

describe("sendChatStream", () => {
  beforeEach(() => {
    vi.stubGlobal("window", {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses meta, deltas and the final model", async () => {
    const deltas: string[] = [];
    const meta: Array<{ demo: boolean; model: string }> = [];

    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        sseResponse([
          { type: "meta", demo: false, model: "openai/gpt-4o" },
          { type: "delta", text: "Hel" },
          { type: "delta", text: "lo" },
          { type: "done" },
        ]),
      ) as unknown as typeof globalThis.fetch;

    const result = await stream({
      text: "Stream test",
      model: "openai/gpt-4o",
      onDelta: (delta) => deltas.push(delta),
      onMeta: (value) => meta.push(value),
    });

    expect(deltas.join("")).toBe("Hello");
    expect(meta[0]).toEqual({ demo: false, model: "openai/gpt-4o" });
    expect(result.response).toBe("Hello");
    expect(result.demo).toBe(false);
    expect(result.model).toBe("openai/gpt-4o");
  });

  it("throws a friendly error from an SSE error event", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      sseResponse([
        { type: "meta", demo: false, model: "openai/gpt-4o" },
        { type: "error", error: "invalid_api_key" },
      ]),
    ) as unknown as typeof globalThis.fetch;

    await expect(stream({ text: "Bad key stream" })).rejects.toThrow(
      "OpenRouter отклонил ключ. Проверьте его в Настройках → AI.",
    );
  });

  it("falls back to a local demo stream when the backend is unreachable", async () => {
    globalThis.fetch = vi
      .fn()
      .mockRejectedValue(
        new TypeError("Failed to fetch"),
      ) as unknown as typeof globalThis.fetch;

    const deltas: string[] = [];
    const result = await stream({
      text: "Привет",
      onDelta: (delta) => deltas.push(delta),
    });

    expect(result.demo).toBe(true);
    expect(result.offline).toBe(true);
    expect(deltas.join("")).toContain("Aivex");
  });
});
