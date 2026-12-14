// Draft Desk reply test kit (after ChordMusic's sound test kit).
//
// Real AI replies are registered (by provider and model) in src/draft-desk/replies/registry.json.
// This script runs Draft Desk's own readers over every one of them, exactly as the app does
// when a reply is pasted back or comes back directly, and keeps each run's results so a change
// to a reader, or a new model, can be compared with the last run.
//
//   node tools/reply-test-kit/run.mjs                 run every reply, save the run, compare with the last
//   node tools/reply-test-kit/run.mjs --check         CI: every reply reads as its "expect" says (writes nothing)
//   node tools/reply-test-kit/run.mjs --only a,b      just these replies
//   node tools/reply-test-kit/run.mjs --compare [old.json new.json]
//   node tools/reply-test-kit/run.mjs add <file> --tool WT4-S --provider ChatGPT --model "…" \
//        [--delivery chat|direct] [--student practice:gcse-uniform | fixtures/x.md] [--copied "copy button"] [--note "…"] [--id name]
//
// Runs are saved in "Reply test kit/runs/" at the repository root (not committed). No
// dependencies, no network: the readers are the app's own files in docs/draft-desk/js/.
import { createRequire } from "node:module";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);
const js = (name) => require(join(root, "docs/draft-desk/js", name));
const C = js("core.js");
const S = js("sentences.js");
const R = js("review.js").DraftDeskReview || js("review.js");
const PR = js("practice.js");
const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(root, "docs/prompt-libraries/app/app_prompts.js"), "utf8"), sandbox);
const P = sandbox.window.DRAFT_DESK_PROMPTS;
const MARKERS = P.markers;

const SRC = join(root, "src/draft-desk");
const REGISTRY = join(SRC, "replies/registry.json");
const OUT = join(root, "Reply test kit");
const RUNS = join(OUT, "runs");
const EXPECT_KEYS = ["kind", "found", "sentences", "mistakes", "unmatched", "echoDiffers", "records", "broken", "tables"];

const readText = (p) => readFileSync(p, "utf8").replace(/\r\n?/g, "\n");
const loadRegistry = () => JSON.parse(readFileSync(REGISTRY, "utf8"));
const toolByCode = (code) => P.tools.find((t) => t.code === code);

function studentText(ref) {
  if (!ref) return "";
  if (ref.startsWith("practice:")) {
    const d = PR.byId(ref.slice(9));
    if (!d) throw Error(`no practice draft "${ref.slice(9)}"`);
    return d.text;
  }
  return readText(join(SRC, ref));
}

