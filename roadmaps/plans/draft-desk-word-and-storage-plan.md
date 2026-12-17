# Draft Desk: a staged plan for Word support, storage and what comes after

Status: **plan only** (asked for by Mark, 17 December 2026).

**Update, 17 December 2026: the Word track (A1 and A5 to A7, and the Word parts of section 1) is on the back burner.** Mark: it is "too complicated for what we get". Draft Desk already loads and saves Word files while keeping the document's information, and "we can live without this". The storage stages (A0, A2 to A4) carry on in a separate plan, `draft-desk-storage-from-chordmusic-plan.md`, which reuses what ChordMusic already does. Track B below is unchanged. Everything else here is kept as a record, in case the Word work is picked up again. Nothing here is built, and no stage starts until Mark says so. It pulls together the discussion in `audiences-and-specialist-libraries.md` (sections 9 to 12, including 12.3a on ChordMusic), `draft-desk-ideas.md` ("Try a real Word editor") and `draft-desk-and-chat-libraries.md` (section 8), plus Mark's new idea of a small shared library for formatting snippets. Checked against `main` (toolkit 4.5.0, Draft Desk 0.16.0) and `markbeachill/chordmusic` (5.67.0). The current truth for Draft Desk stays `project-docs/draft-desk.md`.

Decisions marked **⚑ sign-off** need Mark's agreement under the project rules (a change to the prompt libraries, or Draft Desk-only text that changes teaching behaviour, shown to him as HTML prompt diffs). Everything else is an ordinary choice: a thread can propose a default and go ahead once Mark has seen it.

## In short

