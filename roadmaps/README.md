# Roadmaps

This folder is for future work and proposals.

Do not use this folder for current build instructions or historical records of completed decisions.

Current maintainer documentation lives in `project-docs/`.
Past tool-development records live in `tool-history/`.

## To-do (updated 16 December 2026)

The short list of what is waiting, across the whole project. Ideas that are not agreed stay in the plan files (`plans/draft-desk-ideas.md` for Draft Desk). When an item is done, delete it here and record it where the current truth lives (`project-docs/`, the changelog or `tool-history/`).

### Waiting on Mark

- **Turn on "Allow GitHub Actions to create and approve pull requests"** (repository Settings, Actions, General). The v0.15.0 release archived its Draft Desk prompts on the branch `archive-draft-desk-prompts-v0.15.0-49791437295`, but GitHub refused to open the pull request. Open that branch as a pull request by hand (or re-run the workflow after changing the setting).
- **Listen to the new Read aloud voices on Windows** (PR 28, open): the natural voice group, the Better voices box and the built-in Kokoro voice (about 115 MB download). Decide on the GPL-3.0 point (eSpeak NG inside Kokoro's phonemizer) noted in the PR.
- **Write the public changelog entry for toolkit 4.5.0** (PR 25: WT6 rebuilt around the language choice framework, WT4 `wordy or inflated` label). The release prose is written by a human; there is no 4.5.0 entry in `docs/changelog/` yet.
- **Re-run the food waste practice draft through WT4-S and WT6** to check the 4.5.0 changes in a real chat.
- **Release notes for Draft Desk 0.15.0.** `v0.15.0` was tagged on 16 December 2026 with installers, but `desktop/package.json` and `docs/draft-desk/js/releases.js` still say 0.14.0, so About and the release notes do not mention the new level list (PR 27). Bump both before the next tag (see `project-docs/draft-desk.md`).
- **Prompt formats review** (`plans/draft-desk-prompt-formats.md`): Mark wants to make updates to it before anything in it is built.

### Agreed, not started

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
