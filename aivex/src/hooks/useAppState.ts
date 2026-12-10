import { useEffect, useRef, useState, useMemo } from "react";

import { DEFAULT_UI_SETTINGS } from "../constants/defaultUiSettings";
import { STORAGE_KEYS } from "../constants/storageKeys";

import { useBackendStatus } from "./useBackendStatus";
import { useAppVersion } from "./useAppVersion";
import { useAutoClipboard } from "./useAutoClipboard";
import { useSplashScreen } from "./useSplashScreen";
import { useChatScroll } from "./useChatScroll";
import { usePersistentState } from "./usePersistentState";
import { useWindowPanels } from "./useWindowPanels";
import { useProfileHotkeys } from "./useProfileHotkeys";
import { useAudioRecording } from "./useAudioRecording";
import { useChatActions } from "./useChatActions";
import { useChatHistory } from "./useChatHistory";
import { useThemeActions } from "./useThemeActions";
import { useProfileActions } from "./useProfileActions";
import { useClearChat } from "./useClearChat";
import { usePanelStyles } from "./usePanelStyles";
import { useWhisperStatus } from "./useWhisperStatus";
import { useScreenPeek } from "./useScreenPeek";
import { useAiSettings } from "./useAiSettings";
import type { Profile, UiSettings, ThemePreset } from "../types";

