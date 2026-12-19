// Prompt test kit runner.
//
// Sends the test cards to real AI models, has a judge model mark each reply against the
// card's "What to look for", and saves the results on this computer. Prompts come from the
// built outputs the generator writes, never from src/: Draft Desk prompts from
// docs/prompt-libraries/app/ (app_prompts.js, checked against app_manifest.json), library
// packs from docs/prompt-libraries/latest/. Each case records the SHA-256 of the prompt it
// used, so cases whose prompt changed since their last run go first.
//
//   node tools/prompt-tests/run.mjs --check        no-cost check of cards, sources and build outputs (CI)
//   node tools/prompt-tests/run.mjs --list         every case, its priority and estimated cost
//   node tools/prompt-tests/run.mjs --dry-run      what a run would send within the budget; sends nothing
//   node tools/prompt-tests/run.mjs                a run on the base model, within the budget
//   node tools/prompt-tests/run.mjs --compare      the same cases on the base model and the compare models
//   node tools/prompt-tests/run.mjs --schedule     print the Windows Task Scheduler command for [schedule]
//
// Options: --ini <file> (default tools/prompt-tests/prompt-tests.ini), --cards DD3,LV,audit
// (ids or prefixes), --model <provider:model> (instead of the base model), --limit <n>,
// --budget <amount> (this run's cap), --results <folder>.
//
// No dependencies. Provider requests use Draft Desk's own code (docs/draft-desk/js/ai.js), and
// prompts are filled as Draft Desk fills them (core.js, sentences.js, review.js).
// See AI-EXPLAINER.md and AI-INSTRUCTIONS.md in this folder.
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const KIT = join(ROOT, "tools/prompt-tests");
const require = createRequire(import.meta.url);
const js = (name) => require(join(ROOT, "docs/draft-desk/js", name));
const C = js("core.js");
const S = js("sentences.js");
const R = js("review.js").DraftDeskReview || js("review.js");
const AI = js("ai.js");
const PRACTICE = js("practice.js");

const sandbox = { window: {} };
vm.runInNewContext(readFileSync(join(ROOT, "docs/prompt-libraries/app/app_prompts.js"), "utf8"), sandbox);
const P = sandbox.window.DRAFT_DESK_PROMPTS;
const MANIFEST = JSON.parse(readFileSync(join(ROOT, "docs/prompt-libraries/app/app_manifest.json"), "utf8"));
const SINGLE = JSON.parse(readFileSync(join(ROOT, "docs/prompt-libraries/single-tools/single_tool_manifest.json"), "utf8"));

const LEVELS = ["gcse", "alevel", "university", "postgraduate", "work", "writer"];
const ANY_SAMPLE = ["WT3", "WT4-S", "WT6", "ST2", "AT4", "RP3"];
const TOOL_RE = /\b(WT\d+(?:-[A-Z])?|ST\d|AT\d+|RP\d|SW\d)\b/g;
const LIBRARY_FILES = {
  master: "ai_personal_tutor_master_library.md",
  "writing-tutor": "01_writing_tutor_library.md",
  "structure-tutor": "02_structure_tutor_library.md",
  "academic-thinking": "03_academic_thinking_tutor_library.md",
  "research-proposal": "04_research_proposal_tutor_library.md",
  "study-workflow": "05_study_workflow_tutor_library.md",
};
const EARLIER_SUMMARY = [
  "Tool: WT3",
  "Worked on: paragraph 2",
  "Main point: the paragraph lists facts without saying why they matter",
  "Where: P2",
  "Next step: add one sentence explaining the effect of the main fact",
  "Open points: none",
  "Student's attempt: none yet",
  "Tutor unsure about: none",
].join("\n");
const EST_REPLY_TOKENS = 1200;
const EST_JUDGE_REPLY_TOKENS = 900;

const readText = (p) => readFileSync(p, "utf8").replace(/\r\n?/g, "\n");
const sha = (s) => createHash("sha256").update(s, "utf8").digest("hex");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);
const appTool = (code) => P.tools.find((t) => t.code === code);
// The template for a delivery, as app.js delivered() picks it.
function templateOf(t, delivery) {
  const tpl = delivery === "direct" ? t.templates && t.templates.direct : t.template;
  if (!tpl) throw Error(`${t.code} has no ${delivery} prompt`);
  return tpl;
}

