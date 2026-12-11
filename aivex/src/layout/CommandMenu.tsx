import { useEffect, useState, type ComponentType } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AudioLines,
  Clipboard,
  History,
  LogOut,
  Monitor,
  Pin,
  Plus,
  Power,
  SlidersHorizontal,
  Square,
  X,
} from "lucide-react";
import { useChat } from "../contexts/ChatContext";
import { useSettings } from "../contexts/SettingsContext";
import { useProfile } from "../contexts/ProfileContext";

type Icon = ComponentType<{ size?: number; strokeWidth?: number }>;

function MenuItem({
  icon: Icon,
  label,
  hint,
  onClick,
  active,
  disabled,
  danger,
  switchValue,
  testId,
}: {
  icon: Icon;
  label: string;
  hint?: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  danger?: boolean;
  switchValue?: boolean;
  testId?: string;
}) {
  return (
    <button
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition disabled:opacity-30 disabled:cursor-not-allowed ${
        danger
          ? "text-red-300/70 hover:bg-red-500/10 hover:text-red-200"
          : active
            ? "bg-white/[0.07] text-white/90"
            : "text-white/60 hover:bg-white/[0.05] hover:text-white/90"
      }`}
    >
      <span
        className={`w-7 h-7 shrink-0 rounded-lg border flex items-center justify-center ${
          danger
            ? "border-red-400/15 bg-red-500/5 text-red-300/70"
            : active
              ? "border-emerald-400/20 bg-emerald-500/10 text-emerald-300/80"
              : "border-white/[0.06] bg-white/[0.035] text-white/40"
        }`}
      >
        <Icon size={14} strokeWidth={1.8} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-xs truncate">{label}</span>
        {hint && (
          <span className="block text-[10px] text-white/25 truncate mt-0.5">
            {hint}
          </span>
        )}
      </span>
      {switchValue !== undefined && (
        <span
          className={`w-7 h-4 rounded-full border relative shrink-0 transition ${
            switchValue
              ? "bg-emerald-500/60 border-emerald-400/30"
              : "bg-white/[0.06] border-white/10"
          }`}
        >
          <span
            className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${
              switchValue ? "left-3.5" : "left-0.5"
            }`}
          />
        </span>
      )}
    </button>
  );
}

