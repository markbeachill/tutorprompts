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
const S = require("../../docs/draft-desk/js/sentences.js");
const D = require("../../docs/draft-desk/js/diff.js");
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

test("WT4-S is an extra app prompt; WT4 is unchanged", () => {
  const wt4 = P.tools.find((t) => t.code === "WT4");
  const wt4s = P.tools.find((t) => t.code === "WT4-S");
  assert.ok(wt4 && wt4s);
  const wt5e = P.tools.find((t) => t.code === "WT5-E");
  assert.ok(wt5e && wt5e.picker === "hidden" && wt5e.base_code === "WT5", "explain prompt is hidden from the tool list");
  assert.ok(!P.tools.some((t) => t.code === "WT5"), "WT5 itself is not a Draft Desk tool");
  assert.ok(!wt4.review_screen && !wt4.sentence_numbers, "WT4 keeps its normal feedback");
  assert.equal(wt4s.base_code, "WT4");
  assert.equal(wt4s.review_screen, "sentences");
  assert.equal(P.tools.indexOf(wt4s), P.tools.indexOf(wt4) + 1, "listed straight after WT4");
  assert.ok(!wt4.template.includes(P.markers.review_start));
  assert.equal(wt4s.template.split(P.markers.review_start).length, 2, "review start marker once");
  assert.ok(wt4s.template.includes("<!-- FILE: find-mistakes.md -->"), "the WT4 block is included word for word");
  assert.ok(wt4s.template.indexOf("<!-- FILE: find-mistakes.md -->") < wt4s.template.indexOf("<!-- FILE: wt4-sentence-review.md -->"));
  assert.equal(C.sendWarnings({ tool: wt4s, scope: "selection", words: 900 })[0].text.includes("WT4 checks every paragraph"), true);
});

const fixtureText = readFileSync(new URL("./fixtures/wt4s-student.md", import.meta.url), "utf8");
const ss4 = (t) => S.splitDraftSentences(t)[3];
const fixtureReply = readFileSync(new URL("./fixtures/wt4s-reply.md", import.meta.url), "utf8");

test("sentence numbering keeps offsets and skips abbreviations", () => {
  const ss = S.splitDraftSentences(fixtureText);
  assert.equal(ss.length, 7);
  for (const s of ss) assert.equal(fixtureText.slice(s.start, s.end), s.text);
  assert.equal(ss[0].text, "Screen time", "a heading is its own unit, without the #");
  assert.ok(ss[2].text.includes("e.g. when children"), "e.g. does not end a sentence");
  assert.ok(ss[5].text.startsWith("Dr. Patel"), "Dr. does not end a sentence");
  const numbered = S.numberSentences(fixtureText, ss);
  assert.ok(numbered.includes("## [S1] Screen time\n\n[S2] This study show"));
  assert.equal(numbered.replace(/\[S\d+\] /g, ""), fixtureText, "only the markers are added");
  const values = C.buildFillValues({ settings: {}, scope: "selection", text: fixtureText });
  values.STUDENT_TEXT = numbered;
  const out = C.fillTemplate(P.tools.find((t) => t.code === "WT4-S").template, values, P.fill_ins);
  assert.ok(out.includes(P.markers.writing_start + "\n## [S1] Screen time"));
});

test("sentence review reply is read and matched to the sentences sent", () => {
  const r = S.parseSentenceReview(fixtureReply, P.markers);
  assert.ok(r.found && r.hasStart && r.hasEnd);
  assert.deepEqual(r.items.map((i) => i.n), [2, 4, 5]);
  assert.equal(r.items[1].mistakes[0].words, "Smith 2020", "bold labels are read");
  assert.equal(r.items[2].mistakes[1].note, "Most past-tense verbs end in -ed. Say the word slowly and listen for each sound.", "wrapped lines join");
  assert.deepEqual(r.items[0].mistakes[0], { words: "show", type: "grammar", correction: "shows", explanation: '"This study" is one thing, so the verb needs the form that goes with one thing.', note: 'When the subject is one person or thing, present-tense verbs usually end in -s: "it shows", "the study shows".' }, "every WT4 column is read");
  assert.equal(r.patterns[0].type, "grammar");
  assert.equal(r.patterns[0].count, 3);
  assert.ok(r.firstFocus.startsWith("Most of the mistakes"));
  const m = S.matchReview(r, S.splitDraftSentences(fixtureText));
  assert.deepEqual(m.cards.map((c) => [c.n, c.matchedBy, c.echoDiffers]), [[2, "number", false], [4, "number", false], [5, "number", false]]);
  assert.equal(C.parseReply(fixtureReply, P.markers).kind, "feedback", "not mistaken for a summary");
  assert.equal(C.rewriteCheck(fixtureText, fixtureReply).flagged, false, "the tutor's exact copies of sentences are quotes");
  const ctx = S.paragraphAround(fixtureText, ss4(fixtureText).start, ss4(fixtureText).end);
  assert.ok(ctx.before.startsWith("This study show") && ctx.after === "", "paragraph context around S4");
});