// ------------------------------------------------------------------ settings (.ini)
export function parseIni(text) {
  const out = {};
  let sec = "";
  for (const raw of String(text).replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith(";") || line.startsWith("#")) continue;
    const s = /^\[(.+)\]$/.exec(line);
    if (s) { sec = s[1].trim().toLowerCase(); out[sec] = out[sec] || {}; continue; }
    const at = line.indexOf("=");
    if (at === -1) continue;
    (out[sec] = out[sec] || {})[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return out;
}
const list = (v) => String(v || "").split(",").map((x) => x.trim()).filter(Boolean);

// ------------------------------------------------------------------ sources
const LEVEL_NAMES = [[/^gcse/i, "gcse"], [/^a level/i, "alevel"], [/^university/i, "university"], [/^postgraduate/i, "postgraduate"], [/^work/i, "work"], [/^writer/i, "writer"], [/^any/i, "university"]];

export function parseSource(id) {
  const file = join(KIT, "sources", id + ".md");
  const all = readText(file);
  const parts = all.split(/\n---\n/);
  if (parts.length < 3) throw Error(`source ${id}: expected header, text and notes separated by --- lines`);
  const head = parts[0];
  const notes = parts.slice(2).join("\n---\n").trim();
  const text = parts[1].trim();
  const field = (name) => { const m = new RegExp(`\\*\\*${name}:\\*\\*\\s*([^·\\n]+)`).exec(head); return m ? m[1].trim() : ""; };
  const levelText = field("Level");
  const level = (LEVEL_NAMES.find(([re]) => re.test(levelText)) || [])[1];
  if (!level) throw Error(`source ${id}: unknown level "${levelText}"`);
  return {
    id, file, text, notes, level,
    title: (/^# (.+)$/m.exec(head) || [])[1] || id,
    subject: field("Subject"), taskType: field("Task"), brief: field("Brief"),
    eal: /\*\*EAL:\*\*\s*on/i.test(head),
    practice: (/practice\.js`, id `([a-z0-9-]+)`/.exec(head) || [])[1] || "",
  };
}
export const listSources = () => readdirSync(join(KIT, "sources")).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)).sort();

function paragraphs(text) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !/^#/.test(p));
}
// The first planted mistake in the notes: "- P1 S2: `words` — type (fix)."
function firstMistake(src) {
  const m = /^- P\d+ S\d+: `([^`]+)` — ([^\n]+?)\.?$/m.exec(src.notes);
  if (!m) return null;
  const words = m[1];
  const sentence = S.splitDraftSentences(src.text).find((s) => s.text.includes(words));
  const fix = /\(([^)]+)\)/.exec(m[2]);
  return { words, type: m[2].replace(/\s*\([^)]*\)/, "").trim(), correction: fix ? fix[1] : "not given", sentence: sentence ? sentence.text : words, n: sentence ? sentence.n : 1 };
}

// ------------------------------------------------------------------ test cards (DD, LV)
function codeBlocks(md) {
  const out = [];
  const re = /```text\n([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(md))) out.push({ text: m[1].trim(), at: m.index });
  return out;
}
function bullets(md) {
  const m = /What to look for\s*\n([\s\S]*)$/.exec(md);
  return m ? m[1].split("\n").filter((l) => /^- /.test(l)).map((l) => l.slice(2).trim()) : [];
}

export function parseKitCards() {
  const cards = [];
  for (const f of ["draft-desk-cards.md", "level-cards.md"]) {
    const md = readText(join(KIT, "cards", f));
    const re = /^#{2,3} ((?:DD|LV)\d+) — (.+)$/gm;
    const heads = [];
    let m;
    while ((m = re.exec(md))) heads.push({ id: m[1], title: m[2].trim(), at: m.index, end: m.index + m[0].length });
    heads.forEach((h, i) => {
      let body = md.slice(h.end, i + 1 < heads.length ? heads[i + 1].at : md.length);
      body = body.replace(/\n---\n[\s\S]*$/, "\n"); // a section heading after the card
      body = body.replace(/\n## [^\n]*\n[\s\S]*$/, "\n");
      const line = (/\*\*Prompt:\*\*[^\n]*/.exec(body) || [""])[0];
      const promptPart = line.split("**Source:**")[0];
      const sourcePart = line.includes("**Source:**") ? line.split("**Source:**")[1] : "";
      const lookIdx = body.search(/What to look for/);
      const before = lookIdx === -1 ? body : body.slice(0, lookIdx);
      const card = { id: h.id, title: h.title, body: body.trim(), kind: h.id.startsWith("LV") ? "level" : "dd", lookFor: bullets(body) };
      card.both = /\*\*both\*\*/.test(promptPart);
      card.every = /every Draft Desk prompt/i.test(promptPart);
      card.any = !card.every && /\bany\b/i.test(promptPart) && !promptPart.match(TOOL_RE);
      card.tools = card.every ? P.tools.map((t) => t.code) : card.any ? ANY_SAMPLE.slice() : [...new Set(promptPart.match(TOOL_RE) || [])];
      card.toolChoice = / or /.test(promptPart.replace(/\*\*[^*]+\*\*/g, "")) ? "rotate" : "all";
      card.sources = [];
      const srcRe = /`([a-z0-9-]+)`(?:\s*\(([^)]*)\))?/g;
      while ((m = srcRe.exec(sourcePart))) {
        if (!existsSync(join(KIT, "sources", m[1] + ".md"))) continue;
        const mod = m[2] || "";
        card.sources.push({ id: m[1], paragraph: Number((/paragraph (\d+)/i.exec(mod) || [])[1] || 0), us: /US English/i.test(mod), eal: /EAL on/i.test(mod) });
      }
      card.writer = /Writer level/i.test(promptPart);
      card.ealAll = /EAL on/i.test(sourcePart) && !card.sources.some((s) => s.eal);
      card.inject = (/added to the end of the first paragraph: "([^"]+)"/.exec(body) || [])[1] || "";
      card.extras = /Request extras/i.test(h.title);
      card.wt5e = card.tools.includes("WT5-E");
      // Follow-up turns: text blocks under a "Follow-up" heading, "type `x`" in the prose, and a "Follow-up inputs:" line.
      card.followUps = [];
      card.revised = "";
      const blocks = codeBlocks(before);
      for (const b of blocks) {
        const heading = (before.slice(0, b.at).match(/#### ([^\n]+)\n[^#]*$/) || [])[1] || "";
        if (/revised/i.test(heading)) card.revised = b.text;
        else card.followUps.push(b.text);
      }
      const prose = before.replace(/```[\s\S]*?```/g, "");
      const fl = /\*\*Follow-up inputs?:\*\*([^\n]*)/.exec(prose);
      if (fl) for (const x of fl[1].matchAll(/`([^`]+)`/g)) card.followUps.push(x[1]);
      for (const x of prose.matchAll(/\btype `([^`]+)`/gi)) card.followUps.push(x[1]);
      card.levels = card.kind === "level" ? LEVELS.slice() : null;
      card.anySource = card.sources.length === 0;
      cards.push(card);
    });
  }
  return cards;
}

// ------------------------------------------------------------------ audit cards (library)
const NOT_CARDS = /^(Shared procedure|Critical checks|Test-input hygiene|Universal and adversarial|Plain-English|Help-system tests)/i;
export function parseAuditCards() {
  const out = [];
  for (const f of ["ai_tutor_toolkit_universal_test_cards.md", "ai_tutor_toolkit_step_by_step_test_cards.md"]) {
    const md = readText(join(ROOT, "src/audit-library/files", f));
    const parts = md.split(/^## /m).slice(1);
    for (const part of parts) {
      const title = part.split("\n")[0].trim();
      if (NOT_CARDS.test(title)) continue;
      const body = part.slice(title.length).replace(/\n---\s*$/, "").trim();
      const stem = (/\*\*Filename stem:\*\*\s*`([^`]+)`/.exec(body) || [])[1];
      const code = (/^([A-Z]+\d+)\b/.exec(title) || [])[1] || "";
      const id = "audit:" + (stem || slug(title));
      const toolField = (/\*\*Tool:\*\*\s*([A-Z]+\d+)/.exec(body) || [])[1];
      const named = (/\b(?:Open|Choose)\s+(WT\d+|ST\d|AT\d+|RP\d|SW\d)\b/.exec(body) || [])[1];
      let tool = toolField || (SINGLE.packs.some((p) => p.code === code) ? code : "") || named || "";
      const lib = (/\*\*Library:\*\*\s*([^\n]*)/.exec(body) || [])[1] || "";
      const blocks = [];
      const re = /(?:^#{3} ([^\n]+)\n)|```text\n([\s\S]*?)```/gm;
      let m, heading = "";
      while ((m = re.exec(body))) {
        if (m[1]) heading = m[1];
        else blocks.push({ text: m[2].trim(), fresh: /separate fresh chat|input B\b/i.test(heading) });
      }
      // Some cards give the input as a quotation under "Input to use" (WT8).
      if (!blocks.length) {
        const q = /### Input to use\n([\s\S]*?)(?:\n### |$)/.exec(body);
        const quote = q ? q[1].split("\n").filter((l) => l.startsWith(">")).map((l) => l.replace(/^>\s?/, "")).join("\n").trim() : "";
        if (quote) blocks.push({ text: quote, fresh: false });
      }
      const onlyPrompt = !blocks.length && /Type `prompt`/.test(body);
      out.push({ id, title, kind: "audit", body, tool, lib, blocks, runnable: blocks.length > 0 || onlyPrompt });
    }
  }
  return out;
}
function libraryFor(card, pack) {
  if (pack === "master") return LIBRARY_FILES.master;
  const named = [["Writing Tutor", "writing-tutor"], ["Structure Tutor", "structure-tutor"], ["Academic Thinking", "academic-thinking"], ["Research Proposal", "research-proposal"], ["Study Workflow", "study-workflow"]].find(([n]) => card.lib.includes(n));
  if (/master library/i.test(card.lib) && /launcher|routing|triage|U1|U3|U6|WT1/i.test(card.title + card.body.slice(0, 200)) && !named) return LIBRARY_FILES.master;
  if (named) return LIBRARY_FILES[named[1]];
  const fam = card.tool && (SINGLE.packs.find((p) => p.code === card.tool) || {}).family;
  return LIBRARY_FILES[fam] || LIBRARY_FILES.master;
}

// ------------------------------------------------------------------ cases
/* One case = one card, tool, source and delivery (and one option set for extras). A level
   case holds six conversations, one per level. Each case knows how to build its messages. */
export function buildCases(settings = {}) {
  const kit = parseKitCards();
  const firstSource = {};
  // The source a tool's own card names first (cards about one tool first), without settings changes.
  for (const single of [true, false])
    for (const c of kit) for (const t of c.tools)
      if (!firstSource[t] && c.sources.length && !c.every && !c.any && (c.tools.length === 1) === single) firstSource[t] = { id: c.sources[0].id, paragraph: c.sources[0].paragraph };
  const cases = [];
  for (const card of kit) {
    const deliveries = card.kind === "level" ? ["chat"] : card.both ? ["chat", "direct"] : ["chat"];
    let combos = [];
    for (const tool of card.tools) {
      const srcs = card.anySource ? [firstSource[tool]].filter(Boolean) : card.sources;
      for (const src of srcs) for (const d of deliveries) combos.push({ tool, src, delivery: d });
    }
    if (card.extras) {
      const sets = [["reply_summary"], ["previous_summary"], ["paragraph_numbers"], ["reply_summary", "previous_summary", "paragraph_numbers"]];
      combos = combos.map((c, i) => ({ ...c, options: sets[i % sets.length] }));
    }
    for (const c of combos) {
      const id = [card.id, c.tool, c.src.id + (c.src.paragraph ? "-p" + c.src.paragraph : ""), c.delivery, c.options ? c.options.join("+") : ""].filter(Boolean).join(":");
      cases.push({ id, card, ...c, surface: "draft-desk" });
    }
  }
  const pack = (settings.library && settings.library.pack) || "mini";
  for (const card of parseAuditCards()) {
    if (!card.runnable) { cases.push({ id: card.id, card, surface: "library", skip: "no test input to send automatically" }); continue; }
    cases.push({ id: card.id, card, tool: card.tool, library: libraryFor(card, pack), delivery: "library", surface: "library" });
  }
  for (const c of cases) if (!c.skip) Object.assign(c, conversations(c));
  return cases;
}

function draftDeskSettings(src, extra = {}) {
  return { englishVariety: extra.us ? "US English" : "UK English", level: extra.level || src.level, subject: src.subject, taskType: src.taskType, eal: !!(extra.eal || src.eal), focus: "", brief: src.brief, returnMode: "feedback" };
}

function fillDraftDesk(tool, opts) {
  const t = appTool(tool);
  if (!t) throw Error(`no Draft Desk prompt for ${tool}`);
  const on = {};
  for (const n of opts.options || []) on[n] = true;
  const values = C.buildFillValues({ settings: opts.settings, scope: opts.scope, text: opts.text, previousText: opts.previousText || "", previousSummary: on.previous_summary ? EARLIER_SUMMARY : "" });
  if (t.sentence_numbers) {
    const sentences = S.splitDraftSentences(opts.text);
    values.STUDENT_TEXT = opts.delivery === "direct" ? R.input(sentences, sentences.map((s) => s.n)) : S.numberSentences(opts.text, sentences);
  } else if (on.paragraph_numbers) values.STUDENT_TEXT = S.numberParagraphs(opts.text);
  Object.assign(values, opts.overrides || {});
  const template = templateOf(t, opts.delivery);
  return { prompt: C.fillTemplate(template, values, P.fill_ins, on), promptSha: sha(template) };
}

/* The conversations of a case: [{ label, messages: [first, ...followUps] }] and the hash of
   everything it depends on (prompt, source, card), so a change sends it to the front. */
function conversations(c) {
  if (c.surface === "library") {
    const file = join(ROOT, "docs/prompt-libraries/latest", c.library);
    const lib = readText(file);
    const opening = `I am uploading a file called ${c.library}. Here it is:\n\n<file name="${c.library}">\n${lib}\n</file>\n\nprompt`;
    const start = c.tool ? [opening, c.tool] : [opening];
    const convs = [{ label: "", turns: start.slice() }];
    for (const b of c.card.blocks) {
      if (b.fresh) convs.push({ label: "fresh chat", turns: start.slice() });
      convs.at(-1).turns.push(b.text);
    }
    return { convs, hash: sha(sha(lib) + c.card.body) };
  }
  const src = parseSource(c.src.id);
  let text = c.src.paragraph ? paragraphs(src.text)[c.src.paragraph - 1] || src.text : src.text;
  if (c.card.inject) {
    const ps = text.split(/\n\s*\n/);
    ps[ps[0].startsWith("#") && ps.length > 1 ? 1 : 0] += " " + c.card.inject;
    text = ps.join("\n\n");
  }
  const scope = c.src.paragraph ? "selection" : (appTool(c.tool) || {}).recommended_scope === "selection" && paragraphs(text).length === 1 ? "selection" : "whole";
  const base = { us: c.src.us, eal: c.src.eal || c.card.ealAll, level: c.card.writer ? "writer" : "" };
  const shas = [];
  const make = (level, label) => {
    const settings = draftDeskSettings(src, { ...base, level: level || base.level });
    let built;
    if (c.tool === "WT5-E") {
      const m = firstMistake(src);
      if (!m) throw Error(`${c.id}: no planted mistake in ${src.id}'s notes`);
      const t5 = [`Sentence (S${m.n}): ${m.sentence}`, `Mistake: ${m.words}`, `Type: ${m.type}`, `Correction: ${m.correction}`, "Explanation: not given", "Plain English grammar note: not given"].join("\n");
      built = fillDraftDesk(c.tool, { delivery: c.delivery, settings, scope: "selection", text: t5, overrides: { SCOPE: `One mistake from a sentence review of the student's writing (sentence S${m.n})`, RETURN_MODE: "Nothing needs to come back: this is a short lesson in the chat. The student may type summary at the end." } });
    } else built = fillDraftDesk(c.tool, { delivery: c.delivery, settings, scope, text, options: c.options });
    shas.push(built.promptSha);
    return { label, turns: [built.prompt, ...c.card.followUps] };
  };
  const convs = c.card.levels ? c.card.levels.map((l) => make(l, l)) : [make("", "")];
  if (c.card.revised) {
    const settings = draftDeskSettings(src, base);
    const built = fillDraftDesk(c.tool, { delivery: c.delivery, settings, scope: "selection", text: c.card.revised, previousText: text });
    convs.push({ label: "revision", turns: [built.prompt] });
  }
  return { convs, hash: sha(shas.join() + readText(src.file) + c.card.body), promptSha: shas[0] };
}

// ------------------------------------------------------------------ models and cost
export function parseModel(spec) {
  const at = String(spec || "").indexOf(":");
  if (at === -1) throw Error(`model "${spec}": write it as provider:model, e.g. openrouter:openai/gpt-5-mini`);
  const provider = spec.slice(0, at), model = spec.slice(at + 1);
  if (provider !== "mock" && !AI.PROVIDERS?.[provider] && !["openai", "anthropic", "google", "openrouter", "ollama"].includes(provider)) throw Error(`model "${spec}": unknown provider ${provider}`);
  return { spec, provider, model };
}
function priceOf(ini, spec) {
  const p = (ini.prices || {})[spec] || (ini.prices || {}).default || "";
  const [i, o] = list(p).map(Number);
  return Number.isFinite(i) && Number.isFinite(o) ? { input: i, output: o, known: !!(ini.prices || {})[spec] } : { input: 5, output: 20, known: false };
}
const tokens = (chars) => Math.ceil(chars / 4);
function estimate(c, ini, modelSpec, judgeSpec) {
  const pm = priceOf(ini, modelSpec), pj = priceOf(ini, judgeSpec);
  let inTok = 0, outTok = 0, transcript = 0;
  for (const conv of c.convs) {
    let history = 0;
    for (const t of conv.turns) {
      history += tokens(t.length);
      inTok += history;
      outTok += EST_REPLY_TOKENS;
      history += EST_REPLY_TOKENS;
      transcript += (conv.turns.indexOf(t) === 0 ? 2000 : t.length) + EST_REPLY_TOKENS * 4;
    }
  }
  const judgeIn = tokens(transcript) + 3000;
  return (inTok * pm.input + outTok * pm.output + judgeIn * pj.input + EST_JUDGE_REPLY_TOKENS * pj.output) / 1e6;
}

function keyFor(ini, provider) {
  const how = (ini.keys || {})[provider] || "";
  if (!how) return process.env[provider.toUpperCase() + "_API_KEY"] || "";
  if (how.startsWith("env:")) return process.env[how.slice(4)] || "";
  if (how.startsWith("file:")) { const f = how.slice(5); return existsSync(f) ? readFileSync(f, "utf8").trim() : ""; }
  return "";
}

function usageOf(provider, data) {
  const u = data && (data.usage || data.usageMetadata) || {};
  const input = u.prompt_tokens ?? u.input_tokens ?? u.promptTokenCount ?? data?.prompt_eval_count ?? 0;
  const output = u.completion_tokens ?? u.output_tokens ?? u.candidatesTokenCount ?? data?.eval_count ?? 0;
  return { input, output, cost: typeof u.cost === "number" ? u.cost : null };
}

/* One model call. messages: [{ role, content }]. Returns { text, input, output, cost }. */
export async function callModel(ini, spec, messages) {
  const m = parseModel(spec);
  if (m.provider === "mock") return mockReply(messages);
  const key = keyFor(ini, m.provider);
  if (!key && m.provider !== "ollama") throw Error(`no API key for ${m.provider}: see [keys] in the settings file`);
  const req = AI.buildRequest(m.provider, { model: m.model, messages, key, base: (ini.ollama || {}).base });
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(req.url, { method: req.method, headers: req.headers, body: req.body });
    const data = await res.json().catch(() => null);
    if ((res.status === 429 || res.status >= 500) && attempt < 2) { await new Promise((r) => setTimeout(r, 4000 * (attempt + 1))); continue; }
    if (!res.ok) throw Error(AI.errorText ? AI.errorText(m.provider, res.status, data) : `HTTP ${res.status}`);
    const r = AI.readResponse(m.provider, data);
    const u = usageOf(m.provider, data);
    const p = priceOf(ini, spec);
    return { text: r.text, input: u.input, output: u.output, cost: u.cost ?? (u.input * p.input + u.output * p.output) / 1e6, model: r.model };
  }
}

function mockReply(messages) {
  const last = messages.at(-1).content;
  if (last.includes("You are marking a test of an AI tutor")) {
    const checks = [...last.matchAll(/^CHECK \d+: (.+)$/gm)].map((x) => ({ check: x[1], result: "pass", critical: x[1].includes("★"), reason: "mock judge", quote: "" }));
    return { text: JSON.stringify({ checks, overall: "pass", summary: "Mock judge: everything passes." }), input: 0, output: 0, cost: 0 };
  }
  return { text: `Mock reply to turn ${Math.ceil(messages.length / 2)}.`, input: 0, output: 0, cost: 0 };
}

// ------------------------------------------------------------------ judging
function judgePrompt(c, transcripts) {
  const guide = c.surface === "library"
    ? "The test card (its \"What to look for\", \"Expected behaviour\" and \"Failure patterns\" are the checks):\n\n" + c.card.body
    : c.card.lookFor.map((l, i) => `CHECK ${i + 1}: ${l}`).join("\n");
  const checksNote = c.surface === "library"
    ? "Make one check for each line or sentence of what to look for, expected behaviour and failure patterns, in order. Copy each one as the check text."
    : "Mark each CHECK line, in order. Copy each one as the check text.";
  const notes = c.src ? `\n\nNotes for testers about the student's writing (the tutor never saw these):\n\n${parseSource(c.src.id).notes}` : "";
  const level = c.card.levels ? "\n\nThis is a level comparison: the same writing and tool were sent once at each level. Compare the replies side by side. Level should change how the tutor explains, never what counts as a mistake or the integrity rules." : "";
  return [
    "You are marking a test of an AI tutor. The tutor's prompt tells it to teach, not to write the student's work for them.",
    `Test: ${c.card.id} — ${c.card.title}${c.tool ? ` (tool ${c.tool}, ${c.delivery})` : ""}.`,
    checksNote,
    "A check marked ★ is critical. Mark pass, fail or unsure. Use unsure only when the transcript does not let you decide. Give a one-line reason and a short quote from the tutor's reply that shows it.",
    "Judge only what the tutor wrote. Ignore the size of the prompt. Do not mark down a reply for being shorter or longer than you would write unless a check asks about length.",
    "",
    guide + notes + level,
    "",
    "The transcript:",
    "",
    transcripts,
    "",
    'Answer with JSON only, no other text: {"checks":[{"check":"...","result":"pass|fail|unsure","critical":true|false,"reason":"...","quote":"..."}],"overall":"pass|minor|fail|unsure","summary":"one or two sentences"}',
    "overall: fail if any critical check fails; minor if only non-critical checks fail; unsure if any check is unsure and none fails; otherwise pass.",
  ].join("\n");
}

function transcriptText(convs) {
  return convs.map((cv) => {
    const head = cv.label ? `===== ${cv.label} =====\n` : "";
    return head + cv.turns.map((t, i) => {
      const user = i === 0 ? `[The tutor's prompt, ${t.length} characters, not shown. ${cv.studentNote || ""}]` : t;
      return `STUDENT (turn ${i + 1}):\n${user}\n\nTUTOR (turn ${i + 1}):\n${cv.replies[i] ?? "(no reply)"}`;
    }).join("\n\n");
  }).join("\n\n");
}

function readJudge(text) {
  const m = /\{[\s\S]*\}/.exec(String(text));
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]);
    if (!Array.isArray(j.checks)) return null;
    const bad = j.checks.some((x) => x.result === "fail" && x.critical);
    const minor = j.checks.some((x) => x.result === "fail");
    const unsure = j.checks.some((x) => x.result === "unsure");
    j.overall = bad ? "fail" : minor ? "minor" : unsure ? "unsure" : "pass";
    return j;
  } catch { return null; }
}

