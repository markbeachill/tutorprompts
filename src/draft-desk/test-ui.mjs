// Draft Desk screen rules (run in CI with the other Draft Desk tests):
// the simple view's table, the ribbon layout rules, the names we use, the dark theme's
// colours, the Draft Desk web pages (title, description, one heading, alt text, links),
// and the parts that come with the app (fonts, guide pictures).
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const dd = join(root, "docs/draft-desk");
const read = (p) => readFileSync(join(root, p), "utf8").replace(/\r\n/g, "\n");
const require = createRequire(import.meta.url);
const FT = require(join(dd, "js/features.js"));
const TH = require(join(dd, "js/theme.js"));
const L = require(join(dd, "js/layout.js"));
const A = require(join(dd, "js/ai.js"));
const app = read("docs/draft-desk/app.html");
let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    console.error("not ok - " + name);
    throw e;
  }
}

// ── The simple view (js/features.js) ──
test("every data-feature in app.html is a row of features.js, and every row is used", () => {
  const used = [...app.matchAll(/<[^>]*\sdata-feature="([^"]+)"/g)].map((m) => m[1]);
  const ids = FT.FEATURES.map((f) => f.id);
  assert.equal(new Set(ids).size, ids.length, "ids are unique");
  for (const id of used) assert.ok(ids.includes(id), "not in features.js: " + id);
  for (const id of ids) assert.equal(used.filter((u) => u === id).length, 1, "used once in app.html: " + id);
});
test("every tab, ribbon group and Settings section carries a feature row", () => {
  for (const m of app.matchAll(/<button class="dd-tab"[^>]*>/g)) assert.match(m[0], /data-feature="tab-/, m[0]);
  for (const m of app.matchAll(/<div class="dd-rb-group[^"]*"[^>]*>/g)) {
    if (m[0].includes("dd-rb-end")) continue;
    assert.match(m[0], /data-feature="/, m[0]);
  }
  const settings = app.slice(app.indexOf('id="dd-settings"'), app.indexOf('id="dd-about"'));
  for (const m of settings.matchAll(/<section class="dd-sheet-section[^"]*"[^>]*>\s*<h2>([^<]+)/g)) {
    if (m[1] === "Simple view") assert.ok(!m[0].includes("data-feature"), "the Simple view section can never be hidden");
    else assert.match(m[0], /data-feature="set-/, m[1]);
    assert.match(m[0], /dd-set-group/, "every Settings section is a card in the section list: " + m[1]);
  }
  assert.ok(app.includes('<div class="dd-settings-page" id="dd-settings"'), "Settings is a full page, not a popup");
});
test("the simple view hides nothing by default, and never a kept row", () => {
  assert.deepEqual(FT.DEFAULT_HIDDEN, []);
  assert.equal(FT.hidden(undefined).size, 0);
  assert.equal(FT.hidden({ on: false, hide: ["tab-ask"] }).size, 0, "off hides nothing");
  assert.deepEqual([...FT.hidden({ on: true, hide: ["tab-ask", "tab-draft", "nonsense"] })], ["tab-ask"]);
  for (const id of ["tab-file", "tab-draft", "file-drafts", "file-save"]) assert.ok(FT.FEATURES.find((f) => f.id === id).keep, id);
});

// ── The ribbon layout rules (the comment above the ribbons in app.html) ──
test("ribbon groups: one caption each, plain labels, no ellipsis", () => {
  const ribbons = app.slice(app.indexOf('<div class="dd-ribbon"'), app.indexOf('<div class="dd-narrow-note"'));
  const groups = ribbons.split('<div class="dd-rb-group').slice(1);
  assert.ok(groups.length >= 10);
  for (const g of groups) {
    const caps = (g.match(/class="dd-rb-cap"/g) || []).length;
    if (g.startsWith(' dd-rb-end')) assert.equal(caps, 0);
    else assert.equal(caps, 1, "one caption: " + g.slice(0, 80));
  }
  for (const m of ribbons.matchAll(/<(?:button|label)[^>]*class="dd-rbb[^"]*"[^>]*>([^<]*)/g)) {
    assert.ok(!/…|\.\.\./.test(m[1]), "a ribbon button has no …: " + m[1]);
    assert.ok(m[1].trim().length > 0 && m[1].trim().length <= 28, "short ribbon label: " + m[1]);
  }
});

// ── How to use AI: first in Settings, with a Help page that covers every choice ──
test("How to use AI comes first in Settings and its Help page links every service", () => {
  const groups = [...app.matchAll(/dd-set-group"[^>]*id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(groups[0], "dd-ai-section");
  assert.match(app.slice(app.indexOf('id="dd-ai-section"')), /^[^]{0,200}<h2>How to use AI<\/h2>\s*<p[^>]*><a [^>]*href="how-to-use-ai\.html" target="_blank"/);
  const help = read("docs/draft-desk/how-to-use-ai.html");
  for (const a of A.CHAT_APPS) if (a.url) assert.ok(help.includes(`href="${a.url}"`), a.name);
  for (const [id, p] of Object.entries(A.PROVIDERS)) if (p.keyUrl) assert.ok(help.includes(`href="${p.keyUrl}"`), id);
});

// ── The names we use (project-docs/draft-desk.md, "The names we use") ──
const RETIRED = [
  [/\bPieces?\b|\byour pieces\b/, "draft (Pieces was the old name for drafts)"],
  [/\b(save|saved as|take) (a )?snapshots?\b|\bsnapshots? of (your|the) draft/i, "version (a saved copy of the draft is a version)"],
  [/\b(trash|bin|recycle)\b/i, "Recently deleted"],
  [/\bpreferences\b/i, "Settings (all drafts) or Options (this draft)"],
  [/\bcheckpoints?\b/i, "Save version"],
];
function visibleText(html) {
  const attrs = [...html.matchAll(/\s(?:title|aria-label|placeholder|alt)="([^"]*)"/g)].map((m) => m[1]);
  const text = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ");
  return text + " " + attrs.join(" ");
}
test("retired names stay out of what students read", () => {
  for (const page of ["docs/draft-desk/app.html", "docs/draft-desk/guide.html", "docs/draft-desk/how-to-use-ai.html", "docs/draft-desk/index.html"]) {
    const text = visibleText(read(page));
    for (const [word, use] of RETIRED) assert.ok(!word.test(text), `${page}: "${text.match(word)?.[0]}": say ${use}`);
  }
});
test("the names table is in the maintainer docs", () => {
  const doc = read("project-docs/draft-desk.md");
  assert.match(doc, /## The names we use/);
  for (const name of ["Drafts page", "Save version", "Recently deleted", "Options", "Settings", "Simple view"]) assert.ok(doc.includes(name), name);
});

// ── Light and dark (css/draft-desk.css, js/theme.js) ──
test("every colour variable has a dark value too", () => {
  const css = read("docs/draft-desk/css/draft-desk.css");
  const block = (sel) => css.slice(css.indexOf(sel), css.indexOf("}", css.indexOf(sel)));
  const vars = (b) => [...b.matchAll(/(--[a-z0-9-]+):/g)].map((m) => m[1]);
  const light = vars(block(":root {")).filter((v) => v !== "--radius");
  const dark = vars(block(':root[data-theme="dark"] {'));
  assert.deepEqual([...light].sort(), [...dark].sort());
  const rest = css.slice(css.indexOf("* { box-sizing"), css.indexOf("/* Dark theme"));
  const hex = rest.match(/#[0-9a-fA-F]{3,6}\b/g) || [];
  assert.deepEqual(hex, [], "colours in the rules use variables (shadows and backdrops excepted)");
});
test("two writing areas: plain text (default) and Word-like, one setting, both bundles present", () => {
  const editorJs = read("docs/draft-desk/js/editor.js");
  assert.match(editorJs, /const KINDS = \["plain", "word"\];/);
  assert.match(editorJs, /vendor\/milkdown-editor\.js/);
  assert.match(editorJs, /vendor\/codemirror-editor\.js/);
  const options = [...app.slice(app.indexOf('id="dd-editor-kind"'), app.indexOf("</select>", app.indexOf('id="dd-editor-kind"'))).matchAll(/value="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(options, ["plain", "word"], "the first choice is the default");
  for (const f of ["codemirror-editor.js", "milkdown-editor.js"]) assert.ok(existsSync(join(dd, "vendor", f)), f);
  assert.match(read("docs/draft-desk/vendor/milkdown-editor.js"), /createMilkdownEditor/);
});
test("theme choices resolve as expected", () => {
  assert.equal(TH.resolve("auto", true), "dark");
  assert.equal(TH.resolve("auto", false), "light");
  assert.equal(TH.resolve("light", true), "light");
  assert.equal(TH.resolve("dark", false), "dark");
  assert.equal(TH.clean("nonsense"), "auto");
  assert.ok(app.indexOf('src="js/theme.js"') < app.indexOf("</head>"), "theme.js runs before the page is drawn");
});

// ── The bundled font ──
test("the easy-to-read font comes with Draft Desk", () => {
  const readable = L.FONTS.find((f) => f.id === "readable");
  assert.match(readable.label, /Atkinson Hyperlegible/);
  assert.match(readable.css, /^"Atkinson Hyperlegible Next"/);
  const css = read("docs/draft-desk/css/draft-desk.css");
  const files = [...css.matchAll(/url\("\.\.\/(fonts\/[^"]+)"\)/g)].map((m) => m[1]);
  assert.equal(files.length, 4);
  for (const f of files) assert.ok(existsSync(join(dd, f)), f);
  assert.ok(existsSync(join(dd, "fonts/OFL.txt")), "the font's licence");
  assert.match(read("desktop/scripts/copy-web.mjs"), /"draft-desk\/fonts"/, "the desktop app copies the fonts");
});

// ── The Draft Desk web pages (after ChordMusic's site-check) ──
test("intro and guide pages: title, description, one heading, alt text, working links", () => {
  for (const name of ["index.html", "guide.html"]) {
    const html = read("docs/draft-desk/" + name);
    const title = html.match(/<title>([^<]*)<\/title>/)[1];
    assert.ok(title.length >= 25 && title.length <= 70, `${name}: title of ${title.length} characters`);
    const desc = html.match(/<meta content="([^"]*)" name="description"/)[1];
    assert.ok(desc.length >= 50 && desc.length <= 160, `${name}: description of ${desc.length} characters`);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, name + ": one h1");
    for (const img of html.matchAll(/<img\b[^>]*>/g)) assert.match(img[0], /\salt="[^"]{10,}"/, name + ": alt text " + img[0]);
    const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
    for (const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const link = m[1];
      if (/^(https?:|mailto:)/.test(link)) continue;
      if (link.startsWith("#")) {
        assert.ok(link === "#" || ids.has(link.slice(1)), `${name}: no #${link.slice(1)} on the page`);
        continue;
      }
      let file = resolve(dd, link.split("#")[0]);
      if (link.split("#")[0].endsWith("/")) file = join(file, "index.html");
      assert.ok(existsSync(file), `${name}: ${link} does not exist`);
    }
  }
});
test("the guide's pictures are the UI review's guide pictures", () => {
  const review = read("tools/label-review/draft-desk/detail.mjs");
  const guide = JSON.parse(review.match(/const guide = (\{[^}]+\});/)[1]);
  const html = read("docs/draft-desk/guide.html");
  for (const name of Object.values(guide)) assert.ok(html.includes(`img/guide-${name}.png`), name);
});
test("Help opens the guide (F1 too), Check for new versions and About", () => {
  const menu = app.slice(app.indexOf('id="dd-help-menu"'), app.indexOf("</div>\n  </div>", app.indexOf('id="dd-help-menu"')));
  assert.match(menu, /id="dd-guide-link" href="guide.html"/);
  assert.match(menu, /id="dd-check-open"/);
  assert.match(menu, /id="dd-about-open"/);
  const js = read("docs/draft-desk/js/app.js");
  assert.match(js, /e\.key === "F1"/);
  assert.match(app, /id="dd-about"[\s\S]*id="dd-check-btn"[\s\S]*data-dd-changes[\s\S]*Made with/);
  const main = read("desktop/main.js");
  assert.match(main, /dd-app:check-version/);
  assert.equal(JSON.parse(read("desktop/display-name.json")), "Draft Desktop");
  assert.ok(main.includes('const displayName = require("./display-name.json")'));
  assert.match(main, /About \$\{displayName\}\x60, click: \(\) => sendToPage\("dd-menu:about"\)/);
});
test("every data-icon has a drawing, and every large ribbon button has one", () => {
  const I = require(join(dd, "js/icons.js"));
  for (const m of app.matchAll(/data-icon="([^"]+)"/g)) assert.ok(I.ICONS[m[1]], "no drawing for " + m[1]);
  const ribbons = app.slice(app.indexOf('<div class="dd-ribbon"'), app.indexOf('<div class="dd-narrow-note"'));
  for (const m of ribbons.matchAll(/<(?:button|label)[^>]*class="dd-rbb[^"]*"[^>]*>/g)) {
    assert.match(m[0], /data-icon="/, m[0]);
    assert.match(m[0], /title="[^"]{8,}"/, "a large ribbon button says what it does in its title: " + m[0]);
  }
  for (const m of ribbons.matchAll(/<(?:button|label)[^>]*class="dd-rbb[^"]*"[^>]*>([^<]*)/g)) {
    assert.ok(m[1].trim().length <= 16, "ribbon words fit two short lines: " + m[1]);
  }
});
test("buttons come from one set: no retired button styles", () => {
  const css = read("docs/draft-desk/css/draft-desk.css");
  assert.ok(!/\.dd-pilot\b/.test(css + app), "the Pilot badge is gone (the version is in About)");
  assert.ok(!/class="dd-view"/.test(app + read("docs/draft-desk/js/app.js")), "rows of choices are dd-seg groups");
});
test("Draft Desk uses its own message boxes, not the browser's", () => {
  const js = read("docs/draft-desk/js/app.js").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/\b(alert|confirm|prompt)\(/.test(js.replace(/askFirst\(|\.prompt\(/g, "")), "alert, confirm or prompt in app.js");
});

console.log(`${passed} Draft Desk screen tests passed.`);
