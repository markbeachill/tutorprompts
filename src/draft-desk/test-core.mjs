// Contract tests for Draft Desk: run with `node src/draft-desk/test-core.mjs` from the repo root.
// They check that every generated app template can be filled from its manifest, that a
// sample Draft Desk summary is recognised, and that the rewrite check behaves sensibly.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const C = require("../../docs/draft-desk/js/core.js");
const F = require("../../docs/draft-desk/js/format.js");
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(new URL("../../docs/prompt-libraries/app/app_prompts.js", import.meta.url), "utf8"), sandbox);
const P = JSON.parse(JSON.stringify(sandbox.window.DRAFT_DESK_PROMPTS));
const manifest = JSON.parse(readFileSync(new URL("../../docs/prompt-libraries/app/app_manifest.json", import.meta.url), "utf8"));

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log("ok -", name); };

test("bundle and manifest agree", () => {
  assert.equal(P.tools.length, manifest.tools.length);
  assert.deepEqual(P.fill_ins, manifest.fill_ins);
  for (const t of manifest.tools) {
    const b = P.tools.find((x) => x.code === t.code);
    assert.ok(b, t.code);
    assert.equal(b.sha256, t.sha256);
    assert.equal(b.template.length, t.characters);
  }
});

const student = "The timetable changed in 2024. Because of this, the attendance of students at the early morning lectures went down a lot over the year. [[LEVEL]] should not be replaced.";

test("every template fills completely, in one pass", () => {
  for (const t of P.tools) {
    assert.deepEqual(C.checkTemplate(t.template, P.fill_ins), [], t.code);
    const values = C.buildFillValues({ settings: { englishVariety: "US English", level: "A level", eal: true }, scope: "selection", text: student, previousText: "" });
    const out = C.fillTemplate(t.template, values, P.fill_ins);
    assert.ok(out.includes("- English variety: US English"), t.code);
    assert.ok(out.includes("- EAL mode: on"));
    assert.ok(out.includes("- Subject: not given"));
    assert.ok(out.includes("A selected passage (" + C.countWords(student) + " words)"));
    assert.ok(out.includes(P.markers.writing_start + "\n" + student + "\n" + P.markers.writing_end));
    // The student's own [[LEVEL]] text survives untouched; only the template's line was filled.
    assert.equal((out.match(/\[\[[A-Z_]+\]\]/g) || []).length, 1);
    assert.ok(out.includes("None. This is the first version sent"));
  }
});

test("a broken template is refused", () => {
  const t = P.tools[0].template.replace("[[LEVEL]]", "");
  assert.throws(() => C.fillTemplate(t, C.buildFillValues({ settings: {}, scope: "whole", text: "x" }), P.fill_ins));
});

test("summary shape is recognised", () => {
  const reply = `Here you go.\n\n${P.markers.summary_start}\nTool: WT2 — Clarity Clinic\nPrompt version: v4.4.1\nMain points from the tutor:\n1. Put the main action early.\n${P.markers.summary_end}\n`;
  const r = C.parseReply(reply, P.markers);
  assert.equal(r.kind, "summary");
  assert.equal(r.toolLine, "WT2 — Clarity Clinic");
  assert.ok(!r.body.includes("===") );
  assert.equal(C.parseReply("Just feedback.", P.markers).kind, "feedback");
});

test("rewrite check: quotes pass, reworded sentences are flagged", () => {
  const quoted = "**Your text:**\n> Because of this, the attendance of students at the early morning lectures went down a lot over the year.\n\nThe main action arrives late.";
  assert.equal(C.rewriteCheck(student, quoted).flagged, false);
  const rewritten = "Try this instead: Because of this change, student attendance at the early morning lectures fell sharply over the year.";
  const r = C.rewriteCheck(student, rewritten);
  assert.equal(r.flagged, true);
  const wt4 = "## Paragraph 1\n\nBecause of this, the attendance of students at the early morning lectures **(1) went** down a lot over the year.";
  assert.equal(C.rewriteCheck(student, wt4).flagged, false, "WT4 numbered original is a quote, not a rewrite");
  const madeUp = "**Made-up example:** The new bus route reduced the number of late arrivals at the factory.";
  assert.equal(C.rewriteCheck(student, madeUp).flagged, false);
});

test("feedback renderer escapes HTML", () => {
  const html = C.renderFeedbackHtml("## Hi\n<script>alert(1)</script>\n- **bold** item");
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("<strong>bold</strong>"));
});