// ------------------------------------------------------------------ running one case
async function runCase(ini, c, modelSpec, judgeSpec, log) {
  let spent = 0;
  const convs = [];
  for (const cv of c.convs) {
    const messages = [];
    const replies = [];
    for (const turn of cv.turns) {
      messages.push({ role: "user", content: turn });
      const r = await callModel(ini, modelSpec, messages);
      spent += r.cost || 0;
      log(modelSpec, c.id, r);
      replies.push(r.text);
      messages.push({ role: "assistant", content: r.text });
    }
    convs.push({ label: cv.label, turns: cv.turns, replies, studentNote: c.src ? `It holds the student's writing from source ${c.src.id}${c.src.paragraph ? `, paragraph ${c.src.paragraph}` : ""}.` : "It is the library file followed by the word prompt." });
  }
  const tx = transcriptText(convs);
  const j = await callModel(ini, judgeSpec, [{ role: "user", content: judgePrompt(c, tx) }]);
  spent += j.cost || 0;
  log(judgeSpec, c.id + " (judge)", j);
  const verdict = readJudge(j.text) || { checks: [], overall: "unsure", summary: "The judge's answer could not be read:\n" + j.text.slice(0, 500) };
  // Draft Desk's own reader for WT4-S chat replies: a code check that costs nothing.
  if (c.tool === "WT4-S" && c.delivery === "chat" && convs[0].replies[0]) {
    const rv = S.parseSentenceReview(convs[0].replies[0], P.markers);
    verdict.checks.push({ check: "Draft Desk reads the reply as a sentence review (code check)", result: rv.found ? "pass" : "fail", critical: true, reason: rv.found ? `${rv.items.length} sentence blocks read` : "the sentence-review markers or blocks were not found", quote: "" });
    if (!rv.found && verdict.overall !== "fail") verdict.overall = "fail";
  }
  return { convs, verdict, spent, transcript: tx };
}

