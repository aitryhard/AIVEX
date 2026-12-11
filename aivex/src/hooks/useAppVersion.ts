import { useEffect, useState } from "react";

export function useAppVersion(): string {
  const [appVersion, setAppVersion] = useState("2.0.1");

  useEffect(() => {
    if (!window.aivexWindow) return;
    window.aivexWindow
      .getVersion()
      .then(setAppVersion)
      .catch(() => {});
  }, []);

  return appVersion;
}
