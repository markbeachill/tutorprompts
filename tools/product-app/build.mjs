// Builds another product's writing app from Draft Desk (README.md).
//
//   node tools/product-app/build.mjs <config.mjs>
//
// Draft Desk stays the only copy of the editor code. A product keeps its own prompts, labels,
// words and settings in its own repository; this script copies Draft Desk and puts them in.
// JavaScript is changed through its syntax tree, so only text in quotes is ever reworded, and
// every setting must match something: if Draft Desk changes, the build stops and says where.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parse } from "acorn";

const upstream = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

// Text that is also read back by Draft Desk's own readers, so it keeps its wording: the
// collector record and the markers and field names an AI reply uses.
const KEEP_FUNCTIONS = new Set(["collectorPrompt", "parseCollector", "chatRecord"]);
const KEEP_FILES = new Set(["js/catalogue.js", "js/product-labels.js"]);
const ATTRIBUTES = /(\s(?:title|aria-label|placeholder|content|alt|label)=)("[^"]*"|'[^']*')/g;

// voice-worker.js is a module; the rest are plain scripts.
function syntax(source) {
  const sourceType = /^(import|export)\b/m.test(source) ? "module" : "script";
  return parse(source, { ecmaVersion: "latest", sourceType });
}

const lineOf = (source, at) => source.slice(0, at).split("\n").length;

function reword(text, words) {
  for (const [from, to] of words) text = text.split(from).join(to);
  return text;
}

/** Reword the text and the readable attributes of a page. Tags, ids, scripts and comments stay. */
export function rewordHtml(html, words, links = []) {
  return html.replace(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<[^>]+>|[^<]+/g, (part) => {
    if (part.startsWith("<!--") || /^<(script|style)\b/.test(part)) return part;
    if (part.startsWith("<")) return part.replace(ATTRIBUTES, (_m, name, value) => name + reword(value, words))
      .replace(/(\shref=)("[^"]*")/g, (_m, name, value) => name + reword(value, links));
    return reword(part, words);
  });
}

/** Change a script: reword its strings, swap whole strings, and replace the value of a constant. */
export function changeScript(source, { words = [], name = [], links = [], strings = {}, constants = {} }, file = "script") {
  const edits = [];
  const used = new Set();
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach((n) => visit(n));
    if (typeof node.type !== "string") return;
    if (/Function/.test(node.type) && node.id && KEEP_FUNCTIONS.has(node.id.name)) return;
    // const NAME = ... or window.Name = ...
    const [target, value] = node.type === "VariableDeclarator" ? [node.id, node.init]
      : node.type === "AssignmentExpression" ? [node.left, node.right] : [];
    const called = target && value ? source.slice(target.start, target.end) : "";
    if (called && Object.hasOwn(constants, called)) {
      if (used.has("const " + called)) throw new Error(`${file}: more than one ${called}`);
      used.add("const " + called);
      edits.push([value.start, value.end, JSON.stringify(constants[called], null, 2)]);
      return;
    }
    if (node.type === "Literal" && typeof node.value === "string") {
      let next = node.value;
      if (Object.hasOwn(strings, next)) {
        used.add(next);
        next = strings[next];
      } else if (/\s/.test(next.trim())) next = reword(next, words);
      else if (/^https?:/.test(next)) next = reword(next, links);
      if (next !== node.value) edits.push([node.start, node.end, JSON.stringify(next)]);
      return;
    }
    if (node.type === "Literal" && node.regex) {
      const next = reword(node.raw, name);
      if (next !== node.raw) edits.push([node.start, node.end, next]);
      return;
    }
    if (node.type === "TemplateElement") {
      const raw = source.slice(node.start, node.end);
      const next = reword(raw, words);
      if (next !== raw) edits.push([node.start, node.end, next]);
      return;
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === "key" && !node.computed) continue;
      if (value && typeof value === "object") visit(value);
    }
  };
  visit(syntax(source));
  for (const s of Object.keys(strings)) if (!used.has(s)) throw new Error(`${file}: the string ${JSON.stringify(s)} is not there any more`);
  for (const c of Object.keys(constants)) if (!used.has("const " + c)) throw new Error(`${file}: the constant ${c} is not there any more`);
  let out = source;
  for (const [start, end, text] of edits.sort((a, b) => b[0] - a[0])) out = out.slice(0, start) + text + out.slice(end);
  syntax(out);
  return out;
}

/** Find-and-replace for the few things that are not words. Each must match exactly once. */
export function patch(text, patches, file) {
  for (const [find, replace] of patches) {
    const count = text.split(find).length - 1;
    if (count !== 1) throw new Error(`${file}: expected one match, found ${count}: ${find}`);
    text = text.replace(find, () => replace);
  }
  return text;
}

const read = (file) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const write = (file, text) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
};

function walk(dir, base = "") {
  return readdirSync(join(dir, base), { withFileTypes: true }).flatMap((e) => {
    const rel = base ? base + "/" + e.name : e.name;
    return e.isDirectory() ? walk(dir, rel) : [rel];
  });
}

