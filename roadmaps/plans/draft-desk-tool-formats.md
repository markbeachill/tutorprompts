# Draft Desk: a reply format for each tool

Status: **discussion only** (Mark asked for it on 15 December 2026). Nothing here is built. It follows `draft-desk-prompt-formats.md` (PR 19), which covers the shared frame, and goes through the tools one by one. For each tool it answers four questions. How useful is the tool in Draft Desk? Would a structured reply (JSON Lines when Draft Desk sends the prompt, labelled lines when the student pastes it) let the app do more, and if not, it says so? Would paragraph or sentence numbers help? What could go wrong for the AI?

The tools in Draft Desk are WT2, WT3, WT3-P, WT4, WT4-S, WT6, WT9, WT10, ST1, ST2, ST3, ST4, AT2, AT3, AT4, AT5, AT6, AT7, AT9, RP2 and RP3 (PR 20), plus the hidden WT5-E. Every tool has an app prompt in `docs/prompt-libraries/app/all-tools/`.

## Ground rules for any structured reply

These come from what WT4-S already does, and they apply to every proposal below.

1. **Prose first, structure as an extra.** The tutor's prose reply stays as it is (the libraries are tested on it). Any structure is an extra tail of "Draft Desk notes" after it, written in an app-side file, never in `tools/` or `shared/`. One shared tail section can serve every tool, with a short per-tool list of what goes in it, kept in the app pack or an app variant. No source is copied.
2. **Two shapes, one meaning.** When Draft Desk sends the prompt itself, the tail is JSON Lines, one record per line, so one bad line spoils nothing else. When the student copies the reply from a chat, the tail is labelled plain lines between markers, because chat apps change JSON, tables and code blocks when they are copied. This is the same split WT4-S uses now.
3. **The app degrades gracefully.** If the tail is missing or unreadable, the reply is still shown as ordinary feedback, exactly as today. Nothing depends on the tail being there.
4. **Places by number, words by quotation.** A record points at `P3` or `S7` (the numbers Draft Desk sent) and, where it helps, quotes a few of the student's words exactly so the app can check and highlight them. It never carries rewritten wording.
5. **The integrity rules do not change.** No field may hold a corrected or improved sentence. "Next step" fields describe what the student should do, not the finished words.

## Paragraph and sentence numbers: do they help?

**What Draft Desk does now.** Only WT4-S gets numbers: `[S1]`, `[S2]` … before each sentence. In direct mode it also gets `Context only (do not review):` lines around a section. Every other tool gets plain text, so its replies say "paragraph 3" or "the second sentence" in its own counting, or quote words.

**Paragraph numbers (`[P1]`, `[P2]` …) would help almost every review tool.** ST1, ST4, AT3 and ST2 already build a table with one row per paragraph, and WT6 and ST3 give a "location". If the paragraphs carry Draft Desk's numbers, each row or point can be tied to the actual paragraph. Then the app can scroll to it, show a marker in the margin (idea C) and list open issues by paragraph (idea B). It is cheap: Draft Desk already splits paragraphs on blank lines for the Review tab's Paragraphs view.

**Sentence numbers help only where the tool works sentence by sentence.** That means WT4-S (already numbered), WT3-P (its sentence map), WT9 (its subject string is one subject per sentence), WT10 (it asks the student to find the verb in "your first sentence") and WT2 (one sentence at a time). For whole-piece tools, sentence numbers add noise and length for little gain. Paragraph numbers, plus quoted words for anything smaller, are enough.

**What could go wrong for the AI**

