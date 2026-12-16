# Roadmaps

This folder is for future work and proposals.

Do not use this folder for current build instructions or historical records of completed decisions.

Current maintainer documentation lives in `project-docs/`.
Past tool-development records live in `tool-history/`.

## To-do (updated 16 December 2026)

The short list of what is waiting, across the whole project. Ideas that are not agreed stay in the plan files (`plans/draft-desk-ideas.md` for Draft Desk). When an item is done, delete it here and record it where the current truth lives (`project-docs/`, the changelog or `tool-history/`).

### Waiting on Mark

- **Turn on "Allow GitHub Actions to create and approve pull requests"** (repository Settings, Actions, General, "Workflow permissions"), so the next release opens its prompt archive pull request by itself. (The v0.15.0 archive was opened by hand as PR 30.)
- **Listen to the new Read aloud voices on Windows** (PR 28, open), and decide on the GPL-3.0 point (eSpeak NG inside Kokoro's phonemizer) noted in the PR.

### Agreed, not started

- **Review the Draft Desk lines that change tutor behaviour** (Mark, 16 December 2026: "full drift territory"). Text written only for Draft Desk sits on top of the tested library text and has never been through the library's testing. Where it changes behaviour, not just format: (1) the paste-back rules ban modelled wording, stricter than WT3 and WT6; (2) the app header overrides library habits ("If input is missing", help option 5, `create md`); (3) the app-only variants WT3-P, WT4-S and WT5-E have their own output rules (WT4-S drops WT4's "which mistake type to practise" question; WT5-E forces the student micro-lesson); (4) the level line gives per-level pitch guidance no library has; (5) Draft Desk's own code writes tutor text (the direct WT4-S report's first-focus line pointing to WT6). Rule from now on: app-only text is format-only unless Mark signs it off. Inventory with a keep / cut / move-to-library column: `plans/draft-desk-app-only-rules.md`. HTML diffs of every app prompt against its library: `python scripts/draft_desk_prompt_diff.py`.
- **Bring Draft Desk's modelled-wording rule in line with the libraries** (Mark's answer 1 in `plans/draft-desk-prompt-formats.md`, R5). Draft Desk's paste-back rules allow only made-up examples; the libraries allow one clearly labelled model where the tool permits it, when the student asks or is stuck. Change `pack-sections/app/02-paste-back-rules.md` (and WT3-P's "never a replacement paragraph") to match. App prompts only; show Mark the diff before merging.
- **R1 to R3 as one Draft Desk release, after the real-chat tests** (answers 2 and 4). Each is a switch per request, **off by default**: R1 carries earlier feedback into the next prompt; R2 numbers paragraphs and sends neighbouring context (test with caution, it may break replies); R3 ends every reply with a short **compressed summary**, which is the only part Draft Desk reuses (by R1 and the report), not the whole feedback. Contract change: new fill-in, tests and test cards.
- **Teacher-facing analysis report (E1)** (answer 3). A generated web page with drill-down, like a dashboard (mistakes by type and paragraph, maps, structure, versions, what the student did, the compressed summaries), saved with `C.webPage`; students use the same page. Replaces the JSON-only record as the human-readable view. Richer once R3 exists. No separate teacher prompt (E2).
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