/* Read one reply the way Draft Desk does (app.js saveFeedbackText, runJob and review.js). */
export function readReply(entry) {
  const tool = toolByCode(entry.tool);
  if (!tool) throw Error(`unknown tool ${entry.tool}`);
  const student = studentText(entry.student);
  const sentences = S.splitDraftSentences(student);
  const raw = readText(join(SRC, entry.reply));
  const out = { kind: "", found: false, sentences: 0, mistakes: 0, unmatched: 0, echoDiffers: 0, missingCorrection: 0, records: 0, broken: 0, tables: 0, rewriteFlags: 0 };
  let text = raw;
  if (entry.delivery === "direct" && tool.review_screen === "sentences") {
    // Direct WT4-S: JSON Lines, one record per sentence (review.js record), then Draft Desk writes the review.
    const allowed = new Set(sentences.map((s) => s.n));
    const records = {};
    for (const line of raw.split("\n").map((l) => l.trim()).filter((l) => l && !/^```/.test(l))) {
      const r = R.record(line, sentences, allowed);
      if (r) records[r.n] = r;
      else out.broken++;
    }
    out.records = Object.keys(records).length;
    text = R.report({ job: { records }, sentences }, MARKERS);
  }
  const parsed = C.parseReply(text, MARKERS);
  const wantsReview = tool.review_screen === "sentences" || S.looksLikeSentenceReview(text, MARKERS);
  const review = wantsReview && parsed.kind !== "summary" ? S.parseSentenceReview(text, MARKERS) : null;
  out.kind = review && review.found ? "sentence_review" : parsed.kind;
  out.found = !!(review && review.found);
  if (review && review.found) {
    const m = S.matchReview(review, sentences);
    out.sentences = m.cards.filter((c) => c.mistakes.length).length;
    out.mistakes = m.cards.reduce((n, c) => n + c.mistakes.length, 0);
    out.unmatched = m.unmatched.length;
    out.echoDiffers = m.cards.filter((c) => c.echoDiffers).length;
    out.missingCorrection = m.cards.reduce((n, c) => n + c.mistakes.filter((x) => !x.correction).length, 0);
  }
  const body = parsed.kind === "summary" ? parsed.body : text;
  out.tables = (C.renderFeedbackHtml(body).match(/<table/g) || []).length;
  out.rewriteFlags = student ? C.rewriteCheck(student, raw).matches.length : 0;
  return out;
}

function runAll(entries) {
  return entries.map((e) => {
    try {
      return { id: e.id, provider: e.provider, model: e.model, tool: e.tool, delivery: e.delivery, source: e.source, result: readReply(e), problems: problemsFor(e, readReply(e)), known: e.known || "" };
    } catch (err) {
      return { id: e.id, provider: e.provider, model: e.model, tool: e.tool, delivery: e.delivery, source: e.source, error: String(err.message || err), problems: ["could not be read: " + (err.message || err)], known: e.known || "" };
    }
  });
}

function problemsFor(entry, result) {
  const out = [];
  for (const [k, v] of Object.entries(entry.expect || {})) {
    if (!EXPECT_KEYS.includes(k)) out.push(`unknown expect key ${k}`);
    else if (result[k] !== v) out.push(`${k}: expected ${JSON.stringify(v)}, read ${JSON.stringify(result[k])}`);
  }
  return out;
}

function checkRegistry(reg) {
  const errors = [];
  const ids = new Set();
  for (const e of reg.replies) {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(e.id || "")) errors.push(`bad id ${e.id}`);
    if (ids.has(e.id)) errors.push(`id used twice: ${e.id}`);
    ids.add(e.id);
    if (!toolByCode(e.tool)) errors.push(`${e.id}: unknown tool ${e.tool}`);
    if (!["chat", "direct"].includes(e.delivery)) errors.push(`${e.id}: delivery is chat or direct`);
    if (!["real", "made-up"].includes(e.source)) errors.push(`${e.id}: source is real or made-up`);
    if (!e.provider) errors.push(`${e.id}: no provider`);
    if (!existsSync(join(SRC, e.reply || "-"))) errors.push(`${e.id}: no file ${e.reply}`);
    if (e.student && !e.student.startsWith("practice:") && !existsSync(join(SRC, e.student))) errors.push(`${e.id}: no student file ${e.student}`);
    if (e.student && e.student.startsWith("practice:") && !PR.byId(e.student.slice(9))) errors.push(`${e.id}: no practice draft ${e.student}`);
    if (!e.expect || !Object.keys(e.expect).length) errors.push(`${e.id}: no expect`);
  }
  return errors;
}

const pad = (s, n) => String(s).padEnd(n);
function table(results) {
  const lines = [];
  lines.push(pad("reply", 28) + pad("provider / model", 30) + pad("tool", 14) + pad("read as", 16) + "sent. mist. unm. rec. brk. tbl.  result");
  for (const r of results) {
    const x = r.result || {};
    const who = (r.provider + (r.model ? " / " + r.model : "")).slice(0, 29);
    const nums = [x.sentences, x.mistakes, x.unmatched, x.records, x.broken, x.tables].map((n) => pad(n ?? "-", 5)).join(" ");
    const verdict = r.problems.length ? (r.known ? "known: " + r.known : "PROBLEM") : r.known ? "now reads (update known)" : "ok";
    lines.push(pad(r.id, 28) + pad(who, 30) + pad(r.tool + " " + r.delivery, 14) + pad(r.error ? "error" : x.kind, 16) + nums + " " + verdict);
    for (const p of r.problems) lines.push("    - " + p);
  }
  return lines.join("\n");
}

function byProvider(results) {
  const groups = new Map();
  for (const r of results) {
    const key = `${r.provider}${r.model ? " / " + r.model : ""} (${r.source})`;
    const g = groups.get(key) || { replies: 0, ok: 0 };
    g.replies++;
    if (!r.problems.length) g.ok++;
    groups.set(key, g);
  }
  return [...groups].map(([k, g]) => `  ${k}: ${g.ok} of ${g.replies} read as expected`).join("\n");
}

function compare(oldRun, newRun) {
  const before = new Map(oldRun.results.map((r) => [r.id, r]));
  const lines = [];
  for (const r of newRun.results) {
    const o = before.get(r.id);
    if (!o) {
      lines.push(`  new: ${r.id}`);
      continue;
    }
    before.delete(r.id);
    const a = o.result || {};
    const b = r.result || {};
    const diffs = Object.keys({ ...a, ...b }).filter((k) => a[k] !== b[k]).map((k) => `${k} ${JSON.stringify(a[k])} → ${JSON.stringify(b[k])}`);
    if (o.problems.length !== r.problems.length) diffs.push(r.problems.length ? "now has problems" : "problems fixed");
    if (diffs.length) lines.push(`  ${r.id}: ${diffs.join(", ")}`);
  }
  for (const id of before.keys()) lines.push(`  gone: ${id}`);
  return lines.length ? lines.join("\n") : "  no changes";
}

function lastRuns(n) {
  if (!existsSync(RUNS)) return [];
  return readdirSync(RUNS).filter((f) => f.endsWith(".json")).sort().slice(-n).map((f) => join(RUNS, f));
}

function arg(args, name) {
  const i = args.indexOf(name);
  return i === -1 ? "" : args[i + 1] || "";
}

function add(args) {
  const file = args[1];
  if (!file || !existsSync(file)) throw Error("add <file>: give the file holding the reply, as copied or saved");
  const tool = arg(args, "--tool");
  const provider = arg(args, "--provider");
  if (!toolByCode(tool)) throw Error("--tool: one of " + P.tools.map((t) => t.code).join(", "));
  if (!provider) throw Error('--provider: the chat or service, for example ChatGPT, Claude, Gemini, Copilot or "OpenRouter"');
  const student = arg(args, "--student");
  if (student && !student.startsWith("practice:")) console.warn("Note: only register replies to practice drafts or made-up writing. This repository is public.");
  const reg = loadRegistry();
  const date = new Date().toISOString().slice(0, 10);
  const model = arg(args, "--model");
  const id = (arg(args, "--id") || `${provider}-${model || "chat"}-${tool}-${date}`).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (reg.replies.some((e) => e.id === id)) throw Error(`${id} is already registered: give --id`);
  const ext = extname(file) || ".md";
  const target = join(SRC, "replies", id + ext);
  copyFileSync(file, target);
  const entry = {
    id,
    reply: relative(SRC, target).split("\\").join("/"),
    student,
    tool,
    delivery: arg(args, "--delivery") || "chat",
    provider,
    model,
    date,
    copied: arg(args, "--copied"),
    source: "real",
    note: arg(args, "--note"),
    expect: {},
  };
  const result = readReply(entry);
  // Start from what Draft Desk reads now. If it misreads the reply, correct expect and add "known".
  for (const k of ["kind", "sentences", "mistakes", "unmatched", "records", "broken"]) if (result[k] || k === "kind") entry.expect[k] = result[k];
  reg.replies.push(entry);
  const problems = checkRegistry(reg);
  if (problems.length) throw Error(problems.join("\n"));
  writeFileSync(REGISTRY, JSON.stringify(reg, null, 2) + "\n");
  console.log(`Registered ${id} (${relative(root, target)}). Draft Desk read it as:`);
  console.log(JSON.stringify(result, null, 2));
  console.log('Check "expect" in src/draft-desk/replies/registry.json says what Draft Desk SHOULD read. If it misread the reply, correct expect and add "known": "what goes wrong".');
}

function main() {
  const args = process.argv.slice(2);
  if (args[0] === "add") return add(args);
  const reg = loadRegistry();
  const regErrors = checkRegistry(reg);
  if (regErrors.length) {
    console.error("The registry has problems:\n" + regErrors.map((e) => "  - " + e).join("\n"));
    process.exit(1);
  }
  if (args.includes("--compare")) {
    const files = args.slice(args.indexOf("--compare") + 1).filter((a) => !a.startsWith("--"));
    const [a, b] = files.length === 2 ? files : lastRuns(2);
    if (!a || !b) throw Error("Need two runs to compare: run the kit twice, or give two run files.");
    console.log(`Changes from ${basename(a)} to ${basename(b)}:\n` + compare(JSON.parse(readFileSync(a, "utf8")), JSON.parse(readFileSync(b, "utf8"))));
    return;
  }
  const only = arg(args, "--only").split(",").filter(Boolean);
  const entries = only.length ? reg.replies.filter((e) => only.includes(e.id)) : reg.replies;
  const results = runAll(entries);
  const failing = results.filter((r) => r.problems.length && !r.known);
  const fixed = results.filter((r) => !r.problems.length && r.known);
  if (args.includes("--check")) {
    if (failing.length) {
      console.error(table(failing));
      console.error(`\n${failing.length} of ${results.length} registered replies did not read as expected.`);
      process.exit(1);
    }
    for (const r of fixed) console.log(`Note: ${r.id} now reads as expected: remove its "known" line.`);
    console.log(`Reply test kit: ${results.length} registered replies read as expected (${results.filter((r) => r.source === "real").length} real).`);
    return;
  }
  const run = { time: new Date().toISOString(), draftDeskPrompts: P.prompt_library_version, results };
  console.log(table(results));
  console.log("\nBy provider and model:\n" + byProvider(results));
  mkdirSync(RUNS, { recursive: true });
  const name = join(RUNS, run.time.replace(/[:.]/g, "-") + ".json");
  const previous = lastRuns(1)[0];
  writeFileSync(name, JSON.stringify(run, null, 2) + "\n");
  if (previous) console.log(`\nSince the last run (${basename(previous)}):\n` + compare(JSON.parse(readFileSync(previous, "utf8")), run));
  console.log(`\nSaved ${relative(root, name)}.`);
  if (failing.length) process.exitCode = 1;
}

try {
  main();
} catch (err) {
  console.error(err.message || err);
  process.exit(1);
}