- **Markers mistaken for writing.** A model may comment on `[P3]` as if the student wrote it, or count it as a mistake. WT4-S handles this with an explicit rule ("the markers are not part of the student's writing"). The same rule would go in the session block for every numbered send.
- **Markers in quotations.** When a tool quotes the student ("Original wording:", AT3's examples table), the model may copy a marker into the quote. Draft Desk can strip markers from quotes before matching, as `matchReview` already tolerates near-copies.
- **Different counting.** The model may count paragraphs differently, for example with a heading or a list. The rule "use Draft Desk's numbers exactly, even if you would split differently" works for WT4-S and would be reused.
- **Tools that number for themselves.** ST1 says "Paragraph [number]" and ST4 says "use paragraph numbers if the student has not supplied headings". With markers present they would simply use Draft Desk's numbers. That is a gain, but a free model may now and then do both and produce "Paragraph 3 (P4)". The tail, not the prose, should be what the app trusts.
- **Length.** Markers add about one token per paragraph. That is trivial for paragraphs, but sentence markers on a 3,000-word piece add a few hundred tokens and make the writing harder for a small model to read as prose. That is a reason to keep sentence numbers to the sentence-level tools.
- **The tail itself.** Asking for prose and then a structured tail makes the reply longer. On a free plan it raises the chance of the reply being cut off, so the tail goes last and loses nothing else if it is cut. A small model may also drift between the two shapes, for example by putting JSON in the prose. In direct mode, one alternative is a second short request after the reply ("now give the Draft Desk notes for your last reply"). It costs a call but keeps each prompt simple. Real-chat testing should decide.
- **Tiered tools.** At Tier 1 the tail can only cover what Tier 1 says. After `expand`, the tail should be given again for the fuller review. Otherwise the app shows a Tier 1 picture of a Tier 2 conversation.

## The tools, by how useful they are in Draft Desk

### 1. Most useful, and a structured tail would let the app do much more

| Tool | What the app could do with structure | Tail records (sketch) | Numbering |
|---|---|---|---|
| **WT4-S** Find My Mistakes, sentence by sentence | Already done: the Review tab's sentence editor. | Already JSON Lines (direct) and labelled lines (chat). | Sentences (already) |
| **ST1** Paragraph Structure Review | Put each paragraph's job and priority task beside that paragraph in the Review tab's Paragraphs view, and colour paragraphs whose central claim is unclear. Its Tier 1 table is already one row per paragraph, so this is the closest match to what the app can show. | `{"p":3,"job":"…","claim":"clear\|unclear\|missing","task":"…"}` and one `{"pattern":"…"}` record | Paragraphs |
| **ST4** Reverse Outline Mapper | A reverse outline shown beside the draft (one line per paragraph), clickable, that the student can reorder and annotate. That makes it a planning tool, not just a report. | `{"p":2,"does":"…","point":"…","evidence":"none\|some\|strong","question":"…"}` | Paragraphs |
| **AT3** Descriptive vs Analytical Check | Mark each paragraph "descriptive", "analytical" or "mixed" in the margin. That gives a quick picture of the whole piece, and the student can see the balance change between versions. | `{"p":4,"kind":"descriptive","deepen":"…"}` | Paragraphs |
| **AT4** Evidence Gap Checker | Highlight each claim that needs evidence in the draft, with what kind of evidence would help, and tick them off as the student adds sources. | `{"p":2,"words":"exact claim words","need":"citation\|example\|data","why":"…"}` | Paragraphs, plus quoted words |
| **WT3-P** Map my paragraph | Label each sentence's job (claim, evidence, explanation, link) on the paragraph itself, which is what the map is for. | `{"s":3,"job":"evidence","link":"…"}` and one `{"next":"…"}` | Sentences (one paragraph only) |
| **WT9** Flow and Coherence | Underline each sentence's subject in the paragraph so the student sees the "running subject" for themselves. Stage A of the tool is exactly this list, so the tail is almost free. | `{"s":2,"subject":"exact words"}` | Sentences (one paragraph only) |

### 2. Useful, and a light tail would help with pinning and ticking off

| Tool | What the app could do | Tail records (sketch) | Numbering |
|---|---|---|---|
| **WT6** Style and Clarity Review | Pin each of its up to five improvements to the place it quotes, and tick them off. It already gives "Location" and "Original wording", so this adds only numbers. | `{"p":1,"words":"…","issue":"wordy\|vague\|register\|…","move":"…"}` | Paragraphs, plus quoted words |
| **ST2** Whole-Work Structure Review | Show the compressed structure snapshot as an outline beside the draft, with the three "fix first" items pinned. Tier 2's structure map is a reverse outline, like ST4. | `{"p":1,"does":"…"}` per paragraph and `{"fix":1,"p":[3,4],"what":"…"}` | Paragraphs |
| **AT2** Argument Map | Draw the map (main claim, supporting points, evidence, gaps) as a small diagram, each node linked to the paragraphs it comes from. It is useful to keep open while revising. | `{"role":"main_claim\|support\|evidence\|assumption\|gap\|counter","text":"…","p":[2]}` | Paragraphs |
| **AT5** Concept Clarity Checker | Highlight every use of each key concept in the draft. Draft Desk can find the words itself, so numbering is not needed. The tail only lists the concepts and whether each is defined and used consistently. | `{"concept":"…","defined":true,"consistent":false,"advice":"…"}` | None needed |
| **AT6** Literature Use Checker | List each source as the draft uses it, pinned to where it is cited, with its current use ("describes", "supports a claim") and the problem. | `{"source":"Smith (2020)","p":3,"use":"…","problem":"…"}` | Paragraphs |
| **RP2** Methodology Fit Checker | Show its fixed fit table (research question, data, method, analysis, ethics, feasibility, limitations) as a traffic-light grid that persists across versions, so the student sees risk levels fall. | `{"area":"ethics","risk":"high","advice":"…"}` | Paragraphs (optional) |
| **RP3** Critical Research Supervisor Review | The same traffic-light grid for its research design check, plus the top five priorities as a ticklist. | as RP2, and `{"priority":1,"what":"…"}` | Paragraphs (optional) |
| **ST3** Expert Meaning Review | Pin each issue to its place. The rest is prose judgement. | `{"issue":1,"p":5,"words":"…","kind":"meaning\|expression"}` | Paragraphs, plus quoted words |
| **AT7** Counterargument and Limitations Checker | A list of challenges the student has or has not answered, to tick off. Its Tier 2 tables are the material. | `{"challenge":"…","answered":false,"p":[6]}` | Paragraphs (optional) |
| **AT9** Critical Opponent Review | The single strongest challenge and the objections, as a ticklist. Mostly a reading experience; the tail matters less. | `{"objection":"…","seriousness":"high"}` | None needed |

### 3. Useful as they are: no structured format needed

| Tool | Why prose is right | Numbering |
|---|---|---|
| **WT2** Clarity Clinic | A conversation about one sentence at a time. Its value is the back and forth in the reply box. The only thing worth keeping is its "Move practised:" line, which the app could collect into a list of moves the student has learned (towards idea A). That is a single labelled line, not JSON. | Sentence numbers help a little if the student sends more than one sentence. |
| **WT3** Single Paragraph Analysis | One paragraph, an eight-part report and a revision task. The report reads best as prose. Pinning adds little, because it is all about one paragraph. Capture the "Revision task" line for the next round (report R1). | None needed |
| **WT10** Learn Subjects | A teaching conversation in which the student finds the subject and verb. A tail would tempt the app to show the answers, which the tool forbids ("do not parse the student's sentences for them"). Leave it as prose. | Sentence numbers help the conversation ("in S2, what is the verb?"), but are not needed for the app. |
| **WT4** Find My Mistakes | Its tables are its format. WT4-S is the structured version of the same check, so a second structure is not worth it. | None |
| **WT5-E** Explain this mistake | A short lesson with practice. Prose. | None |

### 4. Plausible later, after app work (not in Draft Desk yet)

| Tool | What it needs from the app first | Format once added |
|---|---|---|
| **AT1** Assignment Brief Checker | Its main input is the brief, which Draft Desk now sends as "context only". It needs a way to send the brief as the thing to review. | A checklist of what the brief asks for, which later tools could use to check the draft against. That makes it the most useful structured output of all: `{"requirement":"…","source":"brief words"}`. |
| **SW2** Tutor Feedback to Action Plan | An input for the student's real tutor feedback. | An action list, `{"action":"…","p":[3]}`, ticked off in the app. This is idea B with a human tutor's feedback. |
| **SW1** Revision Plan | Feedback or concerns as input (Draft Desk already holds AI feedback that could go in). | A dated plan, `{"step":1,"what":"…","when":"…"}`. |
| **WT7** Referencing Helper / **AT8** Source Reliability | A reference list. The app could take the draft's own reference section. | Per reference: `{"ref":"…","issue":"…"}`. |
| **WT8** Paraphrase and Quotation Workshop | A box for the source passage beside the student's paraphrase. | Prose (it is a workshop). |
| **AT10** Socratic Tutor / **RP4** Viva Practice / **RP5** Brainstorming | Nothing technical: the direct-mode reply box already supports a conversation. They are about thinking rather than the draft, so it is a product choice. | Prose. The summary block is enough. |
| **SW3** AI-Use Record | Draft Desk already writes its own AI-use record, so this would duplicate it. | None. Leave it out. |
| **WT1** Which Writing Tool | Its recommendations would need to become buttons that pick a Draft Desk tool. | `{"recommend":"WT3","why":"…"}`, which is the one place where JSON would drive the app directly. |

## What I would do first

1. **Paragraph numbers for every send** (`[P1]` …), with the WT4-S rules about markers reused in the session block. This is small, helps every category 1 and 2 tool and is useful even with no tail.
2. **One shared "Draft Desk notes" tail**, tried first on ST1, AT3 and ST4. They already produce one row per paragraph, so the tail is just their table with Draft Desk's numbers. The app shows it on the Review tab's Paragraphs view, which exists already.
3. **WT9's subject string and WT3-P's sentence map** next, because both are visual wins on one paragraph and the tool already computes the data.
4. Leave WT2, WT3, WT10, WT4 and WT5-E as prose.

Each step needs the agreed real-chat tests. Register replies from practice drafts in the reply test kit before the app relies on them.
