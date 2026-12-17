# Draft Desk: the tutor, feedback and Review flow, and what goes wrong when there is more than one review or the draft has changed

Status: **partly built.** Mark asked for it on 17 December 2026 and then said to follow the recommendations, without other tools in Review: **O1 to O4 and O6 are done in Draft Desk 0.19.0, O5 and O7 in 0.20.0**, and rewriting paragraphs moved to its own **Rewrite** tab with a word comparison (Mark: editing beside the original is not a review). Current truth: `project-docs/draft-desk.md`, "The Review and Rewrite tabs". O8 is not wanted for now; O9 is not decided. The rest of this paper describes 0.18.0. It looks at Draft Desk 0.18.0 as it is on `main`: asking the tutor, bringing the reply back, Feedback, and above all the Review tab. Every problem below was reproduced in the real app in a browser with a made-up draft. The screenshots are in the project files under `draft-desk/review-flow/` (the numbers in brackets, such as [06], are their file names). Current truth stays in `project-docs/draft-desk.md`.

Nothing proposed here changes the prompt libraries. Options that would change app prompt text that alters what the tutor teaches (only O8) need Mark's sign-off and a test card before building, as `roadmaps/plans/draft-desk-app-only-rules.md` says.

## In short

- **The single, simple case works well.** One WT4-S review of an unchanged draft: Overview, one sentence at a time with the tutor's information beside it, Update your draft with changes, two versions saved either side. The design (the student types every change; nothing from the tutor goes into the draft) holds.
- **It goes wrong when there is more than one of anything, or when the draft moves.** The Review tab treats each sentence review as if it were the only one, and it identifies paragraphs and sentences by their exact text. So:
  - **A paragraph rewrite in progress vanishes** when the paragraph changes in the draft, even by one word, and also when a sentence fix in the same paragraph goes in first. The student's typing stays in storage, but nothing shows it again (P1, P2). This is the one plain bug.
  - **"Changed, not yet in your draft" counts only the review on screen.** Edits waiting in another review are not counted, not written by Update, and Finish review can close without mentioning them (P3).
  - **Reviews do not know about each other** or about the Draft tab. A sentence fixed by hand, or through another review, still says To do, and the default Sentence only view shows the old sentence with no warning; Update then says "not found" (P4, P5, P6).
  - **Paste reply links a reply to the newest prompt sent**, so a WT4-S reply pasted after another prompt is filed as a "WT6 sentence review" (P7).
- **Only WT4-S reaches the Review tab.** Every other tool's feedback is a card under Feedback, not tied to any paragraph or sentence, so the student has two places to work from (P8).
- **Recommendation:** O1 to O4 and O6 together as one minor Draft Desk release (app code only, no prompt changes, roughly two to three days with tests). Then decide on O5 (older reviews) and O8 (other tools in Review, which needs prompt changes and sign-off).

## 1. How it works today

### Asking the tutor [00]

Ask tutor has four steps beside the draft: **Tool** (grouped by family), **What to send** (a selection or the whole piece), **Check options** (English, EAL, level, subject, task, worry, brief, what to bring back, and the three extras for one request) and **Send**. Copy (or Copy and open) fills the tool's chat prompt and saves a version first, so every prompt records which version it was about. With sign-in or an API key, Send sends the direct prompt and the reply arrives by itself. Each prompt is a `sent` step: tool, scope, the text sent, the version, the prompt's hash, and for WT4-S the numbered sentences with their places in the draft.

### Bringing the reply back

- **Copy and paste:** Paste reply has a big box and **This is the reply to**, a list of prompts sent, newest first, plus "a prompt not sent from here" [14].
- **Direct:** the reply is saved by itself, linked to the prompt that asked for it, and an interactive tool can be answered in a reply box on the card.

Either way the reply becomes a `feedback` step. A reply in the sentence review format (or to a WT4-S prompt) becomes a **sentence review** and opens the Review tab at Overview; anything else opens Feedback.

### Feedback [05]