- **Main track (A): Word and storage, in eight stages.** Measure, then a shared formatting library, then a storage layer, then real folders on the desktop and IndexedDB on the website, then images and the original Word file, then a lossless Word save, and only then a trial of a real Word editor as a view.
- **Scope of Word support: open, edit, view and save. Agreed, with two additions and one firm line.** The additions: Word formatting must survive the small boxes and paste too (Mark's snippet library, stage A1), and Draft Desk must keep the student's original Word file so a save does not throw away what it cannot show (stage A5). The line: **the AI never edits inside the document**, not as text, not as tracked changes. Whether tutor feedback may go into a downloaded Word file as *comments* is a separate decision for Mark (D8).
- **What the AI receives never changes.** Whatever the writing area or file type, a request carries Markdown text: WT4-S numbers sentences `[S1]`, other tools may number paragraphs `[P1]`, tracked changes are sent as accepted, comments are left out and footnotes follow the text as notes. Every stage below keeps that true.
- **Later track (B): the rest of today's discussion,** in an order that does not block track A: the level grid, a variant register, alternative wordings for Work and Writer (a library change, ⚑ sign-off), Reflective Writer as a second collection sharing machinery not prompt text, a connector (MCP) route, and the market re-scan in March 2027.
- **Every stage stands alone.** Stopping after any one leaves Draft Desk better than before and nothing half-built in front of students.

## 1. The scope question: is "load, edit, view and save" enough?

Mark asked whether, at an overall level, Word support means loading, editing, viewing and saving, and no more. **Yes, that is the right boundary**, because Draft Desk's principle is that the writer makes every change and the tutor's words stay beside the draft. A Word editor is a better place to write and a better file to keep, not a new way for the AI to act.

What that covers:

| Part | What it means for the student | Where in the plan |
| --- | --- | --- |
| **Load** | Open a `.docx` and see everything: headings, tables, footnotes, images, superscript, and the teacher's comments. Nothing silently dropped. | A1, A5 |
| **Edit** | Write and revise in Draft Desk's writing area (Plain text, Word-like, later a Word view), with the same formatting in the small edit boxes (sentence review, rewrite beside) as in the main area. | A1, A7 |
| **View** | See the work roughly as it will be marked: footnotes at the foot, tables and figures in place, the student's own tracked changes shown or hidden. | A5, A7 |
| **Save** | Save back to Word without losing what Draft Desk could not show (styles, headers, comments, layout), and keep every version and AI reply safely, however large the draft. | A2 to A6 |

Two things the question did not name, which the plan adds because load and save do not work without them:

1. **Consistent formatting everywhere (A1).** Today the main writing area, paste, `.docx` open and the Word download each convert formatting their own way, and the small boxes show raw Markdown (`**bold**`, `[^1]`). Superscript and subscript are not held at all: x² pasted from Word becomes x2. Mark's snippet library fixes this once for everything.
2. **Somewhere to keep big things (A2 to A4).** Images and the original Word file cannot go into today's single browser storage block (about 5 MB, rewritten on every save). Storage comes before images and before any Word editor.

What stays out of scope, on purpose:

- **AI edits inside the document:** no AI tracked changes, no "accept this wording" button, no AI text written into the file by any route. This is the line Revise crosses (section 10 of the audiences doc) and Draft Desk should not.
- **AI comments added automatically.** Putting tutor feedback into a downloaded Word file as comments beside the sentence is close to the line but arguably on the right side of it ("feedback beside the writing"). It is a decision for Mark (D8), and not part of any stage until he says yes.
- **The Word file as the working document.** Draft Desk keeps Markdown underneath. Versions, compare, the sentence review, the analysis report and the AI-use record all depend on text; making Word the working format would mean rebuilding all of them. A Word editor is a *view* over Markdown plus the kept original, not a replacement for it.
- **Plug-ins for Word, Google Docs or LibreOffice.** Still possible later (`draft-desk-and-chat-libraries.md`, section 8), but a different product and not needed for load, edit, view and save.

## 2. Track A: Word and storage (the main track)

Each stage says what the student sees, the main risk, and what Mark needs to decide before it starts.

### A0. Measure (no change for students)

**What happens.** Measure how big real saved data gets: Mark's own backup, the practice drafts, and a worst case (a 10,000-word draft with 30 versions, requests and replies). Record the largest parts and how close to the browser's limit they come.

**Student sees:** nothing.

**Risk:** none. It may show storage is less urgent than feared for text, which is fine: images (A5) still need the change.

**Decisions before it starts:** D1 (may a thread measure from Mark's backup file, or only from made-up drafts?).

### A1. A shared formatting library ("snippet library", Mark's idea)

**What happens.** One small, pure module (tested in Node like `core.js`) that converts formatted snippets both ways, used by every place that handles formatting:

- **In:** Word clipboard HTML, Google Docs HTML and `.docx` runs to Markdown (today split between `js/word.js` and Milkdown's own paste).
- **Out:** Markdown to Word runs (today in `js/docx.js`) and Markdown to safe display HTML (for the small boxes, the feedback cards and the report).
- **Covers:** bold, italic, links, footnote references, superscript and subscript (new), and inline code. Tables and headings stay with the block-level code that already handles them.
- **Small edit boxes** (WT4-S sentence review, rewrite beside) show the formatting instead of raw marks, with a tiny toolbar (B, I, x², x₂) and the same shortcuts as the main writing area.

**Student sees:** x² and H₂O survive paste and `.docx` open; the sentence review shows **bold** as bold, not `**bold**`; a footnote mark shows as a small number. Nothing else changes.

**Risks:**
- **Superscript needs a Markdown spelling** that the AI reads and copies back faithfully (the WT4-S reply quotes the student's sentence, and Draft Desk matches it). Plain Markdown has none. Options: HTML tags `x<sup>2</sup>` (every model knows them), Pandoc's `x^2^` (shorter, less familiar to models), or Unicode ² where one exists with tags as the fallback. A wrong choice shows up as sentences Draft Desk cannot match.
- **One bug now affects every route at once.** Mitigation: the reply test kit and the existing core tests run against the new module before any screen switches to it, one route at a time.
- Milkdown has its own schema; superscript needs a small Milkdown mark, kept behind the `editor.js` interface.

**Decisions before it starts:** D2 (the superscript and subscript spelling). If the chosen spelling needs a line in the app prompts (for example "keep `<sup>` tags when quoting a sentence"), that is format-only app text and goes in the app-only inventory; it is not a teaching change, but Mark sees the HTML diff.

### A2. A storage layer, with today's storage behind it (no change for students)

**What happens.** Every read and write of drafts, versions, requests, replies, Recently deleted and settings goes through one storage interface (as `editor.js` does for the two writing areas). Behind it, at first, is exactly today's `localStorage` block `draftDesk.v1`. The interface treats versions and the request and reply history as **add-only**: there is no call that prunes them.

**Student sees:** nothing. This stage exists so A3 and A4 can change where things live without touching versions, compare, the report or the review.

**Risk:** low but wide: it touches most save paths in `app.js`. Mitigation: a Node test that runs the same script of saves and loads against the interface, used again for each new back end.

**Decisions before it starts:** none beyond agreeing the direction (D3).

### A3. Desktop: a folder per draft

**What happens.** In the desktop app, each draft becomes a folder in a Drafts folder the student chooses, on ChordMusic's pattern (`audiences-and-specialist-libraries.md`, 12.3a):

```text
Food waste report/
  draft.md            the current text, readable in any editor
  draft.json          title, level, options, project
  versions/           v0.md, v1.md … never pruned
  history.jsonl       requests and replies, one line each, only ever added to
  media/              images (from A5)
  original.docx       the Word file as first opened (from A5)
  exports/            Word downloads, comparisons, reports
```

- **Safe saves** copied from ChordMusic's `safe-write.js` (temporary file, then rename; retry when Windows or OneDrive holds the file; never save an empty draft over a full one).
- **Path checks:** the main process refuses any path outside the chosen Drafts folder.
- **Move across once:** existing drafts are copied out of `draftDesk.v1` automatically, and the old block is kept until the student has opened the app successfully twice.
- The automatic backup to a folder becomes unnecessary for desktop users (the folder *is* the store) and stays for the website.

**Student sees:** a first-run question "Where should Draft Desk keep your drafts?" (Documents suggested), then their drafts as ordinary folders they can see, copy and back up. Draft Desk looks the same inside.

**Risks:** migration (the riskiest single step in the plan; test with real backups first); cloud folders (two computers editing one draft: keep both copies and say so, ChordMusic's rule); students moving or renaming folders by hand (Draft Desk should cope with a renamed folder and refuse nothing silently).

**Decisions before it starts:** D3 (folder per draft on the desktop and IndexedDB on the website: agreed, and before any Word editor?), D4 (a folder the student sees, or one package file per draft), D5 (the sync rule when a cloud folder has changed in two places).

### A4. Website: IndexedDB for drafts and big things, and a zip backup

**What happens.** On the website, the same layout lives in the browser's IndexedDB (ChordMusic's store: open, all, put, delete, a one-time move from `localStorage`, and a request to keep the data with `navigator.storage.persist()`). Images and the original Word file are stored once, as separate records, and referenced from the draft. Back up and Restore move to a `.zip` (ChordMusic's small zip writer and reader), and Restore still accepts today's `.json` backups.

**Student sees:** far more room ("storage may be full" becomes rare); backups become a `.zip` file; a draft can be exported as one file to send to a teacher or another computer, and opened there.

**Risks:** IndexedDB is still lost if the student clears browser data, as `localStorage` is today, so the backup reminder matters more, not less; Safari evicts website data after a period without use unless the site is kept, so the website should say plainly that the desktop app is the safer home for long work.

**Decisions before it starts:** D6 (the name and form of a single-draft file: a `.draftdesk` zip, or a plain `.zip`).

### A5. Images and the original Word file

**What happens.** Opening a `.docx` keeps its images (into `media/`) and the original file itself (`original.docx`), each stored once and shared by every version. Images show in the Word-like writing area and in the Word download; in Markdown they are ordinary image links to `media/`. Pasted images are kept too.

**What the AI receives:** never the image itself. Each figure is sent as a one-line placeholder with its caption or alt text, for example `[Figure 2: Food waste by sector, 2024]`, so the tutor knows a figure is there and can comment on how the text uses it. This is a format choice, not a teaching change, but the line that tells the AI what the placeholder means is app-only prompt text, so it is listed in the app-only inventory and Mark sees the diff.

**Student sees:** their figures stay in the draft; a dissertation with charts can live in Draft Desk; nothing is lost on open.

**Risks:** size (a phone photo is 3 MB; mitigation: offer to shrink large photos once, keep the original in `original.docx`); placeholders shifting WT4-S sentence numbers (placeholders are never numbered as sentences).

**Decisions before it starts:** D7 (images never sent to the AI, only placeholders; agreed?).

### A6. Save back to Word without losing anything

**What happens.** When the draft came from a Word file, the Word download starts from the kept `original.docx` and changes only the text the student changed, so styles, headers and footers, page layout, comments and reference-manager fields survive. Drafts that did not come from Word use today's simple `.docx` writer. Optional: download a Word file showing the student's *own* changes between two versions as Word tracked changes (Docxodus's compare engine, MIT), so they can carry them into the copy they submit.

**Student sees:** "Save as Word" gives back *their* document, edited, not a plain re-typed version of it; an option "Show my changes as tracked changes" when comparing versions.

**Risks:** the hardest technical stage. Mapping Markdown edits back onto the original's paragraphs fails when the student restructures heavily; the fallback is the simple writer with a clear note ("formatting from your original file could not be kept for the moved sections"). Docxodus is .NET compiled to WebAssembly: a large download, so load it only when this button is pressed, and desktop first if it is too slow on the website.

**Decisions before it starts:** D8 (should the Word download ever carry tutor feedback as Word comments? Suggested: not now), D9 (are the student's own changes as tracked changes wanted, or is the Compare-in-Word help page enough?).

### A7. Trial a real Word editor as a third writing area

**What happens.** First a short spike, outside the app, testing the candidates on the same three practice files (footnotes, a table, an image, a tracked change, a teacher's comment): Docxodus (MIT), WordInWeb (MIT, very small project), docen (MIT, not yet stable); docx-editor (Apache 2.0 core, tracked changes in a paid package) and SuperDoc (AGPL or paid) only if no MIT one is good enough. Then, if one passes, it becomes **Settings, Screen, Writing area: Word (trial)**, behind the same `editor.js` interface, with Markdown and the kept original underneath. Desktop first.

**Student sees:** a choice of Plain text, Word-like or Word (trial); in Word view the draft looks like their Word file, footnotes at the foot of the page, their own tracked changes shown or hidden.

**Risks:** download size and speed on an old school laptop (a 40-page dissertation); keeping positions as Markdown offsets for the review and highlights (a hard requirement of `editor.js`); licences (check again at the time; the market moves fast); a small project being abandoned.

**Decisions before it starts:** D10 (licences: MIT and Apache only, or AGPL or a paid licence acceptable?), D11 (desktop only at first?), and after the spike, which editor, if any.

### Not planned: Word as the working format

Storing drafts as Word files, with Markdown made only when sending to the AI, is not in the plan. It would rework versions, compare, sentence review, history and the report for little gain once A5 to A7 keep the original file and show it faithfully. Revisit only if A7 shows students need something A7 cannot give.

### Order and dependencies

| Stage | Needs | Size | Visible to students |
| --- | --- | --- | --- |
| A0 Measure | none | small | no |
| A1 Formatting library | none (can run alongside A0 and A2) | medium | yes, small |
| A2 Storage layer | none | medium | no |
| A3 Desktop folders | A2 | medium to large | yes |
| A4 Web IndexedDB and zip backup | A2 | medium | yes, small |
| A5 Images and original Word file | A1, A3 or A4 | medium | yes |
| A6 Lossless Word save | A5 | large | yes |
| A7 Word editor trial | A5 (A6 helps) | large, after a small spike | yes, opt-in |

A1 and A2 can go side by side. A3 and A4 can go in either order; desktop first is safer because real folders are easier to inspect and the migration can be tried on Mark's own machine.

## 3. Track B: the other items from today's discussion (later)

These come from the audiences doc. None blocks track A, and B1 and B2 are cheap enough to fit in between track A stages.

### B1. The level grid

An editable CSV of tools by level (GCSE to Writer), driving Draft Desk's Ask tutor list (shown first, under "more tools", or not offered), the website's "where to start" and one chat pack per level. The first real content for the simple view. **No prompt text changes.**
**Student sees:** a shorter, level-fitted list of tools. **Risk:** a wrong cell hides a useful tool; mitigation: never remove tools from the master library, and keep "show all tools".
**Decisions:** open questions 1 to 3 of the audiences doc (symbols, the first-cut grid's cells, who may widen or lock the list).

### B2. A variant register

A short table beside `app-packs/draft-desk.yml` of app variants (WT3-P, WT4-S, WT5-E and any new one): base tool, what changed, why, which screen reads it. Rule: a variant changes only the reply's shape; anything that teaches differently becomes a library tool.
**Student sees:** nothing. **Risk:** none. **Decision:** question 13 (agree the rule).

### B3. Alternative wordings for Work and Writer **⚑ sign-off**

For adult levels only, the tutor may show two or three alternative wordings of the writer's own sentence and explain the difference ("modelling level 2"), while never inventing facts, sources, quotations or experience, and never putting text into the draft. This changes what the tutor teaches and allows, so it is a **prompt library change**: a labelled block in the library sources, a library version bump, test cards, real-chat tests on WT2 and WT6 first, and the HTML prompt diffs for Mark's sign-off before merging. Draft Desk's "no AI text in the draft" rule stays for everyone.
**Student sees:** (Work and Writer levels only) alternatives beside their sentence, to choose from and type themselves.
**Risk:** drift towards ghost-writing; the content rule must be tested as hard as the wording rule.
**Decisions:** questions 4 and 5 (modelling level per audience; keep "no AI text in the draft" for everyone), plus the sign-off itself.

### B4. Reflective Writer as a second collection **⚑ sign-off**

Bring Reflective Writer's source into this repository as a second collection built by the same generator, sharing the machinery (generator, checks, labels, packs, Draft Desk loading, the grid, site tooling) and **not** the prompt text: it keeps and owns its own global rules and tools. Steps: give the generator a collection root (this library stays byte-identical, proved by the fingerprints), move the source in, rebuild Reflective Writer with its own version bump, then a reflective app pack and a collection picker in Draft Desk. Its website stays where it is until the build works.
**Student sees:** eventually, reflective tools in Draft Desk. **Risk:** generator changes touching the toolkit's libraries; the fingerprint check guards this. Rebuilding Reflective Writer's libraries with a new engine is a library change for that collection, so Mark signs it off.
**Decisions:** question 7 (bring it in, keep it separate, or pause), question 6 (reflective writers keep the strict content rule at every level).

### B5. A connector (MCP) route

A "chat library that saves into Draft Desk": a small local server run by the desktop app, offering only *list my drafts*, *get this draft*, *get the prompt for a tool* and *save the feedback*, with **no action that edits the draft**. The student works in Claude or ChatGPT; replies land in the draft's history and the AI-use record.
**Student sees:** a fourth way to use AI, beside copy and paste, sign-in and API key. **Risk:** chats drift over long conversations; only what is saved back is checked. **Needs:** A3 (desktop folders make a local server simple). **Decisions:** whether to scope it at all, and which Claude and ChatGPT plans allow custom connectors at the time.

### B6. Market re-scan (ongoing)

Around March 2027, re-scan tools that teach writing without ghost-writing, especially for professionals and writers, and Word editor libraries (licences and maturity change quickly; this feeds A7). Findings go dated into `audiences-and-specialist-libraries.md`, section 10.

### B7. Professional workflows and specialisms (after B3)

Fixed sequences of single tools held by Draft Desk (for example WT4, then WT6, then ST2), and a first specialism (journalism, reports and briefings, or a claims check). Only after B3 has been tested. **Decisions:** questions 11 and 12. A new specialist tool is a library change **⚑ sign-off**.

## 4. Decisions for Mark, in the order they are needed

| # | Decision | Needed before | Suggested answer | Sign-off rule? |
| --- | --- | --- | --- | --- |
| D0 | Is "load, edit, view and save, with the AI never editing inside the document" the agreed scope for Word? | A1 | Yes, as section 1 | No |
| D1 | Measure from your own backup file, or only from made-up drafts? | A0 | Your backup, on your own computer, figures only reported | No |
| D2 | How Markdown spells superscript and subscript | A1 | HTML tags (`x<sup>2</sup>`), Unicode where it exists | No; any prompt line it needs is format-only, shown as a diff |
| D3 | Folder per draft (desktop) and IndexedDB (website), before any Word editor? (question 15) | A2 | Yes | No |
| D4 | A folder per draft the student sees, or one package file? (question 16) | A3 | Folder for everyday use, zip only for sharing (as ChordMusic) | No |
| D5 | When a cloud folder changed in two places | A3 | Keep both, say so | No |
| D6 | Name of the single-draft file | A4 | `.draftdesk` (a zip inside) | No |
| D7 | Images never sent to the AI, only a placeholder with the caption | A5 | Yes | Placeholder line is app-only format text, shown as a diff |
| D8 | Tutor feedback as comments in a downloaded Word file | A6 | Not now | Yes, if ever: it changes where tutor words go |
| D9 | The student's own changes as tracked changes in a Word download | A6 | Yes, as an option | No |
| D10 | Editor licences: MIT and Apache only, or AGPL or paid acceptable | A7 | MIT and Apache only for now | No |
| D11 | Word editor trial on the desktop only at first | A7 | Yes | No |
| B1 to B7 | Audiences doc questions 1 to 7 and 11 to 13 | each B stage | as that doc suggests | **⚑ B3, B4, B7** |

## 5. Suggested first steps

If Mark agrees D0 and D3: run **A0** (measure) and start **A1** (the formatting library, once D2 is chosen) and **A2** (the storage layer) side by side, each as its own pull request with no change to the prompt libraries. Then **A3** on the desktop, tried first on Mark's own machine. **B1** and **B2** can be slotted in whenever a track A stage is waiting on a decision.
