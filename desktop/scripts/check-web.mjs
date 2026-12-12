// Checks that every local script and stylesheet app.html asks for exists in desktop/web/.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const web = join(dirname(fileURLToPath(import.meta.url)), "..", "web");
const page = join(web, "draft-desk", "app.html");
const html = readFileSync(page, "utf8");
const refs = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"#?:]+)"/g)].map((m) => m[1]);
let bad = 0;
for (const ref of refs) {
  const file = resolve(dirname(page), ref);
  if (!file.startsWith(web) || !existsSync(file)) {
    console.error(`app.html needs ${ref}, which is not in desktop/web/`);
    bad++;
  }
}
if (bad) process.exit(1);
console.log(`desktop/web OK: ${refs.length} local files found`);
