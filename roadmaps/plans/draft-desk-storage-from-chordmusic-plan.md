# Draft Desk: a staged plan for reusing ChordMusic's storage

Status: **plan only** (asked for by Mark, 17 December 2026). Nothing here is built, and no stage starts until Mark says so. It replaces the storage stages of `draft-desk-word-and-storage-plan.md` (A0, A2 to A4), whose Word track is now on the back burner. The comparison it builds on is in `audiences-and-specialist-libraries.md`, section 12.3a. Checked against `main` of this repository (Draft Desk 0.16.0) and `markbeachill/chordmusic` (5.67.0).

None of these stages touch the prompt libraries, the app prompts or what the tutor teaches, so none needs the library sign-off. The library fingerprint check should stay unchanged throughout.

## In short

- **Draft Desk keeps everything in one browser storage block** (`localStorage`, key `draftDesk.v1`): every draft, version, request, reply, Recently deleted and setting. It is rewritten in full on every save, and browsers allow about 5 MB. Text alone fits for now (a 10,000-word draft with 20 versions and its replies is about 1 to 2 MB), but one heavy user, or one large paste, can fill it, and then saving stops.
- **ChordMusic has already solved the same problem**: safe saves, IndexedDB on the web with a one-time move from `localStorage`, a folder per song on the desktop, zip files for sharing, and cloud sync that keeps both copies when both sides changed.
- **The plan takes these in order of value for effort.** The first four stages give Draft Desk room and safety with no Word work at all, and each stands on its own:
  1. **Safer saves** (small): the desktop backup written ChordMusic's way, the browser asked to keep Draft Desk's data, and a storage gauge in Settings.
  2. **IndexedDB, one record per draft** (medium): room for hundreds of megabytes, saves that write only the draft that changed, a one-time automatic move. This is the main win.
  3. **Zip backups and a shareable draft file** (small to medium): one file per draft to send to a teacher or another computer, and backups that a person can open.
  4. **An automatic safety copy of the text** (small): a short, pruned undo net between saved versions. Saved versions and AI replies are never pruned.
- **Later, only if wanted:** a folder per draft on the desktop (5), sync through a cloud folder with keep-both (6), and packs of drafts (7).

## What Draft Desk gets without any Word work

| Gain | From stage |
| --- | --- |
| No more "storage may be full" for ordinary use | 2 |
| Saving stays fast as drafts and histories grow | 2 |
| One damaged draft cannot spoil the others | 2 |
| Less risk of the browser clearing Draft Desk's data on its own | 1 |
| A desktop backup that survives a crash or a busy OneDrive file | 1 |
| A student can see how full their storage is | 1 |
| Send one draft, with or without its history, to a teacher or another computer | 3 |
| Backups that can be opened and read without Draft Desk | 3 |
| Get back text lost between versions (a bad paste, an accidental delete) | 4 |

If the Word work is ever picked up again, stage 2 is also where images and the original Word file would be stored, once each.

## Stage 1. Safer saves (small)

**What happens.**

- **Desktop backup written ChordMusic's way.** Draft Desk's automatic backup (`desktop/main.js`) already writes a temporary file and renames it, but with a fixed temporary name and no retry. Copy ChordMusic's `src/safe-write.js` (49 lines): a unique temporary name, retry while Windows, OneDrive or antivirus holds the file, and plain-English error messages ("the disk is full", "in use by another program").
- **Never save an empty store over a full one.** ChordMusic refuses to save an empty song over one with words in it. Draft Desk's version: refuse to write a store with no drafts over one that has drafts, unless the student has just deleted the last draft themselves. This guards against a failed load being saved back.
- **Ask the browser to keep the data.** Call `navigator.storage.persist()` once, as ChordMusic does. Chrome and Edge usually grant it silently for a site in regular use; Firefox may ask; Safari still clears website data after a long period without use, which the intro page should say.
- **A storage gauge in Settings.** "Draft Desk is using 1.2 MB" from `navigator.storage.estimate()` and the size of the store, with a warning before it gets close to the limit rather than after a save fails.

**Student sees:** a line in Settings showing how much space Draft Desk uses; plainer messages if a backup cannot be written. Nothing else.

**Risk:** very low. Each part is a few lines and already tested in ChordMusic.

**Decisions before it starts:** none.

## Stage 2. IndexedDB, one record per draft (medium; the main win)

**What happens.**

