import { forwardRef, useState, useCallback, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { HexColorPicker } from "react-colorful";
import ScrollFade from "../components/ScrollFade";
import PanelBackdrop from "./PanelBackdrop";
import { THEME_PRESETS } from "../constants/themePresets";
import type { UiSettings } from "../types";
import { useSettings } from "../contexts/SettingsContext";
import { useProfile } from "../contexts/ProfileContext";
import { useChat } from "../contexts/ChatContext";
import { STORAGE_KEYS } from "../constants/storageKeys";
import {
  checkForUpdate,
  openDownload,
  type UpdateInfo,
} from "../services/updates";

const SettingsPanel = forwardRef<HTMLDivElement>(
  function SettingsPanel(props, ref) {
    const {
      settingsOpen,
      setSettingsOpen,
      panelAccentStyle,
      isDark,
      customThemes,
      applyThemePreset,
      deleteCustomTheme,
      resetUiSettings,
      setThemeCreatorOpen,
      uiSettings,
      setUiSettings,
      activeColorTarget,
      setActiveColorTarget,
      appVersion,
      aiSettings,
      aiLoading,
      aiError,
      saveAiKey,
      clearAiKey,
      changeAiModel,
      verifyAiKey,
    } = useSettings();
    const { setProfileMenu, setProfileCreatorOpen } = useProfile();
    const { messages } = useChat();

    const [apiKeyInput, setApiKeyInput] = useState("");
    const [savingKey, setSavingKey] = useState(false);
    const [customModelOpen, setCustomModelOpen] = useState(false);
    const [customModel, setCustomModel] = useState("");
    const [modelOpen, setModelOpen] = useState(false);
    const modelRef = useRef<HTMLDivElement>(null);
    const [autostart, setAutostart] = useState(false);
    const [autostartBusy, setAutostartBusy] = useState(false);
    const [autostartError, setAutostartError] = useState("");
    const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
    const [updateChecking, setUpdateChecking] = useState(false);
    const [updateChecked, setUpdateChecked] = useState(false);
    const [updateError, setUpdateError] = useState("");
    const [verifyState, setVerifyState] = useState<{
      state: "idle" | "ok" | "fail";
      detail?: string;
    }>({
      state: "idle",
    });
    useEffect(() => {
      if (!window.aivexWindow?.getAutostart) return;
      window.aivexWindow
        .getAutostart()
        .then(setAutostart)
        .catch(() => {});
    }, []);

    useEffect(() => {
      if (!modelOpen) return;

      function closeModel(event: MouseEvent) {
        if (
          modelRef.current &&
          !modelRef.current.contains(event.target as Node)
        ) {
          setModelOpen(false);
        }
      }

      function closeOnEscape(event: KeyboardEvent) {
        if (event.key === "Escape") setModelOpen(false);
      }

      document.addEventListener("mousedown", closeModel);
      window.addEventListener("keydown", closeOnEscape);
      return () => {
        document.removeEventListener("mousedown", closeModel);
        window.removeEventListener("keydown", closeOnEscape);
      };
    }, [modelOpen]);

    const themeScrollRef = useRef<HTMLDivElement>(null);
    const [canScrollUp, setCanScrollUp] = useState(false);
    const [canScrollDown, setCanScrollDown] = useState(false);

    const scrollRef = useRef<HTMLDivElement>(null);
    const [panelScrollUp, setPanelScrollUp] = useState(false);
    const [panelScrollDown, setPanelScrollDown] = useState(false);

    const updatePanelScroll = useCallback(() => {
      const el = scrollRef.current;
      if (!el) return;
      setPanelScrollUp(el.scrollTop > 4);
      setPanelScrollDown(el.scrollTop < el.scrollHeight - el.clientHeight - 4);
    }, []);

    const updateThemeScroll = useCallback(() => {
      const el = themeScrollRef.current;
      if (!el) return;
      setCanScrollUp(el.scrollTop > 4);
      setCanScrollDown(el.scrollTop < el.scrollHeight - el.clientHeight - 4);
    }, []);

    useEffect(() => {
      if (settingsOpen) {
        const raf = requestAnimationFrame(() => {
          updatePanelScroll();
          updateThemeScroll();
        });
        return () => cancelAnimationFrame(raf);
      }
    }, [settingsOpen, updatePanelScroll, updateThemeScroll]);

    const setPanelRef = useCallback(
      (el: HTMLDivElement | null) => {
        scrollRef.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref)
          (ref as React.MutableRefObject<HTMLDivElement | null>).current = el;
      },
      [ref],
    );

    return (
      <AnimatePresence>
        {settingsOpen && (
          <>
            <PanelBackdrop onClose={() => setSettingsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.97 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="fixed top-[96px] right-5 w-[380px] z-50 rounded-3xl border backdrop-blur-2xl"
              style={panelAccentStyle}
            >
              <div className="relative">
                <div
                  ref={setPanelRef}
                  onScroll={updatePanelScroll}
                  className="max-h-[calc(100vh-112px)] overflow-y-auto scrollbar-hide p-5"
                >
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-sm font-medium text-white/70 tracking-wide">
                      Настройки
                    </h2>
                    <button
                      onClick={() => setSettingsOpen(false)}
                      className="w-6 h-6 rounded-xl flex items-center justify-center text-white/20 hover:text-white hover:bg-white/[0.06] transition"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-[11px] font-medium text-white/40 tracking-widest uppercase">
                          AI
                        </h3>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full border font-medium tracking-wider ${
                            aiSettings.mode === "live"
                              ? isDark
                                ? "text-emerald-300 border-emerald-400/30 bg-emerald-500/10"
                                : "text-emerald-700 border-emerald-600/30 bg-emerald-500/10"
                              : isDark
                                ? "text-amber-300 border-amber-400/30 bg-amber-500/10"
                                : "text-amber-700 border-amber-600/40 bg-amber-500/15"
                          }`}
                        >
                          {aiSettings.mode === "live" ? "LIVE" : "DEMO"}
                        </span>
                      </div>

                      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-4 space-y-3">
                        {aiSettings.has_api_key ? (
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-[11px] text-white/40 mb-1">
                                Ключ подключён
                              </div>
                              <div className="text-[11px] font-mono text-white/70 truncate">
                                {aiSettings.api_key_masked}
                              </div>
                              {aiSettings.api_key_source === "env" && (
                                <div className="text-[10px] text-white/30 mt-1">
                                  из переменной OPENROUTER_API_KEY
                                </div>
                              )}
                            </div>
                            <button
                              onClick={async () => {
                                await clearAiKey();
                                setVerifyState({ state: "idle" });
                              }}
                              className="shrink-0 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06] text-[11px] text-white/40 hover:text-red-300 hover:bg-red-500/10 transition"
                            >
                              Удалить
                            </button>
                          </div>
                        ) : (
                          <p className="text-[11px] text-white/40">
                            Демо. Вставьте ключ OpenRouter для реальных ответов.
                          </p>
                        )}

                        <div>
                          <div className="text-[11px] text-white/40 mb-1.5">
                            {aiSettings.has_api_key
                              ? "Заменить ключ"
                              : "Ключ OpenRouter"}
                          </div>
                          <input
                            spellCheck={false}
                            data-testid="api-key-input"
                            type="password"
                            value={apiKeyInput}
                            onChange={(e) => {
                              setApiKeyInput(e.target.value);
                              setVerifyState({ state: "idle" });
                            }}
                            placeholder="sk-or-v1-..."
                            autoComplete="off"
                            disabled={aiLoading}
                            className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-white/80 placeholder:text-white/20 outline-none focus:border-white/20 transition disabled:opacity-40"
                          />
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              disabled={
                                savingKey || apiKeyInput.trim().length < 20
                              }
                              onClick={async () => {
                                setSavingKey(true);
                                const ok = await saveAiKey(apiKeyInput.trim());
                                setSavingKey(false);
                                if (ok) {
                                  setApiKeyInput("");
                                  setVerifyState({ state: "idle" });
                                }
                              }}
                              className="px-3 py-1.5 rounded-xl bg-white text-black text-[11px] font-medium hover:bg-white/90 transition disabled:opacity-30"
                            >
                              {savingKey ? "Сохраняю…" : "Сохранить"}
                            </button>
                            <button
                              onClick={() => {
                                const url = "https://openrouter.ai/keys";
                                if (window.aivexWindow?.openExternal)
                                  window.aivexWindow.openExternal(url);
                                else window.open(url, "_blank");
                              }}
                              className="px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06] text-[11px] text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition"
                            >
                              Получить ключ
                            </button>
                            {aiSettings.has_api_key && (
                              <button
                                onClick={async () => {
                                  const result = await verifyAiKey();
                                  setVerifyState({
                                    state: result.ok ? "ok" : "fail",
                                    detail: result.ok
                                      ? "Ключ работает"
                                      : result.detail,
                                  });
                                }}
                                className="px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06] text-[11px] text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition"
                              >
                                Проверить
                              </button>
                            )}
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="text-[11px] text-white/40">
                              Модель
                            </div>
                            <button
                              data-testid="custom-model"
                              onClick={() => {
                                setCustomModelOpen((prev) => !prev);
                                setCustomModel(aiSettings.model);
                              }}
                              className="text-[10px] text-white/30 hover:text-white/60 transition"
                            >
                              {customModelOpen ? "Скрыть" : "Своя модель"}
                            </button>
                          </div>
                          <div ref={modelRef} className="relative">
                            <button
                              data-testid="model-select"
                              onClick={() => setModelOpen((prev) => !prev)}
                              className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-white/80 outline-none hover:bg-white/[0.06] focus:border-white/20 transition flex items-center justify-between gap-2"
                            >
                              <span className="truncate">
                                {aiSettings.available_models.find(
                                  (model) => model.id === aiSettings.model,
                                )?.name ?? aiSettings.model}
                              </span>
                              <ChevronDown
                                size={13}
                                className={`shrink-0 text-white/30 transition-transform ${
                                  modelOpen ? "rotate-180" : ""
                                }`}
                              />
                            </button>

                            <AnimatePresence>
                              {modelOpen && (
                                <motion.div
                                  initial={{ opacity: 0, y: -4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -4 }}
                                  transition={{ duration: 0.12 }}
                                  className="absolute left-0 right-0 top-full mt-1 p-1 rounded-xl border z-30 shadow-2xl"
                                  style={{
                                    background: uiSettings.panelColor,
                                    borderColor: `${uiSettings.userColor}25`,
                                  }}
                                >
                                  {aiSettings.available_models.map((model) => (
                                    <button
                                      key={model.id}
                                      data-testid="model-option"
                                      onClick={() => {
                                        changeAiModel(model.id);
                                        setModelOpen(false);
                                      }}
                                      className={`w-full px-2.5 py-2 rounded-lg text-left text-xs transition flex items-center justify-between gap-2 ${
                                        aiSettings.model === model.id
                                          ? "bg-white/[0.08] text-white"
                                          : "text-white/60 hover:bg-white/[0.05] hover:text-white"
                                      }`}
                                    >
                                      <span className="truncate">
                                        {model.name}
                                      </span>
                                      {aiSettings.model === model.id && (
                                        <Check size={12} className="shrink-0" />
                                      )}
                                    </button>
                                  ))}
                                  {!aiSettings.available_models.some(
                                    (model) => model.id === aiSettings.model,
                                  ) && (
                                    <button
                                      onClick={() => setModelOpen(false)}
                                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs bg-white/[0.08] text-white flex items-center justify-between gap-2"
                                    >
                                      <span className="truncate">
                                        {aiSettings.model}
                                      </span>
                                      <Check size={12} className="shrink-0" />
                                    </button>
                                  )}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          {customModelOpen && (
                            <div className="flex gap-2 mt-2">
                              <input
                                spellCheck={false}
                                data-testid="custom-model-input"
                                value={customModel}
                                onChange={(event) =>
                                  setCustomModel(event.target.value)
                                }
                                placeholder="vendor/model"
                                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-white/80 placeholder:text-white/20 outline-none focus:border-white/20 transition"
                              />
                              <button
                                onClick={() =>
                                  changeAiModel(customModel.trim())
                                }
                                disabled={!customModel.trim()}
                                className="px-3 py-2 rounded-xl bg-white/[0.06] border border-white/[0.08] text-[11px] text-white/60 hover:bg-white/[0.10] hover:text-white transition disabled:opacity-30"
                              >
                                ОК
                              </button>
                            </div>
                          )}
                        </div>

                        {aiError && (
                          <p className="text-[11px] text-red-300/80 break-words">
                            {aiError}
                          </p>
                        )}
                        {verifyState.state !== "idle" && (
                          <p
                            className={`text-[11px] break-words ${
                              verifyState.state === "ok"
                                ? "text-emerald-300/80"
                                : "text-red-300/80"
                            }`}
                          >
                            {verifyState.detail}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-[11px] font-medium text-white/40 tracking-widest uppercase mb-3">
                        Темы
                      </h3>
                      <div className="relative">
                        <div
                          ref={themeScrollRef}
                          onScroll={updateThemeScroll}
                          className="grid grid-cols-3 gap-2 max-h-[320px] overflow-y-auto scrollbar-hide pt-1"
                        >
                          {THEME_PRESETS.map((preset) => {
                            return (
                              <button
                                key={preset.name}
                                onClick={() => applyThemePreset(preset)}
                                className="h-[86px] rounded-2xl border border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.03] hover:-translate-y-0.5 transition p-3 text-left"
                              >
                                <div className="text-xs font-medium text-white/70">
                                  {preset.name}
                                </div>
                                <div className="flex items-center gap-1.5 mt-2">
                                  {[
                                    preset.panelColor,
                                    preset.aiColor,
                                    preset.userColor,
                                  ].map((color) => (
                                    <span
                                      key={color}
                                      className="w-4 h-4 rounded-full border border-white/10"
                                      style={{ backgroundColor: color }}
                                    />
                                  ))}
                                </div>
                              </button>
                            );
                          })}

                          {customThemes.map((theme) => (
                            <div
                              key={theme.id}
                              className="group relative h-[86px]"
                            >
                              <button
                                onClick={() => applyThemePreset(theme)}
                                className="w-full h-full rounded-2xl border border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.03] hover:-translate-y-0.5 transition p-3 text-left"
                              >
                                <div className="text-xs font-medium pr-5 text-white/70">
                                  {theme.name}
                                </div>
                                <div className="flex items-center gap-1.5 mt-2">
                                  {[
                                    theme.panelColor,
                                    theme.aiColor,
                                    theme.userColor,
                                  ].map((color) => (
                                    <span
                                      key={color}
                                      className="w-4 h-4 rounded-full border border-white/10"
                                      style={{ backgroundColor: color }}
                                    />
                                  ))}
                                </div>
                              </button>
                              <button
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                }}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  deleteCustomTheme(theme.id!);
                                }}
                                className="absolute top-2 right-2 w-6 h-6 rounded-full text-white/0 hover:text-red-300 group-hover:text-white/25 hover:bg-red-500/10 transition flex items-center justify-center text-[14px] leading-none"
                              >
                                ×
                              </button>
                            </div>
                          ))}

                          <button
                            onMouseDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setSettingsOpen(false);
                              setProfileMenu(false);
                              setProfileCreatorOpen(false);
                              setThemeCreatorOpen(true);
                            }}
                            className="h-[86px] rounded-2xl border border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.03] hover:-translate-y-0.5 transition p-3 text-left"
                          >
                            <div className="text-xs font-medium text-white/70">
                              + Свой
                            </div>
                            <div className="text-[11px] mt-2 text-white/30">
                              Сохранить стиль
                            </div>
                          </button>
                        </div>

                        <ScrollFade
                          position="top"
                          visible={canScrollUp}
                          panelColor={uiSettings.panelColor}
                        />
                        <ScrollFade
                          position="bottom"
                          visible={canScrollDown}
                          panelColor={uiSettings.panelColor}
                        />
                      </div>
                    </div>

                    <div>
                      <h3 className="text-[11px] font-medium text-white/40 tracking-widest uppercase mb-3">
                        Прозрачность
                      </h3>
                      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-4">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs text-white/50">Фон</span>
                          <span className="text-xs text-white/40 font-mono">
                            {uiSettings.opacity}%
                          </span>
                        </div>
                        <input
                          spellCheck={false}
                          type="range"
                          min="0"
                          max="100"
                          value={uiSettings.opacity}
                          onMouseDown={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            setUiSettings((prev: UiSettings) => ({
                              ...prev,
                              opacity: Number(e.target.value),
                            }))
                          }
                          className="no-drag w-full accent-white/60 focus:outline-none h-2"
                        />
                      </div>
                    </div>

                    <div>
                      <h3 className="text-[11px] font-medium text-white/40 tracking-widest uppercase mb-3">
                        Цвета
                      </h3>
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            ["panelColor", "Панель"],
                            ["aiColor", "AI"],
                            ["userColor", "Пользователь"],
                          ].map(([key, label]) => (
                            <button
                              key={key}
                              onClick={() => setActiveColorTarget(key)}
                              className={`p-3 rounded-2xl border transition text-left ${activeColorTarget === key ? "border-white/20 bg-white/[0.06]" : "border-white/[0.06] bg-white/[0.015] hover:bg-white/[0.03]"}`}
                            >
                              <div className="text-xs text-white/70 font-medium mb-2">
                                {label}
                              </div>
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-5 h-5 rounded-lg border border-white/10"
                                  style={{
                                    backgroundColor: String(
                                      uiSettings[key as keyof UiSettings],
                                    ),
                                  }}
                                />
                                <span className="text-[11px] text-white/30">
                                  {String(uiSettings[key as keyof UiSettings])}
                                </span>
                              </div>
                            </button>
                          ))}
                        </div>

                        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-2">
                          <HexColorPicker
                            color={String(
                              uiSettings[
                                activeColorTarget as keyof UiSettings
                              ] ?? "",
                            )}
                            onChange={(color: string) =>
                              setUiSettings((prev) => ({
                                ...prev,
                                [activeColorTarget as keyof UiSettings]: color,
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {Boolean(window.aivexWindow) && (
                      <div>
                        <h3 className="text-[11px] font-medium text-white/40 tracking-widest uppercase mb-3">
                          Система
                        </h3>
                        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.015] p-4 space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="text-xs text-white/70">
                              Запускать при входе в Windows
                            </div>
                            <button
                              disabled={autostartBusy}
                              onClick={async () => {
                                if (!window.aivexWindow?.setAutostart) return;
                                const next = !autostart;
                                setAutostartBusy(true);
                                setAutostartError("");
                                try {
                                  const value =
                                    await window.aivexWindow.setAutostart(next);
                                  setAutostart(value);
                                } catch (error) {
                                  setAutostartError((error as Error).message);
                                } finally {
                                  setAutostartBusy(false);
                                }
                              }}
                              className={`w-10 h-6 rounded-full border transition relative shrink-0 ${
                                autostart
                                  ? "bg-emerald-500/70 border-emerald-400/40"
                                  : "bg-white/[0.06] border-white/10"
                              } disabled:opacity-40`}
                              title={
                                autostart
                                  ? "Автозапуск включён"
                                  : "Автозапуск выключен"
                              }
                            >
                              <span
                                className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-white transition-all ${
                                  autostart ? "left-[18px]" : "left-0.5"
                                }`}
                              />
                            </button>
                          </div>

                          <div className="border-t border-white/[0.05]" />

                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="text-xs text-white/70">
                                  Обновления
                                </div>
                                <div className="text-[10px] text-white/25 mt-0.5">
                                  Aivex v{appVersion}
                                </div>
                              </div>
                              <button
                                disabled={updateChecking}
                                onClick={async () => {
                                  setUpdateChecking(true);
                                  setUpdateError("");
                                  try {
                                    const info = await checkForUpdate(
                                      appVersion || "2.0.0",
                                    );
                                    setUpdateInfo(info);
                                    setUpdateChecked(true);
                                  } catch (error) {
                                    setUpdateError((error as Error).message);
                                  } finally {
                                    setUpdateChecking(false);
                                  }
                                }}
                                className="px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06] text-[11px] text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition disabled:opacity-40"
                              >
                                {updateChecking ? "Проверяю…" : "Проверить"}
                              </button>
                            </div>

                            {updateInfo && (
                              <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-500/10 border border-emerald-400/20 px-3 py-2">
                                <span className="text-[11px] text-emerald-200/80">
                                  Доступна версия {updateInfo.version}
                                </span>
                                <button
                                  onClick={() => openDownload(updateInfo.url)}
                                  className="px-3 py-1 rounded-lg bg-white text-black text-[11px] font-medium hover:bg-white/90 transition"
                                >
                                  Скачать
                                </button>
                              </div>
                            )}

                            {updateChecked && !updateInfo && !updateError && (
                              <p className="text-[10px] text-white/25">
                                Установлена последняя версия
                              </p>
                            )}
                            {updateError && (
                              <p className="text-[10px] text-red-300/70">
                                {updateError}
                              </p>
                            )}
                          </div>

                          <div className="border-t border-white/[0.05]" />

                          <div className="space-y-1.5 text-[11px] text-white/35">
                            <div className="flex items-center justify-between gap-2">
                              <span>Screen Peek</span>
                              <kbd className="px-1.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-[10px] text-white/50 font-mono">
                                Ctrl+Shift+A
                              </kbd>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span>Показать / скрыть окно</span>
                              <kbd className="px-1.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-[10px] text-white/50 font-mono">
                                Ctrl+Shift+Space
                              </kbd>
                            </div>
                          </div>

                          {autostartError && (
                            <p className="text-[11px] text-red-300/80 break-words">
                              {autostartError}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-center gap-2">
                      <button
                        onClick={async () => {
                          const data: Record<string, string> = {};
                          for (const key of Object.values(STORAGE_KEYS)) {
                            const v = localStorage.getItem(key);
                            if (v) data[key] = v;
                          }
                          await window.aivexWindow?.saveTextFile(
                            JSON.stringify(data, null, 2),
                            "aivex-settings.json",
                          );
                        }}
                        className="px-4 py-2 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-[11px] text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition"
                      >
                        Экспорт
                      </button>
                      <button
                        onClick={async () => {
                          if (!window.aivexWindow?.importJSON) return;
                          const raw = await window.aivexWindow.importJSON();
                          if (!raw) return;
                          try {
                            const data = JSON.parse(raw);
                            if (typeof data !== "object" || data === null)
                              throw new Error("invalid format");
                            const allowedKeys = new Set(
                              Object.values(STORAGE_KEYS),
                            );
                            let imported = 0;
                            for (const [key, value] of Object.entries(data)) {
                              if (
                                allowedKeys.has(key) &&
                                typeof value === "string"
                              ) {
                                localStorage.setItem(key, value);
                                imported++;
                              }
                            }
                            if (imported === 0) {
                              alert("Не найдено данных для импорта");
                              return;
                            }
                            window.location.reload();
                          } catch {
                            alert("Неверный формат файла");
                          }
                        }}
                        className="px-4 py-2 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-[11px] text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition"
                      >
                        Импорт
                      </button>
                      <button
                        onClick={async () => {
                          if (!messages.length) return;
                          const lines = messages.map((m) => {
                            const role = m.role === "ai" ? "Aivex" : "Вы";
                            const time = m.time ? `[${m.time}]` : "";
                            return `${time} ${role}: ${m.text}`;
                          });
                          await window.aivexWindow?.saveTextFile(
                            lines.join("\n\n---\n\n"),
                            "aivex-chat.txt",
                          );
                        }}
                        className="px-4 py-2 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-[11px] text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition"
                      >
                        Чат
                      </button>
                      <button
                        onClick={resetUiSettings}
                        className="px-4 py-2 rounded-2xl bg-white/[0.04] border border-white/[0.06] text-[11px] text-white/40 hover:text-white/70 hover:bg-white/[0.06] transition"
                      >
                        Сброс
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        const url =
                          "https://github.com/aitryhard/AIVEX/issues/new";
                        if (window.aivexWindow?.openExternal) {
                          window.aivexWindow.openExternal(url);
                        } else {
                          window.open(url, "_blank");
                        }
                      }}
                      className="text-[11px] text-white/30 hover:text-white/60 mt-4 text-center w-full transition-colors"
                    >
                      Сообщить о проблеме
                    </button>

                    <div className="text-[11px] text-white/20 mt-1 text-center">
                      Aivex v{appVersion}
                    </div>
                  </div>
                </div>

                <ScrollFade
                  position="top"
                  visible={panelScrollUp}
                  panelColor={uiSettings.panelColor}
                  rounded
                />
                <ScrollFade
                  position="bottom"
                  visible={panelScrollDown}
                  panelColor={uiSettings.panelColor}
                  rounded
                />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    );
  },
);

export default SettingsPanel;
