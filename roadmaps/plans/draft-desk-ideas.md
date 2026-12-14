# Draft Desk: ideas for development

Ideas for Draft Desk (web and desktop) that are not built yet. Nothing here is live behaviour. The current truth is `project-docs/draft-desk.md`. Add new ideas at the end of the list they belong to, with the date and who raised them.

Status words: **idea** (not agreed), **agreed** (Mark wants it, not started), **in progress**, **done** (move a line to `project-docs/draft-desk.md` and delete it here).

## Next steps (to-do)

- **Give the Drafts page its own look.** Status: agreed next step (raised by Mark, 14 December 2026). The page where you choose which draft to work on is laid out like a draft: it keeps the draft's top bar (title, version badge, Save version) and the File, Draft, Ask AI tutor and other tabs, even though no draft is open. It should be a home page of its own, as ChordMusic's Songs screen is: its own simple header (Draft Desk, Settings), the list or tiles of drafts, **+ New draft** and **Open a file**, and nothing that belongs to one draft. Opening a draft brings in the draft's top bar and tabs; **‹ Drafts** goes back. Check D4 in the UI review before and after. Rough size: small to medium (markup in `app.html`, `#dd-main[data-tab="drafts"]` rules in the CSS, the top bar and tab row hidden in `app.js`).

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

- **Test WT4-S in real chats.** Status: agreed next step. Run its manual test card in ChatGPT, Claude, Gemini and Copilot, including free plans. Keep any reply Draft Desk cannot read as a new fixture in `src/draft-desk/fixtures/`.
- **Check a corrected sentence in Draft Desk.** Status: idea. Before Save to my draft, note which highlighted words are still unchanged. Cheap, but must stay a gentle note, not a block.
- **Send the corrections back for checking.** Status: idea. A "Check my corrections" button that builds a short WT4-S revision prompt with only the fixed sentences (before and after), so the tutor confirms each fix without re-reviewing everything.
- **Explain prompts from the WT4 feedback too.** Status: idea. The Explain this mistake more button (WT5-E) could also be offered from ordinary WT4 feedback, by picking a row of its table.
- **Sentence review for other tools.** Status: idea. The same format could carry WT6 (style) or WT2 notes per sentence. Only worth it once WT4-S is shown to work.
- **Rewrite beside for a selection.** Status: idea (raised by Mark, 13 December 2026, with the translation-tool layout). Today the paragraph mode lists every paragraph of the draft. Options: start it from the right-click menu for one paragraph, or show a word-level comparison of the original and the rewrite before it is used.
- **Compare versions side by side.** Status: idea. Use the same two-column layout to compare any two saved versions from the History tab.

## Desktop app

- **Code-signing the installers.** Status: idea. Today Windows shows SmartScreen and macOS Gatekeeper warns on first open. Signing needs an Apple Developer account (US $99 a year, or the local equivalent) for notarisation and a Windows code-signing certificate, stored as repository secrets. Details are in `project-docs/draft-desk.md` (Desktop app, "Not signed").
- **First real-machine test.** Status: agreed next step. The Windows and Mac installers are built in CI but have not been opened on a real Windows PC or Mac. Check install, first open, saving, copy and paste, the spelling menu and uninstall.
- **First public release.** Status: in progress. Release `v0.1.0` exists on GitHub; once the release workflow change is merged, run Build Draft Desk desktop app by hand with `release_tag` = `v0.1.0` to attach the installers (see `project-docs/draft-desk.md`).
- **Automatic updates.** Status: idea. electron-builder can update from GitHub Releases, but it works best with signed builds. Until then, students download new versions by hand.
- **Save pieces as files in a folder.** Status: idea. The desktop app could keep each piece as Markdown files in a folder the student chooses, instead of the app's internal storage, so work can be backed up with the student's normal files.

## Prompts and testing

- **Real AI-chat testing of the app prompts.** Status: agreed next step. Run the manual test cards in `project-docs/draft-desk.md` for WT3, WT4, WT2 and ST2 in at least ChatGPT, Claude, Gemini and Copilot, including free plans.
- **App test cards in the audit pack.** Status: idea. The audit pack's cards assume the menu route; add cards for app prompts once the manual tests settle.
- **More tools.** Status: idea. Candidates once the pilot is tested: SW3 (AI-use record), AT3 (descriptive vs analytical), WT8 (flow).

## Ideas from ChordMusic

Status: all **idea**, for discussion (raised by Mark, 14 December 2026). Compared ChordMusic 5.67.0 (github.com/markbeachill/chordmusic: `AGENTS.md`, `CHANGELOG.md`, `tools/`, `docs/`, `src/feature-levels.js`) with Draft Desk 0.7.0 (`docs/draft-desk/`, `desktop/`, `tools/ui-review/`, `project-docs/draft-desk.md`). Nothing here changes the prompt libraries or app prompts: every item is app, tooling or docs work.

