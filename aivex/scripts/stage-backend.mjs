import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "backend", "dist", "aivex-backend.exe");
const targetDir = resolve(root, "src-tauri", "resources", "backend");
const target = resolve(targetDir, "aivex-backend.exe");

if (!existsSync(source)) {
  console.error(
    "Backend executable not found. Run `npm run backend:build` first.",
  );
  process.exit(1);
}

mkdirSync(targetDir, { recursive: true });
copyFileSync(source, target);
console.log(`Staged ${source} -> ${target}`);
