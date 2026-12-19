# Prompt test kit

Automated tests of the prompt libraries and Draft Desk's app prompts against real AI models, in the way the UI review tests the screens. You start it (or schedule it) on your own computer with your own API key, it runs within a budget you set, and an AI judge marks each reply. You read only the failures, the unsure cases and the changes.

## Status

**Stage 1, for review (December 2026):** the scenarios and the test material. No runner yet.

- [SCENARIOS.md](SCENARIOS.md): the scenario list, the checks, and how many cases they make. **Start here.**
- [material/](material/): made-up pieces of writing with planted problems, each with an answer file. Rules and file formats are in [material/README.md](material/README.md).

**Coming after the scenarios are agreed:** the runner (`run.mjs`, no dependencies, reusing Draft Desk's own provider and reader code), the budget scheduler, a coverage page, an example settings file (`prompt-tests.example.ini`) and `AI-INSTRUCTIONS.md` (how an AI assistant sets the kit up, checks the settings, runs a small trial, sets up Windows Task Scheduler and reports which failures are real).

## What goes where

| In this repository | Only on your computer (ignored by git) |
|---|---|
| Scenarios, material and answer files | Your settings file (models, budget, schedule) |
| Code checks and the judge's marking guides | Your API key (environment variable or a key file, never the settings file) |
| The runner and the example settings file | Every result, transcript, coverage page and the spending log, in `Prompt test results/` |

## Rules

- **Results are never committed.** `Prompt test results/` is in `.gitignore`.
- **Material is made up**, never real student work: this repository is public.
- **A test result never changes a prompt by itself.** A failing test is reported to Mark, who decides. Prompt library text changes only with his sign-off.