The draft on the left, the replies on the right as cards, newest first and open, older ones folded with a one-line preview. Each card names the tool, says which version it was about ("about v0") and offers **Compare v0 with your draft now**, the short summary (with Change and Delete) when one was asked for, the rewrite-check note, and Remove. A sentence review's card shows its tally and **Open as a review**.

### The Review tab [01] to [04]

A tab that appears only while a review is open, with a sidebar of three views:

- **Overview** [01]: which review (a menu when there are several), the tutor's first focus and patterns, **Start correcting** or **Carry on at sentence N**, and every marked sentence, as sent, with its mistakes highlighted and its status.
- **Sentences** [02], [03]: one sentence at a time. The original as sent (read only, mistakes numbered), an edit box (Sentence only, or Sentence in context, which shows the paragraph as the draft is now), and on the right each mistake's type, words, correction, why and grammar note, with **Explain this mistake more** (WT5-E). Not sure and Skip record a decision; typing only changes the box.
- **Paragraphs** [04]: one paragraph of the draft as it is now, a big box to rewrite it in, and the notes from a chosen sentence review for sentences in it that are not yet fixed. Works with no review at all ("Rewrite beside").
- **Update your draft with changes** (top, with a count of what is waiting): saves a version, writes every waiting sentence and paragraph into the draft (last first, each found by its exact text near where it was), saves another version and says which. Anything it cannot find is listed for the student to do by hand. **Finish review** closes the tab and, if something is waiting, asks: update now, keep for later or throw away.

### Where things are kept

| What | Kept as | Found again by |
|---|---|---|
| A sentence's waiting edit and decision | `review[n]` on that review's feedback step (`draft`, `status`, `revised`, `applied`) | The sentence's text **as sent**, near its offset in the draft as sent |
| A paragraph rewrite in progress | `piece.rewrite.copies`, **keyed by the paragraph's exact text** | The paragraph's current text in the draft |
| Paragraph decisions (rewritten, kept, not sure) | `piece.rewrite.status`, keyed by text | The same |
| What is waiting | Worked out on each render: the **current** review's sentences, plus paragraph copies whose key is still a paragraph of the draft | |

The last two rows are where most of the trouble comes from.

## 2. Problems and confusing cases

Each was reproduced in the app (Chromium, 1280 × 800) with a made-up three-paragraph draft and made-up WT4-S replies. "Seen" is what the screen said.

### P1. A paragraph rewrite disappears when the paragraph changes in the draft (bug)

The student starts rewriting paragraph 2 on the Review tab [11] ("Changed, not yet in your draft: 1 paragraph"), goes to the Draft tab and adds two words to the same paragraph, then comes back. **Seen:** "No changes waiting", and the box shows the draft's paragraph again [12]. The rewrite is still in storage under the old paragraph text, but nothing ever shows it, counts it or writes it, and it is carried in every backup from then on.

Why: copies are keyed by the paragraph's exact text (`rewriteStore().copies[para.text]`), and `pendingChanges` only looks at keys that are still paragraphs of the draft.

### P2. A sentence fix and a paragraph rewrite in the same paragraph: the rewrite is refused, then lost (bug)

The student corrects S3 in Sentences (waiting), then rewrites paragraph 1, which holds S3 (waiting). **Seen** in Paragraphs [04]: the paragraph box shows the draft's text with S3 still wrong, and the S3 notes, so the two views disagree about the same sentence. On Update: "Updated your draft with 1 change … Not changed: paragraph 1 (it changed in your draft)." Then "No changes waiting" and the box is back to the draft's text [13]: the paragraph rewrite has gone the way of P1. The sentence went in first, which changed the paragraph's text, which orphaned the rewrite.

### P3. Waiting edits are counted, written and finished one review at a time

Two sentence reviews: the first of v0, a newer one of v1. Each has one edit waiting. **Seen:** the newer review says "Changed, not yet in your draft: 1 sentence" [06]; choose the older one in the Review menu and it also says "1 sentence" [07]. Nothing says there are two. **Update** from the older review writes only the older review's edit (v2 saved), and the newer review's edit is still waiting [09]. **Finish review** only asks about the review on screen: with the newer review on screen and nothing waiting there, it closes without a word, though the older review still holds an edit.

### P4. Reviews do not know about each other

