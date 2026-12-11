import { useEffect } from "react";
import type { Profile } from "../types";

export function useProfileHotkeys({
  profile,
  setProfile,
  customProfiles,
}: {
  profile: string;
  setProfile: (name: string) => void;
  customProfiles: Profile[];
}) {
  useEffect(() => {
    function handleHotkeys(e: KeyboardEvent) {
      if (!e.ctrlKey || !e.shiftKey) return;

      const profiles = [
        "Quick",
        "Tutor",
        "Detailed",
        "Code",
        ...customProfiles.map((item) => item.name),
      ];

      if (profiles.length === 0) return;

      const currentIndex = profiles.indexOf(profile);

      if (e.key === "ArrowDown") {
        e.preventDefault();

        const nextIndex =
          currentIndex === profiles.length - 1 ? 0 : currentIndex + 1;

        setProfile(profiles[nextIndex]);
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();

        const prevIndex =
          currentIndex <= 0 ? profiles.length - 1 : currentIndex - 1;

        setProfile(profiles[prevIndex]);
      }
    }

    window.addEventListener("keydown", handleHotkeys);

    return () => {
      window.removeEventListener("keydown", handleHotkeys);
    };
  }, [profile, customProfiles, setProfile]);
}
