// Contract tests for Draft Desk: run with `node src/draft-desk/test-core.mjs` from the repo root.
// They check that every generated app template can be filled from its manifest, that a
// sample Draft Desk summary is recognised, and that the rewrite check behaves sensibly.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const C = require("../../docs/draft-desk/js/core.js");
const F = require("../../docs/draft-desk/js/format.js");
const S = require("../../docs/draft-desk/js/sentences.js");
const D = require("../../docs/draft-desk/js/diff.js");
const A = require("../../docs/draft-desk/js/ai.js");
const L = require("../../docs/draft-desk/js/layout.js");
const X = require("../../docs/draft-desk/js/docx.js");
const ST = require("../../docs/draft-desk/js/store.js");
const Z = require("../../docs/draft-desk/js/zip.js");
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(new URL("../../docs/prompt-libraries/app/app_prompts.js", import.meta.url), "utf8"), sandbox);
const P = JSON.parse(JSON.stringify(sandbox.window.DRAFT_DESK_PROMPTS));
const manifest = JSON.parse(readFileSync(new URL("../../docs/prompt-libraries/app/app_manifest.json", import.meta.url), "utf8"));

let passed = 0;
const pending = [];
const test = (name, fn) => {
  const r = fn();
  if (r && typeof r.then === "function") pending.push(r.then(() => { passed++; console.log("ok -", name); }));
  else { passed++; console.log("ok -", name); }
};

test("collector records retain literal turns and reject ambiguous or broken transcripts", () => {
  const sent = {id:"s1",toolCode:"AT10",toolTitle:"Socratic Tutor"};
  const prompt = C.collectorPrompt(sent,{code:"DD33",tester:"PRIVATE"});
  assert.match(prompt,/Test code \| DD33/);
  assert.doesNotMatch(prompt,/PRIVATE/);
  const content = "## Heading\n\n### Turn 2 - Student\n" + "\x60".repeat(4) + "\n  end  ";
  const raw = ["## Metadata","| Reproduction complete? | Yes |","| Number of turns reproduced | 1 |",
    "## Transcript","### Turn 1 - Student",C.collectorBlock("Question"),
    "### Turn 1 - Toolkit",C.collectorBlock(content),"## Collector declarations","Complete"].join("\r\n");
  const parsed = C.parseCollector(raw);
  assert.equal(parsed.turns[1].content,content);
  assert.ok(parsed.complete);
  assert.equal(C.parseCollector(raw.replace("| 1 |","| 2 |")).complete,false);
  assert.throws(()=>C.parseCollector(raw.replace("Turn 1 - Toolkit","Turn 2 - Student")));
  assert.throws(()=>C.parseCollector(raw.slice(0,raw.indexOf("  end"))));
  assert.throws(()=>C.parseCollector(raw.replace("## Metadata","## Metadata\n| Request | one |\n| Request | two |")));
});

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

test("every tool has a chat and a direct prompt, from one source, with matching hashes", () => {
  assert.deepEqual(manifest.deliveries, ["chat", "direct"]);
  const sha = (text) => createHash("sha256").update(text, "utf8").digest("hex");
  for (const t of manifest.tools) {
    const b = P.tools.find((x) => x.code === t.code);
    assert.deepEqual(Object.keys(t.deliveries), ["chat", "direct"], t.code);
    assert.deepEqual(t.deliveries.chat, { file: t.file, characters: t.characters, sha256: t.sha256 }, t.code + " chat entry");
    // The hash Draft Desk records on each step is the hash of the text it actually sends.
    assert.equal(sha(b.template), t.deliveries.chat.sha256, t.code + " chat sha");
    assert.equal(sha(b.templates.direct), t.deliveries.direct.sha256, t.code + " direct sha");
    assert.equal(b.templates.direct.length, t.deliveries.direct.characters);
    assert.ok(!("chat" in b.templates), "the chat prompt is only in template, not repeated");
    assert.equal(readFileSync(new URL("../../docs/prompt-libraries/app/" + t.deliveries.direct.file, import.meta.url), "utf8").replace(/\r\n/g, "\n"), b.templates.direct);
    assert.deepEqual(C.checkTemplate(b.templates.direct, P.fill_ins), [], t.code + " direct fill-ins");
    for (const text of [b.template, b.templates.direct]) assert.ok(!/<!-- (DELIVERY|END DELIVERY)/.test(text), t.code + " no delivery markers left");
    assert.ok(!/\b(copy|paste)\b[^.\n]{0,60}\binto Draft Desk/i.test(b.templates.direct), t.code + " direct prompt has no copy-back wording");
    assert.ok(/copy (this|the summary|this feedback) into Draft Desk/.test(b.template), t.code + " chat prompt keeps its copy-back endings");
  }
});

