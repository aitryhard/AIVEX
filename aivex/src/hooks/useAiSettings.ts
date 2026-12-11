import { useCallback, useEffect, useState } from "react";
import {
  DEMO_SETTINGS,
  fetchAiSettings,
  saveApiKey as persistApiKey,
  clearApiKey as persistClearApiKey,
  saveModel as persistModel,
  verifyApiKey as checkApiKey,
  type AiSettings,
  type VerifyResult,
} from "../services/aiSettings";

function friendlyAiError(error: unknown): string {
  const message = (error as Error).message || "Не удалось сохранить настройки";
  if (/fetch|network|aborted/i.test(message)) {
    return "Ключ можно сохранить только в desktop-версии Aivex.";
  }
  return message;
}

export function useAiSettings() {
  const [aiSettings, setAiSettings] = useState<AiSettings>(DEMO_SETTINGS);
  const [aiLoading, setAiLoading] = useState(true);
  const [aiError, setAiError] = useState("");

  const refreshAiSettings = useCallback(async () => {
    setAiLoading(true);
    try {
      const settings = await fetchAiSettings();
      setAiSettings(settings);
    } finally {
      setAiLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAiSettings();
  }, [refreshAiSettings]);

  const saveAiKey = useCallback(async (key: string): Promise<boolean> => {
    setAiError("");
    try {
      const settings = await persistApiKey(key);
      setAiSettings(settings);
      return true;
    } catch (error) {
      setAiError(friendlyAiError(error));
      return false;
    }
  }, []);

  const clearAiKey = useCallback(async (): Promise<void> => {
    setAiError("");
    try {
      const settings = await persistClearApiKey();
      setAiSettings(settings);
    } catch (error) {
      setAiError(friendlyAiError(error));
    }
  }, []);

  const changeAiModel = useCallback(async (model: string): Promise<void> => {
    setAiError("");
    try {
      const settings = await persistModel(model);
      setAiSettings(settings);
    } catch (error) {
      setAiError(friendlyAiError(error));
    }
  }, []);

  const verifyAiKey = useCallback(async (): Promise<VerifyResult> => {
    setAiError("");
    const result = await checkApiKey();
    if (!result.ok && result.detail) setAiError(result.detail);
    return result;
  }, []);

  return {
    aiSettings,
    aiLoading,
    aiError,
    refreshAiSettings,
    saveAiKey,
    clearAiKey,
    changeAiModel,
    verifyAiKey,
  };
}
