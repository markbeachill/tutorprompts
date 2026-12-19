# AI explainer: the prompt test kit

For an AI assistant (Claude Code or similar) opening this folder. It says what the kit is for, what is here, what is still to come, and the rules. Read it all before changing anything here. The repository's `CLAUDE.md` explains the project as a whole.

## What this is for

The project's prompts (the prompt libraries and Draft Desk's app prompts) are instructions to another AI. They are tested by sending them to real models and reading the replies. Doing that by hand is too slow for one person, so this kit will do it automatically: it sends each test card to a model, an AI judge marks the reply against the card, and Mark reads only the failures, the unsure cases and the changes.

It is the prompt equivalent of the UI review (`tools/ui-review/`), which takes screenshots automatically.

## What is here now (stage 1)

- `sources/`: made-up pieces of student or adult writing (essays, reports, a proposal, a personal essay). Each is readable on its own. The writing comes first, then a **Notes for testers** section listing the planted problems in plain English, the sentences that are correct, things that look wrong but are not, and what a good reply does. **The notes are never sent to the model.**
  - `level-master-town-centre.md` is the master text for the level comparison.
  - Six sources are copies of Draft Desk's practice drafts (`docs/draft-desk/js/practice.js`); each says which. Keep them in step if a practice draft changes.
- `cards/level-cards.md`: LV1–LV3. The same text and tool at all six levels, compared side by side.
- `cards/draft-desk-cards.md`: DD1–DD32, one or more per Draft Desk prompt, plus cards for behaviour on any prompt (rewrite requests, injected text, EAL, privacy, Writer voice, request extras).
- The library is tested with the audit pack's own cards, run as written: `src/audit-library/files/ai_tutor_toolkit_step_by_step_test_cards.md` and `ai_tutor_toolkit_universal_test_cards.md`. They are not copied here.
- `prompt-tests.example.ini`: the settings the runner will read (models, keys, budget, schedule).

## How a card runs (when the runner exists)

1. Build the prompt. Library card: the library file, then `prompt`, the tool choice and the card's input, as the audit cards describe. Draft Desk card: the app prompt filled as Draft Desk fills it (`docs/draft-desk/js/core.js`), with the source text as the student's writing and the source's level, subject, task and brief as the settings. Use the chat prompt, and the direct prompt too for cards marked "both".
2. Send it to the **base model**, then the card's follow-up turns.
3. Give the transcript, the card's "What to look for" and the source's tester notes to the **judge model** (a different model). It returns pass, fail or unsure for each line, with a reason and a quote. ★ lines are critical, as in the audit pack.
4. Save everything under `Prompt test results/` at the repository root.

Level cards send six prompts (one per level) and save one side-by-side page. A **comparison run** sends the same cards to the `compare` models as well and saves the replies side by side with the base model's.

## What is still to come (after Mark agrees the cards)

- `run.mjs`: the runner. Node, no dependencies, reusing Draft Desk's own code where possible (`docs/draft-desk/js/ai.js` for provider requests, `core.js` to fill prompts, `sentences.js` and `review.js` to read WT4-S replies).
- The budget check: estimate each call's cost before sending; stop at the per-run or per-month cap; keep a spending log in the results folder.
- Choosing what to run within the budget: cards for prompts that changed since the last run first, then last run's failures, then cards never run, then the oldest.
- A results page per run and a coverage page (each card: when last run, on which model, the result).
- `AI-INSTRUCTIONS.md`: step-by-step setup on Mark's Windows computer: copy the example settings, set the key as an environment variable, run a small trial, read the results, and set up Windows Task Scheduler.

## Rules

- **Results are never committed.** `Prompt test results/` and `prompt-tests.ini` are in `.gitignore`. Do not move them or add exceptions.
- **The API key never goes in a settings file**, a result or a commit. It comes from an environment variable or a key file outside the repository.
- **Sources are made up, never real student work.** The repository is public. A new source follows the rules in the next section.
- **A test result never changes a prompt by itself.** Report failures to Mark. Prompt library text changes only with his sign-off, and Draft Desk-only prompt text that changes teaching behaviour needs it too (see `CLAUDE.md`, section 3.10).
- **Keep it simple.** Mark wants cards like the audit pack's: a tool, a source, any follow-ups, and a few lines of what to look for. Do not add scoring schemes, case matrices or answer-file formats.

## Writing a new source or card

- Source: a title, one line of level, subject and task, the brief, a "Made up" line, then the writing, then **Notes for testers**. UK English apart from the planted mistakes. No real people, and no invented studies presented as real (invented author names are fine if the "Made up" line says so). Avoid the topics of the libraries' own teaching examples and of the audit cards (social media influencers, BTS, YouTubers), so a model cannot pass by copying an example in its context.
- Card: an id (DD…, LV…), the tool, the source or sources, any follow-up inputs in `text` blocks, and three to five "What to look for" lines, with ★ on the critical ones. Base it on the tool's audit card where there is one.
