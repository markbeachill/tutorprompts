// Smoke test: opens the real Draft Desk window with a temporary profile (DRAFT_DESK_SMOKE=1,
// see main.js), checks the app started (editor, tutor tools, theme), then quits.
// On Linux without a screen run it under xvfb-run, as CI does: xvfb-run -a npm run smoke
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const desktop = join(dirname(fileURLToPath(import.meta.url)), "..");
const electron = createRequire(import.meta.url)("electron");
const args = [desktop];
// The smoke test opens only the app's own files. On Linux CI runners and as root, Electron's
// sandbox helper is not set up, so the test window runs without it (installers are unchanged).
if (process.platform === "linux" && (process.env.CI || (process.getuid && process.getuid() === 0))) args.push("--no-sandbox");
const r = spawnSync(electron, args, { env: { ...process.env, DRAFT_DESK_SMOKE: "1" }, encoding: "utf8", timeout: 90000 });
const out = (r.stdout || "") + (r.stderr || "");
const line = out.split("\n").find((l) => l.startsWith("Draft Desk smoke test"));
console.log(line || out.trim().slice(-2000) || "No output from Electron");
process.exit(r.status === 0 && line && line.includes("passed") ? 0 : 1);
