# Draft Desk: ideas for development

Ideas for Draft Desk (web and desktop) that are not built yet. Nothing here is live behaviour. The current truth is `project-docs/draft-desk.md`. Add new ideas at the end of the list they belong to, with the date and who raised them.

Status words: **idea** (not agreed), **agreed** (Mark wants it, not started), **in progress**, **done** (move a line to `project-docs/draft-desk.md` and delete it here).

## Next steps (to-do)

The project-wide to-do list is in `roadmaps/README.md` (updated 16 December 2026). This file keeps the ideas.

## Writing area: tables, footnotes and the Word-like editor

The switchable writing area (Plain text or Word-like, a trial), tables and footnotes on paste, opening .docx files and the Word download are built (PR 22 and PR 23; current truth: `project-docs/draft-desk.md`, "The writing area"). Ideas for afterwards:

- **Add a table or a footnote by hand.** Status: idea. Today tables and footnotes only arrive by pasting or opening a Word file; there is no ribbon button or menu item to insert one. Mark sees tables and footnotes as the key university-level needs (15 December 2026).
- **Review changes before "Update your draft".** Status: offered, not agreed. In the Word-like writing area, borrow Milkdown's change review so the student sees each edit from the Review tab before the draft is updated.
- **Show a direct reply as it arrives.** Status: offered, not agreed. Stream the reply in direct mode instead of waiting for the whole answer.
- **Try a real Word editor.** Status: back burner (Mark, 17 December 2026: too complicated for what it gives; Word load and save already keep the document's information). Staged plan kept in `draft-desk-word-and-storage-plan.md`. Test an editor that works on Word files directly against the Word-like writing area, with footnotes and tables first: Docxodus (MIT, WebAssembly), WordInWeb (MIT, tracked changes, comments and footnotes, but very small), docen (MIT, not yet stable), docx-editor (Apache 2.0 core, tracked changes in a paid package) or Revise's SDK (closed, free for accredited schools). Nothing mature and MIT yet; try Docxodus, WordInWeb and docen first. A smaller first step: use Docxodus's compare engine only to download a Word file showing the writer's own changes between two versions as tracked changes. Findings and licences: `audiences-and-specialist-libraries.md`, section 10.
- **Keep the editors up to date.** Status: offered, not agreed. A monthly dependency update alert for the vendored CodeMirror and Milkdown builds, and the Milkdown browser test added to CI.

## Feedback

- **Explain this more on every feedback card.** Status: idea (proposed 16 December 2026; Mark: not yet). Today only Review > Sentences has "Explain this mistake more" (WT5-E). Goes with "Explain prompts from the WT4 feedback too" below.

## Writing-process history ("show my process")

Status: idea (raised by Mark, 12 December 2026).

**The question.** Google Docs keeps a revision history, and some students use it at school or university to show they wrote a piece themselves. Could Draft Desk do something similar?

**What would be easy.** Draft Desk already saves the draft at every AI step and when the student clicks Save a version. A basic history would add:

- an automatic snapshot every minute or so while the student is typing (only when the text has changed), plus the existing snapshots at each AI step;
- a timeline slider on the History tab that replays the draft growing, with a before-and-after view of any two points;
- a marker in the timeline for large pastes (for example more than 200 characters at once), so pasted text is visible rather than hidden;
- the history included in the AI-use record export, as a summary (number of sessions, time spent, words typed versus pasted) with the full snapshots in the JSON backup.

**Pros**

- It shows the writing process, which fits the toolkit's tutor-not-ghost-writer stance and the existing AI-use record.
- It stays private on the student's own computer: no account and no server.
- It helps the student too: they can go back to an earlier version or see how a paragraph developed.

**Cons**

- It is not proof of authorship. Without a server, a determined student could edit or fake a local history. Chaining the snapshots with hashes (each snapshot stores the hash of the one before) makes tampering detectable but not impossible. Google's history carries weight because Google holds it, not the student.
- Someone can still type out AI-written text by hand, and the history will look genuine.
- Storage grows over a long piece. Snapshots should store differences, not full copies, and old ones may need thinning (for example keep one per ten minutes after a day).
- Framed badly, it can feel like surveillance.

**Suggested approach.** Build it as a "show my process" feature for the student's own benefit and for honest sharing, and do not describe it as proof. Wording on the page and in the export should say that the history is kept on the student's computer and can be shared if their course asks how they worked. Only the student decides whether to share it. Teacher-verifiable history would need a server (or a school's own platform) and is out of scope for a browser-only app.

**Rough size.** Medium: snapshot storage with differences, a timeline UI, export changes and tests. The contract with the app prompts does not change.

## Review and correct (sentence review and rewrite beside)

Built as a pilot in December 2026 (current truth: `project-docs/draft-desk.md`, "Review and correct"). Ideas for afterwards:

- **Test WT4-S in real chats.** Status: agreed next step. Run its manual test card in ChatGPT, Claude, Gemini and Copilot, including free plans, on a practice draft. Register every reply with the reply test kit (`node tools/reply-test-kit/run.mjs add …`), and mark any Draft Desk cannot read with `known`.
- **Check a corrected sentence in Draft Desk.** Status: idea. Before Save to my draft, note which highlighted words are still unchanged. Cheap, but must stay a gentle note, not a block.
- **Send the corrections back for checking.** Status: idea. A "Check my corrections" button that builds a short WT4-S revision prompt with only the fixed sentences (before and after), so the tutor confirms each fix without re-reviewing everything.
- **Explain prompts from the WT4 feedback too.** Status: idea. The Explain this mistake more button (WT5-E) could also be offered from ordinary WT4 feedback, by picking a row of its table.
- **Sentence review for other tools.** Status: idea. The same format could carry WT6 (style) or WT2 notes per sentence. Only worth it once WT4-S is shown to work.
- **Rewrite beside for a selection.** Status: idea (raised by Mark, 13 December 2026, with the translation-tool layout). Today the paragraph mode lists every paragraph of the draft. Options: start it from the right-click menu for one paragraph, or show a word-level comparison of the original and the rewrite before it is used.
- **Compare versions side by side.** Status: idea. Use the same two-column layout to compare any two saved versions from the History tab.

## Desktop app

- **Code-signing the installers.** Status: idea. Today Windows shows SmartScreen on first open (there is no Mac build during early development). Signing needs an Apple Developer account (US $99 a year, or the local equivalent) for notarisation and a Windows code-signing certificate, stored as repository secrets. Details are in `project-docs/draft-desk.md` (Desktop app, "Not signed").
- **First real-machine test.** Status: agreed next step. The Windows and Mac installers are built in CI but have not been opened on a real Windows PC or Mac. Check install, first open, saving, copy and paste, the spelling menu and uninstall.
- **First public release.** Status: in progress. Release `v0.1.0` exists on GitHub; once the release workflow change is merged, run Build Draft Desk desktop app by hand with `release_tag` = `v0.1.0` to attach the installers (see `project-docs/draft-desk.md`).
- **Automatic updates.** Status: idea. electron-builder can update from GitHub Releases, but it works best with signed builds. Until then, students download new versions by hand.
- **Save pieces as files in a folder.** Status: idea. The desktop app could keep each piece as Markdown files in a folder the student chooses, instead of the app's internal storage, so work can be backed up with the student's normal files.

## Prompts and testing

- **Real AI-chat testing of the app prompts.** Status: agreed next step. Run the manual test cards in `project-docs/draft-desk.md` for WT3, WT4, WT2 and ST2 in at least ChatGPT, Claude, Gemini and Copilot, including free plans.
- **App test cards in the audit pack.** Status: idea. The audit pack's cards assume the menu route; add cards for app prompts once the manual tests settle.
- **Trim single-tool libraries the same way.** Status: agreed for later (Mark, 15 December 2026). Each single-tool library holds one tool but still carries all four tool-mode blocks of the global rules. A per-pack setting could keep only that tool's mode, as Draft Desk prompts already do (`TOOL MODE` labels). It changes published library files and their fingerprints, so do it as a deliberate library change with the next library release, not as Draft Desk work. Single-tool libraries keep their `LIBRARY ONLY` text, because they still have a menu.
- **More tools.** Status: idea. Candidates once the pilot is tested: SW3 (AI-use record), AT3 (descriptive vs analytical), WT8 (flow).

## Ideas from ChordMusic

Status: all **idea**, for discussion (raised by Mark, 14 December 2026). Compared ChordMusic 5.67.0 (github.com/markbeachill/chordmusic: `AGENTS.md`, `CHANGELOG.md`, `tools/`, `docs/`, `src/feature-levels.js`) with Draft Desk 0.7.0 (`docs/draft-desk/`, `desktop/`, `tools/ui-review/`, `project-docs/draft-desk.md`). Nothing here changes the prompt libraries or app prompts: every item is app, tooling or docs work.

Sizes: **S** about a day or less, **M** a few days, **L** a week or more.

### Bigger ideas: ChordMusic features turned into writing features

Mark asked for imagination (14 December 2026): these take what ChordMusic does for a player and ask what the same idea does for a student writer. **D (Read it aloud), G (Practice drafts), K (the paste box) and M (the reply test kit) are done** in Draft Desk 0.12.0 (Mark, 14 December 2026): see `project-docs/draft-desk.md`, "Read aloud, practice drafts and the paste box" and "Reply test kit". All keep the rules: the student does the writing, nothing from the AI goes into the draft, and nothing here changes the prompt libraries. Listed most promising first.

A. **My Practice → My writing practice.** *ChordMusic:* My Practice has exercises in families, a routine for today, a plan you can edit, progress by day and trends. *Draft Desk:* every WT4-S review already records each mistake with its type. Keep a running list of **the mistakes I keep making** across all drafts (comma splices, apostrophes, tense shifts…), with trends ("8 in Essay 1, 2 in Essay 3"). A short **practice routine** for today drills the top one or two with made-up sentences (as WT5's examples do), never the student's assessed work. This is the strongest idea: it turns one-off feedback into learning over time. **Size: L** (a new app prompt variant for drills, the mistake store, the practice screen).

B. **Practise this song → Work on this draft.** *ChordMusic:* Practise this song builds a plan from the song: its trouble spots, the hard changes, then play it through. The review of it says: start from the real passage, work on what's hard, then play it again in context. *Draft Desk:* **Work on this draft** builds a plan from the draft's feedback: the two or three issues that matter most, each linked to the sentences it is about, with a step to fix it, then **Ask again** on just those paragraphs to check. Close to SW2 (feedback to action plan), but done in the app with ticks. **Size: M.**

C. **Trouble spots → feedback pinned to the draft.** *ChordMusic:* you mark a trouble spot on a line, and karaoke and the practice plan know where it is. *Draft Desk:* each point in the feedback links to the sentence or paragraph it is about: click it and the draft scrolls there and highlights it; a margin marker in the draft shows where feedback is waiting. The WT4-S JSON already gives sentence numbers; for other tools, match quoted phrases. **Size: M.**

E. **Music stand → Read-through mode.** *ChordMusic:* the Music stand shows a song a page at a time on an iPad on a stand, with big text. *Draft Desk:* a read-only, full-screen **Read through** that shows one paragraph at a time with the paragraph's role (from WT3-P, if the student asked for it) under it, so the student checks the line of argument without being tempted to tinker. **Size: S.**

F. **Session screen → Tutor session screen.** *ChordMusic:* the Session screen puts the whole song on a TV for a group. *Draft Desk:* for the later classroom stage, a **Show to my tutor** screen: big text, numbered sentences and paragraphs, so a teacher and student (or a class looking at a made-up example) can talk about "paragraph 3, sentence 2". **Size: S–M.**

H. **Editions → Draft Desk for school or university.** *Partly done:* the level list (School age 14 to 16, School age 16 to 18, University, Postgraduate, Work, Writer) with a default level in Settings arrived in 0.15.0 (PR 27). Still open: the tools shown first, the words used and the practice drafts offered by level. *ChordMusic:* Guitar or Ukulele Edition sets the starting setup, with an edition link on the website. *Draft Desk:* a first-run choice (**School: GCSE or A level**, **College**, **University**) sets the level default, the tools shown first, the words used ("essay", "assignment", "dissertation") and the practice drafts offered. **Size: S.**

I. **Setlists and songbooks → Assignments and a portfolio.** *ChordMusic:* setlists group songs, and a songbook is a PDF of a setlist. *Draft Desk:* group drafts into an **assignment or module** folder, and export a **portfolio**: the final versions, the version history summary and the AI-use record for each, in one file, for a course that asks how AI was used. Goes well with "show my process" above. **Size: M.**

J. **AI Helper's "what the AI changed or guessed" → "what the tutor wasn't sure about".** *ChordMusic 5.13:* every AI answer ends with a list of what it changed or guessed, so the player can check those spots. *Draft Desk:* feedback can end with **what the tutor was unsure of** (for example "I don't know your marking criteria", "this may be a subject term"), shown as a short list the student checks, which teaches that the tutor can be wrong. This needs an app-pack change (paste-back rules or variant), not a library change. **Size: S–M**, plus real-chat testing.

L. **The microphone → talk it through.** *ChordMusic:* the app listens to the player. *Draft Desk:* **Talk it through** lets a stuck student say what they mean into the computer (the browser's own dictation) into a notes box beside the draft, not the draft, then write it themselves. Speaking first is a known way past a blank page. Check browser support and privacy (some browsers send speech to a server) before going further. **Size: M.**


### Tooling and polish

Status: **done** in Draft Desk 0.8.0 (Mark: "do all the tooling and polish changes", 14 December 2026). The current truth is `project-docs/draft-desk.md` ("Screen: home page, dark theme, simple view, help", "The names we use"), `project-docs/draft-desk-tasks.md` and `tools/ui-review/README.md`. Built: dark theme; review notes, dark captures and a Steadiness check in the UI review; written UI review papers (`project-docs/draft-desk-ui-review.md`); the "when you change a screen" rule in `CLAUDE.md`; Recently deleted with Undo and app message boxes; the names table and test; the simple view as an empty frame (Mark: later for a parent to restrict features and settings, empty for now); the bundled Atkinson Hyperlegible Next font; ribbon layout rules and test; the student guide with pictures from the UI review, and Help (F1); release notes rules and test; a desktop smoke test in CI; the maintenance tasks page; a check of the intro and guide pages; automatic backup to a folder in the desktop app (the first step towards sync).

Still open from that list:

- **Simple view for parents.** Status: idea. Choose what to hide, settings included, and lock it (for example with a parent PIN), now that the frame exists.
- **Sync between computers.** Status: idea. Automatic backup to a cloud folder covers one direction; real sync (merging two computers' changes) is still a later step, after "Save pieces as files in a folder".
- **Website style rules for the whole TutorPrompts site.** Status: idea. Only the Draft Desk intro and guide pages are checked now.

**Not carried over:** phone and iPhone layouts (Draft Desk is for laptops and desktops), the microphone and practice features, and the shared desktop/web fragment syncing (Draft Desk's desktop app already loads the same web files).

## Libraries and storage

A library could contain several projects, their writing, saved versions, conversations and test evidence. One person might maintain a writing library and a separate prompt-testing library with many runs against the same source. Choose a library from Drafts, show its name throughout, and reopen the last one. Loading only its catalogue would bound startup and backup work. Keep personal sign-in details and machine-specific folder preferences outside portable libraries.

Start by testing the existing project backup workflow. If people mainly want to put finished projects away, consider an archive action that verifies a restorable copy before offering to remove anything. Export alone must never remove work. If people regularly switch between independent sets of projects, prototype Create library, Open library, Recent libraries and Copy project to library. Distinguish opening from merging. Preserve draft identities and conversation links, preview conflicts and leave the source untouched. Avoid two writers or live editing of a database in a synchronised folder.

**Stage 2 candidate.** A native SQLite file per desktop library could support indexed searches and comparisons without loading other libraries. Require restoration tests, separate verified snapshots, transactional migration and a way back to the original store. Compare this with separate IndexedDB collections before committing.

**Stage 3 candidate.** Browser users could keep named libraries in browser storage and exchange portable files with the desktop app. Evaluate SQLite WASM only after verifying hosting, safe tab handover, storage eviction and recovery with real browsers. A browser using IndexedDB could still open the same interchange format. No requirement for accounts or a remote service.
