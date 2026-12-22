# AI explainer: the prompt test kit

For an AI assistant (Claude Code or similar) opening this folder. It says what the kit is for, what is here, how it links to the library build, how a case runs, and the rules. Read it all before changing anything here. The repository's `CLAUDE.md` explains the project as a whole.

## What this is for

The project's prompts (the prompt libraries and Draft Desk's app prompts) are instructions to another AI. They are tested by sending them to real models and reading the replies. Doing that by hand is too slow for one person, so this kit will do it automatically: it sends each test card to a model, an AI judge marks the reply against the card, and Mark reads only the failures, the unsure cases and the changes.

It is the prompt equivalent of the UI review (`tools/label-review/`), which takes screenshots automatically.

Status (December 2026): built. The cards and sources are reviewed by Mark; the runner, budget and pages work offline with a mock model; the first real runs happen on Mark's computer.

## What is here

- `run.mjs`: the runner. Node 22, no dependencies. `--check` costs nothing and runs in CI; see AI-INSTRUCTIONS.md for real runs.
- `test.mjs`: offline test of the runner with a mock model (CI runs it).
- `sources/`: made-up pieces of student or adult writing (essays, reports, a proposal, a personal essay). Each is readable on its own. The writing comes first, then a **Notes for testers** section listing the planted problems in plain English, the sentences that are correct, things that look wrong but are not, and what a good reply does. **The notes are never sent to the tutor model**; only the judge sees them.
  - `level-master-town-centre.md` is the master text for the level comparison.
  - Six sources are copies of Draft Desk's practice drafts (`docs/draft-desk/js/practice.js`); each says which. `--check` fails if a copy drifts.
- `cards/level-cards.md`: LV1–LV3. The same text and tool at all six levels, judged side by side.
- `cards/draft-desk-cards.md`: DD1–DD34, one or more per Draft Desk prompt, plus cards for behaviour on any prompt.
- `records/`: worked test records (collector format) from real runs on practice drafts, such as `dd34-at10-food-waste.md`. Reference only; the runner and judge do not read them. Add only runs on made-up text.
- The library is tested with the audit pack's own cards, read straight from `src/audit-library/files/` (not copied). Cards with no input to send (BR2, the tiered-expansion card) are listed as not automatic.
- `prompt-tests.example.ini`: models (base, compare, judge), keys, prices, budget, library pack, schedule.
- `AI-INSTRUCTIONS.md`: setup, trial run, scheduling and reporting, step by step.

## How it is linked to the library build

The runner never reads `src/`. It uses the generator's **built outputs**:

- Draft Desk prompts: `docs/prompt-libraries/app/app_prompts.js` (the file Draft Desk itself loads), checked against `app_manifest.json`'s SHA-256 for each delivery. Prompts are filled with Draft Desk's own code (`core.js` `buildFillValues` and `fillTemplate`, `sentences.js` sentence and paragraph numbers, `review.js` for direct WT4-S), as `app.js` does.
- Library cards: the packs in `docs/prompt-libraries/latest/`.
- Each case stores a hash of its prompt, source and card. After a rebuild changes a prompt, its cases show "changed since" on the coverage page and go first in the next run. The run page names the library release it used.
- `--check` (in CI) fails if `app_prompts.js` and `app_manifest.json` disagree, a card names a prompt the build does not have, a source's notes quote words that are not in its text, or a practice-draft copy has drifted.

## How a case runs

A card becomes one case per tool, source and delivery it lists ("any" prompt = WT3, WT4-S, WT6, ST2, AT4, RP3; DD1 = every prompt with its own card's first source).

1. Build the conversation. Draft Desk: the filled prompt, then the card's follow-up turns (a second request with a previous version where the card has a revised text). Library: the pack as an uploaded file followed by `prompt`, the tool code, then the card's inputs in order (a "separate fresh chat" input starts a new conversation).
2. Send each turn to the model (base, or each compare model with `--compare`).
3. The judge model gets the transcript (the prompt itself is left out), the card's checks and the source's tester notes, and returns pass, fail or unsure per check with a reason and a quote. WT4-S chat replies also go through Draft Desk's own sentence-review reader, a code check that costs nothing.
4. Results go to `Prompt test results/` at the repository root: `state.json` (last result per case and model), `spending.csv`, `coverage.html`, and `runs/<date>/` (index, case pages, `compare.html`).

## Rules

- **Results are never committed.** `Prompt test results/` and `prompt-tests.ini` are in `.gitignore`. Do not move them or add exceptions.
- **The API key never goes in a settings file**, a result or a commit. It comes from an environment variable or a key file outside the repository.
- **Sources are made up, never real student work.** The repository is public. A new source follows the rules in the next section.
- **A test result never changes a prompt by itself.** Report failures to Mark. Prompt library text changes only with his sign-off, and Draft Desk-only prompt text that changes teaching behaviour needs it too (see `CLAUDE.md`, section 3.10).
- **Keep it simple.** Mark wants cards like the audit pack's: a tool, a source, any follow-ups, and a few lines of what to look for. Do not add scoring schemes, case matrices or answer-file formats.
- **Card lines the runner reads:** `**Prompt:**` (tool codes, `**both**` for chat and direct, "every" or "any"), `**Source:**` (backticked source ids, with `(paragraph N)`, `(US English)` or `(EAL on)` after one), "Writer level", `#### Follow-up input` text blocks, "type `x`" in the prose, `#### Revised paragraph`, and the bullets under "What to look for". Run `--check` after editing a card.

## Writing a new source or card

- Source: a title, one line of level, subject and task, the brief, a "Made up" line, then the writing, then **Notes for testers**. UK English apart from the planted mistakes. No real people, and no invented studies presented as real (invented author names are fine if the "Made up" line says so). Avoid the topics of the libraries' own teaching examples and of the audit cards (social media influencers, BTS, YouTubers), so a model cannot pass by copying an example in its context.
- Card: an id (DD…, LV…), the tool, the source or sources, any follow-up inputs in `text` blocks, and three to five "What to look for" lines, with ★ on the critical ones. Base it on the tool's audit card where there is one.