In the same two-review case, the older review's S4 ("the extra hours makes") is corrected and put in the draft. **Seen** in the newer review: S4 still "To do", its original still shows "makes", and Sentence in context says Draft Desk "could not find this sentence in your draft" [10]. The other way round too: sentences the newer review no longer marks (because the student fixed them) stay "To do" in the older review forever, and its Overview still offers **Start correcting** [07]. There is no way to close or set aside an old review short of **Remove…**, which deletes it from the AI-use record.

The review menu tells reviews apart only by date and time ("WT4-S sentence review, 17 Dec 2026, 11:30"), not by the version they were about.

### P5. Stale sentences: changed in the draft since the review

The student fixes S2 by hand in the Draft tab (common: they see the highlight and just fix it). **Seen** in the older review's S2 [08]: "To do", and in the default **Sentence only** view the box holds the old, wrong sentence with **no warning**. Only **Sentence in context** says "could not find this sentence in your draft as it is now". If the student edits the box, Update says "S2 (not found in your draft)". Overview and the sidebar give no sign that any marked sentence has changed since the review.

### P6. Write-back needs the sentence to be exactly as sent

Update finds each sentence by exact text (`locateText`: `indexOf`, nearest to where it was). Any change in the draft to that sentence, a comma, a fixed typo, the fix itself, means "not found", and the student retypes it in the draft. Two identical sentences (rare) are told apart only by distance. This is safe (it never writes in the wrong place unless a sentence repeats), but it turns the most ordinary case, "I changed something", into a failure message.

### P7. Paste reply files a reply against the newest prompt sent

The student copies a WT4-S prompt, then (before the reply comes back) copies a WT6 prompt, then pastes the WT4-S reply. **Seen:** This is the reply to defaults to "WT6 at 17 Dec 2026, 10:05" [14]. Saved, it opens as a "**WT6** sentence review" [15], and the AI-use record and analysis report file it under WT6. Because that prompt has no numbered sentences, the review falls back to the tutor's copies of the sentences, but without the note that says so (the note only appears for "a prompt not sent from here"). The same happens after **Explain this mistake more**, which records a WT5-E prompt: the next pasted reply defaults to WT5-E.

### P8. Only WT4-S reaches the Review tab; other feedback is not tied to the draft

WT3, WT6, ST1, AT3 and the rest come back as cards under Feedback [05]. They are not linked to a paragraph or sentence, the Paragraphs view shows only notes from sentence reviews, and nothing tracks which points the student has dealt with. So a student who asked for WT4-S and ST1 has two places to work from, and the Review tab (which only appears while a review is open) does not mention the ST1 feedback at all. This is the known gap from `draft-desk-tool-formats.md` (structured tails and paragraph numbers), not a bug.

### P9. Smaller things

- **The draft having moved on is not said.** A card says "about v0" when the draft is now v3, and offers Compare, but does not say "your draft has changed since" or how much.
- **A folded sentence review card's preview reads "Tool: WT4-S"** [05] (its first line), which says nothing. The first focus would be better.
- **The Review tab is hidden** until a review is open. A student who closed it finds it again through Feedback, Open as a review, or Rewrite beside.
- **Sectioned direct reviews** (long pieces sent in parts) show "Partial review" until all sections are back; from the code, a draft edited between sections is not noticed, as in P5 (not tested).

## 3. Options, by value for effort

Sizes: **S** about a day or less, **M** a few days, **L** a week or more. O1 to O7 are app code only (`app.js`, `sentences.js`, tests); none changes a prompt.