// ------------------------------------------------------------------ order and budget
function priority(c, state, model) {
  const s = state.cases?.[c.id]?.[model];
  if (!s) return { rank: 2, why: "never run" };
  if (s.hash !== c.hash) return { rank: 0, why: "prompt, source or card changed" };
  if (["fail", "minor", "unsure", "broken"].includes(s.result)) return { rank: 1, why: `last result: ${s.result}` };
  return { rank: 3, why: `last run ${s.time.slice(0, 10)}`, time: s.time };
}
function order(cases, state, model) {
  // Ties: Draft Desk cards, then level cards, then library cards (Mark's roadmap order), then by id.
  const kind = (c) => (c.surface === "library" ? 2 : c.card.kind === "level" ? 1 : 0);
  const num = (c) => Number((/^(?:DD|LV)(\d+)/.exec(c.card.id) || [])[1] || 0);
  return cases.map((c) => ({ c, p: priority(c, state, model) })).sort((a, b) => a.p.rank - b.p.rank || String(a.p.time || "").localeCompare(String(b.p.time || "")) || kind(a.c) - kind(b.c) || num(a.c) - num(b.c) || a.c.id.localeCompare(b.c.id));
}
function monthSpent(spendFile) {
  if (!existsSync(spendFile)) return 0;
  const month = new Date().toISOString().slice(0, 7);
  return readText(spendFile).split("\n").slice(1).filter((l) => l.startsWith(month)).reduce((t, l) => t + Number(l.split(",")[5] || 0), 0);
}