test("sentence review matching is tolerant", () => {
  const ss = S.splitDraftSentences(fixtureText);
  // Wrong number, but the tutor's copy of the sentence identifies it.
  const wrongNumber = "S9\nSentence: Smith 2020 argues that adverts is designed to be memorable.\nWords: adverts is\nType: grammar\nHint: Check the verb.";
  const a = S.matchReview(S.parseSentenceReview(wrongNumber, P.markers), ss);
  assert.equal(a.cards[0].n, 4);
  assert.equal(a.cards[0].matchedBy, "text");
  // The tutor "corrected" its copy: Draft Desk keeps the student's words and says so.
  const corrected = "[S2] This study shows how advertising affects young audiences.\n- Words: show\n- Type: grammar\n- Hint: Check the verb.";
  const b = S.matchReview(S.parseSentenceReview(corrected, P.markers), ss);
  assert.equal(b.cards[0].original, ss[1].text);
  assert.equal(b.cards[0].echoDiffers, true);
  // Unknown number and no copy: kept aside, not guessed.
  const c = S.matchReview(S.parseSentenceReview("S40\nWords: x\nType: grammar\nHint: y", P.markers), ss);
  assert.equal(c.cards.length, 0);
  assert.equal(c.unmatched.length, 1);
  // Not a sentence review at all: found is false, so Draft Desk shows plain notes.
  assert.equal(S.parseSentenceReview("## Paragraph 1\nThis study **(1) show** how...", P.markers).found, false);
  // No mistakes.
  const none = S.parseSentenceReview(`${P.markers.review_start}\nTool: WT4-S\nNo mistakes found.\n${P.markers.review_end}`, P.markers);
  assert.ok(none.found && none.noMistakes && !none.items.length);
});

test("highlights, write-back location and paragraphs", () => {
  const seg = S.highlightSegments("This study show how advertising effect young audiences.", [{ words: "show" }, { words: "effect" }, { words: "missing" }]);
  assert.deepEqual(seg.filter((x) => x.mark).map((x) => [x.text, x.mark]), [["show", 1], ["effect", 2]]);
  assert.deepEqual(S.highlightSegments("Without it, it fails.", [{ words: "it" }]).find((x) => x.mark).text, "it");
  const draft = "It matters. Something else. It matters.";
  assert.deepEqual(S.locateText(draft, ["It matters."], 30), { from: 28, to: 39, text: "It matters." }, "nearest occurrence wins");
  assert.equal(S.locateText(draft, ["Gone."], 0), null);
  const paras = S.splitParagraphs(fixtureText);
  assert.equal(paras.length, 2, "the heading is left out");
  for (const p of paras) assert.equal(fixtureText.slice(p.start, p.end), p.text);
});

test("AI-use record lists sentence decisions and paragraph rewrites", () => {
  const piece = { title: "Essay", created: "2026-12-12T10:00:00Z", text: "Final.", steps: [
    { type: "feedback", time: "2026-12-12T10:10:00Z", kind: "sentence_review", toolCode: "WT4-S", text: fixtureReply,
      review: { 2: { status: "fixed", original: "This study show how.", revised: "This study shows how.", applied: true }, 4: { status: "unsure", original: "Smith 2020 argues." }, 5: { status: "open" } } },
    { type: "rewrite", time: "2026-12-12T10:20:00Z", status: "rewritten", original: "Old para.", revised: "New para." },
  ] };
  const md = C.buildRecordMarkdown(piece, { now: "2026-12-12T11:00:00Z" });
  for (const s of ["AI sentence review from WT4-S", "- Sentence 2: fixed", "After, typed by the student: This study shows how.", "- Sentence 4: not sure", "paragraph rewritten beside the original", "> New para.", "Paragraphs rewritten beside the original: 1"]) assert.ok(md.includes(s), s);
  assert.ok(!md.includes("Sentence 5:"), "sentences still to do are not listed");
});

test("version diff: rebuilds both texts, counts words, escapes HTML", () => {
  const rebuild = (parts, keep) => parts.filter((p) => p.op === "=" || p.op === keep).map((p) => p.text).join("");
  let seed = 7;
  const rnd = (n) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % n);
  const words = ["the", "study", "shows", "<b>", "&", "adverts", "are", "\n", "\n\n", "memorable."];
  const make = (n) => Array.from({ length: n }, () => words[rnd(words.length)]).join(" ");
  for (let i = 0; i < 300; i++) {
    const a = make(rnd(40));
    const b = rnd(2) ? make(rnd(40)) : a.replace(/study/, "survey").replace(/are/, "is");
    const parts = D.diffWords(a, b);
    assert.equal(rebuild(parts, "-"), a.replace(/\r\n?/g, "\n"));
    assert.equal(rebuild(parts, "+"), b.replace(/\r\n?/g, "\n"));
  }
  const parts = D.diffWords("This study show how advertising effect young audiences.", "This study shows how advertising affects young audiences.");
  assert.deepEqual(D.diffStats(parts), { added: 2, removed: 2, same: false });
  assert.equal(D.diffStats(D.diffWords("Same text.", "Same text.")).same, true);
  const html = D.diffHtml(D.diffWords("a <script>", "a <b>bold</b>"));
  assert.ok(!html.includes("<script>") && !html.includes("<b>"), html);
  assert.ok(html.includes("<del>") && html.includes("<ins>"));
});

test("AI-use record names draft versions", () => {
  const piece = {
    title: "Versions", text: "Two.", created: "2026-12-13T10:00:00Z", updated: "2026-12-13T10:05:00Z",
    steps: [
      { type: "snapshot", v: 0, id: "v0", time: "2026-12-13T10:00:00Z", text: "One.", note: "by you" },
      { type: "sent", id: "s1", time: "2026-12-13T10:01:00Z", toolCode: "WT3", toolTitle: "Paragraph", scope: "whole", words: 1, text: "One.", settings: {}, promptVersion: "1", version: 0 },
      { type: "snapshot", v: 1, id: "v1", time: "2026-12-13T10:05:00Z", text: "Two.", note: "after corrections on the review screen" },
    ],
  };
  const md = C.buildRecordMarkdown(piece, { promptVersion: "1" });
  for (const s of ["draft saved as v0", "draft saved as v1", "Draft version when sent: v0"]) assert.ok(md.includes(s), s);
});

console.log(`\n${passed} Draft Desk tests passed.`);
