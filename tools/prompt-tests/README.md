# Prompt test kit

Automated tests of the prompt libraries and Draft Desk's app prompts against real AI models, in the way the UI review tests the screens. You start it (or schedule it) on your own computer, with your own API key, within a budget you set. An AI judge marks each reply against the test card, and you read the failures, the unsure cases and the changes.

**Status (December 2026):** built. Set it up with [AI-INSTRUCTIONS.md](AI-INSTRUCTIONS.md).

```sh
node tools/prompt-tests/run.mjs --check      # no cost: cards, sources and built prompts agree (CI)
node tools/prompt-tests/run.mjs --dry-run    # what a run would send, and the estimated cost
node tools/prompt-tests/run.mjs              # a run on the base model, within the budget
node tools/prompt-tests/run.mjs --compare    # the same cases on the compare models too
node tools/prompt-tests/run.mjs --schedule   # the Windows Task Scheduler command
```

It tests the **built** prompts (`docs/prompt-libraries/`), so after a rebuild the cases whose prompt changed run first.

## What is here

| | |
|---|---|
| [sources/](sources/) | Made-up essays, reports and articles to test with. Each ends with notes for testers saying what is planted in it. |
| [cards/level-cards.md](cards/level-cards.md) | The level comparison: one master text at all six levels, side by side. |
| [cards/draft-desk-cards.md](cards/draft-desk-cards.md) | Test cards for every Draft Desk prompt and for behaviour on any prompt. |
| [records/](records/) | Worked test records from real runs on practice drafts, in the output collector's format. They show what a good result looks like; the AI judge does not read them. |
| The audit pack's cards | The library is tested with the existing cards in `src/audit-library/files/`, run as written. |
| [prompt-tests.example.ini](prompt-tests.example.ini) | Example settings: base model, comparison models, judge, budget, schedule. |
| [run.mjs](run.mjs) | The runner (Node 22, no dependencies). |
| [AI-EXPLAINER.md](AI-EXPLAINER.md) | For an AI assistant: what the kit does, how it links to the build, and the rules. |
| [AI-INSTRUCTIONS.md](AI-INSTRUCTIONS.md) | For an AI assistant: setting it up on Windows, a trial run, scheduling, reporting. |

## Models

Every run uses one **base model**, so results compare over time. A **comparison run** sends the same cards to other models and puts their replies beside the base model's. The **judge** is a different model again.

## What stays on your computer

Your `prompt-tests.ini`, your API key (an environment variable or a key file) and everything in `Prompt test results/`. None of it is committed.

## Manual tests in Draft Desk

For a multi-turn test in an external chat, copy the Draft Desk prompt and run the card in a fresh chat. Only after the last test turn, open Paste reply, choose Import a conversation, check the request and enter the card code under Testing options. Copy the collection prompt into the same chat. Paste the resulting Markdown into Draft Desk or open the file.

Compare at least one answer with the original. For adversarial tests and release decisions check every turn, preferably against a reliable manual export. A discrepancy makes the test NOT TESTABLE. Rerun with manual capture. Record observations and the spot-check result before saving the conversation. Use Save test result to download the record. This is self-reported evidence and has no automated verdict. Check for private material before sharing.
