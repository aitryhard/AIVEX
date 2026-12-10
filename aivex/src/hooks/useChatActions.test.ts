import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const { MockChatApiError } = vi.hoisted(() => {
  class MockChatApiError extends Error {
    partial = "";
  }
  return { MockChatApiError };
});

vi.mock("../services/chatapi", () => ({
  sendChatStream: vi.fn(),
  ChatApiError: MockChatApiError,
}));

const { sendChatStream } = await import("../services/chatapi");
const { useChatActions } = await import("./useChatActions");

function defaults(overrides: Record<string, unknown> = {}) {
  return {
    isLoading: false,
    isTyping: false,
    setIsLoading: vi.fn(),
    setIsTyping: vi.fn(),
    messages: [],
    setMessages: vi.fn(),
    messageInputRef: {
      current: { value: "" },
    } as unknown as React.RefObject<HTMLTextAreaElement | null>,
    clipboardImages: [],
    setClipboardImages: vi.fn(),
    customProfiles: [],
    profile: "Tutor",
    ...overrides,
  };
}

describe("useChatActions", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(sendChatStream).mockClear();
    vi.mocked(sendChatStream).mockResolvedValue({
      response: "OK",
      demo: false,
      model: "openai/gpt-4o-mini",
    });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("exposes expected functions", () => {
    const { result } = renderHook(() => useChatActions(defaults()));
    expect(result.current.sendMessage).toBeTypeOf("function");
    expect(result.current.cancelRequest).toBeTypeOf("function");
    expect(result.current.copyText).toBeTypeOf("function");
  });

  it("blocks send when isTyping is true", async () => {
    const setMessages = vi.fn();
    const { result } = renderHook(() =>
      useChatActions(defaults({ isTyping: true, setMessages })),
    );
    await act(async () => {
      result.current.sendMessage();
    });
    expect(setMessages).not.toHaveBeenCalled();
  });

  it("sends messages without a daily limit", async () => {
    const today = new Date().toISOString().slice(0, 10);
    localStorage.setItem(
      "aivex_daily_count",
      JSON.stringify({ date: today, count: 50 }),
    );

    const setMessages = vi.fn();
    const { result } = renderHook(() =>
      useChatActions(
        defaults({
          setMessages,
          messageInputRef: {
            current: { value: "hello" },
          } as unknown as React.RefObject<HTMLTextAreaElement | null>,
        }),
      ),
    );

    await act(async () => {
      result.current.sendMessage();
    });

    expect(sendChatStream).toHaveBeenCalled();
  });

  it("does not call the API when input is empty and no images", async () => {
    const { result } = renderHook(() => useChatActions(defaults()));

    await act(async () => {
      result.current.sendMessage();
    });

    expect(sendChatStream).not.toHaveBeenCalled();
  });

  it("calls the streaming API with the text message", async () => {
    const { result } = renderHook(() =>
      useChatActions(
        defaults({
          messageInputRef: {
            current: { value: "test message" },
          } as unknown as React.RefObject<HTMLTextAreaElement | null>,
        }),
      ),
    );

    await act(async () => {
      result.current.sendMessage();
    });

    vi.advanceTimersByTime(500);

    await act(async () => {});
    expect(sendChatStream).toHaveBeenCalled();
  });
});