Sizes: **S** about a day or less, **M** a few days, **L** a week or more.

### Bigger ideas: ChordMusic features turned into writing features

Mark asked for imagination (14 December 2026): these take what ChordMusic does for a player and ask what the same idea does for a student writer. All keep the rules: the student does the writing, nothing from the AI goes into the draft, and nothing here changes the prompt libraries. Listed most promising first.

A. **My Practice → My writing practice.** *ChordMusic:* My Practice has exercises in families, a routine for today, a plan you can edit, progress by day and trends. *Draft Desk:* every WT4-S review already records each mistake with its type. Keep a running list of **the mistakes I keep making** across all drafts (comma splices, apostrophes, tense shifts…), with trends ("8 in Essay 1, 2 in Essay 3"). A short **practice routine** for today drills the top one or two with made-up sentences (as WT5's examples do), never the student's assessed work. This is the strongest idea: it turns one-off feedback into learning over time. **Size: L** (a new app prompt variant for drills, the mistake store, the practice screen).

B. **Practise this song → Work on this draft.** *ChordMusic:* Practise this song builds a plan from the song: its trouble spots, the hard changes, then play it through. The review of it says: start from the real passage, work on what's hard, then play it again in context. *Draft Desk:* **Work on this draft** builds a plan from the draft's feedback: the two or three issues that matter most, each linked to the sentences it is about, with a step to fix it, then **Ask again** on just those paragraphs to check. Close to SW2 (feedback to action plan), but done in the app with ticks. **Size: M.**

C. **Trouble spots → feedback pinned to the draft.** *ChordMusic:* you mark a trouble spot on a line, and karaoke and the practice plan know where it is. *Draft Desk:* each point in the feedback links to the sentence or paragraph it is about: click it and the draft scrolls there and highlights it; a margin marker in the draft shows where feedback is waiting. The WT4-S JSON already gives sentence numbers; for other tools, match quoted phrases. **Size: M.**

D. **Karaoke → Read it aloud.** *ChordMusic:* karaoke highlights each line as the song plays. *Draft Desk:* **Read aloud** reads the student's own draft with the computer's voice (the browser's speech, no AI, nothing sent) and highlights each sentence as it goes. Hearing a draft is the classic way to catch missing words and tangled sentences, and it helps EAL and dyslexic students. Speed control and "read this paragraph". **Size: S–M.**

E. **Music stand → Read-through mode.** *ChordMusic:* the Music stand shows a song a page at a time on an iPad on a stand, with big text. *Draft Desk:* a read-only, full-screen **Read through** that shows one paragraph at a time with the paragraph's role (from WT3-P, if the student asked for it) under it, so the student checks the line of argument without being tempted to tinker. **Size: S.**

F. **Session screen → Tutor session screen.** *ChordMusic:* the Session screen puts the whole song on a TV for a group. *Draft Desk:* for the later classroom stage, a **Show to my tutor** screen: big text, numbered sentences and paragraphs, so a teacher and student (or a class looking at a made-up example) can talk about "paragraph 3, sentence 2". **Size: S–M.**

G. **The Songbook → Practice drafts.** *ChordMusic:* public-domain songs come with the app, so a new user can try everything before adding their own. *Draft Desk:* a few **practice drafts** written for the purpose (a weak paragraph with typical mistakes, a descriptive essay that needs analysis, a muddled structure), at GCSE, A level and university level, so a student can try each tool safely and a teacher can demo it. They also make the UI review and real-chat testing repeatable. **Size: S–M** (writing them is most of the work).

H. **Editions → Draft Desk for school or university.** *ChordMusic:* Guitar or Ukulele Edition sets the starting setup, with an edition link on the website. *Draft Desk:* a first-run choice (**School: GCSE or A level**, **College**, **University**) sets the level default, the tools shown first, the words used ("essay", "assignment", "dissertation") and the practice drafts offered. **Size: S.**

I. **Setlists and songbooks → Assignments and a portfolio.** *ChordMusic:* setlists group songs, and a songbook is a PDF of a setlist. *Draft Desk:* group drafts into an **assignment or module** folder, and export a **portfolio**: the final versions, the version history summary and the AI-use record for each, in one file, for a course that asks how AI was used. Goes well with "show my process" above. **Size: M.**

J. **AI Helper's "what the AI changed or guessed" → "what the tutor wasn't sure about".** *ChordMusic 5.13:* every AI answer ends with a list of what it changed or guessed, so the player can check those spots. *Draft Desk:* feedback can end with **what the tutor was unsure of** (for example "I don't know your marking criteria", "this may be a subject term"), shown as a short list the student checks, which teaches that the tutor can be wrong. This needs an app-pack change (paste-back rules or variant), not a library change. **Size: S–M**, plus real-chat testing.

K. **The website's paste box → paste on the TutorPrompts home page.** *ChordMusic 5.66:* the home page has a paste box that hands the sheet straight to the web player. *Draft Desk:* a box on the Draft Desk intro page (and maybe the TutorPrompts home page): paste a paragraph, choose what you want help with, and Draft Desk opens with it as a new draft on the Ask step. It's the shortest path from "I have a paragraph" to the tutor. Kept in the browser; nothing is sent. **Size: S.**

L. **The microphone → talk it through.** *ChordMusic:* the app listens to the player. *Draft Desk:* **Talk it through** lets a stuck student say what they mean into the computer (the browser's own dictation) into a notes box beside the draft, not the draft, then write it themselves. Speaking first is a known way past a blank page. Check browser support and privacy (some browsers send speech to a server) before going further. **Size: M.**

M. **The sound test kit → a reply test kit.** *ChordMusic 5.63:* recordings are registered, every detector runs on them, and each run's results are kept to compare. *Draft Desk:* register real AI replies (by provider and model) and run Draft Desk's paste-back and WT4-S readers over them, with results per run: which chats keep the format, which break it, and whether a change to the reader helps. It is the tool for the agreed "test WT4-S in real chats" step. **Size: M.**

### Tooling and polish

These are the first list (14 December 2026): smaller, closer to how ChordMusic is built and maintained.

#### High priority

1. **Dark theme.** *ChordMusic:* Settings → App appearance has "Follow Windows (light or dark)", Light and Dark (`general.theme`, `data-theme` on `<html>`, `color-scheme: light dark`). It only changes the screen, never exports or PDFs. *Draft Desk:* the CSS already runs on variables (`--bg`, `--paper`, `--ink`, `--accent`, `--ai` and so on), so most of the work is a `[data-theme="dark"]` palette and a Settings choice (Follow my computer, Light, Dark), defaulting to follow the computer. Then go through the hard-coded colours: version badge, warnings, diff green and red, AI feedback cards, review cards, the CodeMirror editor, the ribbons' tints and the Electron window background (`nativeTheme` in `desktop/main.js`). Downloads (Markdown, Word, records) stay as they are. Add dark captures to the UI review. **Size: M.**
2. **Review notes in the UI review gallery.** *ChordMusic:* each screen under "Look closer" has a notes box; a **Review notes** view lists every note with **Copy all notes**, kept in the browser only. Screens are named by id ("R3 on the iPhone"). *Draft Desk:* the gallery (`tools/ui-review/page.html`) already has ids, sizes, Compare and failure marking, but nowhere to write what you think. Adding the notes box and the copy-all view makes a review something you can hand straight to an AI assistant. **Size: S.**
3. **Written UI review papers with finding ids.** *ChordMusic:* `docs/ui-improvements.md`, `docs/ribbon-review.md` and others review the app from the gallery pictures. Each finding has an id (S1, L2…), says what was seen, where it is in the code, what to change and how to tell it's done; a table records which release did which, and what was left and why. *Draft Desk:* adopt the same habit in `project-docs/` (for example `project-docs/draft-desk-ui-review.md`), starting with a review of 0.7.0 from the gallery. It turns "the new UI" into a checklist that survives between threads. **Size: S** per review.
4. **"When you change a screen" rule for AI assistants.** *ChordMusic:* `AGENTS.md` says run the UI review for any screen you change and add a catalog entry and a step for any new screen, keeping ids stable so reviews from different versions can be compared. *Draft Desk:* add the same rule to `CLAUDE.md` section 3.10 and `tools/ui-review/README.md`. **Size: S.**
5. **Recently deleted, with Undo.** *ChordMusic 5.20:* a deleted song goes to **Recently deleted** for 30 days; **Bring back** restores it with its settings; the message after deleting has **Undo**; desktop has archived songs. *Draft Desk:* **Delete draft** is a browser `confirm()` and permanent. A Recently deleted list on the Drafts page (and Undo straight after) protects a student's whole history from one wrong click. Swap the other `confirm()` boxes (remove feedback, clear logs, go back to a version) for the app's own dialogs at the same time. **Size: S–M.**

#### Medium priority

6. **The names we use, with a test.** *ChordMusic 4.82:* a table in `AGENTS.md` gives one name for each thing ("Earlier versions", not "Versions"; "Export" on desktop, "Download" on the web), and a test keeps the retired names out of the app and guide and checks each "Tab → Button" in the guide is a real button. *Draft Desk:* has already renamed Pieces to Drafts and has Options vs Settings. A short names table in `project-docs/draft-desk.md` (Drafts, version, Save version, Feedback, Paste reply, Options, Settings…) and a check in `src/draft-desk/test-core.mjs` would stop drift. **Size: S.**
7. **Simple view.** *ChordMusic 4.78:* `src/feature-levels.js` is one table of features, each "simple" or "all"; every control carries `data-feature`, the simple view hides "all" controls and greys "all" settings, and Settings lets you change the table. A test checks every ribbon group belongs to a row. *Draft Desk:* students new to it see seven tabs and several ribbons. A simple view could hide, for example, layout controls, Word repair, diagnostics and the less used tools until "Show all features" is ticked. Mark said "no simple view for now" on 13 December, so this needs his go-ahead. **Size: M.**
8. **Easy-to-read font.** *ChordMusic 4.71:* Easy to read uses Atkinson Hyperlegible, bundled with the app (`src/easy-read-fonts.js`), so it looks the same on every computer. *Draft Desk:* the easy-read layout option is Verdana, which isn't on every system. Bundle Atkinson Hyperlegible (SIL Open Font Licence) for the draft and feedback. **Size: S.**
9. **Steadiness check.** *ChordMusic 5.9:* `npm run practice-steady` opens each practice screen, presses Start and lists anything that jumps or spills over; the gallery has a Steadiness view, and the rule is "don't add to that list". *Draft Desk:* the Ask wizard's steps, the progress popup, the Feedback panel and the review's sticky update row are the places a layout jump would show. A smaller version in `tools/ui-review/` could measure them at the three sizes. **Size: M.**
10. **Ribbon layout rules and test.** *ChordMusic 4.53:* the ribbon's rules are written in a comment (groups of large buttons or two-row columns, a label only when a group has more than one setting, groups fold rather than wrap) and `test/ribbon-layout.test.js` checks them; the review looks at every tab in a narrow window too. *Draft Desk:* the File, Draft and Versions ribbons could follow the same written rules, with a markup test, so the laptop (1280 × 720) captures don't wrap. **Size: S–M.**
11. **Pictures for the intro page and a user guide, taken from the app.** *ChordMusic:* `npm run site-pictures` retakes every website picture and the gallery from the app as it is; the user guide uses those pictures and is checked against the screens when they change. *Draft Desk:* the UI review scenes already set up a sample draft. Reuse them to make the pictures on `docs/draft-desk/index.html` and a short student guide ("How to use Draft Desk"), so they never show an old layout. **Size: M.**
12. **Release notes rules.** *ChordMusic:* every release has a CHANGELOG heading with a headline in plain words, a date line, and "Minor updates: …" for small ones (shown greyed on What's new); a test fails without an entry, and a `vNNN` test is added for what changed. *Draft Desk:* `js/releases.js` already feeds the intro page and Settings. Adopt the headline, date and minor-update style, and have `src/draft-desk/test-release.mjs` fail when `desktop/package.json` moves on without a releases entry. **Size: S.**
13. **Desktop smoke test in CI.** *ChordMusic:* `tools/desktop-smoke.js` (`npm run test:desktop`) opens the real Electron window with a temporary profile and checks it loads. *Draft Desk:* CI checks the copied web files but never opens the window. A smoke test would catch a broken `app://local/` load or preload before installers are built. **Size: S–M.**
14. **A maintenance tasks page.** *ChordMusic:* `docs/how-to/maintenance-tasks.md` has "commands at a glance" (what each does, how long, where the result goes) and "which task, when" ("changed what a screen looks like → run the UI review"). *Draft Desk:* the commands are spread across `CLAUDE.md`, `project-docs/draft-desk.md` and the UI review README. One page in `project-docs/` would help Mark run things on Windows (one command per line in PowerShell). **Size: S.**

#### Lower priority or later

15. **Help key.** *ChordMusic:* F1 opens How to write songs, and the user guide is a button in the app. *Draft Desk:* a Help button and F1 that open the student guide (item 11) or a short page on the tools and the paste-back. **Size: S** once the guide exists.
16. **Back up everything in one file, and sync.** *ChordMusic 5.21:* one-file backup on every device, and Dropbox sync for setlists. *Draft Desk:* already has **Back up all drafts**. Sync through a student's own cloud folder would help students who move between computers, but it touches privacy and safeguarding, so it goes after "Save pieces as files in a folder" (Desktop app, above). **Size: L.**
17. **Website style rules and check.** *ChordMusic:* the website is a manual and a download page with written rules (four text sizes, system font, no decoration, one column) and `npm run site-check` (titles, descriptions, one h1, alt text, links, sitemap). *Draft Desk:* only `docs/draft-desk/index.html` is Draft Desk's; the rest is the TutorPrompts site, which is outside Draft Desk work. Worth a separate discussion for the whole site. **Size: M.**

**Not carried over:** phone and iPhone layouts (Draft Desk is for laptops and desktops), the microphone and practice features, and the shared desktop/web fragment syncing (Draft Desk's desktop app already loads the same web files).
