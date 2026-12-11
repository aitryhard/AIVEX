import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { MessageSquare, Plus, Search, Trash2, X } from "lucide-react";
import { useSettings } from "../contexts/SettingsContext";
import PanelBackdrop from "./PanelBackdrop";

function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const today = new Date();
  const sameDay =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  if (sameDay) {
    return date.toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "short",
  });
}

function previewText(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "Без текста";
  return clean.length > 60 ? `${clean.slice(0, 59)}…` : clean;
}

export default function ChatHistoryPanel() {
  const {
    historyOpen,
    setHistoryOpen,
    sessions,
    activeChatId,
    newChat,
    openChat,
    deleteChat,
    panelAccentStyle,
  } = useSettings();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt);
    if (!value) return sorted;

    return sorted.filter(
      (session) =>
        session.title.toLowerCase().includes(value) ||
        session.messages.some((message) =>
          message.text.toLowerCase().includes(value),
        ),
    );
  }, [query, sessions]);

  return (
    <AnimatePresence>
      {historyOpen && (
        <>
          <PanelBackdrop onClose={() => setHistoryOpen(false)} />
          <motion.div
            data-testid="chat-history"
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed top-[96px] right-5 w-[380px] max-h-[calc(100vh-112px)] z-50 rounded-3xl border backdrop-blur-2xl flex flex-col overflow-hidden"
            style={panelAccentStyle}
          >
            <div className="flex items-center justify-between px-5 pt-4 pb-3">
              <h2 className="text-sm font-medium text-white/70 tracking-wide">
                История
              </h2>
              <button
                onClick={() => setHistoryOpen(false)}
                className="w-6 h-6 rounded-xl flex items-center justify-center text-white/20 hover:text-white hover:bg-white/[0.06] transition"
                title="Закрыть"
              >
                <X size={14} />
              </button>
            </div>

            <div className="px-5 pb-3 space-y-2">
              <div className="relative">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-white/25"
                />
                <input
                  spellCheck={false}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Поиск по чатам..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.06] text-xs text-white/70 placeholder:text-white/20 outline-none focus:border-white/20 transition"
                />
              </div>

              <button
                onClick={newChat}
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-white text-black text-xs font-medium hover:bg-white/90 transition"
              >
                <Plus size={14} />
                Новый чат
              </button>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-hide px-3 pb-3 space-y-1">
              {filtered.length === 0 && (
                <div className="px-3 py-8 text-center text-xs text-white/25">
                  {sessions.length === 0
                    ? "Здесь появятся ваши чаты"
                    : "Ничего не найдено"}
                </div>
              )}

              {filtered.map((session) => {
                const lastMessage =
                  session.messages[session.messages.length - 1]?.text ?? "";
                const active = session.id === activeChatId;

                return (
                  <div key={session.id} className="group relative">
                    <button
                      onClick={() => openChat(session.id)}
                      className={`w-full text-left px-3 py-2.5 pr-9 rounded-2xl border transition ${
                        active
                          ? "bg-white/[0.07] border-white/[0.10] text-white"
                          : "border-transparent text-white/60 hover:bg-white/[0.04] hover:text-white/80"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <MessageSquare
                          size={12}
                          className={
                            active ? "text-emerald-300/80" : "text-white/25"
                          }
                        />
                        <span className="text-xs font-medium truncate">
                          {session.title}
                        </span>
                        <span className="ml-auto text-[10px] text-white/20 shrink-0">
                          {formatDate(session.updatedAt)}
                        </span>
                      </div>
                      <div className="text-[11px] text-white/25 truncate mt-1 pl-5">
                        {previewText(lastMessage)}
                      </div>
                    </button>

                    <button
                      onClick={(event) => {
                        event.stopPropagation();
                        deleteChat(session.id);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-white/0 group-hover:text-white/25 hover:!text-red-300 hover:bg-red-500/10 transition"
                      title="Удалить чат"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
