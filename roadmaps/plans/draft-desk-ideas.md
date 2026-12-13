# Draft Desk: ideas for development

Ideas for Draft Desk (web and desktop) that are not built yet. Nothing here is live behaviour. The current truth is `project-docs/draft-desk.md`. Add new ideas at the end of the list they belong to, with the date and who raised them.

Status words: **idea** (not agreed), **agreed** (Mark wants it, not started), **in progress**, **done** (move a line to `project-docs/draft-desk.md` and delete it here).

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
