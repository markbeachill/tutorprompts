# Draft Desk: maintenance tasks

How to run every job that keeps Draft Desk working: the tests, the UI review, the guide's pictures, the desktop app and a release. After ChordMusic's `docs/how-to/maintenance-tasks.md`. Run commands from the repository root. In PowerShell type **one command per line** (PowerShell does not understand `&&`).

## Desktop library testing

### Why this changed

A writer can run several tutor tests on the same source without filling their everyday draft list and backups with test copies. A project groups drafts within one library. A library changes the whole set of drafts, histories, conversations, recently deleted items and automatic backups in use. These are personal workspaces, distinct from the generated tutor prompt libraries.

Keeping the original database as **My Writing** avoids moving existing work on upgrade. Separate IndexedDB folders reuse the existing saving and recovery code. A ZIP is the portable copy. The live folder depends on Electron. See [storage design](draft-desk.md#desktop-libraries) and [why the controls work this way](draft-desk-ui-decisions.md#desktop-libraries).

### Evidence from 19 December 2026

Local checks for `2c7a371` passed 67 core, 16 screen and 20 browser tests across Draft Desk. The archive, revision, release, desktop library and packaged web file checks also passed. Chrome ran the browser tests through Playwright. The UI review validated 50 scene definitions and 36 assets. That check does not inspect rendered screens.

**Outstanding at that commit**. Electron exited before displaying a window on the local Windows machine, including with a temporary profile. Native switching, a full restart and the Windows installer still need evidence. Preserve this baseline and record later results separately.

### Repeatable checks

Run from the repository root after changes to saving, switching, import, backups or the desktop bridge. See [setup](#before-the-first-time) for dependencies.

| Command | What it demonstrates |
| --- | --- |
| `node src/draft-desk/test-libraries.cjs` | Real temporary folders and simulated Electron windows. Checks name collisions, moving a folder, a failed first save, switching, copying, ZIP recovery and separate rotation in a shared destination. |
| `node src/draft-desk/test-storage-browser.mjs` | Real Chromium IndexedDB with a simulated desktop bridge. Checks blank and imported libraries after reload, preserved history and refusal to initialise a missing database. Also covers ordinary web saving and recovery. |
| `node src/draft-desk/test-archive.cjs` | Backup compatibility, project isolation, corrupt archives, low space and rotation. Add `--large` for changes to large backup handling on a machine with sufficient free space. |
| `npm --prefix desktop run check` | Checks the web files copied into the desktop build. |
| `npm --prefix desktop run smoke` | Opens real Electron windows with a temporary profile, copies a library, checks session separation and backup creation, switches back and reopens the copy within the same process. |

The generator workflow runs the library, archive and browser tests on pushes to main. The separate **Build Draft Desk desktop app** workflow runs the real window smoke test on Linux only. To test before publishing, run that workflow on the candidate branch with `release_tag` empty. Use its Windows installer artifact for the checks below. A passing Linux run leaves the Windows checks open.

### Windows release checklist

Use a disposable Windows profile and synthetic drafts. Never move or damage a real library for a test. Use the same title in both libraries with distinctive text such as WRITING-01 and TEST-02. Include a saved version, feedback, a pasted conversation and a deleted draft. No paid AI call is needed.

1. **Upgrade and create.** Save the writing fixture in the previous desktop version and configure automatic backup. Install the candidate over it. Confirm My Writing still has the original history, trash and backup location. Create Testing in a chosen folder. It starts with one blank draft. Save the testing fixture there.
2. **Switch and restart.** Type a final line and switch immediately. Check the name, search results, versions, conversation and trash on each side. Quit completely and relaunch. The last library and final edit must return. Check that the theme follows a switch and each library keeps its own backup destination.
3. **Copy and restore.** Use Save library as, edit the copy and reopen the source. The source stays unchanged and its trash stays behind. Restore a ZIP into an existing library and confirm it adds drafts. Open that ZIP and an older JSON backup as new libraries. Compare the text, versions and conversation turns against the fixtures. Verify project exports contain only the selected project.
4. **Check backups.** Check the default Backups folder first. Then point both libraries at one test folder. Save a version, switch and close. Inspect each named latest and dated ZIP by restoring it separately. Confirm the other library's drafts are absent. The automated rotation test checks the 14-copy limit.
5. **Exercise failure and recovery.** Cancel a picker and try a duplicate name. The source must remain available. With the app closed, move the last library folder. Relaunch and check for a warning and fallback to My Writing. Reconnect with Open library and verify the original history. On a disposable copy, test an unavailable backup destination during switching. A failed backup must leave the source open and the previous ZIP readable.
6. **Check presentation.** At 900 x 600 and normal laptop size, try a long name and path. Verify keyboard access to the library picker, action buttons and errors. Check that the website still hides the desktop controls.

Record the commit, OS, installer version, workflow link, fixture, expected and actual outcome, and pass, fail or untested for each check. Link failures to a reproduction and add a regression test when fixing one. Treat lost drafts, a silent empty replacement, mixed libraries or overwritten backups as release blockers.

### Future coverage

Prioritise automated Windows tests of a full process restart, upgrade with existing data, interrupted switching and an unavailable backup drive. For large libraries, measure opening, copying, switching and restoring with realistic conversation histories. Record draft count, total size, elapsed time and peak memory alongside a previous build. A large ZIP test alone cannot establish how much memory a library copy uses. Before changing storage engines, prove that an old backup restores and that reverting to the original store preserves the fixture histories.

## Integration checks for 0.21.0

Run the revision workflow tests below. They also cover importing 0.20.0 copies, declining and accepting a near match, older review verdicts, setting aside and restoring a review, combined changes and reassignment of a pasted reply. Check the remote 0.20.0 version and the preserved local branch are both ancestors of the release. The desktop-v0.21.0 tag triggers the installer workflow.

## Revision checks for 0.19.0

Run `node src/draft-desk/test-revisions.cjs` with jsdom 26 installed. This loads the real interface and runs the fallback editor against synthetic drafts. The Chromium job additionally exercises applying and undoing changes with the bundled editors. Check Write, Feedback, the summary, Sentences and Paragraphs with `node tools/label-review/run.mjs laptop D1 D5 T7 R1 R2 R3`. After a successful visual check, refresh the guide pictures with `node tools/label-review/run.mjs --guide` and recheck the captions.

## Saving checks for 0.18.1

The core tests simulate failed and overlapping writes, including retrying unchanged text and deletions. The Chromium job in GitHub Actions runs `node src/draft-desk/test-storage-browser.mjs` with Playwright. It aborts a draft transaction, checks the warning and the previous stored text, then checks the next edit is saved. Use the Playwright and Chromium installation commands from `.github/workflows/prompt-library-generator-check.yml` to run it locally.

## Commands at a glance

| Command | What it does | Time | Result |
|---|---|---|---|
| `node src/draft-desk/test-core.mjs` | Contract tests: prompt filling, reading replies, sentences, diffs, layout, Word | seconds | `NN Draft Desk tests passed.` |
| `node src/draft-desk/test-ui.mjs` | Screen rules: simple view table, ribbon rules, names, dark colours, the intro and guide pages, fonts, guide pictures | a second | `NN Draft Desk screen tests passed.` |
| `node src/draft-desk/test-release.mjs` | The version, the changelog rules and the installer links | a second | `Draft Desk X.Y.Z release … passed` |
| `node tools/reply-test-kit/run.mjs` | Reads every registered AI reply with Draft Desk's readers, saves the run and compares it with the last (`--check` in CI; `add <file> …` registers a reply) | seconds | a table, and `Reply test kit/runs/…json` |
| `node tools/prompt-tests/run.mjs --check` | Prompt test kit: the cards, sources and built prompts agree (no AI calls; CI runs it, and `tools/prompt-tests/test.mjs`). Without `--check` it sends the test cards to real models within a budget: see `tools/prompt-tests/AI-INSTRUCTIONS.md` | seconds | `Prompt test kit: OK.` |
| `python scripts/library_fingerprint.py` | Checks the prompt libraries are byte-for-byte unchanged | seconds | `Library outputs unchanged (300 files).` |
| `node tools/label-review/run.mjs --size all` | Every screen at four sizes (Draft Desk's 52 detailed screens and the quick set), Steadiness and the review page | about 4 minutes | `Label review/index.html` |
| `.\Copy-to-Website.cmd` | Makes the website copy of those pictures and asks before publishing them to [UI Review](https://markbeachill.github.io/ui-review/) | a minute | `Label review/website/ui-review` |
| `node tools/label-review/run.mjs laptop W` | Restore six fictional assignments and check the working journeys, including W6–W10 for Corrections | varies by browser | the Working review group in `Label review/selection/index.html`, and `fictional-student.zip` beside it |
| `node tools/label-review/run.mjs laptop D` | Just one size and group (or one screen: `laptop D4`) | under a minute | `Label review/selection/index.html` (the full set is left alone) |
| `node tools/label-review/run.mjs --steady` | Just the Steadiness check, at each size | under a minute | the review page's Steadiness view |
| `node tools/label-review/run.mjs --check` | Checks the review's scenes and files without a browser (CI runs it) | seconds | `Checked NN scenes …` |
| `node tools/label-review/run.mjs --guide` | Takes the guide's pictures again and copies them into `docs/draft-desk/img/` | under a minute | `Copied 11 pictures …` |
| `node tools/family-check/run.mjs` | Builds this commit into Draft Desk, Writing Doctor and Sports Reporter, runs their tests and shows the changed screens side by side (needs Playwright; runs on every Draft Desk PR) | about a minute | `Family check/index.html` |
| `cd desktop`, then `npm install`, then `npm start` | Runs the desktop app from the code (Node 22) | a minute the first time | the app opens |
| `npm run smoke` (in `desktop/`) | Opens the real desktop window with a temporary profile and checks the app starts; on Linux without a screen, `xvfb-run -a npm run smoke` | 10–20 s | `Draft Desk smoke test passed: ok …` |
| `npm run check` (in `desktop/`) | Copies the web files into `desktop/web/` and checks nothing is missing | seconds | `desktop/web OK` |
| `cd src/draft-desk/editor`, then `npm install`, then `npm run build` | Rebuilds the vendored CodeMirror editor (Plain text) | a minute | `docs/draft-desk/vendor/codemirror-editor.js` |
| `cd src/draft-desk/milkdown`, then `npm install`, then `npm run build` | Rebuilds the vendored Milkdown editor (Word-like) | a minute | `docs/draft-desk/vendor/milkdown-editor.js` |
| `node src/draft-desk/test-read-aloud-browser.mjs` | Checks Read aloud in a real browser with a stand-in for the built-in voice: progress while it starts, Play and Pause on feedback, Settings, Read aloud | seconds | `ok` lines |
| `node src/draft-desk/test-storage-browser.mjs` | Checks saving in a real browser: the one-time move into IndexedDB, saving and reloading, earlier copies, the storage line in Settings, unconfirmed writes added at the next start, unreadable work kept to one side, the zip backup and Restore, and the draft file (needs Playwright; not in CI) | under a minute | `NN Draft Desk storage tests passed.` |
| `cd src/draft-desk/mammoth`, then `npm install`, then `npm run build` | Copies the pinned mammoth.js (reads Word files) into vendor/ with its licences | seconds | `docs/draft-desk/vendor/mammoth.browser.min.js` |
| `node src/draft-desk/milkdown/test-browser.mjs` | Checks the Word-like writing area in a real browser: drafts open unchanged, positions map exactly, changes give the right Markdown, and Word files (read by mammoth) and Word paste keep tables, footnotes, superscript and pictures as placeholders (needs Playwright; not in CI) | seconds | `NN Word-like editor tests passed.` |

## Which task, when

| You've… | Run |
|---|---|
| changed any Draft Desk code | `test-core.mjs`, `test-ui.mjs`, and `library_fingerprint.py` before and after |
| changed saving, backups or the draft file (`js/store.js`, `js/zip.js`) | `test-core.mjs` and `node src/draft-desk/test-storage-browser.mjs` |
| changed how replies are read (`core.js`, `sentences.js`, `review.js`) or got a real reply from a new chat or model | `node tools/reply-test-kit/run.mjs` (register the reply first with `add`), then `--compare` |
| changed a prompt (library or Draft Desk) and rebuilt | `node tools/prompt-tests/run.mjs --check`; on your computer, a prompt test run (changed prompts go first) |
| changed what a screen looks like | the UI review for that screen (`node tools/label-review/run.mjs laptop D4`, and `dark D4`), then look at it and at the Steadiness view |
| opened a PR that changes a screen | give Mark the page from **Check Draft Desk in all three apps** and wait for his OK before merging |
| added a screen | a `catalog.json` entry (next free id in its group), then the review for it |
| added a button, ribbon group or Settings section | give it a `data-feature` row in `js/features.js`, follow the ribbon rules and the names table (`project-docs/draft-desk.md`), then `test-ui.mjs` |
| changed a screen the guide shows (drafts, draft, Ask steps 1, 2 and 4, paste, feedback, review, versions, options, dark) | `node tools/label-review/run.mjs --guide` (takes the eleven pictures and copies them), and read `guide.html` again |
| changed `desktop/` | `npm run smoke` and `npm run check` in `desktop/` |
| finished a version | the release steps below |

## Making a release

1. Raise the version in `desktop/package.json` and `desktop/package-lock.json` (`npm version X.Y.Z --no-git-tag-version` in `desktop/`).
2. Add an entry at the top of `docs/draft-desk/js/releases.js`: a headline in plain words, the date, and one line per change saying what the student can now do (rules at the top of the file). A release of fixes only is `minor: true`, headline "Minor updates: …".
3. Run `test-release.mjs`, `test-ui.mjs`, `test-core.mjs` and the UI review. For desktop library or storage changes, complete the [library checks](#desktop-library-testing) and record the [Windows results](#windows-release-checklist).
4. After the change is on `main`, publish a GitHub release (tag `vX.Y.Z` or `desktop-vX.Y.Z`: either works). Then raise `FALLBACK` in `js/downloads.js` and the links in `index.html` to it in the next change, so the page starts at a release that exists. The **Build Draft Desk desktop app** workflow builds the Windows and Linux installers, opens the app on both, and attaches them. The intro page offers the new downloads once both files are there. If the release was published before the workflow could attach files, or a run failed, use Actions > Build Draft Desk desktop app > Run workflow with `release_tag` set to the release's tag.

## Before the first time

- Node 22 or later, and Chrome or Edge for the UI review (set `DD_BROWSER` to its path if it is not found). It also needs Python 3.10 or later.
- Python 3 for the library scripts.
- `npm install` in `desktop/` for the desktop app and its smoke test. npm 12 and later run a package's install scripts only if `allowScripts` in `desktop/package.json` lists it: Electron (downloads its program) and electron-winstaller are listed there. If `npm start` says "Electron failed to install correctly", delete `desktop/node_modules/electron` and run `npm install` again; if npm still says scripts were blocked, run `npm install-scripts approve electron electron-winstaller`.