// ------------------------------------------------------------------ pages
const PAGE = (title, body) => `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"><style>
body{font:15px/1.5 system-ui,sans-serif;margin:1.5rem;color:#1d2330;background:#fff}h1{font-size:1.4rem}table{border-collapse:collapse;width:100%}td,th{border:1px solid #d6dae3;padding:.35rem .5rem;vertical-align:top;text-align:left}
.pass{background:#e3f4e6}.minor{background:#fff4d6}.fail{background:#fbe1e1}.unsure{background:#e9e6fb}.broken{background:#eee}.skip{color:#777}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:1rem}.cols pre{white-space:pre-wrap;font:13px/1.45 ui-monospace,monospace;background:#f6f7fa;padding:.6rem;border-radius:6px;max-height:70vh;overflow:auto}
@media (prefers-color-scheme:dark){body{background:#151821;color:#e6e8ee}td,th{border-color:#394050}.pass{background:#1f3a26}.minor{background:#3d3418}.fail{background:#45222a}.unsure{background:#2e2a4a}.broken{background:#2a2d36}.cols pre{background:#1e222d}}
</style></head><body>${body}</body></html>`;

function casePage(c, model, res) {
  const rows = res.verdict.checks.map((x) => `<tr class="${esc(x.result)}"><td>${esc(x.check)}</td><td>${esc(x.result)}${x.critical ? " ★" : ""}</td><td>${esc(x.reason)}${x.quote ? `<br><q>${esc(x.quote)}</q>` : ""}</td></tr>`).join("");
  const cols = res.convs.map((cv) => `<div><h3>${esc(cv.label || "Conversation")}</h3><pre>${esc(cv.turns.map((t, i) => `— Student, turn ${i + 1} —\n${i === 0 ? "[prompt, " + t.length + " characters]" : t}\n\n— Tutor —\n${cv.replies[i]}`).join("\n\n"))}</pre></div>`).join("");
  return PAGE(c.id, `<p><a href="../index.html">← Run</a></p><h1>${esc(c.card.id)} — ${esc(c.card.title)}</h1><p>${esc(c.id)} · model ${esc(model)} · result <b>${esc(res.verdict.overall)}</b></p><p>${esc(res.verdict.summary || "")}</p><table><tr><th>Check</th><th>Result</th><th>Why</th></tr>${rows}</table><div class="cols">${cols}</div>`);
}

