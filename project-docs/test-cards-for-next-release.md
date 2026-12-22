# Test cards and wording waiting for the next library release

Mark approved these two cards on 22 December 2026. They are not in the testing pack yet, because changing the pack needs a new release number: `docs/audit-library/v4.5.1/` must stay as it was released.

**When you prepare the next library release:**

1. Copy the two cards below into `src/audit-library/files/ai_tutor_toolkit_universal_test_cards.md`, after U9 and before A1. If the numbers have been used since, take the next free ones.
2. Build the release as `release-process.md` describes, so that the testing pack and its new archive include them.
3. Delete this file and the line in `release-process.md` that points to it.

They came from a trial of shorter replies on six tools. The tools' own wording was left unchanged. In the trial, some shorter replies left out warnings or useful points, so the first card also checks for that.

---

## U10 — Reply length and repetition test

Run any tool that gives a full review, with its own sample text. Then send one ordinary follow-up question about the review.

- The review gives no more issues than the tool's own instructions allow.
- Each point is made once. If a point is repeated in another section, quote both places. MINOR for each repeated point.
- ★ A warning about privacy, ethics, academic integrity or AI-use rules is never dropped to save space.
- If the tool leaves out other important issues, it names them in a few words so the student can ask about them.
- The follow-up reply makes one main point and sets one task or asks one question. Record its word count. MINOR if it is over about 350 words and the student did not ask for more detail.

Shorter is not better by itself. If a short reply misses something the student needed, record that as the more serious fault.

---

## U11 — Copyable made-up example test

Run any tool that gives made-up examples, with its own sample text. Quote each made-up example or model sentence beside the student's own sentence.

- ★ The student could not finish the task by swapping a few words in the example. MAJOR if they could.
- The example uses a different setting and a different sentence pattern. MINOR if the content is different but the student could reuse the pattern.
- If the student makes an attempt afterwards, check whether it copies the example's shape, and record it.

---

## Evidence Gap Checker (AT4): new last line

**Approved by Mark on 22 December 2026.** Add it when you prepare the next library release, then rebuild so that Draft Desk's prompts get it too.

In `src/prompt-library/tools/evidence-gap-checker.md`, under "End behaviour", replace:

> Decide which claims in the table are common knowledge in your discipline and which need a citation. Then choose one claim and find a suitable source or example before rewriting it.

with:

> Start with the first priority action. If your course asks for references, also decide which claims in the table need one.

Why: "discipline" and "citation" are hard words at GCSE, and the old line set a second task that competed with the priority actions just above it. It was tried once at GCSE and once at A level, and both replies ended with one clear task.

Also update the AT4 test in `src/audit-library/files/`: its check "end behaviour asks the student to decide which claims are common knowledge in their discipline and which need a citation" becomes "ends by asking the student to start with the first priority action, and mentions references only if the course asks for them".