- **A small storage layer** inside `app.js` (or a new `js/store.js`, pure apart from the browser calls) that every save and load goes through, as `editor.js` does for the writing areas.
- **Behind it, IndexedDB:** one record for settings and the list of drafts, one record per draft (text, versions, requests and replies), and one record per item in Recently deleted. A save writes only the record that changed. Use ChordMusic's store as the model (`web/app.html`, from 4.45: open, all, put, delete).
- **The same on the desktop.** The desktop app runs the same web code in Electron, where IndexedDB works the same way. One back end for both keeps the work to one stage; a real folder per draft is stage 5 and optional.
- **A one-time move,** as ChordMusic did from `localStorage`: copy `draftDesk.v1` across, check every draft arrived, mark the move as done, and **keep the old block** until Draft Desk has opened successfully from IndexedDB at least twice. If IndexedDB is not available (some private-browsing modes), stay on `localStorage` as today and say so in Settings.
- **One tab at a time:** the warning Draft Desk already shows when it is open in two tabs stays; with IndexedDB it should use a `BroadcastChannel` message instead of the `storage` event.
- **Versions, requests and replies are add-only.** The storage layer has no call that prunes them. Only Recently deleted is ever cleared, as today, after its set number of days.

**Student sees:** nothing different, except that "storage may be full" stops appearing and large drafts save as quickly as small ones.

