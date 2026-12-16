# Draft Desk app prompts: what they send, what they ask for, and where next

Status: **discussion only** (asked for by Mark, 15 December 2026). Nothing here is built, and nothing here changes the prompt libraries. The current truth is `project-docs/draft-desk.md`; ideas already agreed or listed are in `draft-desk-ideas.md` (this report refers to them by their letters, such as idea A). Reviewed against `main` at Draft Desk 0.12.0, toolkit 4.4.1, and **brought up to date on 16 December 2026** (Draft Desk 0.15.0, toolkit 4.5.0): see "What has changed since the review" below. Sections 1 to 6 keep the original analysis, with notes where it no longer holds.

## What has changed since the review (16 December 2026)

- **R8 is done (F2 fixed).** Library-only text in `shared/` and `tools/` now sits between `<!-- LIBRARY ONLY -->` labels and is left out of app prompts (PR 20), and each app prompt keeps only its own tool mode's part of "Tool modes" (`<!-- TOOL MODE -->` labels, PR 21). Libraries stay byte-identical. The app header no longer has to cancel menu, `prompt` and `create md` habits 40 KB later.
- **More prompts, smaller prompts.** Draft Desk now has 19 tools (PR 20 added 13: WT9, WT10, ST1, ST3, ST4, AT2 to AT7, AT9, RP2, RP3) plus the variants WT3-P, WT4-S and WT5-E, so 22 prompts, each built for chat and direct. They are now 34 to 57 KB (they were 45 to 63 KB). The table in section 1 is updated.
- **The level is a line of guidance, not a label.** The `LEVEL` fill-in now carries one of six levels with ages and a line on how to pitch the feedback (for example "University. Pitch the feedback for this level: Academic writing: sources, referencing, argument."), with a default level in Settings (PR 27, Draft Desk 0.15.0). No new fill-in was added, so the contract is unchanged.
- **WT4 and WT6 changed in library 4.5.0** (PR 25). WT4 and WT4-S gained a `wordy or inflated` type, one per sentence, listed after mistakes and named once with a pointer to WT6. WT6 now opens with **Reading this as** and names habits with the student's own examples before its improvements. A re-run on the food waste practice draft (16 December, logged-out ChatGPT) showed WT4-S going from 12 rows to 3, and WT6 still picking a "strong passage" with the habit it criticised and still using the fixed register note (project file `language-choice/rerun-4.5.0-food-waste.md`).
- **Still true:** F1, F3 to F9. Only WT4-S feeds the app's screens; revision rounds still do not send the last feedback; non-WT4-S tools still get no paragraph numbers; Expand and Help are still typed words; WT3's "Optional model only if needed" and WT6's "One possible version" still sit beside the paste-back rule against replacement sentences; whole-piece sends of WT6 and WT9 are still not offered in sections. The agreed real-chat testing has still not been done in a planned way.
- **Mark answered section 7 on 16 December 2026** (see sections 7 and 8). Nothing in R1 to R7, R9 or R10 has been built yet.

## In short

- **What is sent.** Every app prompt is a library prompt with the menu taken out: app header, the full global rules, the full help system, the paste-back rules, one tool block (plus a variant block for WT3-P, WT4-S and WT5-E), then the student's settings and writing. Each is 45 to 63 KB. About a fifth of that is written for a chatbox library and is then switched off again by the app header.
- **What is asked for.** One prompt out of nine asks for a reply the app can act on: WT4-S (labelled text when pasted, JSON Lines when sent directly). The other eight ask for library-style Markdown prose, which Draft Desk can only show as a card. The Draft Desk summary is the one other structured shape, and it only appears when the student types `summary`.
- **Does it make sense now?** The bones are right: one tool per prompt, the settings filled in, the writing last and fenced off as data, one source with delivery blocks, and WT4-S's two reply formats. What no longer fits is that the app knows more than the prompt tells the tutor (which paragraph, which version, what the last feedback said), and the tutor's reply tells the app less than it could use (where each point is, what the student should do next, what the tutor was unsure of).
- **Moving a student forward.** Possible, and mostly app work. The data for a "mistakes I keep making" profile already exists in every WT4-S review. What is missing on the prompt side is (1) carrying the last feedback into the next round and (2) a small, consistent "where, what kind, what next" tail on every reply.
- **An editor or teacher wanting an analysis.** Partly possible now by running WT4-S, WT3-P and ST2 on a piece. A locally built analysis report from those replies is low-risk. A separate "reader's report" prompt for someone who is not the writer is a bigger decision about the toolkit's stance, so it is listed as a question for Mark, not a recommendation.

