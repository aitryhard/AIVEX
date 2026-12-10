import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  Dispatch,
  SetStateAction,
} from "react";
import type { ChatSession, Message } from "../types";
import { generateId } from "../utils/generateId";

const SESSIONS_KEY = "aivex_chat_history";
const ACTIVE_KEY = "aivex_active_chat";
const MAX_SESSIONS = 40;

function isMessage(value: unknown): value is Message {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.id === "string" &&
    (item.role === "user" || item.role === "ai") &&
    typeof item.text === "string"
  );
}

function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (session): session is ChatSession =>
          Boolean(session) &&
          typeof session === "object" &&
          typeof session.id === "string" &&
          Array.isArray(session.messages),
      )
      .map((session) => ({
        id: session.id,
        title:
          typeof session.title === "string" && session.title
            ? session.title
            : "Новый чат",
        messages: session.messages.filter(isMessage),
        createdAt:
          typeof session.createdAt === "number"
            ? session.createdAt
            : Date.now(),
        updatedAt:
          typeof session.updatedAt === "number"
            ? session.updatedAt
            : Date.now(),
      }))
      .slice(0, MAX_SESSIONS);
  } catch {
    return [];
  }
}

function loadActiveId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

function deriveTitle(messages: Message[]): string {
  const firstUser = messages.find(
    (message) => message.role === "user" && message.text.trim(),
  );
  if (firstUser) {
    const text = firstUser.text.trim().replace(/\s+/g, " ");
    return text.length > 48 ? `${text.slice(0, 47)}…` : text;
  }
  if (messages.some((message) => message.images?.length)) return "Изображение";
  return "Новый чат";
}

function persistSessions(sessions: ChatSession[]) {
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // Storage quota is usually hit by screenshots. Drop the oldest sessions.
    for (let size = sessions.length - 1; size >= 0; size -= 1) {
      try {
        localStorage.setItem(
          SESSIONS_KEY,
          JSON.stringify(sessions.slice(0, size)),
        );
        return;
      } catch {
        // keep shrinking
      }
    }
  }
}

export function useChatHistory() {
  const [sessions, setSessions] = useState<ChatSession[]>(loadSessions);
  const [activeId, setActiveId] = useState<string | null>(loadActiveId);
  const [historyOpen, setHistoryOpen] = useState(false);
  const activeIdRef = useRef<string | null>(activeId);

  useEffect(() => {
    if (activeId && !sessions.some((session) => session.id === activeId)) {
      activeIdRef.current = null;
      setActiveId(null);
    }
  }, [activeId, sessions]);

  useEffect(() => {
    const timer = setTimeout(() => persistSessions(sessions), 500);
    return () => clearTimeout(timer);
  }, [sessions]);

  useEffect(() => {
    try {
      if (activeId) localStorage.setItem(ACTIVE_KEY, activeId);
      else localStorage.removeItem(ACTIVE_KEY);
    } catch {
      // ignore storage errors
    }
  }, [activeId]);

  const messages = useMemo(() => {
    if (!activeId) return [];
    return sessions.find((session) => session.id === activeId)?.messages ?? [];
  }, [activeId, sessions]);

  const setMessages: Dispatch<SetStateAction<Message[]>> = useCallback(
    (action) => {
      const now = Date.now();
      let id = activeIdRef.current;

      if (!id) {
        id = generateId();
        activeIdRef.current = id;
        setActiveId(id);
        setSessions((prev) =>
          [
            {
              id: id as string,
              title: "Новый чат",
              messages: [],
              createdAt: now,
              updatedAt: now,
            },
            ...prev,
          ].slice(0, MAX_SESSIONS),
        );
      }

      const sessionId = id;
      setSessions((prev) =>
        prev.map((session) => {
          if (session.id !== sessionId) return session;
          const nextMessages =
            typeof action === "function"
              ? (action as (value: Message[]) => Message[])(session.messages)
              : action;
          return {
            ...session,
            messages: nextMessages,
            title: deriveTitle(nextMessages),
            updatedAt: now,
          };
        }),
      );
    },
    [],
  );

  const newChat = useCallback(() => {
    activeIdRef.current = null;
    setActiveId(null);
    setHistoryOpen(false);
  }, []);

  const openChat = useCallback((id: string) => {
    activeIdRef.current = id;
    setActiveId(id);
    setHistoryOpen(false);
  }, []);

  const deleteChat = useCallback((id: string) => {
    setSessions((prev) => prev.filter((session) => session.id !== id));
    if (activeIdRef.current === id) {
      activeIdRef.current = null;
      setActiveId(null);
    }
  }, []);

  return {
    sessions,
    activeId,
    messages,
    setMessages,
    newChat,
    openChat,
    deleteChat,
    historyOpen,
    setHistoryOpen,
  };
}
