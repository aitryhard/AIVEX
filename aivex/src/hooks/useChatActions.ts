import { useRef, useState, Dispatch, SetStateAction } from "react";
import { START_MESSAGES } from "../constants/startMessages";
import { MAX_CHAT_RESPONSE_LENGTH } from "../constants/chatLimits";
import { getTime } from "../utils/getTime";
import { buildCustomPrompt } from "../utils/buildCustomPrompt";
import { generateFilename } from "../utils/generateFilename";
import { generateId } from "../utils/generateId";
import { ChatApiError, sendChatStream } from "../services/chatapi";
import { getCachedAiSettings } from "../services/aiSettings";
import type { Message, Profile } from "../types";

function buildHistory(messages: Message[]) {
  return messages
    .filter((msg) => !START_MESSAGES.includes(msg.text))
    .map((msg) => ({
      role: msg.role === "ai" ? "assistant" : "user",
      content: msg.text,
    }));
}

export function useChatActions({
  isLoading,
  isTyping,
  setIsLoading,
  setIsTyping,
  messages,
  setMessages,
  messageInputRef,
  clipboardImages,
  setClipboardImages,
  customProfiles,
  profile,
}: {
  isLoading: boolean;
  isTyping: boolean;
  setIsLoading: Dispatch<SetStateAction<boolean>>;
  setIsTyping: Dispatch<SetStateAction<boolean>>;
  messages: Message[];
  setMessages: Dispatch<SetStateAction<Message[]>>;
  messageInputRef: React.RefObject<HTMLTextAreaElement | null>;
  clipboardImages: string[];
  setClipboardImages: Dispatch<SetStateAction<string[]>>;
  customProfiles: Profile[];
  profile: string;
}) {
  const abortControllerRef = useRef<AbortController | null>(null);
  const sendInProgressRef = useRef(false);
  const [copiedCode, setCopiedCode] = useState("");
  const [copiedText, setCopiedText] = useState("");

  function cancelRequest() {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    setIsLoading(false);
    setIsTyping(false);
  }

  async function copyText(text: string) {
    await navigator.clipboard.writeText(text);

    setCopiedText(text);

    setTimeout(() => {
      setCopiedText("");
    }, 2000);
  }

  async function copyCode(code: string) {
    await navigator.clipboard.writeText(code);

    setCopiedCode(code);

    setTimeout(() => {
      setCopiedCode("");
    }, 2000);
  }

  async function sendMessage() {
    if (isLoading || isTyping || sendInProgressRef.current) return;
    sendInProgressRef.current = true;

    const userMessage = messageInputRef.current?.value.trim() || "";

    if (!userMessage && clipboardImages.length === 0) {
      sendInProgressRef.current = false;
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsTyping(false);

    const displayMessage = userMessage || "";

    setMessages((prev) => [
      ...prev,
      {
        id: generateId(),
        role: "user",
        text: displayMessage,
        time: getTime(),
        profile: profile,
        images: clipboardImages,
      },
    ]);

    if (messageInputRef.current) {
      messageInputRef.current.value = "";
    }

    setClipboardImages([]);

    if (controller.signal.aborted) {
      sendInProgressRef.current = false;
      return;
    }

    setIsLoading(true);

    const aiMessageId = generateId();
    let fullText = "";
    let created = false;
    let demo = false;

    const renderPartial = (text: string) => {
      fullText = text;

      if (!created) {
        created = true;
        setIsLoading(false);
        setIsTyping(true);
        setMessages((prev) => [
          ...prev,
          {
            id: aiMessageId,
            role: "ai",
            text: fullText,
            time: getTime(),
            profile,
            demo,
          },
        ]);
        return;
      }

      setMessages((prev) =>
        prev.map((message) =>
          message.id === aiMessageId
            ? { ...message, text: fullText, demo }
            : message,
        ),
      );
    };

    try {
      const safeCustomProfiles = Array.isArray(customProfiles)
        ? customProfiles
        : [];

      const activeCustomProfile = safeCustomProfiles.find(
        (item) => item.name === profile,
      );

      const data = await sendChatStream({
        text: userMessage,
        profile,
        images: clipboardImages,
        model: getCachedAiSettings().model,
        customPrompt: activeCustomProfile
          ? buildCustomPrompt(activeCustomProfile)
          : null,
        history: buildHistory(messages),
        signal: controller.signal,
        onMeta: (meta) => {
          demo = meta.demo;
        },
        onDelta: (delta) => {
          renderPartial(fullText + delta);
        },
      });

      if (!created) {
        renderPartial(data.response);
      }

      if (fullText.length > MAX_CHAT_RESPONSE_LENGTH) {
        const fileName = generateFilename(fullText);
        const saveResult = await window.aivexWindow?.saveTextFile(
          fullText,
          fileName,
        );

        setMessages((prev) =>
          prev.map((message) =>
            message.id === aiMessageId
              ? {
                  ...message,
                  text: saveResult?.saved
                    ? ""
                    : "Ответ получился слишком большим, но файл не был сохранён.",
                  file: saveResult?.saved
                    ? { path: saveResult.path!, name: fileName + ".txt" }
                    : null,
                  demo,
                }
              : message,
          ),
        );
      }

      setClipboardImages([]);
    } catch (error) {
      if ((error as Error).name === "AbortError") {
        return;
      }

      const partial =
        error instanceof ChatApiError ? (error as ChatApiError).partial : "";

      if (partial) {
        renderPartial(partial);
      }

      console.error("Chat error:", error);

      setMessages((prev) => [
        ...prev,
        {
          id: generateId(),
          role: "ai",
          text: `Ошибка: ${(error as Error).message}`,
          time: getTime(),
        },
      ]);
    } finally {
      setIsLoading(false);
      setIsTyping(false);
      abortControllerRef.current = null;
      sendInProgressRef.current = false;
    }
  }

  return {
    copiedCode,
    copiedText,
    copyText,
    copyCode,
    sendMessage,
    cancelRequest,
  };
}