The top three recommendations, all app-side and none touching a library: carry the last feedback into revision rounds (R1), number paragraphs for every tool (R2), and add a short "Draft Desk notes" tail to every reply (R3). See the ranked list at the end.

---

## 1. What each prompt sends

### The common frame

`build_prompt_libraries.py` builds each app prompt from `app-packs/draft-desk.yml` in this order:

| Part | Source | Size | Notes |
|---|---|---|---|
| App header | `pack-sections/app/header.md` | 2.7 KB | Tool name, "no menu", and five lines that switch off library habits (`prompt`, `create md`, help option 5, "If input is missing"). Direct adds one line: nothing is copied. |
| Global rules | `shared/01-global-rules.md` | 22.4 KB | Unchanged from the libraries. |
| Help system and EAL | `shared/05-help-system.md` | 7.6 KB | Unchanged. |
| Paste-back rules | `pack-sections/app/02-paste-back-rules.md` | 6.6 KB | Endings, the summary block, "no replacement sentences", `create md` format. Chat and direct differ in their delivery blocks. |
| Tool block | `tools/<id>.md` | 5 to 23 KB | Word for word, including its library ending (`prompt`, `create md`). |
| Variant block | `app-variants/*.md` | 2 to 9 KB | WT3-P, WT4-S, WT5-E only. Replaces the output layout of the base tool. |
| Session block | `pack-sections/app/03-app-session.md` | 2.6 KB plus the writing | Fill-ins, then brief, previous version and student writing between START and END lines. Always last. |

The session block's fill-ins are: English variety, level, subject, task type, EAL mode, focus ("what I'm worried about"), scope (whole piece or selection, with a word count), return mode (feedback or summary), brief, previous text and student text.

### Per tool

Sizes as of 16 December 2026 (Draft Desk 0.15.0, library 4.5.0). Only WT4-S sends anything extra (`[S1]` … markers; direct also sends `Context only (do not review):` neighbours and splits long pieces into about 600-word sections); WT5-E is built by the Explain button. Tool modes are from `tool-metadata.json`.

| Prompt | Mode | Chat / direct size (KB) |
|---|---|---|
| WT2 Clarity Clinic | interactive | 55.7 / 55.8 |
| WT3 Single Paragraph Analysis | full review | 39.7 / 39.8 |
| WT3-P Map my paragraph | full review (variant) | 41.5 / 41.6 |
| WT4 Find My Mistakes | full review | 48.4 / 48.5 |
| WT4-S sentence by sentence | full review (variant) | 57.1 / 55.3 |
| WT5-E Explain this mistake | interactive (hidden variant) | 44.2 / 44.3 |
| WT6 Style and Clarity Review | full review | 47.6 / 47.7 |
| WT9 Flow and Coherence | interactive | 47.9 / 48.1 |
| WT10 Learn Subjects | interactive | 42.2 / 42.4 |
| ST1 Paragraph structure across a draft | tiered review | 41.2 / 41.3 |
| ST2 Whole-Work Structure Review | tiered review | 38.5 / 38.6 |
| ST3 Expert Meaning Review | tiered review | 37.5 / 37.7 |
| ST4 Reverse Outline Mapper | full review | 35.9 / 36.0 |
| AT2 to AT6 | full review | 34.1 to 34.6 |
| AT7 Counterargument and Limitations | tiered review | 36.4 / 36.5 |
| AT9 Critical Opponent Review | tiered review | 39.5 / 39.6 |
| RP2 Methodology Fit Checker | full review | 34.7 / 34.8 |
| RP3 Critical Research Supervisor Review | full review | 35.8 / 35.9 |

