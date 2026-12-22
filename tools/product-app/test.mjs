// Tests for the product app builder. Run: node tools/product-app/test.mjs
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, changeScript, leftovers, patch, rewordHtml } from "./build.mjs";

const words = [["Draft Desk", "Other App"], ["student", "writer"]];

// Pages: text and readable attributes only.
assert.equal(
  rewordHtml('<!-- Draft Desk --><p id="student" title="A student">Draft Desk<script>"student"</script></p>', words),
  '<!-- Draft Desk --><p id="student" title="A writer">Other App<script>"student"</script></p>'
);

assert.equal(rewordHtml('<a href="https://a.test/x">student</a>', words, [["a.test", "b.test"]]), '<a href="https://b.test/x">writer</a>');
assert.equal(changeScript('const U = "https://a.test/x";', { words, links: [["a.test", "b.test"]] }), 'const U = "https://b.test/x";');

// Scripts: strings, never code, keys, single words, comments or text that is read back.
const source = `// Draft Desk student
const LIST = [1, 2];
const student = { "student name": "the student", who: "student" };
const line = \`by \${student.who} for the student\`;
const re = /^sent by Draft Desk to /;
function collectorPrompt() { return "for the student"; }`;
const out = changeScript(source, { words, name: [words[0]], strings: { student: "x" }, constants: { LIST: ["a"] } });
assert.match(out, /^\/\/ Draft Desk student/);
assert.match(out, /const student = \{ "student name": "the writer", who: "x" \}/);
assert.match(out, /`by \$\{student\.who\} for the writer`/);
assert.match(out, /\/\^sent by Other App to \//);
assert.match(out, /return "for the student"/);
assert.match(out, /const LIST = \[\s*"a"\s*\]/);
assert.equal(changeScript("window.List = [1];", { constants: { "window.List": [2] } }).replace(/\s/g, ""), "window.List=[2];");
assert.throws(() => changeScript(source, { strings: { gone: "x" } }), /not there any more/);
assert.throws(() => changeScript(source, { constants: { GONE: 1 } }), /not there any more/);
assert.throws(() => patch("a a", [["a", "b"]], "f"), /found 2/);
assert.equal(patch("a", [["a", "$&"]], "f"), "$&");

// A whole build from today's Draft Desk.
const dir = mkdtempSync(join(tmpdir(), "product-app-"));
try {
  const web = join(dir, "web");
  const prompts = new URL("../../docs/prompt-libraries/app/app_prompts.js", import.meta.url);
  const { mkdirSync, cpSync } = await import("node:fs");
  mkdirSync(join(web, "prompt-libraries/app"), { recursive: true });
  cpSync(prompts, join(web, "prompt-libraries/app/app_prompts.js"));
  writeFileSync(join(dir, "catalogue.js"), "window.PRODUCT_CATALOGUE = {};\n");
  writeFileSync(join(dir, "help.html"), "<main>{{shared}}</main>\n");
  build({
    web,
    name: [["Draft Desk", "Other App"]],
    words,
    replace: { "js/catalogue.js": join(dir, "catalogue.js") },
    pages: { "how-to-use-ai.html": join(dir, "help.html") },
    files: {
      "js/store.js": { strings: { "draftDesk.v1": "otherApp.v1", "draft-desk": "other-app" } },
      "js/core.js": { constants: { DEFAULT_LEVEL: "work" } },
    },
    desktop: { out: join(dir, "stage"), name: "Other Desktop", package: { name: "other-app", build: { appId: "test.other" } }, files: { "main.js": {} } },
  });
  const core = createRequire(import.meta.url)(join(web, "draft-desk/js/core.js"));
  assert.equal(core.DEFAULT_LEVEL, "work");
  assert.match(core.viaLine({ provider: "openai" }), /^sent by Other App to OpenAI/);
  const record = core.buildRecordMarkdown({ title: "T", text: "", steps: [{ type: "feedback", kind: "feedback", text: "Hi", via: { provider: "openai" } }] });
  assert.match(record, /Received directly from OpenAI/);
  // The collector record keeps the words its reader looks for.
  assert.match(core.collectorPrompt({ toolCode: "WT2", id: "s1", toolTitle: "T" }), /### Turn 1 - Student/);
  assert.match(readFileSync(join(web, "draft-desk/js/store.js"), "utf8"), /LEGACY_KEY = "otherApp\.v1"/);
  assert.deepEqual(leftovers(web, ["Draft Desk"]).filter((l) => !l.startsWith("js/releases.js")), []);
  const help = readFileSync(join(web, "draft-desk/how-to-use-ai.html"), "utf8");
  assert.match(help, /^<main><h1>[^<]*Other App/);
  assert.doesNotMatch(help, /Draft Desk|student|SHARED/);
  const pkg = JSON.parse(readFileSync(join(dir, "stage/desktop/package.json"), "utf8"));
  assert.equal(pkg.name, "other-app");
  assert.equal(pkg.build.appId, "test.other");
  assert.ok(pkg.build.files.length, "the rest of the package settings stay");
  assert.ok(!existsSync(join(dir, "stage/desktop/RELEASE")), "Draft Desk's release marker is not copied");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log("Product app builder tests passed");
