const REPO = "aitryhard/AIVEX";

export interface UpdateInfo {
  version: string;
  url: string;
  notes?: string;
}

function parts(version: string): number[] {
  return version
    .replace(/^v/, "")
    .split("-")[0]
    .split(".")
    .map((value) => Number.parseInt(value, 10) || 0);
}

function isNewer(latest: string, current: string): boolean {
  const a = parts(latest);
  const b = parts(current);
  const length = Math.max(a.length, b.length);

  for (let index = 0; index < length; index += 1) {
    const left = a[index] ?? 0;
    const right = b[index] ?? 0;
    if (left !== right) return left > right;
  }

  return false;
}

export async function checkForUpdate(
  currentVersion: string,
): Promise<UpdateInfo | null> {
  const response = await fetch(
    `https://api.github.com/repos/${REPO}/releases/latest`,
    { headers: { Accept: "application/vnd.github+json" } },
  );

  if (!response.ok) {
    throw new Error(`GitHub вернул ${response.status}`);
  }

  const data = await response.json();
  const latest = String(data.tag_name || "").replace(/^v/, "");
  if (!latest || !isNewer(latest, currentVersion)) return null;

  const assets = Array.isArray(data.assets) ? data.assets : [];
  const installer = assets.find(
    (asset: { name?: string; browser_download_url?: string }) =>
      typeof asset.name === "string" &&
      asset.name.toLowerCase().includes("setup") &&
      asset.name.toLowerCase().endsWith(".exe") &&
      typeof asset.browser_download_url === "string",
  );

  if (!installer) return null;

  return {
    version: latest,
    url: installer.browser_download_url,
    notes: typeof data.body === "string" ? data.body.slice(0, 400) : undefined,
  };
}

export function openDownload(url: string) {
  if (window.aivexWindow?.openExternal) {
    window.aivexWindow.openExternal(url);
  } else {
    window.open(url, "_blank");
  }
}
