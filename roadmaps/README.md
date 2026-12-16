# Roadmaps

This folder is for future work and proposals.

Do not use this folder for current build instructions or historical records of completed decisions.

Current maintainer documentation lives in `project-docs/`.
Past tool-development records live in `tool-history/`.

## To-do (updated 16 December 2026)

The short list of what is waiting, across the whole project. Ideas that are not agreed stay in the plan files (`plans/draft-desk-ideas.md` for Draft Desk). When an item is done, delete it here and record it where the current truth lives (`project-docs/`, the changelog or `tool-history/`).

### Waiting on Mark

- **Turn on "Allow GitHub Actions to create and approve pull requests"** (repository Settings, Actions, General, "Workflow permissions"), so the next release opens its prompt archive pull request by itself. The v0.15.0 archive is PR 30, opened by hand.
- **Listen to the new Read aloud voices on Windows** (PR 28, open), and decide on the GPL-3.0 point (eSpeak NG inside Kokoro's phonemizer) noted in the PR.
- **Check the drafted 4.5.0 changelog entry and the Draft Desk 0.15.0 release note** (PR 31).
- **Answer the questions in the prompt formats review** (`plans/draft-desk-prompt-formats.md`, section 7, brought up to date in PR 32), before any of R1 to R7, R9 or R10 is built.

### Agreed, not started

- **Review the Draft Desk lines that change tutor behaviour** (Mark, 16 December 2026: "full drift territory"). Text written only for Draft Desk sits on top of the tested library text and has never been through the library's testing. Where it changes behaviour, not just format: (1) done: the paste-back rules now follow the library on modelled wording (at most one labelled model, where the tool allows it), though WT3-P still bans WT3's model; (2) the app header overrides library habits ("If input is missing", help option 5, `create md`); (3) the app-only variants WT3-P, WT4-S and WT5-E have their own output rules (WT4-S drops WT4's "which mistake type to practise" question; WT5-E forces the student micro-lesson); (4) the level line gives per-level pitch guidance no library has; (5) Draft Desk's own code writes tutor text (the direct WT4-S report's first-focus line pointing to WT6). Rule from now on: app-only text is format-only unless Mark signs it off. Inventory with a keep / cut / move-to-library column: `plans/draft-desk-app-only-rules.md`. HTML diffs of every app prompt against its library: `python scripts/draft_desk_prompt_diff.py`.
- **Align WT3-P (Map my paragraph) with WT3's modelling rule** (Mark, 16 December 2026: a future to-do). Draft Desk's paste-back rules now follow the library on modelled wording (PR 35), but WT3-P's own lines ("never supply revised wording", "never provide a replacement paragraph") still rule out WT3's optional model. Decide whether WT3-P stays a map only or lets WT3's controlled modelling rule apply (`plans/draft-desk-app-only-rules.md`, #8).
- **Fix WT6's two misses from the 4.5.0 re-run** (Mark, 16 December 2026: keep as a to-do, not now). Its "strong passage" showed the habit it had just criticised, and it kept the fixed register note instead of naming the register from the context (project file `language-choice/rerun-4.5.0-food-waste.md`). Re-test with a signed-in model, then fix in a library change (4.5.1) if they repeat.
- **Real AI-chat testing** of the Draft Desk app prompts, WT4-S included, on free and paid plans (`plans/draft-desk-ideas.md`, "Prompts and testing").
- **Trim single-tool libraries to their own tool mode** (as Draft Desk prompts do). A deliberate library change for the next library release.
- **First real-machine install check** of the Windows installer: install, first open, saving, copy and paste, spelling menu, uninstall.

### Offered, waiting for a yes

- A **monthly dependency update alert** for the vendored editors (CodeMirror, Milkdown) and other npm packages.
- **Add the Milkdown (Word-like writing area) browser test to CI.**
- In the Word-like writing area, borrow Milkdown's **change review** for "Update your draft with changes", and **show the reply as it arrives** (streaming) in direct mode.
- An **"Explain this more" button on every feedback card** (Mark: not yet, 16 December 2026).

### Known loose ends

- 29 example pages (`docs/examples/example-*.html`) were edited after generation and differ from `src/examples/`. Bring the snippets into line before ever rebuilding all example pages (`project-docs/example-pages.md`).