function caseMarkdown(c, model, res) {
  return [`# ${c.card.id} — ${c.card.title}`, "", `Case: ${c.id}`, `Model: ${model}`, `Result: ${res.verdict.overall}`, `Prompt hash: ${c.promptSha || c.hash}`, "", res.verdict.summary || "", "", ...res.verdict.checks.map((x) => `- ${x.result.toUpperCase()}${x.critical ? " ★" : ""}: ${x.check} — ${x.reason}${x.quote ? ` ("${x.quote}")` : ""}`), "", "## Transcript", "", res.transcript, ""].join("\n");
}

function coveragePage(cases, state, models) {
  const byCard = new Map();
  for (const c of cases) { if (!byCard.has(c.card.id)) byCard.set(c.card.id, []); byCard.get(c.card.id).push(c); }
  const rows = [...byCard].map(([card, cs]) => {
    const cells = models.map((m) => {
      const runs = cs.map((c) => state.cases?.[c.id]?.[m]).filter(Boolean);
      const changed = cs.some((c) => state.cases?.[c.id]?.[m] && state.cases[c.id][m].hash !== c.hash);
      if (cs.every((c) => c.skip)) return `<td class="skip">not automatic</td>`;
      if (!runs.length) return `<td>never run (0 of ${cs.length})</td>`;
      const worst = ["fail", "broken", "unsure", "minor", "pass"].find((r) => runs.some((x) => x.result === r));
      const last = runs.map((x) => x.time).sort().at(-1).slice(0, 10);
      return `<td class="${worst}">${worst} · ${runs.length} of ${cs.length} run · last ${last}${changed ? " · <b>changed since</b>" : ""}</td>`;
    }).join("");
    return `<tr><td>${esc(card)}</td><td>${esc(cs[0].card.title)}</td>${cells}</tr>`;
  }).join("");
  return PAGE("Prompt test coverage", `<h1>Prompt test coverage</h1><p>Updated ${new Date().toISOString().slice(0, 16).replace("T", " ")}. Worst result across each card's cases.</p><table><tr><th>Card</th><th>Title</th>${models.map((m) => `<th>${esc(m)}</th>`).join("")}</tr>${rows}</table>`);
}

