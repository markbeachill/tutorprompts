// Offline test of the prompt test kit: the no-cost check, then a whole run with the mock
// model (no network, no key) into a temporary folder. Run: node tools/prompt-tests/test.mjs
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { ROOT, check, parseIni, buildCases } from "./run.mjs";

const run = (...a) => execFileSync(process.execPath, [join(ROOT, "tools/prompt-tests/run.mjs"), ...a], { encoding: "utf8" });

const r = check();
assert.deepEqual(r.problems, [], r.problems.join("\n"));

// Every Draft Desk case fills its prompt with the source text and no fill-in left over.
for (const c of buildCases().filter((x) => x.surface === "draft-desk")) {
  for (const cv of c.convs) assert.ok(!/\[\[[A-Z_]+\]\]/.test(cv.turns[0]), `${c.id}: unfilled fill-in`);
}
// Level cards send one prompt per level, with that level's line.
const lv = buildCases().find((c) => c.id.startsWith("LV1:"));
assert.equal(lv.convs.length, 6);
assert.ok(lv.convs[0].turns[0].includes("GCSE"));

assert.equal(parseIni("[a]\n; note\nx = 1, 2\n").a.x, "1, 2");

const dir = mkdtempSync(join(tmpdir(), "prompt-tests-"));
try {
  const ini = join(dir, "t.ini");
  writeFileSync(ini, "[models]\nbase = mock:tutor\ncompare = mock:other\njudge = mock:judge\n[prices]\ndefault = 0, 0\n[budget]\nper_run = 1\nper_month = 1\n[run]\ncards = DD4, LV3, audit:wt4_find_my_mistakes\n");
  const out = run("--ini", ini, "--results", join(dir, "results"), "--compare");
  assert.match(out, /Done: \d+ case runs/);
  const runs = readdirSync(join(dir, "results", "runs"));
  assert.equal(runs.length, 1);
  const runDir = join(dir, "results", "runs", runs[0]);
  assert.ok(existsSync(join(runDir, "index.html")));
  assert.ok(existsSync(join(runDir, "compare.html")));
  assert.ok(existsSync(join(dir, "results", "coverage.html")));
  const state = JSON.parse(readFileSync(join(dir, "results", "state.json"), "utf8"));
  assert.ok(Object.keys(state.cases).some((k) => k.startsWith("DD4:")));
  // The mock tutor's WT4-S reply is not a sentence review, so Draft Desk's reader fails it.
  const dd4 = Object.entries(state.cases).find(([k]) => k.startsWith("DD4:") && k.endsWith(":chat"));
  assert.equal(dd4[1]["mock:tutor"].result, "fail");
  // The next run puts last run's failures before the cases that passed.
  const plan = run("--ini", ini, "--results", join(dir, "results"), "--list").split("\n");
  const firstPass = plan.findIndex((l) => /last run \d/.test(l));
  const lastFail = plan.map((l) => /last result: fail/.test(l)).lastIndexOf(true);
  assert.ok(firstPass > lastFail && lastFail >= 0, plan.join("\n"));
  console.log("Prompt test kit test: OK.");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