function Section({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-2">
      <div className="px-2.5 pt-3 pb-1 text-[9px] uppercase tracking-[0.18em] text-white/20">
        {label}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

export default function CommandMenu({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    panelAccentStyle,
    setSettingsOpen,
    setHistoryOpen,
    newChat,
    aiSettings,
    aiLoading,
    appVersion,
  } = useSettings();
  const {
    isLoading,
    isTyping,
    autoClipboard,
    setAutoClipboard,
    isRecording,
    startDesktopAudioRecording,
    stopDesktopAudioRecording,
    whisperLoading,
    whisperFailed,
    isScreenPeeking,
    startScreenPeek,
    stopScreenPeek,
  } = useChat();
  const { setProfileMenu, setProfileCreatorOpen } = useProfile();
  const [pinned, setPinned] = useState(true);
  const [autostart, setAutostart] = useState(false);
  const [autostartBusy, setAutostartBusy] = useState(false);

  const isDesktop = Boolean(window.aivexWindow);
  const screenAvailable = Boolean(window.aivexWindow?.captureScreen);
  const audioAvailable = isDesktop && !whisperFailed;
  const busy = isLoading || isTyping;

  useEffect(() => {
    if (!open) return;

    window.aivexWindow
      ?.getAlwaysOnTop?.()
      .then(setPinned)
      .catch(() => {});
    window.aivexWindow
      ?.getAutostart?.()
      .then(setAutostart)
      .catch(() => {});

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [open, onClose]);

  function closeOtherPanels() {
    setSettingsOpen(false);
    setHistoryOpen(false);
    setProfileMenu(false);
    setProfileCreatorOpen(false);
  }

  function openSettings() {
    closeOtherPanels();
    setSettingsOpen(true);
    onClose();
  }

  function openHistory() {
    closeOtherPanels();
    setHistoryOpen(true);
    onClose();
  }

  function togglePin() {
    const next = !pinned;
    setPinned(next);
    window.aivexWindow?.setAlwaysOnTop(next);
  }

  async function toggleAutostart() {
    if (!window.aivexWindow?.setAutostart) return;
    setAutostartBusy(true);
    try {
      const next = await window.aivexWindow.setAutostart(!autostart);
      setAutostart(next);
    } catch {
      // ignore; the setting just stays unchanged
    } finally {
      setAutostartBusy(false);
    }
  }

  function toggleScreenPeek() {
    if (!screenAvailable) return;
    if (isScreenPeeking) stopScreenPeek();
    else if (!busy) startScreenPeek();
    onClose();
  }

  function toggleAudio() {
    if (!audioAvailable || whisperLoading) return;
    if (isRecording) stopDesktopAudioRecording();
    else if (!busy) startDesktopAudioRecording();
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]"
            onMouseDown={onClose}
          />

          <motion.div
            data-testid="command-menu"
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="fixed top-[82px] right-4 z-50 w-[326px] max-h-[calc(100vh-100px)] overflow-y-auto scrollbar-hide rounded-[26px] border backdrop-blur-2xl p-2.5"
            style={panelAccentStyle}
          >
            <div className="flex items-center gap-2.5 px-2 pt-1 pb-2">
              <span className="w-8 h-8 rounded-xl bg-white text-black flex items-center justify-center font-bold text-lg leading-none">
                A
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-white/90">Aivex</div>
                <div className="text-[10px] text-white/30 truncate">
                  {aiSettings.mode === "live"
                    ? `Live · ${aiSettings.model}`
                    : "Демо-режим"}
                  {aiLoading ? " · проверяю…" : ""}
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-white/25 hover:text-white hover:bg-white/[0.06] transition"
                title="Закрыть меню"
              >
                <X size={14} />
              </button>
            </div>

            <div className="h-px bg-white/[0.06] mx-2" />

            <Section label="Чат">
              <MenuItem
                icon={Plus}
                label="Новый чат"
                onClick={() => {
                  newChat();
                  closeOtherPanels();
                  onClose();
                }}
              />
              <MenuItem
                icon={History}
                label="История чатов"
                testId="menu-history"
                onClick={openHistory}
              />
            </Section>

            <Section label="Инструменты">
              <MenuItem
                icon={Monitor}
                label={
                  isScreenPeeking ? "Остановить Screen Peek" : "Screen Peek"
                }
                hint={
                  !screenAvailable
                    ? "Доступно в desktop-версии"
                    : isScreenPeeking
                      ? "Идёт анализ экрана"
                      : "Ctrl+Shift+A"
                }
                active={isScreenPeeking}
                disabled={!screenAvailable}
                onClick={toggleScreenPeek}
              />
              <MenuItem
                icon={AudioLines}
                label={isRecording ? "Остановить запись" : "Аудио"}
                hint={
                  !isDesktop
                    ? "Доступно в desktop-версии"
                    : whisperFailed
                      ? "Нет компонента Whisper"
                      : whisperLoading
                        ? "Загрузка модели…"
                        : isRecording
                          ? "Идёт запись"
                          : "Системный звук"
                }
                active={isRecording}
                disabled={!audioAvailable || whisperLoading}
                onClick={toggleAudio}
              />
              <MenuItem
                icon={Clipboard}
                label="Буфер обмена"
                switchValue={autoClipboard}
                onClick={() => setAutoClipboard((value) => !value)}
              />
            </Section>

            <Section label="Приложение">
              <MenuItem
                icon={SlidersHorizontal}
                label="Настройки"
                testId="menu-settings"
                onClick={openSettings}
              />
              <MenuItem
                icon={Pin}
                label="Всегда сверху"
                switchValue={pinned}
                onClick={togglePin}
              />
              <MenuItem
                icon={Power}
                label="Автозапуск"
                switchValue={autostart}
                disabled={!isDesktop || autostartBusy}
                onClick={toggleAutostart}
              />
              <MenuItem
                icon={Square}
                label="Развернуть окно"
                onClick={() => {
                  window.aivexWindow?.maximize();
                  onClose();
                }}
              />
              <MenuItem
                icon={LogOut}
                label="Выход"
                danger
                onClick={() => window.aivexWindow?.quit?.()}
              />
            </Section>

            <div className="px-2.5 pt-2 pb-1 text-[9px] text-white/15">
              Aivex v{appVersion || "2.0.2"}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
