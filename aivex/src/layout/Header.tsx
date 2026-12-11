import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu as MenuIcon, Minus, Pencil, X } from "lucide-react";

import { DEFAULT_PROFILES } from "../constants/defaultProfiles";
import { useSettings } from "../contexts/SettingsContext";
import { useProfile } from "../contexts/ProfileContext";
import CommandMenu from "./CommandMenu";

function Header({ backendOnline }: { backendOnline: boolean }) {
  const {
    panelAccentStyle,
    setSettingsOpen,
    setThemeCreatorOpen,
    setHistoryOpen,
    aiSettings,
    aiLoading,
  } = useSettings();

  const {
    profile,
    setProfile,
    customProfiles,
    profileMenu,
    setProfileMenu,
    profileRef,
    deleteCustomProfile,
    startEditProfile,
    setProfileCreatorOpen,
  } = useProfile();

  const [menuOpen, setMenuOpen] = useState(false);

  const handleProfileClick = useCallback(
    (name: string) => {
      setProfile(name);
      setProfileMenu(false);
    },
    [setProfile, setProfileMenu],
  );

  return (
    <>
      <div className="h-8 flex items-center justify-end px-4 pt-[2px] pb-[2px] border-b border-white/10 bg-black/30 backdrop-blur-2xl transition-[border-color] duration-300 draggable">
        <div className="flex items-center gap-1.5 no-drag">
          <button
            onClick={() => window.aivexWindow?.minimize()}
            className="w-8 h-6.5 rounded-lg flex items-center justify-center text-white/45 hover:text-white hover:bg-white/10 transition"
            title="Свернуть"
          >
            <Minus size={16} />
          </button>
          <button
            onClick={() => window.aivexWindow?.close()}
            className="w-8 h-6.5 rounded-lg flex items-center justify-center text-white/45 hover:text-red-300 hover:bg-red-500/15 transition"
            title="Закрыть"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <header
        onMouseDown={() => {
          setMenuOpen(false);
          setSettingsOpen(false);
          setHistoryOpen(false);
          setProfileMenu(false);
          setProfileCreatorOpen(false);
          setThemeCreatorOpen(false);
        }}
        className="p-5 border-b border-white/10 flex items-center justify-between transition-[border-color] duration-300"
      >
        <div className="flex items-center">
          <h1 className="text-[24px] leading-none tracking-tight font-['Space_Grotesk'] font-bold text-white [text-shadow:0_0_30px_rgba(255,255,255,0.12)]">
            Aivex
          </h1>

          <div
            className={
              !window.aivexWindow
                ? "ml-3 mt-[2px] w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.8)]"
                : backendOnline
                  ? "ml-3 mt-[2px] w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(74,222,128,0.9)]"
                  : "ml-3 mt-[2px] w-2.5 h-2.5 rounded-full bg-red-400 shadow-[0_0_10px_rgba(248,113,113,0.9)]"
            }
            title={
              !window.aivexWindow
                ? "Веб-демо: без локального бэкенда"
                : backendOnline
                  ? "Бэкенд подключён"
                  : "Бэкенд отключён"
            }
          />
        </div>

        <div className="flex items-center gap-2 leading-none">
          <div className="relative no-drag">
            <button
              onMouseDown={(e) => {
                e.stopPropagation();
                setProfileMenu((prev: boolean) => !prev);
                setMenuOpen(false);
                setSettingsOpen(false);
                setHistoryOpen(false);
                setProfileCreatorOpen(false);
                setThemeCreatorOpen(false);
              }}
              title="Профиль"
              className="px-4 py-2 rounded-2xl bg-white/10 border border-white/10 text-xs text-white/80 hover:bg-white/15 transition backdrop-blur-xl"
            >
              {profile}
            </button>

            <AnimatePresence>
              {profileMenu && (
                <motion.div
                  ref={profileRef}
                  initial={{ opacity: 0, y: -10, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.97 }}
                  transition={{ duration: 0.16, ease: "easeOut" }}
                  className="absolute right-0 mt-2 w-48 rounded-2xl border overflow-hidden z-50"
                  style={panelAccentStyle}
                >
                  {[
                    ...DEFAULT_PROFILES,
                    ...customProfiles.map((item) => ({
                      name: item.name,
                      desc: "Свой профиль" as string | undefined,
                    })),
                  ].map((item) => {
                    return (
                      <div key={item.name} className="relative w-full">
                        <button
                          onClick={() => handleProfileClick(item.name)}
                          className={
                            profile === item.name
                              ? "w-full px-4 py-3 pr-12 text-left bg-white/[0.06] text-white"
                              : "w-full px-4 py-3 pr-12 text-left text-white/60 hover:bg-white/[0.03] hover:text-white/80 transition"
                          }
                        >
                          <div>
                            <div className="text-sm font-medium">
                              {item.name}
                            </div>
                            {item.desc && (
                              <div
                                className={
                                  profile === item.name
                                    ? "text-[11px] text-white/50 mt-0.5 leading-tight"
                                    : "text-[11px] text-white/25 mt-0.5 leading-tight"
                                }
                              >
                                {item.desc}
                              </div>
                            )}
                          </div>
                        </button>

                        {customProfiles.some((p) => p.name === item.name) && (
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5">
                            <button
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                setProfileMenu(false);
                                const found = customProfiles.find(
                                  (p) => p.name === item.name,
                                );
                                if (found) startEditProfile(found);
                              }}
                              className="w-5 h-5 rounded-full text-white/10 hover:text-white/40 hover:bg-white/[0.06] transition flex items-center justify-center"
                            >
                              <Pencil size={10} />
                            </button>
                            <button
                              onMouseDown={(e) => e.stopPropagation()}
                              onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                deleteCustomProfile(item.name);
                              }}
                              className="w-5 h-5 rounded-full text-white/15 hover:text-red-300 hover:bg-red-500/10 transition flex items-center justify-center text-[12px] leading-none"
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  <button
                    onClick={() => {
                      setProfileMenu(false);
                      setProfileCreatorOpen(true);
                    }}
                    className="w-full px-4 py-3 pr-4 text-left text-sm text-white/50 hover:bg-white/[0.03] hover:text-white/70 transition border-t border-white/[0.06]"
                  >
                    + Создать профиль
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            data-testid="menu-button"
            onMouseDown={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
              setSettingsOpen(false);
              setHistoryOpen(false);
              setProfileMenu(false);
              setProfileCreatorOpen(false);
              setThemeCreatorOpen(false);
            }}
            title={aiSettings.mode === "live" ? "Меню · Live" : "Меню · Demo"}
            className={`relative no-drag w-9 h-9 rounded-2xl border text-white/80 hover:bg-white/15 hover:text-white transition backdrop-blur-xl flex items-center justify-center ${
              menuOpen
                ? "bg-white/15 border-white/20"
                : "bg-white/10 border-white/10"
            }`}
          >
            <MenuIcon strokeWidth={1.8} size={16} />
            <span
              className={`absolute right-1.5 bottom-1.5 w-1.5 h-1.5 rounded-full ${
                aiSettings.mode === "live" ? "bg-emerald-400" : "bg-amber-400"
              } ${aiLoading ? "animate-pulse" : ""}`}
            />
          </button>
        </div>
      </header>

      <CommandMenu open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}

export default Header;