/** The web app: Draft Desk's files in <web>/draft-desk and the prompts beside them. */
export function buildWeb(config) {
  const from = join(upstream, "docs/draft-desk");
  const to = join(config.web, "draft-desk");
  rmSync(to, { recursive: true, force: true });
  for (const item of ["app.html", "css", "js", "vendor", "fonts"]) cpSync(join(from, item), join(to, item), { recursive: true });
  for (const [item, file] of Object.entries(config.replace || {})) write(join(to, item), read(file));
  const own = new Set(Object.keys(config.replace || {}));

  const known = new Set(["app.html", ...walk(to, "js").filter((f) => f.endsWith(".js"))]);
  for (const f of Object.keys(config.files || {})) if (!known.has(f)) throw new Error(`Draft Desk has no ${f}`);
  for (const file of known) {
    if (KEEP_FILES.has(file) || own.has(file)) continue;
    const settings = (config.files || {})[file] || {};
    const words = [...(settings.words || []), ...config.words];
    let text = patch(read(join(to, file)), settings.patches || [], file);
    text = file === "app.html" ? rewordHtml(text, words, config.links) : changeScript(text, { ...settings, words, name: config.name, links: config.links }, file);
    write(join(to, file), text);
  }
  for (const [page, template] of Object.entries(config.pages || {})) {
    const shared = read(join(from, page)).split(/<!-- (?:END )?SHARED -->/);
    if (shared.length !== 3) throw new Error(`${page}: expected one part marked SHARED`);
    write(join(to, page), patch(read(template), [["{{shared}}", rewordHtml(shared[1].trim(), config.words, config.links)]], template));
  }
  for (const [item, file] of Object.entries(config.add || {})) {
    mkdirSync(dirname(join(to, item)), { recursive: true });
    cpSync(file, join(to, item), { recursive: true });
  }
}

/** The desktop app: Draft Desk's desktop folder with the product's names, ready for npm ci. */
export function buildDesktop(config) {
  const d = config.desktop;
  const to = join(d.out, "desktop");
  rmSync(d.out, { recursive: true, force: true });
  cpSync(join(upstream, "desktop"), to, {
    recursive: true,
    filter: (src) => !["node_modules", "web", "dist", "RELEASE", "desktop-platform.json"].some((x) => src === join(upstream, "desktop", x)),
  });
  cpSync(join(config.web, "draft-desk"), join(d.out, "docs/draft-desk"), { recursive: true });
  cpSync(join(config.web, "prompt-libraries/app/app_prompts.js"), join(d.out, "docs/prompt-libraries/app/app_prompts.js"));
  for (const [file, settings] of Object.entries(d.files || {})) {
    if (!existsSync(join(to, file))) throw new Error(`The desktop app has no ${file}`);
    const text = patch(read(join(to, file)), settings.patches || [], file);
    write(join(to, file), changeScript(text, { ...settings, words: [...(settings.words || []), ...config.words], name: config.name, links: config.links }, file));
  }
  write(join(to, "display-name.json"), JSON.stringify(d.name) + "\n");
  if (d.icon) cpSync(d.icon, join(to, "build/icon.png"));
  const pkg = JSON.parse(read(join(to, "package.json")));
  const merge = (into, more) => {
    for (const [k, v] of Object.entries(more)) {
      if (v && typeof v === "object" && !Array.isArray(v) && into[k] && typeof into[k] === "object") merge(into[k], v);
      else into[k] = v;
    }
  };
  merge(pkg, d.package);
  write(join(to, "package.json"), JSON.stringify(pkg, null, 2) + "\n");
}

/** Lines of the built web app that still show one of these words, as "file:line: text". */
export function leftovers(web, terms) {
  const found = [];
  const dir = join(web, "draft-desk");
  const test = (text) => terms.some((t) => text.includes(t));
  for (const file of ["app.html", ...walk(dir, "js")]) {
    if (KEEP_FILES.has(file) || !/\.(js|html)$/.test(file)) continue;
    const source = read(join(dir, file));
    const report = (at, text) => test(text) && found.push(`${file}:${lineOf(source, at)}: ${text.trim().slice(0, 160)}`);
    if (file.endsWith(".html")) {
      for (const m of source.matchAll(/<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\1>|<[^>]+>|[^<]+/g)) {
        if (m[0].startsWith("<!--") || m[1]) continue;
        if (m[0].startsWith("<")) for (const a of m[0].matchAll(ATTRIBUTES)) report(m.index, a[2]);
        else report(m.index, m[0]);
      }
      continue;
    }
    const visit = (node) => {
      if (!node || typeof node !== "object") return;
      if (Array.isArray(node)) return node.forEach(visit);
      if (/Function/.test(node.type || "") && node.id && KEEP_FUNCTIONS.has(node.id.name)) return;
      if (node.type === "Literal" && typeof node.value === "string") return report(node.start, node.value);
      if (node.type === "TemplateElement") return report(node.start, node.value.cooked || "");
      for (const v of Object.values(node)) if (v && typeof v === "object") visit(v);
    };
    visit(syntax(source));
  }
  return found;
}

export function build(config) {
  buildWeb(config);
  if (config.desktop) buildDesktop(config);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: node tools/product-app/build.mjs <config.mjs>");
    process.exit(2);
  }
  build((await import(pathToFileURL(resolve(file)).href)).default);
  console.log("Built the app from Draft Desk");
}