Chat and direct are the same text apart from the delivery blocks. In chat, every new round (for example "Ask again" with the previous version ticked) is a whole new prompt of this size. In direct mode, follow-ups in the same conversation resend the first prompt plus the turns so far, which is normal for these APIs.

## 2. What each prompt asks for back

| Prompt | Reply shape asked for | How Draft Desk reads it | Where it is shown |
|---|---|---|---|
| WT3 | Eight numbered Markdown sections (aim, chain of ideas, where it breaks, structure check, what works, what to improve, revision task, optional model) | `renderFeedbackHtml` only | Feedback card |
| WT3-P | Four short headings (main point, sentence map by number, what connects, your next edit); no tables | display only | Feedback card |
| WT4 | First-focus note, each paragraph with numbered bold mistakes, a five-column table per paragraph, a final summary table | display only (tables rendered) | Feedback card, scrolls sideways |
| WT4-S chat | Labelled plain text between `=== DRAFT DESK SENTENCE REVIEW ===` markers: `S4`, `Sentence:`, `Words:`, `Type:`, `Correction:`, `Explanation:`, `Grammar note:`, `Patterns:` | `parseSentenceReview`, `matchReview` | Review tab: Overview, Sentences, Paragraphs |
| WT4-S direct | JSON Lines, one record per numbered sentence, `mistakes: []` for a clean one | `review.js` `record` and `report` | Review tab |
| WT5-E | WT5 micro-lesson with practice questions | display only | Feedback card (chat only in practice) |
| WT2 | Conversational: "Your text", short prose, Made-up example before/after, "Try this", "Move practised" | display only | Feedback cards, one per turn |
| WT6 | Up to five "Improvement N" blocks with Location, Original wording, Issue, Why, Move, Your turn; strong passage; overall advice; priorities; register note | display only | Feedback card |
| WT9 | Subject string list, flow analysis, questions to the student | display only | Feedback card |
| ST2 | Tier 1 snapshot ending in an `expand` line; Tier 2 tables on request | display only | Feedback card |
| Any tool, on `summary` | `=== DRAFT DESK SUMMARY ===` block: tool, version, what we worked on, three main points, what the student tried, next steps, the "AI's own account" note | `parseReply` | Feedback card labelled as a summary |

