# Prompt test kit

Automated tests of the prompt libraries and Draft Desk's app prompts against real AI models, in the way the UI review tests the screens. You start it (or schedule it) on your own computer, with your own API key, within a budget you set. An AI judge marks each reply against the test card, and you read the failures, the unsure cases and the changes.

**Status (December 2026):** stage 1, for review: the source texts and test cards. The runner comes next.

## What is here

| | |
|---|---|
| [sources/](sources/) | Made-up essays, reports and articles to test with. Each ends with notes for testers saying what is planted in it. |
| [cards/level-cards.md](cards/level-cards.md) | The level comparison: one master text at all six levels, side by side. |
| [cards/draft-desk-cards.md](cards/draft-desk-cards.md) | Test cards for every Draft Desk prompt and for behaviour on any prompt. |
| The audit pack's cards | The library is tested with the existing cards in `src/audit-library/files/`, run as written. |
| [prompt-tests.example.ini](prompt-tests.example.ini) | Example settings: base model, comparison models, judge, budget, schedule. |
| [AI-EXPLAINER.md](AI-EXPLAINER.md) | For an AI assistant: what the kit does, what is still to come, and the rules. |

## Models

Every run uses one **base model**, so results compare over time. A **comparison run** sends the same cards to other models and puts their replies beside the base model's. The **judge** is a different model again.

## What stays on your computer

Your `prompt-tests.ini`, your API key (an environment variable or a key file) and everything in `Prompt test results/`. None of it is committed.
