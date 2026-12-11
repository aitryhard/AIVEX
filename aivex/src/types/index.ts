export interface Profile {
  id?: string;
  name: string;
  length?: "short" | "standard" | "detailed";
  thinking?: "fast" | "standard" | "deep";
  prompt?: string;
  desc?: string;
  style?: string;
}

export interface UiSettings {
  opacity: number;
  panelColor: string;
  aiColor: string;
  userColor: string;
}

export interface ThemePreset {
  id?: string;
  name: string;
  opacity: number;
  panelColor: string;
  aiColor: string;
  userColor: string;
}

export interface Message {
  id: string;
  role: "user" | "ai";
  text: string;
  time: string;
  type?: string;
  profile?: string;
  images?: string[];
  animate?: boolean;
  demo?: boolean;
  file?: { path: string; name: string } | null;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export interface ChatResponse {
  response: string;
  error?: string;
  demo?: boolean;
  offline?: boolean;
  model?: string;
}

export interface BackendRestartInfo {
  attempt: number;
  max: number;
  error?: string;
  fatal?: boolean;
}

export interface ScreenPeekAnalysisResult {
  isActive: boolean;
  lastAnalysis: string;
  analysisHistory: string[];
  isAnalyzing: boolean;
  error: string;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  sendAnalysisToChat: (text: string) => void;
}

export interface AivexWindow {
  minimize: () => Promise<void>;
  maximize: () => Promise<void>;
  close: () => Promise<void>;
  getVersion: () => Promise<string>;
  getAlwaysOnTop: () => Promise<boolean>;
  setAlwaysOnTop: (v: boolean) => Promise<void>;
  resizeWindow: (w: number, h: number) => Promise<void>;
  resetWindowSize: () => Promise<void>;
  saveTextFile: (
    c: string,
    n: string,
  ) => Promise<{ saved: boolean; path?: string }>;
  openExternal: (url: string) => Promise<void>;
  openFile: (p: string) => Promise<void>;
  openImage?: (src: string) => Promise<void>;
  getClipboardText: () => Promise<string>;
  getClipboardImage: () => Promise<string | null>;
  restartBackend: () => Promise<void>;
  importJSON: () => Promise<string | null>;
  getAutostart?: () => Promise<boolean>;
  setAutostart?: (enabled: boolean) => Promise<boolean>;
  getBackendToken?: () => Promise<string>;
  getBackendPort?: () => Promise<number>;
  quit?: () => Promise<void>;
  startAudioCapture: () => Promise<void>;
  stopAudioCapture: () => Promise<string>;
  onBackendRestart: (
    cb: (event: unknown, info: BackendRestartInfo) => void,
  ) => () => void;
  onBeforeMinimize: (cb: () => void) => () => void;
  onRestore: (cb: () => void) => () => void;
  completeMinimize: () => void;
  captureScreen?: () => Promise<string>;
  getScreenSize?: () => Promise<{ width: number; height: number }>;
  onScreenPeekToggle?: (cb: () => void) => () => void;
}

export interface ChatContextValue {
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  isLoading: boolean;
  setIsLoading: React.Dispatch<React.SetStateAction<boolean>>;
  isTyping: boolean;
  setIsTyping: React.Dispatch<React.SetStateAction<boolean>>;
  messageInputRef: React.RefObject<HTMLTextAreaElement | null>;
  imageInputRef: React.RefObject<HTMLInputElement | null>;
  clipboardImages: string[];
  setClipboardImages: React.Dispatch<React.SetStateAction<string[]>>;
  copiedCode: string;
  copiedText: string;
  sendMessage: () => void;
  cancelRequest: () => void;
  copyText: (text: string) => void;
  copyCode: (code: string) => void;
  clearChat: () => void;
  chatEndRef: React.RefObject<HTMLDivElement | null>;
  isRecording: boolean;
  startDesktopAudioRecording: () => void;
  stopDesktopAudioRecording: () => void;
  whisperReady: boolean;
  whisperLoading: boolean;
  whisperFailed: boolean;
  autoClipboard: boolean;
  setAutoClipboard: React.Dispatch<React.SetStateAction<boolean>>;
  isScreenPeeking: boolean;
  startScreenPeek: () => Promise<void>;
  stopScreenPeek: () => Promise<void>;
  refreshScreenPeek: () => void;
  screenPeekAnalysis: string;
  screenPeekHistory: string[];
  screenPeekAnalyzing: boolean;
  screenPeekError: string;
  sendAnalysisToChat: (text: string) => void;
  screenPeekPrompt: string;
  setScreenPeekPrompt: React.Dispatch<React.SetStateAction<string>>;
}

export interface SettingsContextValue {
  uiSettings: UiSettings;
  setUiSettings: React.Dispatch<React.SetStateAction<UiSettings>>;
  panelStyle: React.CSSProperties;
  aiBubbleStyle: React.CSSProperties;
  userBubbleStyle: React.CSSProperties;
  panelAccentStyle: React.CSSProperties;
  isDark: boolean;
  customThemes: ThemePreset[];
  setCustomThemes: React.Dispatch<React.SetStateAction<ThemePreset[]>>;
  applyThemePreset: (preset: ThemePreset) => void;
  createCustomTheme: () => void;
  deleteCustomTheme: (themeId: string) => void;
  resetUiSettings: () => void;
  settingsOpen: boolean;
  setSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  screenPeekPrompt: string;
  setScreenPeekPrompt: React.Dispatch<React.SetStateAction<string>>;
  activeColorTarget: string;
  setActiveColorTarget: React.Dispatch<React.SetStateAction<string>>;
  themeCreatorOpen: boolean;
  setThemeCreatorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  newThemeName: string;
  setNewThemeName: React.Dispatch<React.SetStateAction<string>>;
  appVersion: string;
  historyOpen: boolean;
  setHistoryOpen: React.Dispatch<React.SetStateAction<boolean>>;
  sessions: ChatSession[];
  activeChatId: string | null;
  newChat: () => void;
  openChat: (id: string) => void;
  deleteChat: (id: string) => void;
  aiSettings: import("../services/aiSettings").AiSettings;
  aiLoading: boolean;
  aiError: string;
  saveAiKey: (key: string) => Promise<boolean>;
  clearAiKey: () => Promise<void>;
  changeAiModel: (model: string) => Promise<void>;
  verifyAiKey: () => Promise<import("../services/aiSettings").VerifyResult>;
  refreshAiSettings: () => Promise<void>;
}

export interface ProfileContextValue {
  profile: string;
  setProfile: (name: string) => void;
  customProfiles: Profile[];
  setCustomProfiles: React.Dispatch<React.SetStateAction<Profile[]>>;
  profileMenu: boolean;
  setProfileMenu: React.Dispatch<React.SetStateAction<boolean>>;
  profileCreatorOpen: boolean;
  setProfileCreatorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  deleteCustomProfile: (profileName: string) => void;
  createCustomProfile: () => void;
  updateCustomProfile: () => void;
  startEditProfile: (profile: Profile) => void;
  closeProfileCreator: () => void;
  newProfile: {
    name: string;
    length: string;
    thinking: string;
    prompt: string;
  };
  setNewProfile: React.Dispatch<
    React.SetStateAction<{
      name: string;
      length: string;
      thinking: string;
      prompt: string;
    }>
  >;
  editingProfile: Profile | null;
  setEditingProfile: React.Dispatch<React.SetStateAction<Profile | null>>;
  profileRef: React.RefObject<HTMLDivElement | null>;
}

declare global {
  interface Window {
    aivexWindow?: AivexWindow;
    __TAURI_INTERNALS__?: unknown;
  }
}