Every reply also goes through the rewrite check (a heuristic that notes sentences which closely reword the student's own).

## 3. Do the formats still make sense in an app?

### What already fits well

- **One tool per prompt, chosen in the app.** No menu, router or launcher is sent, so the tutor cannot drift into another tool. This was the biggest library habit to remove, and it is gone.
- **Settings as fill-ins.** The tutor gets level, subject, English and EAL without asking, and `validate_app_template` plus `core.js` keep the contract tight.
- **Writing last, fenced as data.** Good for prompt injection and for the model's attention.
- **One source, delivery blocks.** The chat/direct split costs almost nothing to keep and the generator checks it. It is also the natural place for further app-only wording (see R3 and E2).
- **WT4-S's two formats.** Labelled text for pasting (chat apps mangle JSON and tables when copied) and JSON Lines for direct sends (validated line by line, one bad line does not spoil the rest). This is the right split, and it is the model for anything else that needs structure.
- **Hashes on every sent step.** A changed prompt is always detected, so prompts can evolve safely.

### Where the formats were inherited from the libraries and no longer fit

**F1. Eight of nine replies are prose the app can only display.** The app has structured screens (Review tab, sentence cards, Paragraphs, Versions, "about v2" on feedback cards), but only WT4-S feeds them. WT6 already asks the tutor for a `Location:` and `Original wording:` per improvement, and WT3-P numbers sentences, so the information is half there; it just is not in a form Draft Desk can use to scroll to a paragraph or tick off a task. Ideas B (Work on this draft), C (feedback pinned to the draft) and J (what the tutor was unsure of) all need this.

**F2. The prompt contains library instructions that the header then cancels.** *(Fixed by R8, PRs 20 and 21. Kept for the record.)* In the global rules, "Selected-tool start prompts", "Working documents and student input" (uploads), "Free-plan advice", "Markdown output default" (offer `create md` after every output) and "Returning to the menu" are about 3 KB written for a chatbox library. "Tool modes" (4.9 KB) describes all four modes when each prompt needs one. In the help system, "Help at a menu" and option 5 assume a menu. Tool blocks end with library lines too: WT3 ends "type `prompt` … or say `create md`", WT9 offers `create md` then "Type `prompt` to return to the menu". The header's five replacement lines handle this, and it works in principle, but it asks a free-plan model to hold "do X" and "in this session, do not do X" at the same time, 40 KB apart. Size matters less than this contradiction: the saving would be about 10 KB of about 50 KB.

**F3. Revision rounds lose the thread.** When the student ticks "with the previous version", the app sends the previous text and the new text, and the session block says "review their attempt as the tool's revised-version step describes". But the tool's revision step assumes the tutor remembers what it asked for (WT3: the revision task; WT2: the sentence to rewrite; WT6: "Your turn"). In a new chat, or a new direct conversation, the tutor has never seen that feedback. Draft Desk holds it (the feedback step for the previous sent step) but does not send it. This is the gap that most limits "moving a student forward".

**F4. The tutor is told less about place than the app knows.** WT3, WT2, WT9 and WT6 get the selection alone, with no paragraph numbers and no neighbouring text. WT6 has to give an "approximate" location; WT3 may judge a topic sentence without the paragraph before it. WT4-S direct already solves both (numbers plus `Context only` lines). The same idea, applied lightly to every tool, would make every reply locatable.

**F5. Commands are typed words, though the app has buttons.** `help` (a fixed five-option menu), `expand` (ST2 Tier 2), `summary` and "explain point 3" are typed. In direct mode, "Ask for a summary" is a button but Expand and Help are not; the direct footers still say "type `help` in Draft Desk's reply box". These are cheap to turn into buttons that send the same words, so the prompts hardly change.

**F6. Model wording: the tool and the paste-back rules disagree.** WT3's "Optional model only if needed" and WT6's "One possible version, if this is what you mean:" allow modelled wording on the student's own content. The paste-back rules say "do not include replacement sentences the student could paste into their draft" and "any example must be a made-up example on different content". In a library the student asked for the model and the context is a chat; in Draft Desk the model sits beside the draft as a card. Which rule wins is not written down, and the rewrite check will flag it when it happens. This needs a decision, not just a wording fix (see R5).

**F7. A chat round trip is heavy.** A student who revises and asks again in the same chat pastes another 45 to 63 KB, so the chat now holds two copies of the rules. On free plans this pushes the first copy out of the context window. A short "continue" message (the revised text, the previous version, and "keep going with the same tool") would be enough in the same chat, with the full prompt kept for a new chat.

**F8. The summary is the only cross-tool structure, and it is optional.** It is a good shape (and its "AI's own account" note is exactly right), but it is only produced on request, and its fields are free text, so the app cannot count, tick or carry anything from it. WT2 already ends exchanges with "Move practised:", which is a ready-made progress hook nobody reads.

**F9. Whole-piece sends meet the "Long inputs" rule.** For WT6 and WT9, more than about ten paragraphs means "review the first part in full, then summarise patterns". The app warns about length (`sendWarnings`) but does not offer to send in sections, as it does for WT4-S direct. This is consistent rather than wrong, but a student may not realise half the piece was only skimmed.

## 4. Moving a student forward over time

### What Draft Desk already has

- Versions of the whole draft at every send, with word diffs.
- Every sent step and reply, with tool, settings, version and how it was sent.
- For WT4-S, every mistake with a `type` from WT4's fixed list, and the student's decision on each sentence (corrected, not sure, skipped, before and after).
- The AI-use record and Read aloud, practice drafts and the paste box.

So the evidence of progress is already stored. What is missing is a loop that uses it.

### Three steps of a loop

1. **Within one draft: finish what was started.** Carry the last feedback's task into the next round (R1), and let the student check corrections without a full re-review (the listed idea "Send the corrections back for checking"). Prompt need: one new fill-in.
2. **Within one draft: a short list of open issues.** Idea B (Work on this draft) and idea C (pinned feedback) need each reply to say where each point is, what kind of issue it is, and what the student should do (R2, R3). The student ticks issues off; "Ask again" can send only the paragraphs with open issues.
3. **Across drafts: what I keep doing.** Idea A (My writing practice). For mistakes, no prompt change is needed to start: count WT4-S `type` values across drafts and show the trend. For WT3/WT6/WT9/ST2 there is no shared vocabulary of issue types, so the tails in R3 should use a short fixed list per tool (for example WT3: missing link, claim without explanation, new idea too late; WT9: subject switch, buried subject). Practice itself would be a new hidden variant, like WT5-E, that drills a mistake type with made-up sentences only.

### Guardrails for any of this

- The student sees, edits and can delete anything Draft Desk "remembers"; nothing is hidden memory.
- Everything the tutor says about progress is labelled as the AI's own account, as the summary already is.
- No grades, scores or "levels" invented by the AI.
- Practice uses made-up writing, never the student's assessed work (the rule already in `practice.js`).
- Carried-forward feedback goes in as data inside the START/END fences, never as instructions.

## 5. An editor or teacher wanting an analysis

Three different people could mean "editor" here, and they need different answers.

**A teacher or tutor looking at a student's piece with the student.** Most of what they want exists: WT4-S gives a complete mistake list with types and counts, WT3-P a sentence-role map of a paragraph, ST2 a structure snapshot and reverse outline. What is missing is one place that puts them together.

- **E1. A local analysis report (no new prompt).** Build a page from replies Draft Desk already holds: mistake counts by type and by paragraph (WT4-S), paragraph maps (WT3-P), structure snapshot (ST2), and what the student did about each (decisions, versions). Save it with `C.webPage`, as comparisons and the record already are. The student makes it and chooses to share it, which fits "show my process" and idea I (portfolio). Low risk, medium size.

**The student acting as their own editor**, wanting a full diagnostic of a piece before they start revising. E1 covers this too, plus R3's tails so the report can list open issues by paragraph.

**A different reader, such as a teacher marking or a professional editor, wanting an analysis without the teaching loop.**

- **E2. A "reader's report" delivery or variant.** Technically easy: a third delivery (`APP_DELIVERIES` already allows one) or an app variant whose header says "the reader is not the writer: diagnose, do not teach, do not rewrite", with structured output only. But it changes who the toolkit is for. The global rules' identity is a tutor for UK students; a teacher sending pupils' work to an AI provider raises data-protection and school-policy questions (consent, a DPIA, which provider); and a diagnostic for marking edges towards AI marking. It also gives students a route around the teaching loop by switching role, though the no-rewrite rule would still hold. A professional editor on non-student text is a different product altogether. This is Mark's decision; my suggestion is E1 now and E2 not before real-chat testing and a written stance.

## 6. Recommendations, ranked by value

Precondition for all prompt changes: the agreed real-chat testing (ChatGPT, Claude, Gemini, Copilot, free plans) has not been done, and the reply test kit holds seven made-up replies only. Any new reply format should be tested on practice drafts and registered there before it is relied on.

| # | Recommendation | Value | Size | What changes | Libraries |
|---|---|---|---|---|---|
| R1 | **Carry the last feedback into revision rounds.** A new fill-in, for example `[[PREVIOUS_FEEDBACK]]`, filled with the previous round's revision task or summary (or "None"), inside the fenced blocks, with one line in the session block saying to check the student's attempt against it. | High: fixes F3, the base of every "move forward" idea | S | `03-app-session.md`, `APP_FILL_INS`, `core.js`, tests, the fill-in table. A breaking change to the contract, done together. | Unchanged |
| R2 | **Number paragraphs for every tool, and send context.** `[P1]`, `[P2]` before each paragraph for all tools (sentences stay WT4-S only), and one neighbouring paragraph either side of a selection as `Context only`. The session block asks the tutor to refer to places by these numbers. | High: fixes F4, needed for C and B | S–M | `03-app-session.md`, `core.js`/`sentences.js` | Unchanged |
| R3 | **A "Draft Desk notes" tail on every reply.** One shared app section (for example `pack-sections/app/04-reply-notes.md`) asks every tool to end with a few labelled lines: each point's place (`P2`, `S5`), the issue type from a short list, the next step for the student, and what the tutor was unsure of. Chat: labelled text between markers, like WT4-S. Direct: JSON Lines in a delivery block. The prose reply above it is unchanged. | High: fixes F1 and F8; feeds ideas B, C, J and A | M, plus real-chat tests | New app section, generator order, `core.js` reader, Feedback card | Unchanged |
| R4 | **A short "continue in the same chat" message for chat rounds.** Offer "Same chat (short)" beside "New chat (full prompt)" when asking again. | Medium: fixes F7, matters most on free plans | S–M | A small app-side template, built with the others | Unchanged |
| R5 | **Decide and write down the model-wording rule in Draft Desk.** Options: (a) in Draft Desk, models only as made-up examples on different content; (b) keep WT3/WT6's models but label them and exclude them from "Save to draft" paths; (c) leave as is. I would choose (a) for Draft Desk only, stated in the paste-back rules. | Medium: fixes F6, an integrity edge | S | `02-paste-back-rules.md` | Unchanged |
| R6 | **Buttons for the typed commands.** Expand (ST2), Help me use this, Explain point N, Check my revision, sending the same words the prompts already know. | Medium: fixes F5 | S | App only; direct footers lose "type" wording | Unchanged |
| R7 | **A "mistakes I keep making" view from WT4-S data.** Counts by type across drafts, before any practice feature. | Medium: first visible step of idea A, no prompt work | S–M | App only | Unchanged |
| R8 | **Done (PRs 20 and 21).** **Leave library-only rules out of app prompts.** Either an app-side build option that drops named sections of the shared rules (for example `exclude_sections:` in `draft-desk.yml`, checked so every named heading exists), or the deferred split of the global rules into a core and a library part. | Medium: fixes F2; clearer for free models | M (app-side) or L (split) | App-side option: generator and YAML only. Split: every pack. | App-side: unchanged. Split: every library changes, so only after the pilot and with Mark's go-ahead |
| R9 | **Offer sections for long whole-piece sends** of WT6 and WT9, as WT4-S direct does. | Low–medium: fixes F9 | M | App only | Unchanged |
| R10 | **E1, the local analysis report.** | Medium for teachers and self-editing students | M | App only, after R2/R3 make it richer | Unchanged |

Not recommended now:

- **JSON in chat replies.** Chat apps alter it when copied; WT4-S's labelled text is the right pattern for chat.
- **Provider structured-output modes (JSON schema) for direct sends.** OpenAI, Anthropic, Gemini and Ollama support them, but OpenRouter's free router and some models do not, and it would split the direct path by provider. JSON Lines with local checks, as WT4-S does, works everywhere. Worth revisiting if real-chat testing shows many broken lines.
- **Merging tools into one "analyse everything" prompt.** It would undo the one-tool rule that keeps the tutor focused.
- **E2 (reader's report) before a decision on stance.**

## 7. Questions for Mark, and his answers (16 December 2026)

1. **Model wording (R5).** Should Draft Desk allow WT3's and WT6's modelled wording on the student's own content, or only made-up examples?
   *Mark:* follow the approach already in the libraries, which came out of a lot of testing; his memory was that one modelled wording may be OK, but no more.
   *What the libraries say (checked 16 December 2026):* models are never the default, and his memory is about right.
   - Global rules: show a move with a made-up example on different content; "provide a full model only after the student asks, after the student has attempted a revision, or when it is clearly labelled as a teaching example"; no submission-ready sections "unless the selected tool explicitly allows a very small model sentence for teaching".
   - WT3: "Do not provide a model paragraph by default." Section 8 allows one controlled model of the paragraph's logic only if the student asks or is confused, introduced as "one possible version … not wording to copy", then the student says what to keep, change or reject and writes their own.
   - WT6: no polished replacement sentence by default and never "several submission-ready replacement sentences in a single review"; model wording "sparingly", labelled **one possible version**, and not where the student's meaning is unclear.
   - Draft Desk is stricter than the libraries: since the pilot (12 December 2026) its paste-back rules say no replacement sentences at all and only made-up examples on different content. That line was written for the app, not tested in the libraries.
   *Decision:* bring Draft Desk back to the library rule. Change the paste-back rules so that, where the selected tool allows it, one clearly labelled model is allowed when the student asks or is stuck, with the tool's own wording and follow-up; everything else stays as it is. App-only change (`pack-sections/app/02-paste-back-rules.md`), libraries unchanged. Not built yet.
2. **Memory (R1, R7).** *Mark:* nothing stops feedback being carried into the next session; the question is whether it is the best thing to do. Make it an option.
3. **Editor or teacher use (E1, E2).** *Mark:* the current record is technical JSON, not for people. Build the more sophisticated, teacher-facing report (a generated web page with drill-down, like a dashboard), which the student can use too; student and teacher versions should be very similar. A simple version can come later if wanted.
4. **Order (R1 to R3).** *Mark:* yes, one release after the first real-chat tests, with these conditions:
   - Each of R1, R2 and R3 is a **switch, per report (per send), default off**.
   - **Take care with R2** (paragraph numbers): it may break replies, so test it hardest.
   - **R3 becomes a compressed summary.** Every reply ends with a short compressed summary, and only that summary is reused later (by R1 in the next round, and by the E1 report), not the whole feedback.
5. **WT6 after the 4.5.0 re-run** (strong passage, register note): fix in a 4.5.1 library change now, or re-test with a signed-in model first? *Mark:* keep it as a to-do for later (`roadmaps/README.md`).

## 8. The plan after Mark's answers

| # | What | Status |
|---|---|---|
| R5 | Paste-back rules follow the libraries: one labelled model only where the tool allows it, on request or when stuck. | Built (16 December 2026). App-only. WT3-P still open. |
| R3 | A **compressed summary** at the end of every reply, in a fixed short shape (chat: labelled lines between markers, like WT4-S; direct: one JSON line). It is the only part of a reply that Draft Desk reuses. Switch per send, default off. | Agreed, after real-chat tests. |
| R1 | Carry the last reply's **compressed summary** (not the whole feedback) into the next round as `[[PREVIOUS_FEEDBACK]]`, inside the fenced blocks. Switch per send, default off. Student can see and delete what is carried. | Agreed, after real-chat tests. Contract change. |
| R2 | Paragraph numbers and neighbouring context for every tool. Switch per send, default off. Test across all 19 tools before it is offered. | Agreed, with caution. |
| E1 | A teacher-facing **analysis report**: a generated web page with drill-down (mistakes by type and paragraph, maps, structure, versions, what the student did, the compressed summaries), saved as one self-contained page; the student can use and share the same page. Replaces the JSON-only view as the human-readable record. | **Built** (16 December 2026): Analysis report under File and Versions, `js/report.js`. Shows R3 short summaries when replies have them, the opening of each reply otherwise. |
| E2 | A separate reader's-report prompt for teachers. | Not now: E1 serves teachers without a new prompt. |
| R4, R6, R7, R9 | Short "same chat" message; buttons for typed commands; mistakes I keep making; sections for long sends. | Unchanged, not yet scheduled. |