test("WT4 reply: tables, quotes and chat-app lines", () => {
  const reply = readFileSync(new URL("./fixtures/wt4-reply.md", import.meta.url), "utf8");
  const html = C.renderFeedbackHtml(reply);
  assert.equal((html.match(/<table>/g) || []).length, 2, "two tables");
  const first = html.slice(html.indexOf("<table>"), html.indexOf("</table>"));
  assert.equal((first.match(/<th>/g) || []).length, 5, "five header cells");
  assert.equal((first.match(/<tr>/g) || []).length, 5, "header + four rows");
  assert.ok(first.includes("Separate list items with commas | not slashes."), "escaped pipe stays in its cell");
  assert.ok(html.includes('<td style="text-align:right">2</td>'), "right-aligned column");
  assert.ok(html.includes("<td><strong>Total</strong></td>"), "bold in a cell");
  assert.equal((html.match(/<blockquote>/g) || []).length, 2, "&gt; quotes become block quotes");
  assert.ok(!html.includes("Pasted text"), "chat-app attachment line dropped");
  assert.ok(html.includes("<hr>") && html.includes("<code>help</code>"));
  assert.ok(html.includes("<h3>WT4 — Find My Mistakes v4.4.1</h3>"));
  assert.ok(C.renderFeedbackHtml("| a | b |\n|---|---|\n| <img src=x onerror=1> | x |").includes("<td>&lt;img src=x onerror=1&gt;</td>"), "cells are escaped");
  assert.equal(C.feedbackPreview(reply), "First focus: Your main priority is sentence-level clarity, particularly making sure that actions are attribut…");
  const student = reply.split("## Paragraph 1")[1].split("Pasted text")[0].replace(/\*\*\(\d\) /g, "").replace(/\*\*/g, "").trim();
  assert.equal(C.rewriteCheck(student, reply).flagged, false, "WT4's numbered copy of the paragraph is not a rewrite");
});

test("AI-use record lists every step", () => {
  const piece = { title: "Essay", created: "2026-12-12T10:00:00Z", text: "Final text.", steps: [
    { type: "snapshot", time: "2026-12-12T10:01:00Z", text: "Draft one." },
    { type: "sent", time: "2026-12-12T10:02:00Z", toolCode: "WT3", toolTitle: "Single Paragraph Analysis", scope: "selection", words: 2, text: "Draft one.", settings: { englishVariety: "UK English" }, promptVersion: "4.4.1" },
    { type: "feedback", time: "2026-12-12T10:10:00Z", kind: "summary", toolCode: "WT3", text: "Main points…", rewriteFlag: 1 },
  ] };
  const md = C.buildRecordMarkdown(piece, { promptVersion: "4.4.1", now: "2026-12-12T11:00:00Z" });
  for (const s of ["# AI-use record: Essay", "Prompts sent to an AI: 1", "the AI's own account", "reworded versions of 1", "## Current draft", "> Final text."]) assert.ok(md.includes(s), s);
});

test("formatting toolbar changes", () => {
  const run = (t, from, to, fn, ...a) => F.apply(t, F[fn](t, from, to, ...a));
  assert.equal(run("a word b", 2, 6, "toggleWrap", "**"), "a **word** b");
  assert.equal(run("a **word** b", 4, 8, "toggleWrap", "**"), "a word b");
  assert.equal(run("a word b", 2, 7, "toggleWrap", "*"), "a *word* b", "trailing space stays outside");
  assert.equal(run("one\ntwo\n\nthree", 0, 9, "toggleLines", "bullet"), "- one\n- two\n\nthree");
  assert.equal(run("- one\n- two", 0, 11, "toggleLines", "bullet"), "one\ntwo");
  assert.equal(run("- one\n- two", 0, 11, "toggleLines", "number"), "1. one\n2. two");
  assert.equal(run("## Title", 3, 3, "toggleLines", "h1"), "# Title");
  assert.equal(run("# Title", 3, 3, "toggleLines", "h1"), "Title");
  assert.equal(run("> **hi** and *x*", 0, 0, "clearFormatting"), "hi and x");
  const c = F.toggleLines("Title", 2, 2, "h2");
  assert.equal(c.selFrom, c.selTo, "no selection stays a cursor");
});

console.log(`\n${passed} Draft Desk tests passed.`);