export function useAppState() {
  const appVersion = useAppVersion();
  const { backendOnline, restartInfo } = useBackendStatus();
  const { whisperReady, whisperLoading, whisperFailed } = useWhisperStatus();
  const { showSplash } = useSplashScreen();

  const [customProfiles, setCustomProfiles] = usePersistentState<Profile[]>(
    STORAGE_KEYS.CUSTOM_PROFILES,
    [],
  );

  const [customThemes, setCustomThemes] = usePersistentState<ThemePreset[]>(
    STORAGE_KEYS.CUSTOM_THEMES,
    [],
  );

  const [uiSettings, setUiSettings] = usePersistentState<UiSettings>(
    STORAGE_KEYS.UI_SETTINGS,
    DEFAULT_UI_SETTINGS,
  );

  const [profile, setProfile] = usePersistentState<string>(
    STORAGE_KEYS.PROFILE,
    "Tutor",
  );

  const [autoClipboard, setAutoClipboard] = usePersistentState<boolean>(
    STORAGE_KEYS.AUTO_CLIPBOARD,
    true,
  );

  const [screenPeekPrompt, setScreenPeekPrompt] = usePersistentState<string>(
    STORAGE_KEYS.SCREEN_PEEK_PROMPT,
    "",
  );

  const [themeCreatorOpen, setThemeCreatorOpen] = useState(false);
  const [newThemeName, setNewThemeName] = useState("");

  const [profileCreatorOpen, setProfileCreatorOpen] = useState(false);
  const [newProfile, setNewProfile] = useState({
    name: "",
    length: "standard",
    thinking: "standard",
    prompt: "",
  });
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null);

  const [activeColorTarget, setActiveColorTarget] = useState("panelColor");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);
  const [clipboardImages, setClipboardImages] = useState<string[]>([]);

  const {
    sessions,
    activeId: activeChatId,
    messages,
    setMessages,
    newChat,
    openChat,
    deleteChat,
    historyOpen,
    setHistoryOpen,
  } = useChatHistory();

  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const {
    panelStyle,
    aiBubbleStyle,
    userBubbleStyle,
    panelAccentStyle,
    isDark,
  } = usePanelStyles(uiSettings);

  const {
    applyThemePreset,
    createCustomTheme,
    deleteCustomTheme,
    resetUiSettings,
  } = useThemeActions({
    uiSettings,
    setUiSettings,
    customThemes,
    setCustomThemes,
    newThemeName,
    setNewThemeName,
    setThemeCreatorOpen,
    setSettingsOpen,
  });

  const {
    deleteCustomProfile,
    createCustomProfile,
    updateCustomProfile,
    startEditProfile,
    closeProfileCreator,
  } = useProfileActions({
    profile,
    setProfile,
    customProfiles,
    setCustomProfiles,
    newProfile,
    setNewProfile,
    setProfileCreatorOpen,
    editingProfile,
    setEditingProfile,
  });

  const clearChat = useClearChat({
    messages,
    newChat,
    messageInputRef,
    setClipboardImages,
    setSettingsOpen,
    setProfileMenu,
    isTyping,
    isLoading,
  });

  const {
    copiedCode,
    copiedText,
    copyText,
    copyCode,
    sendMessage,
    cancelRequest,
  } = useChatActions({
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
  });

  const { isRecording, startDesktopAudioRecording, stopDesktopAudioRecording } =
    useAudioRecording({
      setMessages,
      setIsLoading,
    });

  useProfileHotkeys({
    profile,
    setProfile,
    customProfiles,
  });

  useWindowPanels({
    settingsRef,
    profileRef,
    setSettingsOpen,
    setProfileMenu,
  });

  useChatScroll({
    chatEndRef,
    messages,
    isLoading,
    isTyping,
  });

  useAutoClipboard({
    autoClipboard,
    messageInputRef,
    setClipboardImages,
  });

  const {
    aiSettings,
    aiLoading,
    aiError,
    refreshAiSettings,
    saveAiKey,
    clearAiKey,
    changeAiModel,
    verifyAiKey,
  } = useAiSettings();

  // The desktop shell starts the backend in parallel with the window.
  // Refresh AI settings once the backend is reachable.
  useEffect(() => {
    if (backendOnline) {
      refreshAiSettings();
    }
  }, [backendOnline, refreshAiSettings]);

  const {
    isActive: isScreenPeeking,
    lastAnalysis: screenPeekAnalysis,
    analysisHistory: screenPeekHistory,
    isAnalyzing: screenPeekAnalyzing,
    error: screenPeekError,
    start: startScreenPeek,
    stop: stopScreenPeek,
    refresh: refreshScreenPeek,
    sendAnalysisToChat,
  } = useScreenPeek({ setMessages, profile, customProfiles, screenPeekPrompt });

  const chatContextValue = useMemo(
    () => ({
      messages,
      setMessages,
      isLoading,
      setIsLoading,
      isTyping,
      setIsTyping,
      messageInputRef,
      imageInputRef,
      clipboardImages,
      setClipboardImages,
      copiedCode,
      copiedText,
      sendMessage,
      cancelRequest,
      copyText,
      copyCode,
      clearChat,
      chatEndRef,
      isRecording,
      startDesktopAudioRecording,
      stopDesktopAudioRecording,
      whisperReady,
      whisperLoading,
      whisperFailed,
      autoClipboard,
      setAutoClipboard,
      isScreenPeeking,
      startScreenPeek,
      stopScreenPeek,
      refreshScreenPeek,
      screenPeekAnalysis,
      screenPeekHistory,
      screenPeekAnalyzing,
      screenPeekError,
      sendAnalysisToChat,
      screenPeekPrompt,
      setScreenPeekPrompt,
    }),
    [
      messages,
      setMessages,
      isLoading,
      isTyping,
      clipboardImages,
      copiedCode,
      copiedText,
      sendMessage,
      cancelRequest,
      copyText,
      copyCode,
      clearChat,
      isRecording,
      startDesktopAudioRecording,
      stopDesktopAudioRecording,
      whisperReady,
      whisperLoading,
      whisperFailed,
      autoClipboard,
      setAutoClipboard,
      isScreenPeeking,
      startScreenPeek,
      stopScreenPeek,
      refreshScreenPeek,
      screenPeekAnalysis,
      screenPeekHistory,
      screenPeekAnalyzing,
      screenPeekError,
      sendAnalysisToChat,
      screenPeekPrompt,
      setScreenPeekPrompt,
    ],
  );

  const settingsContextValue = useMemo(
    () => ({
      uiSettings,
      setUiSettings,
      panelStyle,
      aiBubbleStyle,
      userBubbleStyle,
      panelAccentStyle,
      isDark,
      customThemes,
      setCustomThemes,
      applyThemePreset,
      createCustomTheme,
      deleteCustomTheme,
      resetUiSettings,
      settingsOpen,
      setSettingsOpen,
      screenPeekPrompt,
      setScreenPeekPrompt,
      activeColorTarget,
      setActiveColorTarget,
      themeCreatorOpen,
      setThemeCreatorOpen,
      newThemeName,
      setNewThemeName,
      appVersion,
      historyOpen,
      setHistoryOpen,
      sessions,
      activeChatId,
      newChat,
      openChat,
      deleteChat,
      aiSettings,
      aiLoading,
      aiError,
      saveAiKey,
      clearAiKey,
      changeAiModel,
      verifyAiKey,
      refreshAiSettings,
    }),
    [
      uiSettings,
      panelStyle,
      aiBubbleStyle,
      userBubbleStyle,
      panelAccentStyle,
      isDark,
      customThemes,
      setCustomThemes,
      applyThemePreset,
      createCustomTheme,
      deleteCustomTheme,
      resetUiSettings,
      settingsOpen,
      screenPeekPrompt,
      setScreenPeekPrompt,
      setUiSettings,
      activeColorTarget,
      themeCreatorOpen,
      newThemeName,
      appVersion,
      historyOpen,
      setHistoryOpen,
      sessions,
      activeChatId,
      newChat,
      openChat,
      deleteChat,
      aiSettings,
      aiLoading,
      aiError,
      saveAiKey,
      clearAiKey,
      changeAiModel,
      verifyAiKey,
      refreshAiSettings,
    ],
  );

  const profileContextValue = useMemo(
    () => ({
      profile,
      setProfile,
      customProfiles,
      setCustomProfiles,
      profileMenu,
      setProfileMenu,
      profileCreatorOpen,
      setProfileCreatorOpen,
      deleteCustomProfile,
      createCustomProfile,
      updateCustomProfile,
      startEditProfile,
      closeProfileCreator,
      newProfile,
      setNewProfile,
      editingProfile,
      setEditingProfile,
      profileRef,
    }),
    [
      profile,
      setProfile,
      customProfiles,
      setCustomProfiles,
      profileMenu,
      profileCreatorOpen,
      deleteCustomProfile,
      createCustomProfile,
      updateCustomProfile,
      startEditProfile,
      closeProfileCreator,
      newProfile,
      editingProfile,
    ],
  );

  return {
    backendOnline,
    restartInfo,
    showSplash,
    activeChatId,
    isDragging,
    setIsDragging,
    setClipboardImages,
    settingsRef,
    chatContextValue,
    settingsContextValue,
    profileContextValue,
  };
}
