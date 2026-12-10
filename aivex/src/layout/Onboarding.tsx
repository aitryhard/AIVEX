import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ExternalLink, KeyRound, Sparkles } from "lucide-react";
import { useSettings } from "../contexts/SettingsContext";

const ONBOARDED_KEY = "aivex_onboarded";

export default function Onboarding() {
  const { saveAiKey } = useSettings();
  const [visible, setVisible] = useState(() => {
    try {
      return localStorage.getItem(ONBOARDED_KEY) !== "1";
    } catch {
      return true;
    }
  });
  const [step, setStep] = useState<"welcome" | "key">("welcome");
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isDesktop = Boolean(window.aivexWindow);

  function finish() {
    try {
      localStorage.setItem(ONBOARDED_KEY, "1");
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  }

  async function saveAndFinish() {
    if (!apiKey.trim()) {
      setError("Вставьте ключ OpenRouter");
      return;
    }

    setSaving(true);
    setError("");
    const saved = await saveAiKey(apiKey.trim());
    setSaving(false);

    if (saved) finish();
    else
      setError(
        "Не удалось сохранить ключ. Проверьте его и попробуйте ещё раз.",
      );
  }

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[99998] flex items-center justify-center bg-black/60 backdrop-blur-2xl p-6">
      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="w-[380px] rounded-[28px] border border-white/10 bg-[#0c0c0e]/95 p-7 shadow-2xl"
      >
        <div className="flex items-center gap-2 text-white/90">
          <Sparkles size={18} className="text-amber-300" />
          <span className="text-lg font-semibold tracking-tight">Aivex</span>
        </div>

        {step === "welcome" ? (
          <>
            <p className="mt-4 text-sm text-white/60 leading-relaxed">
              Небольшой AI-помощник для Windows, который живёт поверх окон.
              Можно сразу посмотреть интерфейс в демо-режиме — без ключей и
              регистрации.
            </p>
            <p className="mt-3 text-xs text-white/35 leading-relaxed">
              Для настоящих ответов понадобится ключ OpenRouter. Он хранится
              только на этом компьютере.
            </p>

            <div className="mt-6 space-y-2">
              <button
                data-testid="onboarding-demo"
                onClick={finish}
                className="w-full py-2.5 rounded-2xl bg-white text-black text-sm font-medium hover:bg-white/90 transition"
              >
                Посмотреть демо
              </button>
              <button
                onClick={() => setStep("key")}
                className="w-full py-2.5 rounded-2xl bg-white/[0.06] border border-white/[0.08] text-sm text-white/70 hover:bg-white/[0.10] hover:text-white transition flex items-center justify-center gap-2"
              >
                <KeyRound size={14} />
                Подключить ключ
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="mt-4 flex items-center gap-2 text-xs text-white/40">
              <button
                onClick={() => {
                  setStep("welcome");
                  setError("");
                }}
                className="flex items-center gap-1 hover:text-white/70 transition"
              >
                <ArrowLeft size={12} />
                Назад
              </button>
            </div>

            <p className="mt-4 text-sm text-white/60 leading-relaxed">
              Вставьте ключ OpenRouter. Его можно создать бесплатно и пополнить
              по мере использования.
            </p>

            <input
              type="password"
              value={apiKey}
              onChange={(event) => {
                setApiKey(event.target.value);
                setError("");
              }}
              placeholder="sk-or-v1-..."
              autoComplete="off"
              spellCheck={false}
              className="mt-4 w-full px-3 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-mono text-white/80 placeholder:text-white/20 outline-none focus:border-white/20 transition"
            />

            <button
              onClick={() => {
                const url = "https://openrouter.ai/keys";
                if (window.aivexWindow?.openExternal)
                  window.aivexWindow.openExternal(url);
                else window.open(url, "_blank");
              }}
              className="mt-2 flex items-center gap-1 text-[11px] text-white/30 hover:text-white/60 transition"
            >
              <ExternalLink size={11} />
              Получить ключ на OpenRouter
            </button>

            {!isDesktop && (
              <p className="mt-3 text-[11px] text-amber-300/70">
                В веб-версии ключ сохранить нельзя — откройте
                desktop-приложение.
              </p>
            )}

            {error && (
              <p className="mt-3 text-[11px] text-red-300/80">{error}</p>
            )}

            <button
              onClick={saveAndFinish}
              disabled={saving || !isDesktop}
              className="mt-5 w-full py-2.5 rounded-2xl bg-white text-black text-sm font-medium hover:bg-white/90 transition disabled:opacity-30"
            >
              {saving ? "Сохраняю…" : "Сохранить и начать"}
            </button>
          </>
        )}
      </motion.div>
    </div>
  );
}