test("direct WT4-S asks for JSON Lines; chat WT4-S keeps the pasted sentence review", () => {
  const wt4s = P.tools.find((t) => t.code === "WT4-S");
  const direct = wt4s.templates.direct;
  assert.ok(direct.includes("Reply with JSON Lines only"));
  assert.ok(direct.includes('{"n":1,"mistakes":[]}'));
  assert.ok(direct.includes("Context only (do not review):"), "direct prompt explains the context lines review.js adds");
  assert.ok(!direct.includes(P.markers.review_start), "direct replies are JSON; Draft Desk writes the report");
  assert.equal(wt4s.template.split(P.markers.review_start).length, 2);
  assert.ok(!wt4s.template.includes("JSON Lines"));
  // review.js no longer rewrites prompts in the browser.
  const R = require("../../docs/draft-desk/js/review.js").DraftDeskReview;
  assert.equal(R.structured, undefined);
  // A record in the format the direct prompt describes is accepted by review.js.
  const sentences = S.splitDraftSentences("They walks. Another line.");
  const line = '{"n":1,"mistakes":[{"words":"walks","type":"grammar","correction":"walk","explanation":"Plural subject","note":""}]}';
  assert.equal(R.record(line, sentences, new Set([1])).mistakes[0].words, "walks");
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
    assert.ok(out.includes("- Level: School, age 16 to 18 (A level). Pitch the feedback for this level: Argument and evidence, with terms explained."), t.code);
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
  const reply = readFileSync(new URL("./fixtures/wt4-reply.md", import.meta.url), "utf8").replace(/\r\n/g, "\n");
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

const fixtureText = readFileSync(new URL("./fixtures/wt4s-student.md", import.meta.url), "utf8").replace(/\r\n/g, "\n");
const ss4 = (t) => S.splitDraftSentences(t)[3];
const fixtureReply = readFileSync(new URL("./fixtures/wt4s-reply.md", import.meta.url), "utf8").replace(/\r\n/g, "\n");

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

test("a reviewed sentence is found again after the draft changes (0.19.0)", () => {
  const orig = "The library stay open until eight, but the last bus leave at six.";
  const draft = "Students need places.\n\nThe library stays open until eight, but the last bus leave at six. Buses matter.";
  const exact = S.findCurrent("x " + orig, [orig], orig, 0);
  assert.equal(exact.exact, true);
  const near = S.findCurrent(draft, [orig], orig, 23);
  assert.equal(near.exact, false);
  assert.equal(near.text, "The library stays open until eight, but the last bus leave at six.");
  assert.equal(draft.slice(near.from, near.to), near.text);
  assert.equal(S.findCurrent("Something else entirely.", [orig], orig, 0), null);
  const ms = [{ words: "stay" }, { words: "leave" }];
  assert.deepEqual(S.mistakesLeft("The library stay open, the bus leaves.", ms).map((m) => m.words), ["stay"]);
  assert.deepEqual(S.mistakesLeft("The library is open; the bus goes.", ms), []);
});

test("a rewrite follows its paragraph when the paragraph changes (0.19.0)", () => {
  const paras = S.splitParagraphs("First paragraph about buses and the library.\n\nSecond paragraph about a study room near the station, maybe.");
  const old = "Second paragraph about a study room near the station.";
  assert.equal(S.matchParagraph(old, paras).n, 2);
  assert.equal(S.matchParagraph(old, paras, new Set([paras[1].text])), null);
  assert.equal(S.matchParagraph("Nothing like any of them at all.", paras), null);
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
  for (const s of ["AI sentence review from WT4-S", "- Sentence 2: revised", "After, typed by the student: This study shows how.", "- Sentence 4: for later", "paragraph rewritten beside the original", "> New para.", "Paragraphs rewritten beside the original: 1"]) assert.ok(md.includes(s), s);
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

test("version comparison keeps replacement phrases readable and preserves word counts", () => {
  const oldText = "This is a problem.";
  const newText = "For students who rely on that bus, the extra hours make little difference.";
  const parts = D.diffWords("six. " + oldText, "six. " + newText);
  assert.equal(D.diffHtml(parts), "six. <del>" + oldText + "</del> <ins>" + newText + "</ins>");
  assert.deepEqual(D.diffStats(parts), { added: 13, removed: 4, same: false });
  const render = (a, b) => D.diffHtml(D.diffWords(a, b));
  assert.equal(render("one", "two"), "<del>one</del> <ins>two</ins>");
  assert.equal(render("a b", "a new b"), "a <ins>new </ins>b");
  assert.equal(render("a new b", "a b"), "a <del>new </del>b");
  assert.equal(render("A\n\nB", "C\n\nD"), "<del>A</del> <ins>C</ins>\n\n<del>B</del> <ins>D</ins>");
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


// ---------------------------------------------------------------- How to use AI (ai.js)
const msgs = [{ role: "user", content: "PROMPT" }, { role: "assistant", content: "Q?" }, { role: "user", content: "A." }];

test("copy and paste: chat links", () => {
  assert.equal(A.chatLink({ chatApp: "chatgpt" }), "https://chatgpt.com/");
  assert.equal(A.chatLink({ chatApp: "claude" }), "https://claude.ai/new");
  assert.equal(A.chatLink({ chatApp: "none" }), "");
  assert.equal(A.chatLink({ chatApp: "custom", chatUrl: "https://chat.example.org/x" }), "https://chat.example.org/x");
  assert.equal(A.chatLink({ chatApp: "custom", chatUrl: "javascript:alert(1)" }), "", "only http(s) links open");
  assert.equal(A.chatAppName({ chatApp: "custom", chatUrl: "https://chat.example.org/x" }), "chat.example.org");
  assert.equal(A.chatLink({}), "https://chatgpt.com/", "ChatGPT is the default chat");
});

test("every provider builds a request to its documented endpoint", () => {
  const cases = {
    openai: "https://api.openai.com/v1/responses",
    chatgpt: "https://api.openai.com/v1/responses",
    anthropic: "https://api.anthropic.com/v1/messages",
    google: "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
    openrouter: "https://openrouter.ai/api/v1/chat/completions",
    ollama: "http://localhost:11434/api/chat",
  };
  for (const [p, url] of Object.entries(cases)) {
    const r = A.buildRequest(p, { messages: msgs, key: "K" });
    assert.equal(r.url, url, p);
    assert.equal(r.method, "POST", p);
    assert.ok(A.hostAllowed(r.url), p + " host allowed");
    JSON.parse(r.body);
  }
  const an = A.buildRequest("anthropic", { messages: msgs, key: "K" });
  assert.equal(an.headers["x-api-key"], "K");
  assert.equal(an.headers["anthropic-dangerous-direct-browser-access"], "true");
  assert.equal(an.headers["anthropic-version"], A.ANTHROPIC_VERSION);
  const anBody = JSON.parse(an.body);
  assert.equal(anBody.model, "claude-sonnet-5-5");
  assert.ok(anBody.max_tokens > 0);
  assert.ok(!("temperature" in anBody), "no sampling settings: removed in the current API version");
  const g = JSON.parse(A.buildRequest("google", { messages: msgs, key: "K" }).body);
  assert.deepEqual(g.contents.map((c) => c.role), ["user", "model", "user"]);
  const o = JSON.parse(A.buildRequest("openai", { messages: msgs, key: "K" }).body);
  assert.equal(o.store, false);
  assert.equal(o.input.length, 3);
  const cg = A.buildRequest("chatgpt", { messages: msgs, key: "T" });
  const cgBody = JSON.parse(cg.body);
  assert.equal(cgBody.stream, true, "Sign in with ChatGPT needs stream: true");
  assert.equal(cgBody.store, false, "Sign in with ChatGPT needs store: false");
  assert.equal(cg.stream, "openai-sse");
  assert.equal(A.buildRequest("ollama", { messages: msgs, base: "127.0.0.1:11434/" }).url, "http://127.0.0.1:11434/api/chat");
  assert.throws(() => A.buildRequest("openai", { messages: [] }));
});

test("replies are read from each provider's shape", () => {
  assert.equal(A.readResponse("openai", { output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text: "Hello" }] }] }).text, "Hello");
  assert.equal(A.readResponse("anthropic", { content: [{ type: "thinking", thinking: "x" }, { type: "text", text: "Hi" }], stop_reason: "end_turn" }).text, "Hi");
  assert.equal(A.readResponse("anthropic", { content: [{ type: "text", text: "Hi" }], stop_reason: "max_tokens" }).stop, "incomplete");
  assert.equal(A.readResponse("google", { candidates: [{ content: { parts: [{ text: "think", thought: true }, { text: "Hey" }] }, finishReason: "STOP" }] }).text, "Hey");
  assert.equal(A.readResponse("openrouter", { choices: [{ message: { content: "Yo" }, finish_reason: "stop" }], model: "x/y:free" }).model, "x/y:free");
  assert.equal(A.readResponse("ollama", { message: { content: "Local" } }).text, "Local");
  assert.throws(() => A.readResponse("openai", { output: [] }), /no text/);
  assert.throws(() => A.readResponse("google", { promptFeedback: { blockReason: "SAFETY" } }), /SAFETY/);
});

test("Sign in with ChatGPT stream is read", () => {
  const sse = [
    'event: response.created\ndata: {"type":"response.created"}',
    'event: response.output_text.delta\ndata: {"type":"response.output_text.delta","delta":"Hel"}',
    'event: response.output_text.delta\ndata: {"type":"response.output_text.delta","delta":"lo"}',
    'event: response.completed\ndata: {"type":"response.completed","response":{}}',
  ].join("\n\n");
  assert.deepEqual(A.readOpenAiSse(sse), { text: "Hello", status: "completed", error: "" });
  const failed = A.readOpenAiSse('data: {"type":"response.failed","response":{"error":{"code":"subscription_sharing_usage_limit_exceeded"}}}\n\n');
  assert.equal(failed.status, "failed");
  assert.match(A.errorText("chatgpt", 429, { error: { code: failed.error } }), /limit/);
});

test("errors are explained plainly", () => {
  assert.match(A.errorText("anthropic", 401, { error: { type: "authentication_error", message: "invalid x-api-key" } }), /did not accept the key/);
  assert.match(A.errorText("openrouter", 402, { error: { message: "Insufficient credits" } }), /no credit/);
  assert.match(A.errorText("openai", 404, { error: { message: "model not found" } }), /model/);
});

test("model lists are read and free OpenRouter models come first", () => {
  const or = A.readModelList("openrouter", { data: [{ id: "a/paid", name: "Paid", pricing: { prompt: "0.000001", completion: "0.000002" } }, { id: "b/free:free", name: "Free one", pricing: { prompt: "0", completion: "0" } }] });
  assert.equal(or[0].id, "b/free:free");
  assert.ok(or[0].free);
  const cg = A.readModelList("chatgpt", { models: [{ slug: "gpt-6.2-sol", display_name: "GPT-6.2 Sol", visibility: "list" }, { slug: "hidden", visibility: "hide" }] });
  assert.deepEqual(cg.map((m) => m.id), ["gpt-6.2-sol"]);
  const gg = A.readModelList("google", { models: [{ name: "models/gemini-3.8-flash", supportedGenerationMethods: ["generateContent"] }, { name: "models/text-embedding", supportedGenerationMethods: ["embedContent"] }] });
  assert.deepEqual(gg.map((m) => m.id), ["gemini-3.8-flash"]);
  assert.deepEqual(A.readModelList("ollama", { models: [{ name: "llama3.3:latest" }] }).map((m) => m.id), ["llama3.3:latest"]);
});

test("the desktop app only forwards to listed AI hosts", () => {
  assert.ok(!A.hostAllowed("https://example.com/v1"));
  assert.ok(!A.hostAllowed("http://api.openai.com/v1/responses"), "cloud hosts need https");
  assert.ok(!A.hostAllowed("http://192.168.1.5:11434/api/chat"));
  assert.ok(A.hostAllowed("http://localhost:11434/api/tags"));
});

test("PKCE challenge is base64url SHA-256 of the verifier (S256)", async () => {
  for (const v of ["dBjftJeZ4CVP-mJ92K1qUrbBPSgyH1WQsnn3Px5WtMs", A.randomString(48)]) {
    assert.equal(await A.pkceChallenge(v), createHash("sha256").update(v).digest("base64url"));
  }
  const url = new URL(A.openRouterAuthUrl("https://example.org/app.html", "CH", "ST"));
  assert.equal(url.origin + url.pathname, "https://openrouter.ai/auth");
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  assert.equal(url.searchParams.get("callback_url"), "https://example.org/app.html");
  assert.equal(JSON.parse(A.openRouterKeyExchange("C", "V").body).code_verifier, "V");
  assert.ok(A.randomString(32).length >= 43);
});

test("AI-use record says how each prompt reached the AI", () => {
  const piece = {
    title: "Direct", text: "One.", created: "2026-12-13T10:00:00Z", updated: "2026-12-13T10:05:00Z",
    steps: [
      { type: "sent", id: "s1", time: "2026-12-13T10:01:00Z", toolCode: "WT2", toolTitle: "Clarity Clinic", scope: "whole", words: 1, text: "One.", settings: {}, promptVersion: "1", via: { mode: "apikey", provider: "anthropic", model: "claude-sonnet-5-5" } },
      { type: "feedback", id: "f1", time: "2026-12-13T10:02:00Z", kind: "feedback", forSentId: "s1", toolCode: "WT2", text: "What do you mean here?", via: { provider: "anthropic", model: "claude-sonnet-5-5" } },
      { type: "feedback", id: "f2", time: "2026-12-13T10:03:00Z", kind: "feedback", forSentId: "s1", toolCode: "WT2", text: "Good.", studentTurn: "I mean the attendance fell.", via: { provider: "anthropic", model: "claude-sonnet-5-5" } },
      { type: "sent", id: "s2", time: "2026-12-13T10:04:00Z", toolCode: "WT3", toolTitle: "Paragraph", scope: "whole", words: 1, text: "One.", settings: {}, promptVersion: "1" },
    ],
  };
  const md = C.buildRecordMarkdown(piece, { promptVersion: "1" });
  for (const s of ["sent by Draft Desk to Anthropic (claude-sonnet-5-5)", "copied into the student's own AI chat", "I mean the attendance fell.", "Received directly from Anthropic"]) assert.ok(md.includes(s), s);
});

test("draft layout: the draft's choices win, bad values are ignored", () => {
  const e = L.effective({ font: "sans", size: 125 }, { size: 150, width: "full", spacing: 9, font: "comic" });
  assert.deepEqual(e, { font: "sans", size: 150, spacing: 1.75, width: "full" });
  assert.equal(L.step(200, 1), 200);
  assert.equal(L.step(80, -1), 80);
  assert.equal(L.step(100, 1), 110);
  const v = L.cssVars({ size: 150, width: "full" });
  assert.equal(v["--dd-fs"], "1.560rem");
  assert.equal(v["--dd-box"], "none");
});

test("Word download is a valid zip with the draft's text", () => {
  assert.equal(X.crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
  const bytes = X.markdownToDocx("# Title\n\nSome **bold** & <odd> text.\n\n- a point", "My essay");
  assert.ok(bytes instanceof Uint8Array);
  assert.equal(String.fromCharCode(bytes[0], bytes[1]), "PK");
  const doc = X.documentXml("# Title\n\nSome **bold** & <odd> text.\n\n- a point");
  assert.match(doc, /Heading1/);
  assert.match(doc, /&amp; &lt;odd&gt;/);
  assert.match(doc, /<w:b\/>/);
});

test("Draft Desk writing tools are available in the picker", () => {
  const visible = P.tools.filter(t => t.picker !== "hidden");
  for (const code of ["WT3", "WT3-P", "WT6", "WT9"]) {
    const tool = visible.find(t => t.code === code);
    assert.ok(tool && tool.template.includes("**Tool for this session:** " + code + " "));
    assert.equal(tool.recommended_scope, "selection");
  }
  assert.equal(visible.find(t => t.code === "WT3-P").base_code, "WT3");
});

const R=require("../../docs/draft-desk/js/review.js").DraftDeskReview;
const W=require("../../docs/draft-desk/js/word.js").DraftDeskWord;
test("Word gap repair is idempotent and rejects invalid archives",async()=>{
  const text=W.repair("Title\r\nOne.\n\nTwo.");
  assert.equal(text,"Title\n\nOne.\n\nTwo.");
  assert.equal(W.repair(text),text);
  await assert.rejects(W.docx(new ArrayBuffer(4)));
});
test("tables and footnotes: sentences, word counts, labels",()=>{
  const t="## Results\n\nCases rose after 2019, as the table shows.[^1] For most, it fell.\n\n| Year | Cases |\n| - | - |\n| 2019 | 120 |\n\n[^1]: 1999 figures were lower. They rose later.";
  const sentences=S.splitDraftSentences(t);
  assert.deepEqual(sentences.map(s=>s.text),["Results","Cases rose after 2019, as the table shows.[^1]","For most, it fell.","1999 figures were lower.","They rose later."]);
  for(const s of sentences) assert.equal(t.slice(s.start,s.end),s.text);
  assert.equal(C.countWords("| Year | Cases |\n| - | - |\n| 2019 | 120 |\n\nShows.[^1]\n\n[^1]: A note."),7);
  assert.equal(W.pipeTable([["A","B | C"],["1"]]),"| A | B \\| C |\n| - | - |\n| 1 |  |");
  assert.equal(W.relabelNotes("New.[^1]\n\n[^1]: Pasted note.","Old.[^1]\n\n[^1]: Old note."),"New.[^2]\n\n[^2]: Pasted note.");
  assert.equal(W.relabelNotes("New.[^1]","No notes here."),"New.[^1]");
});
test("Word download: real tables and footnotes",()=>{
  const md="Cases rose.[^1] More.[^a]\n\n| Year | Cases \\| all |\n| - | :-: |\n| 2019 | **120** |\n\nThe end.[^1] Not a note: [^zz].\n\n[^1]: First note.\n\n[^a]: Second\n  line.\n\n[^9]: Unused.";
  const ctx=X.footnotes(md);
  const body=X.documentXml(md,ctx);
  assert.equal((body.match(/<w:tbl>/g)||[]).length,1);
  assert.equal((body.match(/<w:tr>/g)||[]).length,2,"the delimiter row is not a row");
  assert.ok(body.includes("Cases | all"));
  assert.ok(body.includes('<w:tblHeader/>'));
  assert.deepEqual(ctx.refs,["1","a","1"],"each reference gets its own footnote");
  assert.equal((body.match(/<w:footnoteReference w:id="/g)||[]).length,3);
  assert.ok(body.includes("[^zz]"),"an unknown note mark stays as text");
  assert.ok(body.includes("Note 9: Unused."));
  assert.ok(!body.includes("First note."),"notes are not in the body");
  const bytes=Buffer.from(X.markdownToDocx(md,"T")).toString("latin1");
  for(const part of ["word/footnotes.xml","word/settings.xml","footnotes+xml",'Target="footnotes.xml"',"Second line."]) assert.ok(bytes.includes(part),part);
});
test("superscript, subscript and pictures: sentences, word counts, Word download",()=>{
  const t="Water is H<sub>2</sub>O. Energy is E=mc<sup>2</sup>.\n\n[picture: A graph]\n\n[picture]\n\nThe end.";
  assert.deepEqual(S.splitDraftSentences(t).map(s=>s.text),["Water is H<sub>2</sub>O.","Energy is E=mc<sup>2</sup>.","The end."]);
  assert.equal(C.countWords(t),8);
  const vmd="E=mc<sup>2</sup> and H<sub>2</sub>O, **x<sup>3</sup>**";
  const body=X.documentXml(vmd,X.footnotes(vmd));
  assert.ok(body.includes('<w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">2</w:t>'));
  assert.ok(body.includes('<w:rPr><w:vertAlign w:val="subscript"/></w:rPr><w:t xml:space="preserve">2</w:t>'));
  assert.ok(body.includes('<w:rPr><w:b/><w:vertAlign w:val="superscript"/></w:rPr><w:t xml:space="preserve">3</w:t>'));
  assert.ok(!body.includes("&lt;sup"),"no tags left in the text");
});
test("review exclusions and inline citations preserve draft offsets",()=>{
  const raw="Question?\n\nOne claim. (Source, 2015). Next.\n\n# Title\n\nEnd.\n\n**References**\nHidden.";
  const {text,offset}=R.scope(raw,{first:true,headings:true,refs:true});
  const sentences=S.splitDraftSentences(text);
  assert.deepEqual(sentences.map(s=>s.text),["One claim. (Source, 2015).","Next.","End."]);
  for(const s of sentences) assert.equal(raw.slice(s.start+offset,s.end+offset),s.text);
  const parts=R.sections(sentences,text,3);
  assert.deepEqual(parts.flat(),[1,2,3]);
  assert.equal(R.input(sentences,[2]).match(/\[S\d+\]/g).join(""),"[S2]");
});
test("only exact in-scope JSON records produce review cards",()=>{
  const sentences=S.splitDraftSentences("They walks. Another line.");
  const ids=new Set([1]);
  const parse=x=>R.record(JSON.stringify(x),sentences,ids);
  const mistake={words:"walks",correction:"walk",type:"Agreement",explanation:"Plural subject"};
  assert.equal(parse({n:2,mistakes:[]}),null);
  assert.equal(parse({n:1,mistakes:[{...mistake,words:"lost"}]}),null);
  assert.equal(R.record('{"n":1',sentences,ids),null);
  assert.deepEqual(parse({n:1,mistakes:[]}),{n:1,mistakes:[]});
  const records={1:parse({n:1,mistakes:[mistake]})};
  const parsed=S.parseSentenceReview(R.report({sentences,job:{records}},P.markers),P.markers);
  assert.match(parsed.firstFocus,/PARTIAL/);
  assert.equal(S.matchReview(parsed,sentences).cards[0].mistakes[0].words,"walks");
});
test("style choices come after mistakes, and a wordy habit is named once with WT6",()=>{
  const sentences=S.splitDraftSentences("In terms of waste, the utilisation of bins is good. It was found that the implementation of it helps. They walks.");
  const m=(words,type)=>({words,type,correction:"cue",explanation:"why",note:""});
  const records={1:{n:1,mistakes:[m("In terms of waste","wordy or inflated")]},2:{n:2,mistakes:[m("the implementation of it","wordy or inflated")]},3:{n:3,mistakes:[m("walks","grammar")]}};
  const parsed=S.parseSentenceReview(R.report({sentences,job:{records}},P.markers),P.markers);
  assert.deepEqual(parsed.patterns.map(x=>x.type),["grammar","wordy or inflated"]);
  assert.match(parsed.firstFocus,/one style habit, not a list of mistakes\. WT6/);
  const one=S.parseSentenceReview(R.report({sentences,job:{records:{1:records[1],3:records[3]}}},P.markers),P.markers);
  assert.doesNotMatch(one.firstFocus,/WT6/);
});
test("ChatGPT streaming handles byte splits, CRLF, and interrupted transfers",async()=>{
  const delta='data: {"type":"response.output_text.delta","delta":"caf\u00e9"}\r\n\r\n';
  const stream=s=>new ReadableStream({start(ctrl){for(const b of new TextEncoder().encode(s)) ctrl.enqueue(Uint8Array.of(b));ctrl.close();}});
  let progress="";
  const result=await A.streamResponse(stream(delta+'data: {"type":"response.completed"}\n\n'),e=>progress+=e.delta);
  assert.equal(result.status,"completed");
  assert.equal(result.text,"caf\u00e9");
  assert.equal(result.text,progress);
  assert.equal((await A.streamResponse(stream(delta),()=>{})).status,"");
});

test("the Drafts page sorts by any column, and lists projects once", () => {
  const rows = [
    { id: "a", title: "essay 10", project: "History", words: 900, versions: 2, replies: 1, updated: "2026-12-10" },
    { id: "b", title: "Essay 9", project: "", words: 300, versions: 5, replies: 0, updated: "2026-12-14" },
    { id: "c", title: "Report", project: "biology", words: 300, versions: 0, replies: 3, updated: "2026-12-12" },
    { id: "d", title: "Notes", project: "history ", words: 50, versions: 1, replies: 0, updated: "2026-12-01" },
  ];
  const ids = (key, dir) => C.sortDrafts(rows, key, dir).map((r) => r.id).join("");
  assert.equal(ids(), "bcad", "newest first by default");
  assert.equal(ids("updated", "asc"), "dacb");
  assert.equal(ids("title"), "badc", "A-Z, case ignored, numbers in order (9 before 10)");
  assert.equal(ids("title", "desc"), "cdab");
  assert.equal(ids("project"), "cadb", "blank projects last, ties newest first");
  assert.equal(ids("project", "desc"), "adcb", "blank projects last either way");
  assert.equal(ids("words"), "abcd", "most words first; equal words keep the newest first");
  assert.equal(ids("replies"), "cabd");
  assert.equal(ids("nonsense"), "bcad");
  assert.deepEqual(C.projectNames(rows), ["biology", "History"]);
  assert.deepEqual(C.projectNames([]), []);
});

test("a saved web page stands on its own and escapes its title", () => {
  const html = C.webPage({ title: "Essay <1> & notes", meta: ["From v1 to v2."], body: '<div class="dd-diff">a <ins>b</ins></div>', foot: "Saved." });
  assert.ok(html.startsWith("<!DOCTYPE html>"));
  assert.ok(html.includes("<title>Essay &lt;1&gt; &amp; notes</title>"));
  assert.ok(html.includes("<h1>Essay &lt;1&gt; &amp; notes</h1>"));
  assert.ok(html.includes("From v1 to v2.") && html.includes("<ins>b</ins>") && html.includes("Saved."));
  assert.ok(!/<script|<link|src=/i.test(html), "no scripts or outside files");
});

// ── Read aloud (js/speech.js) ──
const SP = require("../../docs/draft-desk/js/speech.js");
test("read aloud: sentences, places, paragraphs and words to say", () => {
  const text = "## A *short* title\n\nThe **first** sentence is here. Dr. Patel said so, e.g. twice!\n\n\n- A list item\nThe last line.";
  const u = SP.units(text);
  assert.deepEqual(u.map((x) => x.say), ["A short title", "The first sentence is here.", "Dr. Patel said so, e.g. twice!", "A list item", "The last line."]);
  assert.deepEqual(u.map((x) => x.para), [1, 2, 2, 3, 3], "blank lines, however many, start a paragraph");
  for (const x of u) assert.equal(text.slice(x.start, x.end), x.text, "offsets point into the draft");
  assert.equal(SP.startAt(u, 0), 0);
  assert.equal(SP.startAt(u, text.indexOf("Dr.") + 2), 2, "the sentence the cursor is in");
  assert.equal(SP.startAt(u, text.indexOf("- A")), 3, "between sentences: the next one");
  assert.equal(SP.startAt(u, text.length), 4);
  assert.deepEqual(SP.paragraphRange(u, text.indexOf("first")), [1, 2]);
  assert.deepEqual(SP.paragraphRange(u, text.length), [3, 4]);
  assert.equal(SP.startAt([], 3), -1);
  assert.deepEqual(SP.units("  \n\n## \n"), []);
  assert.equal(SP.where(u, 1), "Sentence 2 of 5 (paragraph 2)");
});
test("read aloud: voices on this computer and in the student's English come first", () => {
  const voices = [
    { name: "Google UK English Female", lang: "en-GB", localService: false },
    { name: "Daniel", lang: "en-GB", localService: true },
    { name: "Samantha", lang: "en-US", localService: true },
    { name: "Amélie", lang: "fr-CA", localService: true },
    { name: "Karen", lang: "en_AU", localService: true },
  ];
  assert.deepEqual(SP.voiceChoices(voices, "UK English").map((c) => c.name), ["Daniel", "Google UK English Female", "Karen", "Samantha"]);
  assert.equal(SP.pickVoice(voices, "US English").name, "Samantha");
  assert.equal(SP.pickVoice(voices, "Australian English").name, "Karen", "en_AU counts as en-AU");
  assert.equal(SP.pickVoice(voices, "UK English", "Google UK English Female").online, true, "the student's own choice wins, and is marked online");
  assert.equal(SP.pickVoice(voices, "UK English", "Gone voice").name, "Daniel");
  assert.equal(SP.pickVoice([], "UK English"), null);
  assert.equal(SP.cleanRate("1.2"), 1.2);
  const apple = [{ name: "Zarvox", lang: "en-US", localService: true }, { name: "Cloches", lang: "en-US", localService: true, voiceURI: "com.apple.speech.synthesis.voice.Bells" }];
  assert.deepEqual(SP.voiceChoices([...voices, ...apple], "UK English"), SP.voiceChoices(voices, "UK English"), "Apple's joke voices are left out");
  assert.equal(SP.cleanRate(7), 1);
});
test("read aloud: the bar while a voice starts fills, slows down and never claims to be finished", () => {
  assert.equal(SP.waitShare(500, 0), 0, "no estimate yet");
  assert.equal(SP.waitShare(500, 1000), 0.45);
  let last = 0;
  for (let t = 100; t <= 20000; t += 100) {
    const now = SP.waitShare(t, 1000);
    assert.ok(now >= last && now < 1, String(t));
    last = now;
  }
});
test("read aloud: natural online voices, the built-in voice and the tip", () => {
  const voices = [
    { name: "Microsoft Hazel - English (United Kingdom)", lang: "en-GB", localService: true },
    { name: "Google UK English Female", lang: "en-GB", localService: false },
    { name: "Microsoft Sonia Online (Natural) - English (United Kingdom)", lang: "en-GB", localService: false },
    { name: "Microsoft Aria Online (Natural) - English (United States)", lang: "en-US", localService: false },
  ];
  const list = SP.voiceChoices(voices, "UK English");
  assert.deepEqual(list.map((c) => c.kind), ["local", "natural", "online", "natural"], "on this computer, then natural, then other online; this English first");
  assert.deepEqual(list.map((c) => c.label), ["Hazel", "Sonia", "UK English Female", "Aria (US)"], "short names, with the country when it is not the student's English");
  assert.equal(SP.sentTo("natural", [list[1]]), "Microsoft");
  assert.equal(SP.sentTo("online", [list[2]]), "Google");
  assert.equal(SP.sentTo("local", [list[0]]), "");
  // With the Windows add-on, natural voices are on this computer and come before the basic ones.
  const added = SP.voiceChoices([...voices, { name: "Microsoft Sonia (Natural) - English (United Kingdom)", lang: "en-GB", localService: true }], "UK English");
  assert.deepEqual([added[0].kind, added[0].label], ["narrator", "Sonia"]);
  assert.equal(SP.pickVoice(voices, "UK English").kind, "local", "an online voice is never the default");
  // The tip appears only while a basic voice on this computer reads and a natural voice is there.
  assert.match(SP.voiceTip(list, list[0]), /natural voices/);
  assert.equal(SP.voiceTip(list, list[1]), "");
  assert.equal(SP.voiceTip(SP.voiceChoices(voices.slice(0, 2), "UK English"), list[0]), "");
  // The built-in voice: offered (first, and the default) only once it is on this computer.
  assert.ok(!SP.voiceChoices(voices, "UK English").some((c) => c.kind === "builtin"));
  const withB = SP.voiceChoices(voices, "UK English", { builtin: true });
  assert.equal(withB[0].name, "builtin:bf_emma");
  assert.equal(withB[0].label, "Emma");
  assert.equal(SP.pickVoice(voices, "UK English", "", { builtin: true }).id, "bf_emma");
  assert.equal(SP.pickVoice(voices, "US English", "", { builtin: true }).id, "af_heart");
  assert.equal(SP.pickVoice(voices, "Canadian English", "", { builtin: true }).lang, "en-US");
  assert.equal(SP.pickVoice(voices, "Australian English", "", { builtin: true }).lang, "en-GB");
  assert.equal(SP.pickVoice(voices, "UK English", "builtin:bm_george", { builtin: true }).id, "bm_george");
  assert.equal(SP.pickVoice(voices, "US English", "builtin:bm_george", { builtin: true }).id, "af_heart", "a British speaker chosen becomes the first American one");
  assert.equal(SP.pickVoice(voices, "UK English", "builtin:bf_emma").kind, "local", "removed: back to a voice on this computer");
  for (const set of Object.values(SP.BUILTIN)) for (const b of set) assert.match(b.id, /^[ab][fm]_[a-z]+$/);
});

// ── Practice drafts (js/practice.js) ──
const PR = require("../../docs/draft-desk/js/practice.js");
test("practice drafts: made up, labelled, at each level, for tools Draft Desk has", () => {
  const codes = new Set(P.tools.filter((t) => t.picker !== "hidden").map((t) => t.code));
  const levels = new Set();
  const ids = new Set();
  for (const d of PR.DRAFTS) {
    assert.ok(!ids.has(d.id), "unique id " + d.id);
    ids.add(d.id);
    assert.match(d.title, /^Practice: /, d.id);
    levels.add(d.level);
    assert.ok(d.tools.length && d.tools.every((c) => codes.has(c)), d.id + ": tools " + d.tools);
    assert.ok(d.lookFor.length >= 3, d.id + ": what a good tutor should notice");
    const words = C.countWords(d.text);
    assert.ok(words >= 60 && words <= 400, `${d.id}: ${words} words`);
    assert.ok(S.splitDraftSentences(d.text).length >= 4, d.id);
    const f = PR.draftFields(d.id);
    assert.equal(f.project, PR.PRACTICE_PROJECT);
    assert.equal(f.practice, d.id);
    assert.ok(!JSON.stringify(f).includes(d.lookFor[0]), "what to look for is never part of the draft or its options");
    assert.equal(PR.firstTool(d.id, [...codes]), d.tools[0]);
  }
  for (const l of ["GCSE", "A level", "First-year undergraduate"]) assert.ok(levels.has(l), l);
  assert.equal(PR.draftFields("nope"), null);
  assert.equal(PR.firstTool("gcse-uniform", ["WT4"]), "WT4", "the first tool Draft Desk has");
  const md = C.buildRecordMarkdown({ title: "Practice: x", practice: "gcse-uniform", created: "2026-12-14T10:00:00Z", text: "x", steps: [] }, {});
  assert.match(md, /This is a practice draft/);
});

// ── The paste box (js/handoff.js) ──
const HO = require("../../docs/draft-desk/js/handoff.js");
test("paste box: what goes from the website to Draft Desk, once", () => {
  const codes = new Set(P.tools.filter((t) => t.picker !== "hidden").map((t) => t.code));
  for (const c of HO.CHOICES) assert.ok(codes.has(c.tool), "a Draft Desk tool: " + c.tool);
  assert.ok(HO.make("  ", "WT3").error);
  assert.ok(HO.make("x".repeat(HO.MAX_CHARS + 1), "WT3").error);
  const h = HO.make("My paragraph.\r\nSecond line.", "nonsense", 1000);
  assert.deepEqual(h, { text: "My paragraph.\nSecond line.", tool: HO.CHOICES[0].tool, time: 1000 });
  assert.deepEqual(HO.read(JSON.stringify(h), 2000), h);
  assert.equal(HO.read(JSON.stringify(h), 1000 + HO.MAX_AGE_MS + 1), null, "too old");
  assert.equal(HO.read("{broken", 2000), null);
  assert.equal(HO.read(JSON.stringify({ text: "", tool: "WT3", time: 1 }), 2), null);
  const store = new Map();
  const storage = { setItem: (k, v) => store.set(k, v), getItem: (k) => (store.has(k) ? store.get(k) : null), removeItem: (k) => store.delete(k) };
  HO.give(storage, "Students need quiet places to work between classes.", "ST2", Date.now());
  assert.equal(HO.take(storage).tool, "ST2");
  assert.equal(HO.take(storage), null, "taken once");
  assert.equal(HO.titleFor("Students need quiet places to work between classes and more."), "Pasted: Students need quiet places to work between …");
  assert.equal(HO.titleFor("## Short"), "Pasted: Short");
});

test("levels: ids, older names and the LEVEL line", () => {
  assert.deepEqual(C.LEVELS.map((l) => l.id), ["gcse", "alevel", "university", "postgraduate", "work", "writer"]);
  assert.equal(C.DEFAULT_LEVEL, "university");
  for (const l of C.LEVELS) {
    assert.equal(C.levelId(l.id), l.id);
    assert.equal(C.levelId(l.label), l.id);
    assert.ok(l.about && !/\n/.test(l.about + (l.pitch || "")), l.id);
  }
  // Names saved by older versions of Draft Desk, and the practice drafts' levels.
  const old = { GCSE: "gcse", "A level": "alevel", "First-year undergraduate": "university", "Later undergraduate": "university", "Master's": "postgraduate", Workplace: "work", Other: "writer", "": "", "Not a level": "" };
  for (const [k, v] of Object.entries(old)) assert.equal(C.levelId(k), v, k);
  for (const d of PR.DRAFTS) assert.ok(C.levelId(d.level), d.id);
  assert.equal(C.levelLabel("gcse"), "School, age 14 to 16 (GCSE)");
  assert.equal(C.levelLine("GCSE"), "School, age 14 to 16 (GCSE). Pitch the feedback for this level: Plain words. Give only the two or three points that matter most, even where the tool asks for more: shorten its tables, lists and questions to fit. Do not ask for citations unless the brief does. In Find My Mistakes, still list every mistake.");
  assert.equal(C.levelLine("alevel"), "School, age 16 to 18 (A level). Pitch the feedback for this level: Argument and evidence, with terms explained.");
  assert.equal(C.buildFillValues({ settings: {} }).LEVEL, "not given");
  assert.equal(C.buildFillValues({ settings: { level: "Night school" } }).LEVEL, "Night school");
});

// ── The analysis report (js/report.js) ──
const RP = require("../../docs/draft-desk/js/report.js");
function reportSample() {
  const v0 = "## Title\n\nThe library stay open until eight. The bus leave at six.\n\nA second room <img src=x onerror=alert(1)> might help.";
  const v1 = v0.replace("stay open", "stays open");
  const sentences = S.splitDraftSentences(v0);
  const s1 = sentences.find((x) => x.text.includes("library"));
  const s2 = sentences.find((x) => x.text.includes("bus"));
  const reply = ["=== DRAFT DESK SENTENCE REVIEW ===", "Tool: WT4-S", "First focus: verbs.", "S" + s1.n, "Sentence: " + s1.text,
    "Words: stay", "Type: Subject-verb agreement", "Correction: stays", "Explanation: one library.", "Grammar note: it stays",
    "S" + s2.n, "Sentence: " + s2.text, "Words: leave", "Type: subject-verb agreement", "Correction: leaves", "Explanation: one bus.", "Grammar note: it leaves",
    "Words: The bus", "Type: wordy or inflated", "Correction: It", "Explanation: shorter.", "Grammar note: none",
    "=== END DRAFT DESK SENTENCE REVIEW ==="].join("\n");
  const shortText = "Tool: ST2\nWorked on: the whole piece\nMain point: the heading is wider than the piece\nWhere: P1, P2\nNext step: narrow the heading\nOpen points: heading too wide ; no evidence\nStudent's attempt: none yet\nTutor unsure about: nothing";
  return {
    id: "p", title: "Rooms <b>", created: "2026-12-10T10:00:00Z", updated: "2026-12-11T10:00:00Z", text: v1, options: { level: "gcse" },
    steps: [
      { type: "snapshot", v: 0, text: v0, time: "2026-12-10T10:00:00Z", note: "First draft" },
      { type: "sent", id: "s1", toolCode: "WT4-S", toolTitle: "Find My Mistakes, sentence by sentence", scope: "whole", text: v0, sentences, words: 20, version: 0, time: "2026-12-10T10:01:00Z", settings: {} },
      { type: "feedback", id: "f1", forSentId: "s1", kind: "sentence_review", toolCode: "WT4-S", text: reply, time: "2026-12-10T10:02:00Z", review: { [s1.n]: { status: "fixed", revised: "The library stays open until eight." }, [s2.n]: { status: "skipped" } } },
      { type: "sent", id: "s2", toolCode: "ST2", toolTitle: "Whole-Work Structure Review", scope: "whole", text: v0, words: 20, version: 0, time: "2026-12-10T10:03:00Z", settings: {} },
      { type: "feedback", id: "f2", forSentId: "s2", kind: "feedback", toolCode: "ST2", toolTitle: "Whole-Work Structure Review", text: "### Shape\nGood order.", shortSummary: { text: shortText }, time: "2026-12-10T10:04:00Z" },
      { type: "sent", id: "s3", toolCode: "WT2", toolTitle: "Clarity Clinic", scope: "selection", text: "x", words: 1, time: "2026-12-10T10:05:00Z", settings: {} },
      { type: "feedback", id: "f3", forSentId: "s3", kind: "feedback", toolCode: "WT2", toolTitle: "Clarity Clinic", text: "One idea per sentence.\n\n=== DRAFT DESK SHORT SUMMARY ===\nTool: WT2\nMain point: split the long sentence\nOpen points: none\n=== END DRAFT DESK SHORT SUMMARY ===", time: "2026-12-10T10:06:00Z" },
    ],
  };
}
test("analysis report: counts mistakes by type, paragraph and what the student did", () => {
  const m = RP.analyse(reportSample(), { C, S, D });
  assert.equal(m.mistakeCount, 3);
  assert.deepEqual(m.byType, [{ type: "subject-verb agreement", count: 2 }, { type: "wordy or inflated", count: 1 }]);
  assert.deepEqual(m.byStatus, { fixed: 1, unsure: 0, skipped: 1, open: 0 });
  assert.deepEqual(m.byParagraph.map((p) => p.count), [3, 0], "both sentences are in the first paragraph; the heading is not a paragraph");
  assert.deepEqual(m.versions.map((v) => v.key), ["v0", "now"]);
  assert.equal(m.versions[1].added, 1);
  assert.equal(m.level, "School, age 14 to 16 (GCSE)");
  assert.equal(m.tools.length, 3);
});
test("a set-aside review stays in the record and the report (0.20.0)", () => {
  const piece = reportSample();
  piece.steps.find((s) => s.id === "f1").setAside = true;
  const m = RP.analyse(piece, { C, S, D });
  assert.equal(m.reviews.length, 1, "still listed");
  assert.equal(m.reviews[0].setAside, true);
  assert.equal(m.mistakeCount, 3, "still counted");
  const md = C.buildRecordMarkdown(piece, { now: "2026-12-12T11:00:00Z" });
  assert.ok(md.includes("The student set this review aside"));
});
test("analysis report: reads the short summary from the step, or from an older reply's text", () => {
  const m = RP.analyse(reportSample(), { C, S, D });
  const st2 = m.feedback.find((f) => f.toolCode === "ST2").summary;
  assert.deepEqual(st2.openPoints, ["heading too wide", "no evidence"]);
  assert.deepEqual(st2.where, ["P1", "P2"]);
  assert.equal(st2.nextStep, "narrow the heading");
  assert.ok(st2.lines.some((l) => l.label === "Student's attempt"), "labels may have an apostrophe");
  assert.ok(!st2.lines.some((l) => l.label === "Tool"));
  const wt2 = m.feedback.find((f) => f.toolCode === "WT2");
  assert.equal(wt2.summary.lines[0].value, "split the long sentence");
  assert.deepEqual(wt2.summary.openPoints, [], "none is no open point");
  assert.ok(!wt2.text.includes("SHORT SUMMARY"), "the full reply is shown without its summary block");
  assert.equal(RP.summaryOf({ text: "No summary here." }), null);
  const block = "Reply.\n=== DRAFT DESK SHORT SUMMARY ===\nMain point: x\n=== END DRAFT DESK SHORT SUMMARY ===";
  assert.equal(RP.summaryOf({ text: block, shortSummaryRemoved: true }), null, "a deleted summary stays deleted");
  assert.equal(RP.summaryOf({ text: block }).lines[0].value, "x");
  assert.equal(RP.summaryOf({ text: block, shortSummary: { text: "Main point: y", edited: true, where: [], openPoints: [] } }).edited, true);
});
test("analysis report: one self-contained page, no scripts, student text escaped", () => {
  const html = RP.buildReport(reportSample(), { C, S, D }, { now: "2026-12-16T10:00:00Z", appVersion: "0.16.0" });
  assert.match(html, /^<!DOCTYPE html>/);
  assert.ok(!/<script/i.test(html), "no scripts");
  assert.ok(!/<img/i.test(html) && html.includes("&lt;img"), "student text is escaped");
  assert.ok(html.includes("Analysis report: Rooms &lt;b&gt;"));
  for (const id of ["changes", "mistakes", "feedback", "timeline"]) assert.ok(html.includes(`<section id="${id}">`), id);
  assert.ok(html.includes("Where things stand") && html.includes("heading too wide"));
  assert.ok(!/ data-theme=/.test(html.slice(0, 80)), "a saved page follows the reader's own light or dark setting");
  assert.ok(RP.buildReport(reportSample(), { C, S, D }, { theme: "dark" }).startsWith('<!DOCTYPE html>\n<html lang="en-GB" data-theme="dark">'));
  // A draft with nothing yet still makes a page.
  const empty = RP.buildReport({ title: "", text: "", steps: [] }, { C, S, D });
  assert.ok(empty.includes("Nothing recorded yet.") && !empty.includes('id="mistakes"'));
});

// ── Request options (extras): short summary, earlier summary, paragraph numbers ──
test("request options: off by default and leave no trace; on adds only their own text", () => {
  assert.deepEqual(P.options.map((o) => o.name), ["reply_summary", "previous_summary", "paragraph_numbers"]);
  assert.equal(P.fill_ins.find((f) => f.name === "PREVIOUS_SUMMARY").option, "previous_summary");
  for (const t of P.tools) {
    const offered = t.base_code === "WT4" || t.picker === "hidden" ? [] : ["reply_summary", "previous_summary", "paragraph_numbers"];
    assert.deepEqual(t.options, offered, t.code + " options offered");
    for (const tpl of [t.template, t.templates.direct]) {
      const values = C.buildFillValues({ settings: {}, scope: "whole", text: student });
      const off = C.fillTemplate(tpl, values, P.fill_ins);
      assert.equal(off, C.fillTemplate(tpl, values, P.fill_ins, {}), t.code);
      assert.ok(!/<!-- (OPTION|END OPTION)/.test(off), t.code + " no option markers left");
      assert.ok(!off.includes(P.markers.short_summary_start) && !off.includes("EARLIER FEEDBACK SUMMARY") && !off.includes("[P1]"), t.code + " nothing from an option that is off");
      // A fill-in inside an option that is off needs no value.
      const { PREVIOUS_SUMMARY, ...rest } = values;
      assert.equal(C.fillTemplate(tpl, rest, P.fill_ins), off);
      const on = C.fillTemplate(tpl, Object.assign({}, values, { PREVIOUS_SUMMARY: "Tool: WT3\nNext step: link P2 to P3." }), P.fill_ins, ["reply_summary", "previous_summary", "paragraph_numbers"]);
      assert.equal(on.split(P.markers.short_summary_start).length, 2, t.code + " short summary shape once");
      assert.ok(on.includes("<<<EARLIER FEEDBACK SUMMARY START>>>\nTool: WT3\nNext step: link P2 to P3.\n<<<EARLIER FEEDBACK SUMMARY END>>>"), t.code);
      assert.ok(on.includes("such as [P1] or [P2]"), t.code);
      // Each option adds text and takes none away: the off prompt is the on prompt with lines removed.
      const left = on.split("\n");
      let i = 0;
      for (const line of off.split("\n")) {
        while (i < left.length && left[i] !== line) i++;
        assert.ok(i < left.length, t.code + " off line missing from on prompt: " + line);
        i++;
      }
      // The student's writing still comes last.
      assert.ok(on.indexOf(P.markers.writing_start) > on.indexOf("EARLIER FEEDBACK SUMMARY END"), t.code);
    }
  }
  assert.throws(() => C.fillTemplate(P.tools[0].template, (({ PREVIOUS_SUMMARY, ...r }) => r)(C.buildFillValues({ settings: {}, text: "x" })), P.fill_ins, { previous_summary: true }), /PREVIOUS_SUMMARY/);
});

test("short summary: read from a reply, stripped from the card, ready to send again", () => {
  const m = P.markers;
  const reply = [
    "## What works", "Your claim is clear.", "", "> Stuck? Type `help`.", "",
    m.short_summary_start,
    "Tool: WT3", "**Worked on:** paragraph 2", "Main point: The claim needs a link to the evidence.", "Where: P2, P4",
    "Next step: Add one sentence linking the statistic to your claim.", "Open points: evidence thin; topic sentence vague; none",
    "Student’s attempt: none yet", "Tutor unsure about: nothing", m.short_summary_end, "",
  ].join("\r\n");
  const s = C.parseShortSummary(reply, m);
  assert.equal(s.tool, "WT3");
  assert.equal(s.workedOn, "paragraph 2");
  assert.deepEqual(s.where, ["P2", "P4"]);
  assert.deepEqual(s.openPoints, ["evidence thin", "topic sentence vague", "none"]);
  assert.equal(s.attempt, "none yet");
  assert.equal(s.unsure, "nothing");
  assert.ok(s.text.startsWith("Tool: WT3\nWorked on: paragraph 2\n"));
  assert.equal(C.stripShortSummary(reply, m), "## What works\nYour claim is clear.\n\n> Stuck? Type `help`.");
  assert.equal(C.parseShortSummary("No summary here.", m), null);
  assert.equal(C.stripShortSummary("  No summary here. ", m), "No summary here.");
  // A chat app that wraps it in a code block, or no end line.
  const fenced = "Feedback.\n\n```\n" + m.short_summary_start + "\nMain point: x\n" + m.short_summary_end + "\n```";
  assert.equal(C.stripShortSummary(fenced, m), "Feedback.");
  assert.equal(C.parseShortSummary("a\n" + m.short_summary_start + "\nNext step: y", m).nextStep, "y");
  assert.deepEqual(C.parseShortSummary("a\n" + m.short_summary_start + "\nWhere: none\n" + m.short_summary_end, m).where, []);
  // What is sent with a later request.
  assert.equal(C.shortSummaryText(s, { toolCode: "WT3", when: "16 Dec 2026" }), "From: 16 Dec 2026\n" + s.text);
  assert.equal(C.shortSummaryText({ text: "Next step: y" }, { toolCode: "WT2" }), "Tool: WT2\nNext step: y");
  assert.equal(C.readShortSummary("just words"), null);
  // The AI-use record keeps the reply whole and shows the summary and the extras.
  const piece = { title: "T", created: "2026-12-16T10:00:00Z", text: "x", steps: [
    { type: "sent", time: "2026-12-16T10:00:00Z", toolCode: "WT3", toolTitle: "Single", scope: "whole", words: 1, text: "x", settings: {}, options: { reply_summary: true, previous_summary: true, paragraph_numbers: false }, previousSummary: "Next step: y" },
    { type: "feedback", time: "2026-12-16T10:01:00Z", toolCode: "WT3", text: reply, shortSummary: s },
    { type: "feedback", time: "2026-12-16T10:02:00Z", toolCode: "WT3", text: "z", shortSummaryRemoved: true },
  ] };
  const rec = C.buildRecordMarkdown(piece);
  assert.ok(rec.includes("- Extras: asked for a short summary at the end of the reply; included a short summary of earlier feedback (shown below)"));
  assert.ok(rec.includes("> Next step: y"));
  assert.ok(rec.includes("Short summary Draft Desk kept from this reply (the AI's own account):"));
  assert.ok(rec.includes("The student deleted the short summary"));
});

test("paragraph numbers: whole draft or a selection, numbered as in the whole draft", () => {
  const t = "# Title\n\nFirst para here.\nstill first.\n\nSecond para.\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nThird.";
  assert.equal(S.numberParagraphs(t), "# Title\n\n[P1] First para here.\nstill first.\n\n[P2] Second para.\n\n[P3] | a | b |\n|---|---|\n| 1 | 2 |\n\n[P4] Third.");
  const from = t.indexOf("still");
  assert.equal(S.numberParagraphs(t, from, t.indexOf("Second") + 6), "[P1] still first.\n\n[P2] Second");
  assert.equal(S.numberParagraphs(t, t.indexOf("Third"), t.length), "[P4] Third.");
  assert.equal(S.numberParagraphs(t, t.indexOf("\n\nSecond"), t.indexOf("Second") + 6), "\n\n[P2] Second");
  assert.equal(S.numberParagraphs(""), "");
});

test("targeted edits skip unrelated histories and preserve retries, deletion and wipe protection",async()=>{
  const {state,store,writes}=storageFixture();
  state.trash=[];
  const [a,b]=state.pieces;
  a.steps=[]; b.steps=[{type:"sent",id:"s",chatInput:"unfinished"}];
  state.currentPieceId="a";
  const catalogue=(p,json)=>({schema:2,id:p.id,chars:p.text.length,length:json.length});
  const save=()=>ST.save(store,state,{current:a,catalogue});
  const first=save();
  writes.at(-1).commit();await first.done;
  const raw=store.written.get("p:b");
  const cold=ST.join(store.written,true);
  assert.ok(ST.summary(cold.pieces[1]));
  const stale = new Map(store.written);
  stale.set("i:b", JSON.stringify({...ST.summary(cold.pieces[1]),schema:1,replies:12}));
  assert.ok(!ST.summary(ST.join(stale,true).pieces[1]),"recalculate legacy per-turn counts");
  assert.equal(ST.encoded(cold.pieces[1]),raw);
  assert.equal(ST.activate(cold.pieces[1]).steps[0].chatInput,"unfinished");
  Object.defineProperty(b,"toJSON",{configurable:true,value(){throw Error("Unrelated history was read");}});
  a.text="new";
  const second=save();
  assert.ok(second.ok);
  assert.deepEqual(writes.at(-1).ops.put.map(x=>x[0]),["p:a"]);
  writes.at(-1).abort();await assert.rejects(second.done);
  const third=save();
  assert.equal(third.wrote,1);
  writes.at(-1).commit();await third.done;
  assert.equal(store.written.get("p:b"),raw);
  delete b.toJSON;
  state.pieces.pop();
  const fourth=save();
  assert.ok(writes.at(-1).ops.del.includes("p:b"));
  writes.at(-1).commit();await fourth.done;
  a.text="";
  assert.ok(save().refused);
});

await Promise.all(pending);
test("storage: records, write only what changed, join back in order", () => {
  const state = { version: 1, currentPieceId: "b", settings: { a: 1 }, ui: { tab: "draft" },
    pieces: [{ id: "a", text: "One.", steps: [] }, { id: "b", text: "Two.", steps: [{ type: "snapshot", v: 0, text: "Two." }] }],
    trash: [{ piece: { id: "c", text: "Gone." }, deleted: "2026-12-01T00:00:00Z" }] };
  const r1 = ST.records(state);
  assert.deepEqual([...r1.keys()], ["meta", "trash", "p:a", "p:b"]);
  assert.deepEqual(ST.join(r1), state);
  // Change one draft: only its record is written.
  state.pieces[1].text = "Two, longer.";
  const r2 = ST.records(state);
  const ops = ST.diff(r1, r2);
  assert.deepEqual(ops.put.map((x) => x[0]), ["p:b"]);
  assert.deepEqual(ops.del, []);
  // Delete a draft: its record goes and the order changes.
  state.pieces.shift();
  const ops2 = ST.diff(r2, ST.records(state));
  assert.deepEqual(ops2.put.map((x) => x[0]), ["meta"]);
  assert.deepEqual(ops2.del, ["p:a"]);
  assert.deepEqual(ST.join(ST.apply(r2, ops2)).pieces.map((p) => p.id), ["b"]);
  // A draft record not in the order (an interrupted write) is still read, at the end.
  const r3 = ST.records(state);
  r3.set("p:z", JSON.stringify({ id: "z", text: "Kept." }));
  assert.deepEqual(ST.join(r3).pieces.map((p) => p.id), ["b", "z"]);
  assert.equal(ST.join(new Map()), null);
});

test("storage: never save no writing over writing, unless asked", () => {
  const full = ST.records({ settings: {}, pieces: [{ id: "a", text: "Words." }], trash: [] });
  const trashOnly = ST.records({ settings: {}, pieces: [{ id: "n", text: "" }], trash: [{ piece: { id: "a", text: "Words." } }] });
  const blank = ST.records({ settings: {}, pieces: [{ id: "n", text: "" }], trash: [] });
  assert.equal(ST.wouldWipe(full, trashOnly), false);
  assert.equal(ST.wouldWipe(full, blank), true);
  assert.equal(ST.wouldWipe(new Map(), blank), false);
  const store = { kind: "local", written: full, legacyText: "", unconfirmed: new Map() };
  assert.equal(ST.save(store, { settings: {}, pieces: [{ id: "n", text: "" }], trash: [] }).refused, true);
  assert.equal(store.written, full);
});

test("storage: safety copies every few minutes, the last 20, only when the text changed", () => {
  const t0 = Date.parse("2026-12-17T10:00:00Z");
  let list = ST.addCopy([], "First text.", t0);
  assert.equal(list.length, 1);
  assert.equal(ST.addCopy(list, "Changed.", t0 + 60e3), null, "too soon");
  assert.equal(ST.addCopy(list, "First text.", t0 + 10 * 60e3), null, "same text");
  assert.equal(ST.addCopy(list, "   ", t0 + 10 * 60e3), null, "no text");
  for (let i = 1; i <= 25; i++) list = ST.addCopy(list, "Text " + i, t0 + i * ST.COPY_EVERY_MS);
  assert.equal(list.length, ST.COPIES_KEPT);
  assert.equal(list[0].text, "Text 25");
  assert.equal(ST.sizeLabel(1536 * 1024), "1.5 MB");
  assert.equal(ST.sizeLabel(2048), "2 KB");
});

test("zip: backups hold everything and a readable copy, and restore; old .json backups still restore", async () => {
  const state = { version: 1, settings: {}, trash: [], ui: {}, pieces: [
    { id: "a", title: "Food waste: essay?", text: "Now.", steps: [{ type: "snapshot", v: 0, text: "First." }, { type: "snapshot", v: 1, text: "Now." }] },
    { id: "b", title: "Food waste: essay?", text: "Other.", steps: [] }] };
  const bytes = Z.backupZip(state, (p) => "# Record for " + p.title);
  const files = await Z.readZip(bytes);
  assert.deepEqual([...files.keys()], ["draft-desk-backup.json", "README.txt", "drafts/01 Food waste essay/draft.md", "drafts/01 Food waste essay/versions/v0.md", "drafts/01 Food waste essay/versions/v1.md", "drafts/01 Food waste essay/ai-use-record.md", "drafts/02 Food waste essay/draft.md", "drafts/02 Food waste essay/ai-use-record.md"]);
  assert.equal(new TextDecoder().decode(files.get("drafts/01 Food waste essay/versions/v0.md")), "First.");
  assert.deepEqual(await Z.readBackup(bytes, "x.zip"), state);
  assert.deepEqual(await Z.readBackup(new TextEncoder().encode(JSON.stringify(state)), "old.json"), state);
  await assert.rejects(Z.readBackup(new TextEncoder().encode("hello"), "notes.txt"), /not a Draft Desk backup/);
  // A file every zip tool can check: the stored CRC matches.
  assert.equal(Z.crc32(new TextEncoder().encode("The quick brown fox jumps over the lazy dog")), 0x414fa339);
});

test("zip: a draft file holds the text only, and opens again; a compressed zip opens too", async () => {
  const piece = { id: "a", title: "My essay", text: "Only the text.", options: { level: "university" }, steps: [{ type: "sent", text: "secret request" }, { type: "feedback", text: "secret reply" }] };
  const bytes = Z.draftFile(piece);
  const raw = new TextDecoder().decode(bytes);
  assert.ok(!raw.includes("secret"), "no requests or replies in a draft file");
  assert.deepEqual(await Z.readDraftFile(bytes), { title: "My essay", text: "Only the text.", level: "university" });
  await assert.rejects(Z.readDraftFile(Z.backupZip({ pieces: [] })), /backup of all your drafts/);
  await assert.rejects(Z.readBackup(bytes), /single draft/);
  // The same files, compressed by another zip tool (deflate), still open.
  const { deflateRawSync } = await import("node:zlib");
  const files = await Z.readZip(bytes);
  const entries = [...files].map(([name, data]) => ({ name, data }));
  const plain = Z.writeZip(entries);
  const packed = Buffer.from(plain);
  // Rewrite the first entry as deflate: method 8, compressed size, data.
  const name = Buffer.from(entries[0].name);
  const deflated = deflateRawSync(entries[0].data);
  const local = Buffer.alloc(30); packed.copy(local, 0, 0, 30); local.writeUInt16LE(8, 8); local.writeUInt32LE(deflated.length, 18);
  const cd = Buffer.alloc(46); local.copy(cd, 0, 0, 0);
  cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(0x0800, 8); cd.writeUInt16LE(8, 10);
  cd.writeUInt32LE(local.readUInt32LE(14), 16); cd.writeUInt32LE(deflated.length, 20); cd.writeUInt32LE(entries[0].data.length, 24); cd.writeUInt16LE(name.length, 28);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10);
  end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(30 + name.length + deflated.length, 16);
  const zipped = Buffer.concat([local, name, deflated, cd, name, end]);
  const back = await Z.readZip(new Uint8Array(zipped));
  assert.deepEqual(JSON.parse(new TextDecoder().decode(back.get("draft-desk-draft.json"))).text, "Only the text.");
  assert.equal(Z.safeName('a/b:c*?"<>|. '), "a b c");
  assert.equal(Z.safeName("CON"), "Untitled draft");
});

// Control completion independently of submission, like IndexedDB transactions.
function storageFixture() {
  const state = { pieces: [{ id: "a", text: "one" }, { id: "b", text: "two" }] };
  const writes = [];
  const db = { transaction() {
    const ops = { put: [], del: [] };
    const tx = { objectStore: () => ({
      put: (v, k) => ops.put.push([k, v]),
      delete: k => ops.del.push(k)
    }) };
    writes.push({ ops, commit: () => tx.oncomplete(), abort: () => tx.onabort() });
    return tx;
  } };
  const store = { kind: "indexeddb", db, written: ST.records(state), unconfirmed: new Map() };
  return { state, writes, store, save: () => ST.save(store, state) };
}

test("storage: a failed write retries identical text and stops once confirmed", async () => {
  const { state, writes, store, save } = storageFixture();
  state.pieces[0].text = "changed";
  const first = save();
  writes[0].abort();
  await assert.rejects(first.done);
  const retry = save();
  assert.equal(retry.wrote, 1);
  assert.deepEqual(writes[1].ops, writes[0].ops);
  writes[1].commit();
  await retry.done;
  assert.equal(store.unconfirmed.size, 0);
  assert.equal(save().wrote, 0);
});

test("storage: a later draft save retries a failed deletion and the latest text", async () => {
  const { state, writes, save } = storageFixture();
  state.pieces.pop();
  const first = save();
  writes[0].abort();
  await assert.rejects(first.done);
  state.pieces[0].text = "new";
  const retry = save();
  assert.deepEqual(writes[1].ops.del, ["p:b"]);
  const values = new Map(writes[1].ops.put);
  assert.equal(JSON.parse(values.get("p:a")).text, "new");
  assert.deepEqual(JSON.parse(values.get("meta")).order, ["a"]);
  writes[1].commit();
  await retry.done;
});

test("storage: older completions cannot clear a newer outstanding batch", async () => {
  const { state, writes, store, save } = storageFixture();
  const saves = ["A", "B", "A"].map(text => { state.pieces[0].text = text; return save(); });
  for (const i of [0, 1]) {
    writes[i].commit();
    await saves[i].done;
    assert.equal(store.unconfirmed.size, 1);
  }
  writes[2].abort();
  await assert.rejects(saves[2].done);
  const retry = save();
  assert.equal(JSON.parse(writes[3].ops.put[0][1]).text, "A");
  writes[3].commit();
  await retry.done;
  assert.equal(store.unconfirmed.size, 0);
});

await Promise.all(pending);
console.log(`\n${passed} Draft Desk tests passed.`);