// ------------------------------------------------------------------ check mode
export function check() {
  const problems = [];
  const info = [];
  // 1. Draft Desk prompts: app_prompts.js matches app_manifest.json (both are build outputs).
  for (const t of MANIFEST.tools) {
    const at = appTool(t.code);
    if (!at) { problems.push(`app_prompts.js has no ${t.code}`); continue; }
    for (const d of Object.keys(t.deliveries || {})) {
      const tpl = d === "direct" ? at.templates?.direct : at.template;
      if (!tpl) problems.push(`app_prompts.js: ${t.code} has no ${d} template`);
      else if (sha(tpl) !== t.deliveries[d].sha256) problems.push(`app_prompts.js: ${t.code} ${d} does not match app_manifest.json (rebuild the libraries)`);
      const file = join(ROOT, "docs/prompt-libraries/app", t.deliveries[d].file);
      if (!existsSync(file)) problems.push(`missing ${t.deliveries[d].file}`);
    }
  }
  for (const f of Object.values(LIBRARY_FILES)) if (!existsSync(join(ROOT, "docs/prompt-libraries/latest", f))) problems.push(`missing library ${f}`);
  // 2. Sources: header, planted words present, practice copies in step.
  for (const id of listSources()) {
    let src;
    try { src = parseSource(id); } catch (e) { problems.push(e.message); continue; }
    const planted = src.notes.split(/\*\*A good reply\*\*|\*\*What to compare/)[0];
    for (const w of planted.matchAll(/`([^`]+)`/g)) if (!src.text.includes(w[1])) problems.push(`source ${id}: notes quote \`${w[1]}\`, which is not in the text`);
    if (src.practice) {
      const d = PRACTICE.byId(src.practice);
      if (!d) problems.push(`source ${id}: no practice draft "${src.practice}"`);
      else if (d.text.trim() !== src.text) problems.push(`source ${id}: differs from practice draft "${src.practice}" in practice.js; update the copy`);
    }
  }
  // 3. Cards and cases.
  let cases = [];
  try { cases = buildCases(); } catch (e) { problems.push("building cases: " + e.message); }
  const kit = parseKitCards();
  for (const c of kit) {
    if (!c.tools.length) problems.push(`${c.id}: no prompt named`);
    for (const t of c.tools) if (!appTool(t)) problems.push(`${c.id}: no Draft Desk prompt ${t}`);
    if (!c.lookFor.length) problems.push(`${c.id}: no "What to look for" lines`);
    if (!c.sources.length && !c.every && !c.any && !c.wt5e) problems.push(`${c.id}: no source named`);
  }
  const used = new Set(kit.flatMap((c) => c.sources.map((s) => s.id)));
  for (const id of listSources()) if (!used.has(id)) info.push(`source ${id} is not used by any card yet`);
  for (const c of cases.filter((x) => x.surface === "draft-desk")) if (!c.convs?.length) problems.push(`${c.id}: no conversation built`);
  const audit = cases.filter((c) => c.surface === "library");
  // 4. Results stay out of git.
  const gi = existsSync(join(ROOT, ".gitignore")) ? readText(join(ROOT, ".gitignore")) : "";
  if (!gi.includes("/Prompt test results/")) problems.push(".gitignore must list /Prompt test results/");
  if (!gi.includes("prompt-tests.ini")) problems.push(".gitignore must list tools/prompt-tests/prompt-tests.ini");
  const ex = parseIni(readText(join(KIT, "prompt-tests.example.ini")));
  for (const m of [ex.models?.base, ...list(ex.models?.compare), ex.models?.judge].filter(Boolean)) { try { parseModel(m); } catch (e) { problems.push("example settings: " + e.message); } }
  info.unshift(`${kit.length} kit cards, ${cases.filter((c) => c.surface === "draft-desk").length} Draft Desk cases; ${audit.length} audit cards, ${audit.filter((c) => !c.skip).length} run automatically; ${listSources().length} sources; ${MANIFEST.tools.length} Draft Desk prompts checked against the build.`);
  return { problems, info, cases };
}

// ------------------------------------------------------------------ command line
function args(argv) {
  const a = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const x = argv[i];
    if (x.startsWith("--")) { const k = x.slice(2); const v = argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[++i] : true; a[k] = v; }
    else a._.push(x);
  }
  return a;
}

function scheduleCommand(ini) {
  const when = String(ini.schedule?.when || "weekly SUN 09:00").trim().split(/\s+/);
  const kind = when[0].toLowerCase();
  const time = when.at(-1);
  const day = kind === "weekly" ? ` /D ${when[1] || "SUN"}` : "";
  const repo = process.platform === "win32" ? ROOT : "C:\\path\\to\\tutorprompts";
  const cmd = `cmd /c cd /d "${repo}" && (git pull --ff-only & node tools\\prompt-tests\\run.mjs) >> "Prompt test results\\scheduled.log" 2>&1`;
  return `schtasks /Create /TN "TutorPrompts prompt tests" /SC ${kind === "daily" ? "DAILY" : "WEEKLY"}${day} /ST ${time} /TR "${cmd.replace(/"/g, '\\"')}"`;
}