| | Option | Fixes | Size |
|---|---|---|---|
| **O1** | **Never lose a paragraph rewrite.** Keep each copy with the original text it started from *and* the paragraph's place, not only keyed by text. When the original is no longer in the draft, still show the copy in Paragraphs and in the count, as "Your rewrite of a paragraph that has changed since you started", with the draft's paragraph above it, and let the student put it in (replacing the paragraph at that place, after a confirm), copy it, or throw it away. On Update, write paragraph copies before sentence edits inside the same paragraph, or carry the sentence edit into the copy, and say so. Move any orphaned copies already in storage into this state on load. | P1, P2 | S to M |
| **O2** | **One waiting list for all reviews.** `pendingChanges` goes through every sentence review, not just the one on screen. The header says "2 sentences (1 in your review of v0) and 1 paragraph"; Update writes them all (last first, as now); Finish review asks about all of them. | P3 | S |
| **O3** | **Show what has changed since the review.** When a review is shown, look for each marked sentence in the draft (the code already does this for Sentence in context). Mark sentences that are no longer there "Changed in your draft" in Overview and the sidebar, and in Sentence only show the draft's sentence now (found by place and similarity) with a note, rather than the old one. If the mistake's words are gone, offer **Mark as fixed** (the student decides; nothing is assumed). | P4 (partly), P5 | S to M |
| **O4** | **Paste reply picks the right prompt.** Default This is the reply to to the newest prompt that has no reply yet, and never to a WT5-E lesson; if the reply is a sentence review, to the newest WT4-S prompt without one. If the reply names its tool ("Tool: WT4-S") and it differs from the chosen prompt, say so before saving. | P7 | S |
| **O5** | **Older reviews step aside.** When a newer sentence review of a later version exists, the older one is labelled "Replaced by your review of v3", its open items are hidden by default (still in the record and the report), and the menu shows the version ("WT4-S review of v1, 17 Dec 11:30"). Add **Set this review aside** (kept in the record, gone from Review) instead of only Remove. Optionally carry decisions across: a sentence fixed in one review and not marked in the next is shown as fixed. | P4, P9 | M |
| **O6** | **Say when the draft has moved on.** On each feedback card and in the review header: "Your draft has changed since v0 (about 40 words)", next to Compare. Fold the sentence review card's preview to its first focus. | P9 | S |
| **O7** | **Forgiving write-back.** When a sentence is not found exactly, look in its paragraph (by place) for the most similar sentence (`similarity` already exists, used by `matchReview`), show it, and ask "Replace this sentence?" before writing. Still never writes without the student's yes. | P6 | M |
| **O8** | **Other tools in Review.** Send paragraph numbers (R2, built) and ask for a small structured tail from ST1, WT6, ST2 and ST4 (`draft-desk-tool-formats.md`), then show their points beside each paragraph in the Paragraphs view and tick them off. **Changes app prompt text in a way that changes what the tutor returns, so it needs Mark's sign-off, a test card and real-chat tests first.** | P8 | M to L |
| **O9** | **One place for everything open.** A Review home that lists open points from every reply, sentence reviews and the rest, by paragraph (idea B, "Work on this draft", and C, "feedback pinned to the draft", in `draft-desk-ideas.md`). Builds on O5 and O8. | P8 | L |

**Suggested order.** O1, O2, O3, O4 and O6 as one minor release ("Minor updates: safer review edits …"): they fix the bug, make several reviews add up, and make a changed draft visible, with no prompt or teaching change. Then O5 once Mark has said how older reviews should behave, O7 if "not found" still comes up in real use, and O8 only after the real-chat tests of WT4-S and the 0.16.0 extras.

**Tests to add with O1 to O4** (in `test-core.mjs` where the logic is pure, otherwise a UI review scene): a paragraph rewrite survives a one-word draft edit and a sentence update in the same paragraph; the waiting count with two reviews; a sentence changed in the draft is flagged; a pasted sentence review after a later WT6 prompt links to the WT4-S prompt.

## 4. Questions for Mark

1. **Build O1 to O4 and O6 now** as one minor Draft Desk release? (App code only, no prompt changes.)
2. **Older sentence reviews (O5):** when a newer review of a later version exists, should the older one step aside by default (still in the record and report), or stay alongside as now?
3. **A marked sentence changed in the draft since the review (O3):** only flag it "changed, check it", or also offer **Mark as fixed** when the highlighted words are gone? (Suggested: offer it; the student presses it.)
4. **Other tools in Review (O8):** worth doing after the real-chat tests, starting with ST1 and WT6 in the Paragraphs view? It needs app prompt changes you would sign off first.
5. **Should the Review tab always be there** (empty until there is something to review), rather than only while a review is open?
