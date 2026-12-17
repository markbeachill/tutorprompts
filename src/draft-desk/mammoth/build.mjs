// Copies mammoth's own browser build into docs/draft-desk/vendor/ with a licence header:
// mammoth's BSD-2-Clause licence in full, then every bundled package with its licence.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const nm = join(here, "node_modules");
const out = join(here, "../../../docs/draft-desk/vendor/mammoth.browser.min.js");
const pkg = (dir) => JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));

// The packages mammoth depends on, read from the installed tree.
const seen = new Map();
(function walk(name) {
  if (seen.has(name)) return;
  const dir = join(nm, name);
  if (!existsSync(dir)) return;
  const p = pkg(dir);
  seen.set(name, `${p.name}@${p.version} (${p.license || "see package"})`);
  for (const dep of Object.keys(p.dependencies || {})) walk(dep);
})("mammoth");

const mammoth = pkg(join(nm, "mammoth"));
const licence = readFileSync(join(nm, "mammoth/LICENSE"), "utf8").trim();
const header =
  `/*! mammoth.js ${mammoth.version} browser build, copied unchanged from the npm package by\n` +
  `    src/draft-desk/mammoth/build.mjs. Do not edit by hand.\n\n` +
  licence.replace(/\*\//g, "* /") +
  `\n\n    Bundled packages and their licences (JSZip is used under its MIT option):\n` +
  [...seen.values()].sort().map((s) => "    - " + s).join("\n") +
  `\n*/\n`;
writeFileSync(out, header + readFileSync(join(nm, "mammoth/mammoth.browser.min.js"), "utf8"));
console.log("Wrote", out);