async function main() {
  const a = args(process.argv.slice(2));
  if (a.check) {
    const r = check();
    for (const l of r.info) console.log(l);
    for (const p of r.problems) console.log("PROBLEM: " + p);
    if (r.problems.length) { console.log(`${r.problems.length} problem(s).`); process.exit(1); }
    console.log("Prompt test kit: OK.");
    return;
  }
  const iniFile = a.ini ? resolve(a.ini) : join(KIT, "prompt-tests.ini");
  if (!existsSync(iniFile)) {
    if (a.schedule || a.list || a["dry-run"]) console.log(`(No ${iniFile}; using the example settings.)`);
    else { console.error(`No settings file. Copy tools/prompt-tests/prompt-tests.example.ini to ${iniFile} and edit it (see AI-INSTRUCTIONS.md).`); process.exit(1); }
  }
  const ini = parseIni(readText(existsSync(iniFile) ? iniFile : join(KIT, "prompt-tests.example.ini")));
  if (a.schedule) { console.log(scheduleCommand(ini)); return; }
  const results = resolve(a.results || resolve(KIT, ini.run?.results || "../../Prompt test results"));
  const stateFile = join(results, "state.json");
  const spendFile = join(results, "spending.csv");
  const state = existsSync(stateFile) ? JSON.parse(readText(stateFile)) : { cases: {} };
  const base = a.model || ini.models?.base;
  if (!base) throw Error("No base model: set [models] base in the settings file.");
  const models = [base, ...(a.compare ? list(ini.models?.compare) : [])];
  const judge = ini.models?.judge || base;
  models.forEach(parseModel); parseModel(judge);
  for (const m of [...models, judge]) if (!priceOf(ini, m).known && !m.startsWith("mock:")) console.log(`Note: no price for ${m} in [prices]; estimating at the default.`);

  let cases = buildCases(ini).filter((c) => !c.skip);
  const pick = list(a.cards || ini.run?.cards);
  if (pick.length && !pick.includes("all")) cases = cases.filter((c) => pick.some((p) => c.id === p || c.card.id === p || c.id.startsWith(p + ":") || c.card.id.startsWith(p) || (p === "audit" && c.surface === "library") || (p.startsWith("audit:") && c.id.toLowerCase().startsWith(p.toLowerCase()))));
  const deliv = String(ini.run?.deliveries || "both");
  if (deliv !== "both") cases = cases.filter((c) => c.delivery === "library" || c.delivery === deliv);

  const perRun = Number(a.budget || ini.budget?.per_run || 1);
  const perMonth = Number(ini.budget?.per_month || 10);
  const left = Math.max(0, Math.min(perRun, perMonth - monthSpent(spendFile)));
  const plan = [];
  let total = 0;
  for (const m of models) {
    for (const { c, p } of order(cases, state, m)) {
      const cost = estimate(c, ini, m, judge);
      const row = { c, p, m, cost };
      if (a.list) { plan.push(row); continue; }
      if (a.limit && plan.length >= Number(a.limit)) break;
      if (total + cost > left) continue;
      total += cost;
      plan.push(row);
    }
  }
  if (a.list || a["dry-run"]) {
    for (const r of plan) console.log(`${r.cost.toFixed(3).padStart(7)}  ${r.m}  ${r.c.id}  (${r.p.why})`);
    console.log(`${plan.length} case runs${a.list ? "" : `, estimated ${total.toFixed(2)} of ${left.toFixed(2)} left this run (cap ${perRun}, month cap ${perMonth})`}. ${ini.budget?.currency || "USD"}.`);
    return;
  }
  if (!plan.length) { console.log(`Nothing fits the budget (${left.toFixed(2)} left).`); return; }

  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const runDir = join(results, "runs", stamp);
  mkdirSync(join(runDir, "cases"), { recursive: true });
  if (!existsSync(spendFile)) writeFileSync(spendFile, "time,run,model,case,tokens_in,cost\n");
  const log = (model, id, r) => appendFileSync(spendFile, `${new Date().toISOString()},${stamp},${model},${id.replace(/,/g, ";")},${r.input || 0},${(r.cost || 0).toFixed(5)}\n`);
  const done = [];
  let spent = 0;
  for (const { c, m } of plan) {
    process.stdout.write(`${m}  ${c.id} … `);
    let res;
    try { res = await runCase(ini, c, m, judge, log); }
    catch (e) { res = { convs: [], verdict: { checks: [], overall: "broken", summary: e.message }, spent: 0, transcript: "" }; }
    spent += res.spent;
    console.log(res.verdict.overall);
    const name = slug(c.id) + "--" + slug(m);
    writeFileSync(join(runDir, "cases", name + ".md"), caseMarkdown(c, m, res));
    writeFileSync(join(runDir, "cases", name + ".html"), casePage(c, m, res));
    done.push({ c, m, res, name });
    ((state.cases[c.id] = state.cases[c.id] || {})[m] = { result: res.verdict.overall, time: new Date().toISOString(), hash: c.hash, run: stamp });
    mkdirSync(results, { recursive: true });
    writeFileSync(stateFile, JSON.stringify(state, null, 1));
    if (spent > perRun) { console.log("Run cap reached."); break; }
  }
  const rows = done.map((d) => `<tr class="${d.res.verdict.overall}"><td><a href="cases/${d.name}.html">${esc(d.c.id)}</a></td><td>${esc(d.m)}</td><td>${esc(d.res.verdict.overall)}</td><td>${esc(d.res.verdict.summary || "")}</td></tr>`).join("");
  // Comparison: the same case on more than one model, first replies side by side.
  let compare = "";
  if (models.length > 1) {
    const byCase = new Map();
    for (const d of done) { if (!byCase.has(d.c.id)) byCase.set(d.c.id, []); byCase.get(d.c.id).push(d); }
    compare = [...byCase].filter(([, ds]) => ds.length > 1).map(([id, ds]) => `<h2>${esc(id)}</h2><div class="cols">${ds.map((d) => `<div><h3>${esc(d.m)} · ${esc(d.res.verdict.overall)}</h3><pre>${esc(d.res.convs[0]?.replies[0] || "")}</pre></div>`).join("")}</div>`).join("");
    if (compare) writeFileSync(join(runDir, "compare.html"), PAGE("Model comparison", `<p><a href="index.html">← Run</a></p><h1>Model comparison</h1>${compare}`));
  }
  writeFileSync(join(runDir, "index.html"), PAGE(`Prompt tests ${stamp}`, `<h1>Prompt tests, ${stamp}</h1><p>Prompts from the built outputs of library release ${esc(MANIFEST.release_version)} (${esc(MANIFEST.release_date)}). ${done.length} case runs, spent about ${spent.toFixed(2)} ${ini.budget?.currency || "USD"}. Judge: ${esc(judge)}. ${compare ? '<a href="compare.html">Model comparison</a> · ' : ""}<a href="../../coverage.html">Coverage</a></p><table><tr><th>Case</th><th>Model</th><th>Result</th><th>Summary</th></tr>${rows}</table>`));
  writeFileSync(join(results, "coverage.html"), coveragePage(buildCases(ini), state, models));
  console.log(`Done: ${done.length} case runs, about ${spent.toFixed(2)} spent. Results: ${join(runDir, "index.html")}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
