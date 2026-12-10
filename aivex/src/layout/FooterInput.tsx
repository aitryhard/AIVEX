import { useCallback } from "react";
import { ImagePlus, AudioLines, Monitor } from "lucide-react";
import { useChat } from "../contexts/ChatContext";
import { useSettings } from "../contexts/SettingsContext";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

function FooterInput() {
  const {
    clipboardImages,
    setClipboardImages,
    messageInputRef,
    imageInputRef,
    isLoading,
    isTyping,
    isRecording,
    autoClipboard,
    setAutoClipboard,
    sendMessage,
    cancelRequest,
    startDesktopAudioRecording,
    stopDesktopAudioRecording,
    whisperLoading,
    whisperFailed,
    isScreenPeeking,
    startScreenPeek,
    stopScreenPeek,
  } = useChat();
  const { uiSettings } = useSettings();
  const isDesktop = Boolean(window.aivexWindow);
  const screenPeekAvailable = Boolean(window.aivexWindow?.captureScreen);

  const handlePaste = useCallback(
    (e: React.ClipboardEvent) => {
      const items = Array.from(e.clipboardData.items);
      const imageItems = items.filter((item) => item.type.startsWith("image/"));
      if (imageItems.length === 0) return;
      e.preventDefault();
      imageItems.forEach((item) => {
        const file = item.getAsFile();
        if (!file || file.size > MAX_IMAGE_BYTES) return;
        const reader = new FileReader();
        reader.onload = () => {
          setClipboardImages((prev: string[]) => [
            ...prev,
            reader.result as string,
          ]);
        };
        reader.readAsDataURL(file);
      });
    },
    [setClipboardImages],
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      files.forEach((file) => {
        if (file.size > MAX_IMAGE_BYTES) return;
        const reader = new FileReader();
        reader.onload = () => {
          setClipboardImages((prev: string[]) => [
            ...prev,
            reader.result as string,
          ]);
        };
        reader.readAsDataURL(file);
      });
      e.target.value = "";
    },
    [setClipboardImages],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey && !isLoading && !isTyping) {
        e.preventDefault();
        sendMessage();
      }
    },
    [isLoading, isTyping, sendMessage],
  );

  const handleRemoveImage = useCallback(
    (index: number) => {
      setClipboardImages((prev: string[]) =>
        prev.filter((_: string, i: number) => i !== index),
      );
    },
    [setClipboardImages],
  );

  const handleSendCancel = useCallback(() => {
    if (isLoading) {
      cancelRequest();
    } else {
      sendMessage();
    }
  }, [isLoading, cancelRequest, sendMessage]);

  return (
    <footer className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-black/70 via-black/25 to-transparent pointer-events-none">
      <div
        className="pointer-events-auto rounded-[28px] border border-white/10 p-3 flex flex-col shadow-2xl backdrop-blur-[40px]"
        style={{
          background: `${uiSettings.panelColor}CC`,
          borderColor: `${uiSettings.userColor}18`,
          boxShadow: `0 0 25px ${uiSettings.userColor}10`,
        }}
      >
        {clipboardImages.length > 0 && (
          <div className="mb-3 flex items-center gap-2 flex-wrap">
            {clipboardImages.map((image: string, index: number) => (
              <button
                key={index}
                onClick={() => window.aivexWindow?.openImage?.(image)}
                className="relative w-16 h-16 rounded-2xl overflow-hidden border border-white/10 bg-black/30 hover:border-white/25 transition cursor-pointer"
              >
                <img
                  src={image}
                  alt="Clipboard"
                  className="w-full h-full object-cover"
                  onError={(e) =>
                    console.error(
                      "[CLIPBOARD IMG ERROR]",
                      e.nativeEvent,
                      "src starts with:",
                      image?.slice(0, 50),
                    )
                  }
                />

                <div className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/40 transition">
                  <svg
                    className="w-5 h-5 text-white/0 hover:text-white/80 transition"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </div>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveImage(index);
                  }}
                  className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 text-white/70 hover:text-white text-xs flex items-center justify-center z-10"
                >
                  ×
                </button>
              </button>
            ))}
          </div>
        )}

        <textarea
          data-testid="chat-input"
          ref={messageInputRef}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          placeholder="Спросите Aivex"
          rows={3}
          disabled={isLoading || isTyping}
          className="w-full resize-none bg-transparent outline-none text-sm placeholder:text-white/30 disabled:opacity-40 disabled:cursor-not-allowed"
        />

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="flex items-end justify-between mt-3">
          <div className="flex items-center gap-3">
            <button
              disabled={isLoading || isTyping}
              onClick={() => imageInputRef.current?.click()}
              className="w-8 h-8 rounded-xl flex items-center justify-center bg-white/10 border border-white/10 text-white/60 hover:text-white hover:bg-white/15 transition disabled:opacity-30 disabled:hover:bg-white/10 disabled:hover:text-white/60"
              title="Прикрепить изображение"
            >
              <ImagePlus size={15} />
            </button>

            <button
              disabled={((isLoading || isTyping) && !isRecording) || !isDesktop}
              onClick={
                isRecording
                  ? stopDesktopAudioRecording
                  : whisperFailed || whisperLoading || !isDesktop
                    ? undefined
                    : startDesktopAudioRecording
              }
              className={
                isRecording
                  ? "w-8 h-8 rounded-xl flex items-center justify-center bg-red-500/80 border border-red-400/30 text-white hover:bg-red-500 transition"
                  : whisperFailed || !isDesktop
                    ? "w-8 h-8 rounded-xl flex items-center justify-center bg-white/5 border border-white/5 text-white/20"
                    : whisperLoading || isLoading || isTyping
                      ? "w-8 h-8 rounded-xl flex items-center justify-center bg-white/5 border border-white/5 text-white/30"
                      : "w-8 h-8 rounded-xl flex items-center justify-center bg-white/10 border border-white/10 text-white/60 hover:text-white hover:bg-white/15 transition"
              }
              title={
                isRecording
                  ? "Остановить запись"
                  : !isDesktop
                    ? "Аудиозапись доступна в desktop-версии"
                    : whisperFailed
                      ? "Модель распознавания не загружена в этой сборке"
                      : whisperLoading
                        ? "Загрузка модели распознавания..."
                        : "Записать аудио рабочего стола"
              }
            >
              <AudioLines size={15} />
            </button>

            <button
              disabled={!screenPeekAvailable && !isScreenPeeking}
              onClick={
                isScreenPeeking
                  ? stopScreenPeek
                  : screenPeekAvailable && !isLoading && !isTyping
                    ? startScreenPeek
                    : undefined
              }
              className={
                isScreenPeeking
                  ? "w-8 h-8 rounded-xl flex items-center justify-center bg-emerald-500/80 border border-emerald-400/30 text-white hover:bg-emerald-500 transition"
                  : screenPeekAvailable
                    ? "w-8 h-8 rounded-xl flex items-center justify-center bg-white/10 border border-white/10 text-white/60 hover:text-white hover:bg-white/15 transition"
                    : "w-8 h-8 rounded-xl flex items-center justify-center bg-white/5 border border-white/5 text-white/20"
              }
              title={
                isScreenPeeking
                  ? "Остановить показ экрана"
                  : screenPeekAvailable
                    ? "Показать экран AI"
                    : "Screen Peek доступен в desktop-версии"
              }
            >
              <Monitor size={15} />
            </button>

            <button
              disabled={isLoading || isTyping}
              onClick={() => setAutoClipboard(!autoClipboard)}
              className={
                autoClipboard
                  ? "text-xs text-emerald-300/80 hover:text-emerald-200 transition disabled:opacity-40"
                  : "text-xs text-white/30 hover:text-white/60 transition disabled:opacity-40"
              }
            >
              {autoClipboard ? "Буфер вкл." : "Буфер выкл."}
            </button>
          </div>

          <div className="flex flex-col items-end gap-0.5">
            <button
              data-testid="chat-send"
              disabled={isTyping}
              onClick={handleSendCancel}
              className={
                isLoading
                  ? "px-5 py-2 rounded-2xl bg-red-500/80 text-white text-sm font-medium hover:bg-red-500 transition"
                  : isTyping
                    ? "px-5 py-2 rounded-2xl bg-white/10 text-white/25 text-sm font-medium cursor-not-allowed"
                    : "px-5 py-2 rounded-2xl bg-white text-black text-sm font-medium hover:bg-white/90 transition"
              }
            >
              {isLoading ? "Отменить" : "Отправить"}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default FooterInput;