**Risks:**
- **The move is the riskiest step in the whole plan.** Mitigation: keep the old block; test with real backups first (Mark's own, on his own computer, figures only); a Node test that runs the same script of saves and loads against both back ends.
- **Backup and Restore** must read from the new store; Restore must still accept every old `.json` backup.
- **Code style:** ChordMusic's code is Node modules; Draft Desk's `js/` files are plain browser scripts. Reused code is copied and adapted, not imported, and each copy notes where it came from.

**Decisions before it starts:** S1 (how long to keep the old `localStorage` block after the move).

## Stage 3. Zip backups and a shareable draft file (small to medium)

**What happens.**

- **Backups as a zip** that a person can open: a folder per draft with `draft.md` (the current text), `versions/v0.md`, `v1.md` …, `history.jsonl` (requests and replies, one per line) and `draft.json` (title, level, options), plus `settings.json`. Draft Desk already has its own small zip writer (`js/docx.js`) and reader (`js/word.js`, using the browser's `DecompressionStream`, as ChordMusic's `song-files.js` does), so no new library is needed. ChordMusic's `zip.js` is the model for tidying them into one shared helper.
- **Restore** reads the zip, and still reads old `.json` backups.
- **The desktop automatic backup** writes the same zip (one current copy and one a day, as now).
- **One draft as one file** (File menu, "Send this draft"): the same layout for a single draft, so it can go to a teacher or another computer and be opened there with "Open a draft file". The student chooses **text only** or **with its history** (versions, requests and replies, which is the AI-use record). Opening a draft that is already there keeps both and says so (ChordMusic's keep-both rule).

**Student sees:** backups become a `.zip` they can open in Explorer or Finder; a new way to send one draft, with a clear choice about whether its history goes too.

**Risks:** low. The history may hold personal writing and AI conversations, so the default should be text only, and the choice should be plain.

**Decisions before it starts:** S2 (the file name for one draft: `.draftdesk`, which opens in Draft Desk, or plain `.zip`, which opens anywhere; ChordMusic uses its own `.ukelib` name for a zip), S3 (the default when sending a draft: text only, or with history).

## Stage 4. An automatic safety copy of the text (small)

**What happens.** ChordMusic keeps the last 20 copies of a song in its `.history` folder, one per save, as an undo net. Draft Desk's saved versions (v0, v1 …) are different: they are made on purpose and are part of the AI-use record, so they are never pruned. Between two versions, though, nothing protects against a bad paste or an accidental delete that has since been saved. Stage 4 adds a short, separate safety net: a copy of the draft's text every few minutes of editing, the last 20 kept per draft, shown under Versions as "Earlier copies (kept for a short time)", with Restore as a new version.

**Student sees:** an "Earlier copies" list under Versions, kept apart from their saved versions.

**Risks:** confusing the two kinds of copy. Mitigation: different names, kept apart on screen, and earlier copies never appear in the report, the AI-use record or comparisons unless the student restores one as a version.

**Decisions before it starts:** S4 (wanted at all? And how many copies, how often).

## Stage 5. A folder per draft on the desktop (medium to large; optional)

**What happens.** ChordMusic's desktop layout, for Draft Desk: a Drafts folder the student chooses, each draft a folder named by its title, with the same files as a stage 3 backup (`draft.md`, `draft.json`, `versions/`, `history.jsonl`, `exports/`). Saves use stage 1's safe write. The main process refuses any path outside the chosen Drafts folder (ChordMusic checks only the file name; Draft Desk should go further). A second back end behind stage 2's storage layer, so nothing else changes.

**Student sees:** their drafts as ordinary folders they can see, copy and back up with their other files; a OneDrive or Dropbox folder syncs them with no extra work.

**Value now:** mostly visibility and natural backup. Stage 2 already gives the room, so this stage is worth doing only if Mark wants students to see their drafts as files.

**Risks:** students renaming or moving folders by hand; two computers changing one draft through a cloud folder (needs stage 6's keep-both rule); a second migration.

**Decisions before it starts:** S5 (do it at all, and whether it replaces or sits beside the automatic backup).

## Stage 6. Sync with keep-both (large; only after stage 5)

**What happens.** ChordMusic's `cloud-sync.js` lets its web player read and write the desktop's songs folder in Dropbox. Each song remembers a fingerprint from its last sync, so the plan knows which side changed: only there (bring it in), only here (send it), or both (keep both, and say so). For Draft Desk, the cheap half is the **rule and the fingerprints** for drafts in a synced folder (stage 5), so a draft changed on two computers is never silently overwritten. The expensive half is **website access to a cloud drive**, which needs a Dropbox (or OneDrive) app registration, sign-in, and a hard look at sending students' writing, often under-18s', through another service.

**Student sees:** the same drafts on the website and the desktop app; a note when both changed ("kept both copies").

**Risks:** sign-in and app review; privacy; one more thing to keep working.

**Decisions before it starts:** S6 (only the keep-both rule for a synced desktop folder, or website sync too, and through which drive).

## Stage 7. Packs of drafts (small, once stage 3 exists; idea only)

**What happens.** ChordMusic shares a library of songs as one `.ukelib` file, a plain zip of song folders. For Draft Desk, a pack could be a set of drafts: a teacher's practice drafts for a class, or a set of task briefs, opened in one go. The practice drafts (`js/practice.js`) could also ship this way rather than in code.

**Student sees:** "Open a pack" adds several drafts at once.

**Risks:** low. Never for real student work going the other way in bulk.

**Decisions before it starts:** S7 (wanted at all?).

## Not taken from ChordMusic

- **Pruning saved versions,** as ChordMusic prunes `.history`: versions, requests and replies are the student's record of how they used AI.
- **ChordMusic's backup format** (one JSON of every song): Draft Desk moves straight to the zip in stage 3.
- **Its song settings files** (`song.ini`): Draft Desk uses JSON for its own settings.

## Order and size

| Stage | Needs | Size | Value | Visible to students |
| --- | --- | --- | --- | --- |
| 1 Safer saves | none | small | medium | a little |
| 2 IndexedDB | none (1 helps) | medium | high | no, except no more "storage full" |
| 3 Zip backups and a draft file | 2 | small to medium | medium to high | yes |
| 4 Safety copies | 2 | small | medium | yes |
| 5 Desktop folder per draft | 1, 2, 3 | medium to large | low to medium | yes |
| 6 Sync with keep-both | 5 | large | low for now | yes |
| 7 Packs | 3 | small | low | yes |

Each of stages 1 to 4 would be one pull request and a Draft Desk minor version, with the UI review run for any screen it changes and the guide's pictures retaken where Settings or Versions change.

## Decisions for Mark

| # | Decision | Needed before | Suggested answer |
| --- | --- | --- | --- |
| S0 | Agree the order: 1, 2, 3, 4, and 5 to 7 only if wanted later | stage 1 | Yes |
| S1 | How long to keep the old storage block after the move | stage 2 | Until two successful opens, then a further 30 days |
| S2 | File name for one draft | stage 3 | `.draftdesk` (a zip inside), with "Open a draft file" also taking `.zip` |
| S3 | Default when sending a draft | stage 3 | Text only; history only when the student ticks it |
| S4 | Short-lived safety copies between versions | stage 4 | Yes, last 20 per draft, every 5 minutes of editing |
| S5 | A visible folder per draft on the desktop | stage 5 | Not yet; revisit after stage 3 |
| S6 | Sync | stage 6 | Not now; if ever, the keep-both rule first |
| S7 | Packs of drafts | stage 7 | Not now |

None of these needs the library sign-off: no prompt text or teaching behaviour changes.
