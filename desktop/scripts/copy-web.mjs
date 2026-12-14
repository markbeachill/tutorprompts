// Copies the Draft Desk web files from docs/ into desktop/web/, keeping the same
// relative layout so app.html's links (../prompt-libraries/app/app_prompts.js) still work.
// docs/ stays the single source: never edit desktop/web/ by hand.
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const desktop = join(here, "..");
const docs = join(desktop, "..", "docs");
const out = join(desktop, "web");

export const WEB_FILES = [
  "draft-desk/app.html",
  "draft-desk/css",
  "draft-desk/js",
  "draft-desk/vendor",
  "draft-desk/fonts",
  "prompt-libraries/app/app_prompts.js",
];

rmSync(out, { recursive: true, force: true });
for (const rel of WEB_FILES) {
  const src = join(docs, rel);
  if (!existsSync(src)) {
    console.error(`Missing ${rel} under docs/. Build the site first.`);
    process.exit(1);
  }
  const dest = join(out, rel);
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true });
}
console.log(`Copied ${WEB_FILES.length} Draft Desk paths into desktop/web/`);
