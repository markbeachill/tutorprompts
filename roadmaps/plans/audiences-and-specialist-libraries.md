# Audiences, tool sets and specialist libraries: the way forward

Status: **discussion only** (asked for by Mark, 17 December 2026). Nothing here is built and nothing here changes the prompt libraries or Draft Desk. Reviewed against `main` of this repository (toolkit 4.5.0, Draft Desk 0.16.0) and `markbeachill/reflectivewriter` at v1.3 (4 July 2026). The current truth for the libraries is `src/` and `project-docs/`; for Draft Desk, `project-docs/draft-desk.md`.

This is a living document (Mark, 17 December 2026: "save doc in repo for discussion later" and add to it as the discussion goes on). New points go in section 9 onwards, newest last, with the date; the earlier sections are corrected in place when a point changes them.

## In short

- **Your three points are really one idea seen from three sides: who is writing decides which tools they see and how far the tutor may go.** A GCSE student, a nurse writing a revalidation account and a novelist need different tools and different amounts of modelling, but the same tutor underneath.
- **Treat "who" as two separate things.** *Level* (GCSE, A level, University, Postgraduate, Work, Writer) decides which tools are shown and how the feedback is pitched. *Domain* (general academic writing, reflective practice, healthcare, and so on) decides which library, or "collection", the tools come from. Mixing the two in one list makes the grid explode.
- **The grid is cheap and worth doing first.** One editable table (tools down the side, levels across the top) can drive four things this project already has: the website's "where to start" advice, custom packs for a chat, Draft Desk's Ask tutor list for each level, and the parent or teacher lock planned for the simple view. No prompt text changes. A first-cut grid is in section 4 for you to edit.
- **For work and writer users, relax the *wording* rule, never the *content* rule.** The tutor could show two or three alternative wordings of the writer's own sentence and explain the difference, but still never invent facts, sources, quotations or experiences, and still leave the choice and the typing to the writer. That is a change to teaching behaviour, so under your 16 December rule it belongs in the libraries (with labels), not in Draft Desk only.
- **Reflective Writer is a fork that has fallen five months behind.** It copies this repository's structure from mid-2026 (its generator is 617 lines against this one's 1,935) and has none of the Draft Desk machinery. Keeping two copies of the engine in step is the real long-term cost, not the content.
- **Recommendation: no new "framework" yet.** Do it in three steps, each useful on its own: (1) the audience grid in this repository; (2) a decision on the modelling rule for Work and Writer, piloted on a few tools as a normal library change; (3) bring Reflective Writer's *source* into this repository as a second collection built by the same generator, so Draft Desk can offer reflective tools without a second engine. Decide step 3 only after steps 1 and 2.

## 1. Your points and questions, restated

1. **Different users need different tools.** A school student will not use referencing (WT7), a research proposal checker (RP1 to RP3) or a viva practice (RP4). Showing them everything makes the menu longer, the choice harder and the wrong tool more likely. You want a **grid of which tools or tool categories are available for which educational background**, and you want it to be **user-editable**, not fixed in code.
   - *Expanded:* "user" here can mean three people. The maintainer (you) sets the defaults. A teacher or parent may narrow them for a class or child (this is the simple view lock already planned). A student or writer may want to see more than their default ("show all tools"). A good design lets each of these edit their own layer without touching the others.
2. **Specialist libraries, not only general ones.** The toolkit is a general academic writing set. There is room for libraries built for one field or task, as Reflective Writer is for reflective practice, and **these should be usable in editing software like Draft Desk**, not only as a file uploaded to a chat.
   - *Expanded:* the question underneath is whether Draft Desk is "the Tutor Prompts app" or "an app that can host any of your libraries".
3. **Professionals and writers.** For an adult writing for work or publication, there is no assessment to protect, so the "never copy, never rewrite" rules may be looser: the tutor could **show more models**. The tools should still be **educational** (the writer learns the move) **but also practical** (the writing gets better today). Editing software would suit them too.
   - *Expanded:* the hard question is what the boundary protects when there is no marker. Section 5 argues it still protects the writer's facts, voice and skill, even if it no longer protects a grade.
4. **You have worked on this before in Reflective Writer and are revisiting it now.** What did that work get right, and what should change?
5. **The way forward.** Set out use cases. Look at the existing structure and ask whether a **framework** or **some other kind of reuse** applies, **without things getting too complicated**, or whether things should simply be **kept separate**.

## 2. What already exists

### In this repository

- **32 tools in five families** (WT, ST, AT, RP, SW), each with a mode (`tool_mode`) and metadata in `src/prompt-library/tool-metadata.json`.
- **Packs**: a master library, five family mini-libraries, single-tool packs, and **custom packs** (`src/prompt-library/custom-packs/*.yml`, a list of tool codes). A custom pack is already, in effect, one column of an audience grid; there is just no grid that produces them.
- **Shared rules** (`shared/01-global-rules.md`, `05-help-system.md`) with a three-sentence "Level, discipline and task calibration" section and no per-level guidance.
- **Labels inside shared text** that let one source build different outputs while the libraries stay byte-identical: `<!-- LIBRARY ONLY -->` and `<!-- TOOL MODE: x -->`. This pattern is the cheapest way to add audience-specific text later (section 6).
- **Draft Desk**: app packs (`app-packs/draft-desk.yml`, 19 tools plus three app variants), chat and direct deliveries, a **level list** (School 14 to 16 GCSE, School 16 to 18 A level, University (default), Postgraduate, Work, Writer) with a one-line pitch sent to the AI, and an **empty simple view** (`js/features.js`) meant for a parent or teacher to hide and lock features.
- **A rule from 16 December**: text written only for Draft Desk is delivery and format only. Anything that changes what the tutor teaches, allows or refuses needs your sign-off. The current level line is one of the items already flagged as "drift" in `plans/draft-desk-app-only-rules.md` (#4), because it gives per-level guidance that no library has.

### In Reflective Writer (`markbeachill/reflectivewriter`, v1.3)

- **33 tools in five families**: Reflective Foundations (RF1 to RF9, anyone), Reflective Frameworks (FW1 to FW6: Gibbs, What? So What? Now What?, Kolb, Brookfield, Choose a Model, Anti-Box-Ticking), NHS and Healthcare (NH1 to NH6, NMC), Medical (MD1 to MD6, GMC and royal colleges) and US and Academic (US1 to US6, DEAL, service learning, ePortfolio).
- **Built the same way as this repository was in mid-2026**: header, shared rules, help system, tool modes, family-first master routing, single-tool packs, an audit pack, source material, examples. `REFLECTIVE_WRITER_UPDATE_GUIDE.md` records a deliberate port of this repository's patterns ("inherit maturity, not bulk").
- **Its own global rules** (about 17 KB), rewritten around reflection. The authorship rule is *stronger* than this repository's: the tutor must never invent what happened, how the writer felt, what they realised or what they will change. Privacy is central (rolling anonymisation checks), and there is a wellbeing section for difficult events.
- **Its specialist libraries already serve professionals** (registered nurses, doctors). It shows that "professional" does not automatically mean "looser rules": a revalidation account has to be the nurse's own experience for professional, not academic, reasons.
- **Specialist libraries ask fewer setup questions**: choosing the NHS library implies the NMC context. That is the same idea as Draft Desk's level setting, done by choosing a library.
- **What it lacks** compared with this repository today: Draft Desk and app packs, `LIBRARY ONLY` and `TOOL MODE` labels, library fingerprints, the newer help system and tool-mode wording, and five months of fixes. Its generator is a separate, older copy.

## 3. Use cases

Each is a person, the job they bring, where they would work, and what the tutor may and may not do. The "modelling" column uses the scale in section 5.

| Who | Typical job | Where | Tools that matter most | Modelling |
| --- | --- | --- | --- | --- |
| **GCSE student (14 to 16)** | English or history essay, coursework paragraph | Chat on a school laptop or phone; Draft Desk with a parent | WT2, WT3, WT4 (fewer items), WT10, AT3, SW1 | 1: one made-up model on request |
| **A level student (16 to 18)** | Essay, NEA or EPQ, personal statement | Chat; Draft Desk | As GCSE plus WT6, WT9, ST2, AT2, AT4, AT8; WT7 and RP1 for an EPQ | 1 |
| **University student** (the default) | Assignment, report, dissertation chapter | Draft Desk on a laptop; chat for planning | All writing, structure and thinking tools; WT7, WT8 | 1 |
| **Postgraduate** | Thesis, research proposal, article draft | Draft Desk; chat for viva practice | ST3, AT6, AT9, RP1 to RP4 | 1 |
| **Professional writing at work** | Report, briefing, proposal, policy, email to a client | Draft Desk (desktop), Word | WT2, WT6, ST2, ST4, AT2, AT4, SW2; future work tools | 2: alternatives of their own wording |
| **Writer** (adult, any reader) | Article, blog, non-fiction chapter, newsletter | Draft Desk | WT2, WT6, WT9, ST2, ST4 | 2 |
| **Reflective practice, student** (nursing, medicine, teaching, social work placement) | Placement reflection with Gibbs or Kolb | Chat; Draft Desk | RF, FW, NH2, MD1 | 1 for wording, 0 for content |
| **Reflective practice, professional** (registered nurse, doctor) | NMC revalidation account, portfolio entry, significant event | Draft Desk with anonymisation check | NH1, NH3 to NH5, MD2 to MD6 | 1 for wording, 0 for content |
| **Teacher or parent** (not a writer) | Choose the tools a class or child sees | Website, Draft Desk simple view | The grid itself | n/a |

Two things stand out. First, the reflective rows show that the content boundary (never invent experience or feeling) is the same for a student and a professional; only the wording boundary moves. Second, Work and Writer are the only rows with a different teaching rule, so they are the only place a new library rule is needed.

## 4. The grid

### What it is

One table, kept in the repository, with a row for each tool and a column for each level. Each cell says one of three things:

- **●** shown by default for that level;
- **○** available, but under "more tools" (not in the first list);
- **–** not offered for that level (still reachable by code in a chat library, because the master library contains every tool).

Families give a default for every tool in them, and a tool row can override its family. That keeps the grid short to read and still lets you make exceptions (WT7 off for GCSE while the rest of WT is on).

### How it would be used

| Where | What the grid does | Changes prompt text? |
| --- | --- | --- |
| Website "where to start" and download pages | "I am a GCSE student" shows the ● tools and a ready-made pack | No |
| Audience packs for a chat | The generator builds one custom pack per column (for example "GCSE writing pack") from the ● and ○ tools, using the existing custom-pack mechanism | No (custom packs already exist) |
| Draft Desk Ask tutor list | Shows the ● tools for the draft's level, with "more tools" for ○ | No |
| Draft Desk simple view (parent or teacher) | Starts from the level's column; the adult can turn tools off and lock the choice, and export it as a file a class can import | No |

### Who edits it

- **You**, in the repository: the defaults. Suggest a CSV file (`src/audiences/tool-audiences.csv`) because it opens in Excel or Google Sheets, with the generator checking every tool code and symbol. A YAML file would also work but is harder to edit as a table.
- **A teacher or parent**, in Draft Desk (Settings, simple view): a copy of one column, ticked and locked, saved as a small file to share.
- **The student or writer**: "Show all tools" in Draft Desk, unless an adult has locked it.

### First-cut grid (Claude's guess, for you to correct)

Draft Desk's level names, shortened. Tools not yet in Draft Desk still appear, because the grid also drives chat packs.

| Tool | GCSE | A level | Univ. | Postgrad | Work | Writer |
| --- | --- | --- | --- | --- | --- | --- |
| WT1 Which writing tool | ● | ● | ● | ● | ● | ● |
| WT2 Clarity Clinic | ● | ● | ● | ● | ● | ● |
| WT3 Single paragraph | ● | ● | ● | ● | ● | ● |
| WT4 Find my mistakes | ● | ● | ● | ● | ● | ● |
| WT5 Teach me this mistake | ● | ● | ● | ○ | ○ | ○ |
| WT6 Style and clarity | ○ | ● | ● | ● | ● | ● |
| WT7 Referencing helper | – | ○ | ● | ● | ○ | – |
| WT8 Paraphrase and quotation | ○ | ● | ● | ● | ○ | – |
| WT9 Flow and coherence | ○ | ● | ● | ● | ● | ● |
| WT10 Parsing your own sentences | ● | ● | ○ | ○ | ○ | ○ |
| ST1 Paragraph structure across a draft | ● | ● | ● | ● | ● | ○ |
| ST2 Whole-work structure | ● | ● | ● | ● | ● | ● |
| ST3 Expert meaning review | – | ○ | ● | ● | ● | ○ |
| ST4 Reverse outline | ○ | ● | ● | ● | ● | ● |
| AT1 Assignment brief checker | ○ | ● | ● | ● | ○ | – |
| AT2 Argument map | ○ | ● | ● | ● | ● | ○ |
| AT3 Descriptive vs analytical | ● | ● | ● | ● | ○ | – |
| AT4 Evidence gap | ○ | ● | ● | ● | ● | ○ |
| AT5 Concept clarity | ○ | ● | ● | ● | ○ | – |
| AT6 Literature use | – | ○ | ● | ● | – | – |
| AT7 Counterargument and limitations | ○ | ● | ● | ● | ● | ○ |
| AT8 Source reliability | ● | ● | ● | ● | ● | ○ |
| AT9 Critical opponent | – | ○ | ● | ● | ● | ○ |
| AT10 Socratic tutor | ● | ● | ● | ● | ○ | ○ |
| RP1 Research question | – | ○ | ● | ● | – | – |
| RP2 Methodology fit | – | ○ | ● | ● | ○ | – |
| RP3 Research supervisor review | – | – | ○ | ● | – | – |
| RP4 Viva or supervisor practice | – | ○ | ○ | ● | – | – |
| RP5 Topic brainstorming | ○ | ● | ● | ● | – | ○ |
| SW1 Revision plan | ● | ● | ● | ○ | – | – |
| SW2 Tutor feedback to action plan | ● | ● | ● | ● | ● | ○ |
| SW3 AI-use record | ● | ● | ● | ● | ● | ○ |

Notes on the guesses: A level ○ on WT7, RP1 and RP2 is for the EPQ; Work ○ on WT7 is for reports that cite sources; Writer is light on academic tools on purpose, because its useful tools mostly do not exist yet (section 5).

### Domains are a second axis, not more columns

Reflective tools should not become columns 7 to 12 of this grid. A domain collection (Reflective Writer) would have its **own grid** with its own audiences (for example: student on placement, registered professional, any reflective writer, US higher education). Draft Desk would ask "which collection?" once (or a teacher would set it), then use that collection's grid for the level. This keeps each grid small enough to read on one screen.

## 5. Work and writer users: what may relax

### The modelling scale

| Level | What the tutor may show | Today |
| --- | --- | --- |
| **0. Content never** | Never the writer's facts, figures, quotations, sources, events, feelings or conclusions. | All libraries, all levels. Should stay for everyone. |
| **1. One made-up model** | A short model on different content, or one labelled model where the tool allows, on request or when stuck. | This toolkit and Reflective Writer. Draft Desk was aligned to it in December. |
| **2. Alternatives of the writer's own wording** | Two or three short alternative versions of a sentence the writer wrote, each with a one-line reason ("shorter", "puts the actor first", "less formal"), for the writer to choose from, adapt or ignore. | Nowhere. |
| **3. Edited passage** | A tightened version of a short passage, with the changes explained. | Nowhere. |
| **4. Ghost-writing** | Drafting from notes, or rewriting the whole piece. | Out of scope for every audience: plenty of other tools do this, and it teaches nothing. |

**Suggestion:** Work and Writer get level 2 by default, and level 3 only for a passage of a few sentences, only on request, and only in tools that are about wording (WT2, WT6, WT9). Students stay at level 1. Nobody gets level 4.

### Why the content rule still holds for adults

- **Facts and sources**: an invented figure in a client report or an invented quotation in an article does more harm than in an essay.
- **Voice**: writers come for help sounding like themselves, more clearly. Wholesale rewrites flatten voice, which is the opposite of what the Writer level's pitch line already promises ("Respect their voice").
- **Reflective professionals**: a revalidation account or portfolio entry has to be the professional's own experience. Reflective Writer's stricter rule applies to them whatever their seniority.
- **Learning**: the tools stay educational because each alternative comes with a reason. The writer learns the move ("put the actor first") as well as getting a better sentence.

### Practical tools a writer would want (ideas, not proposals yet)

Most of these are existing tools with a different pitch; a few would be new. If you want them, they could be a small "Work and writing" collection or extra tools in the existing families.

- **Plain English edit**: WT6 at level 2, aimed at a named reader.
- **Cut by a third**: find what can go, show the move on one paragraph, the writer does the rest.
- **Purpose and reader check**: who is this for, what should they do after reading, does the first paragraph say so (close to AT1 for a brief at work).
- **Summary first**: check that an executive summary or opening says the conclusion (ST2 or ST4 pitch).
- **Tone for the reader**: firm but polite, formal or informal, with alternatives of the writer's own sentences.
- **Headline and opening** for articles.

### Draft Desk for work and writers

- Draft Desk's rule "never a button that puts AI text into the draft" should stay, even at level 2. Alternatives appear beside the draft and the writer types or pastes their choice. This keeps the authorship record honest and keeps Draft Desk one product with one promise. (Open question 5.)
- The Writer and Work levels already exist. They would need the grid (fewer academic tools), the level 2 rule in the prompt, and perhaps an Ask tutor list that leads with WT2 and WT6.

## 6. Reuse: a framework, something lighter, or separate?

### What is genuinely shared, and what is not

**Shared by any tutor collection** (the "engine"): the build script and its checks; the header, manifest, launcher and router mechanics and placeholders; tool modes and their wording; the help system and EAL mode; output discipline, layout and phone-readability rules; Markdown output rules; the distress and privacy sections (with domain wording); single-tool and custom packs; app packs, deliveries and the Draft Desk session block; fingerprints and archives.

**Specific to a collection** (the "content"): the identity sentence; the integrity rule's wording (academic work versus the writer's own experience); the domain's teaching-loop focus; tools; families; audiences and grid; examples, source material and audit cards; the website.

Roughly, two thirds of `01-global-rules.md` is engine and one third is content. The tool blocks are all content. *(Corrected 17 December 2026, section 11: by length only about a quarter of the global rules is pure engine, and nearly every section is written for students. Share the machinery, not the prompt text.)*

### The options

| Option | What it means | Good | Bad | Complexity |
| --- | --- | --- | --- | --- |
| **A. Keep separate** (today) | Two repositories, two generators, two sites | Nothing to build. Each can move freely. | Every engine fix is done twice or not at all (Reflective Writer has already missed five months). No reflective tools in Draft Desk without copying Draft Desk machinery into it. | Low now, rising every month |
| **B. Separate engine package** | Extract the generator and shared mechanics into its own repository or package; each collection repository uses it | Clean in theory | A third repository to version and release; every change needs two pull requests; overkill for one maintainer | High |
| **C. One repository, several collections** | Reflective Writer's `src/` moves into this repository as a second collection (for example `collections/reflective/`); one generator builds both; Draft Desk can offer either | One engine, one set of checks, one Draft Desk. Fixes reach both. | The generator needs a "collection root" option. Reflective Writer's global rules must be brought up to this repository's structure (a library change for it, with a version bump). Its website needs a decision (stay in its own repository, built from here, or move under this site). | Medium, once |
| **D. Port only the app builder** | Copy this repository's app-pack code into Reflective Writer and point a second Draft Desk build at it | Reflective tools in Draft Desk soonest | A third copy of the app-pack code; drift guaranteed | Low now, high later |

### A middle step that helps whichever option you choose

*(Superseded 17 December 2026: section 11 recommends not splitting the global rules. Kept here for the record.)*

Split this repository's `01-global-rules.md` into an engine part and a content part, as two source files that concatenate to exactly the same text, so every library stays byte-identical and the fingerprints do not change. Then a second collection only has to write its own content part. This is the same trick as the `LIBRARY ONLY` labels and needs no prompt change.

Audience-specific behaviour (the level pitch, the level 2 modelling rule for Work and Writer) would use a label in the shared rules, in the same style as `TOOL MODE`:

```text
<!-- AUDIENCE: work, writer -->
...the level 2 rule...
<!-- END AUDIENCE -->
```

Audience packs and Draft Desk prompts for those levels keep it; other builds drop it. The general libraries would carry the text for all levels with a "use only the section for the writer's stated level" line, or leave it out until tested. This moves the level guide out of Draft Desk-only text (fixing drift item #4) and into the libraries, where it can be tested.

## 7. Recommendation

1. **Now: the grid, in this repository only.** Agree the first-cut grid (section 4), store it as an editable CSV, and use it for Draft Desk's Ask tutor list (● first, ○ under "more tools") and the website's "where to start". Generating one chat pack per level comes free from custom packs. No prompt text changes, no library release. This also gives the simple view its first real content.
2. **Next: decide the modelling rule for Work and Writer.** If you agree with level 2, pilot it on WT2 and WT6 as an ordinary library change (labelled block, version bump, test cards, real-chat tests on the food-waste practice draft and a work email), with the HTML prompt diffs for your sign-off. Move the per-level pitch into the libraries at the same time.
3. **Then: decide Reflective Writer's home.** Lean: option C (one repository, two collections), done in stages, sharing the machinery but not the prompt text (revised 17 December 2026, section 11): give the generator a collection root, move Reflective Writer's source in, rebuild its libraries with this engine (its own version bump), then add a reflective app pack to Draft Desk with a collection picker. Keep its website where it is until the build works, so its users see nothing change. If you would rather keep the two projects fully apart, choose option A and accept that reflective tools stay chat-only.
4. **Not now:** a separate engine package (B), new Work or Writer tools before step 2 has been tested, any Draft Desk button that puts AI text into a draft, or columns for domains in the level grid.

Each step stands alone. If you stop after step 1, the toolkit is simpler for school students and the simple view has a purpose. If you stop after step 2, work and writer users have a genuinely different, tested tutor. Step 3 only makes sense once you know you want more than one collection in Draft Desk.

## 8. Open questions for you

1. **Grid symbols.** Is three states (shown, more tools, not offered) right, or is on and off enough? And should "not offered" hide a tool from the master chat library too, or only from audience packs and Draft Desk? (Suggestion: never remove it from the master library.)
2. **The first-cut grid.** Which cells are wrong? The ones most worth a second look: GCSE and WT8 (quotation in English literature), A level and the RP tools (EPQ), Work and WT7, Writer and anything academic.
3. **Who may edit what in Draft Desk.** Can a student widen their own list ("show all tools") unless a parent locks it, or should the default be locked for the GCSE level?
4. **Modelling for Work and Writer.** Level 2 by default, level 3 for a short passage on request? Or keep everyone at level 1 for now?
5. **Draft Desk's "no AI text in the draft" rule for Work and Writer.** Keep it for everyone (suggested), or allow "use this wording" for adult levels only?
6. **Professional reflective writers.** Agree that they keep the strict content rule (no invented experience, feelings or learning) whatever their level?
7. **Reflective Writer's future.** Bring it into this repository as a second collection (C), keep it separate (A), or pause it? And if it moves, should its website stay at its own address?
8. **Practical writer tools.** Do any of the ideas in section 5 appeal enough to plan, and as a separate collection or inside the existing families?
9. **Other specialist collections.** Is reflective writing the only one in mind, or are there others (for example lab reports, law problem questions, business reports) that should shape the design?
10. **Naming.** "Collection" for a library family such as Reflective Writer, "level" for the audience, "tool set" for one column of the grid: do these names work for you and for teachers?

## 9. Follow-up, 17 December 2026: specialisation, the professional ladder, one tool at a time

Mark's three further points, restated, then discussed.

1. **Tool sets specialise as they develop.** WT4 Find My Mistakes grew a Draft Desk variant, WT4-S, whose reply is a JSON Lines list so Draft Desk can build its sentence-by-sentence correction screen. That specialisation became an issue of its own (format, drift from WT4, testing). A report writer's tools may specialise too, but in a different direction.
2. **The professional tier is a simple step up from a spelling and grammar checker**, and could grow much further into specialisms, probably more for fact-based writing (journalism, reports) than for fiction. Ideas welcome.
3. **The libraries focus on one tool at a time.** Tool sets by audience may or may not clash with that.

### 9.1 Specialisation: expect it, but keep it in two lanes

WT4-S shows the pattern: a tool is fine in a chat, then an app screen (or an audience) needs something more particular, and a second version appears. That will keep happening. A report writer is likely to push on **structure** (sections such as summary, findings and recommendations, and whether each recommendation follows from a finding) rather than on sentences, so a report variant would probably specialise ST2 or ST4 into a section map, not WT4 into a mistake list.

The risk is variants multiplying (tool × audience × delivery) and quietly teaching different things. Two lanes keep it manageable:

- **Format lane (app variants).** A variant may change *what the reply looks like* so a screen can read it (WT4-S's JSON Lines, WT3-P's paragraph map, a future report section map). It keeps its base tool's teaching contract. This is the existing rule for Draft Desk-only text, and it is where most specialisation will land.
- **Teaching lane (library).** Anything that changes *what the tutor teaches, allows or refuses* for an audience (the level 2 modelling rule, a report writer's priorities) goes into the library sources, either as a labelled audience block (section 6) or as a new tool in a collection. It is versioned, tested and signed off like any library change.

Practical rules that follow:

- **A variant only when a screen or a delivery needs a different reply shape.** Not one variant per audience: audience differences belong in the audience block, which every tool shares.
- **Variants inherit their base tool's grid cells** (WT4-S is offered wherever WT4 is), so the grid does not grow a row per variant.
- **Keep a short register of variants** (base tool, what changed, why, which screen reads it) next to `app-packs/draft-desk.yml`, so that the next WT4-S is a deliberate choice rather than a surprise. The app-only rules inventory (`draft-desk-app-only-rules.md`) already records some of this.
- **When a variant starts teaching differently, promote it.** If a specialised tool needs its own contract (for example a full report review), it becomes a proper tool in the library (new code, metadata, test cards), not an ever-longer variant.

### 9.2 The professional ladder

Starting from Mark's framing, professional help is a ladder. Each rung is a step up from the one below, and each still teaches.

| Rung | What it does | Built from | Modelling (section 5) |
| --- | --- | --- | --- |
| **1. Checker that explains** | Spelling, grammar and punctuation, as a checker does, but each item says what the rule is, and patterns are named once ("you often split the subject from its verb"). | WT4 / WT4-S, pitched for adults; WT5 on request | 1 to 2 |
| **2. Clarity and style** | Plain English, wordiness, tone for the reader, with two or three alternatives of the writer's own sentence. | WT2, WT6, WT9 | 2 |
| **3. Shape for the genre** | Does the piece do what its genre needs: a report leads with the finding, a briefing with the decision needed, an article with the news? | ST2, ST4, plus genre notes | 1 to 2 |
| **4. Specialisms** | The craft of one kind of fact-based writing (below). | New tools, mostly re-pitched AT and ST tools | 1 to 2; content rule never relaxed |

Rungs 1 and 2 are where a Work or Writer user starts, and they already exist. Rung 3 is mostly existing tools with a genre line. Rung 4 is where new collections could come from.

**Why fact-based writing first:** its quality can be checked against shared standards (is the claim sourced, is the number explained, is the lead the news), which suits a tutor. Fiction's quality *is* the voice, which is exactly what a tutor must not take over; craft tools for fiction are possible (point of view, pace, dialogue tags) but carry the most risk of rewriting, so they come last.

**Ideas for rung 4 (not proposals yet):**

- **Journalism and news writing:** lead and inverted pyramid check; attribution check (who says so, for every claim); balance and right of reply; headline honesty (does the headline say more than the story); numbers and percentages explained. Builds on AT4 (evidence gaps), AT8 (source reliability) and WT6's "who says so" stance check.
- **Claims check (any fact-based writing):** list each factual claim, mark it sourced, hedged, or needs a source, and ask the writer to check it. The tool **never** confirms a fact itself or supplies a source, because AI cannot do that reliably and an invented confirmation is worse than none.
- **Reports, briefings and policy papers:** summary-first check; finding-to-recommendation chain (each recommendation traced to a finding, close to AT2's argument map); "what do you want the reader to do" check; section map (a likely Draft Desk variant, see 9.1).
- **Science and health communication:** risk and uncertainty in plain words; hedging that matches the evidence; jargon defined for a lay reader. Close to AT5 and the stance check.
- **Technical and instructional writing:** one action per step, conditions before actions, consistent terms for the same thing.
- **Bids and grant applications:** does each section answer the funder's question (AT1's brief checker, re-pitched for a call for proposals).
- **Plain-language public writing** (councils, charities, NHS leaflets): reading age, a named reader, one message per section.
- **Fiction, last:** craft explanations with made-up examples only (level 1), no alternatives of the writer's prose.

Several of these reuse an existing tool's contract with a new pitch. That is the cheapest way in: a specialism could start as an audience or collection block over existing tools, and only become new tools once a test shows the existing contract does not fit.

### 9.3 One tool at a time and tool sets

**Mostly no clash.** A tool set by audience decides *which tools are offered*, not *how many run at once*. The rule "run only the selected tool" stays exactly as it is, and a shorter menu actually helps it: fewer wrong tools to choose or route to. The audience block (level pitch, modelling level) is a global rule like UK English or EAL mode; it changes how every tool speaks, not which tool runs.

**Where it could clash, and what to do:**

- **"Just check everything" expectations.** A professional used to a spelling and grammar checker will expect one pass that finds everything. A combined tool would break single-tool discipline and manageable feedback. Better: a **workflow**, a fixed sequence of single-tool steps (for example WT4, then WT6, then ST2), where Draft Desk sends one tool per request and moves to the next when the writer is ready. Each prompt is still single-tool, so the libraries' rule holds; the app holds the sequence. In a chat, the launcher could suggest the order without running it.
- **Specialist checklists that look like several tools.** A journalism check touches leads, attribution and numbers. Make it **one tool with its own contract** and a Tier 1 summary (tiered review), not several tools merged on the fly.
- **Audience text that overrides a tool.** If an audience block started changing one tool's own rules (for example WT4's limits), the tool's behaviour would depend on two places at once. Keep audience blocks to pitch and modelling; anything tool-specific goes in the tool, or in a variant if it is format only (9.1).
- **Draft Desk already enforces it:** every request is one tool's prompt, so tool sets and workflows sit naturally on top.

### 9.4 New open questions

11. **Workflows.** Would a professional workflow (a fixed order of single tools, held by Draft Desk) be worth planning, or should professionals pick tools one by one like students?
12. **First specialism.** If rung 4 is explored, which first: journalism, reports and briefings, or a general claims check that serves both?
13. **Variant register.** Agree that a variant may change only the reply's shape, and that anything that teaches differently becomes a library tool?

## 10. Research, 17 December 2026: who else teaches writing without ghost-writing?

Mark asked whether anybody else does something similar: specialist or professional writing support that teaches but does not ghost-write. This is a quick web scan (one session, English-language sources, mostly UK and US), not a full market review. Product claims come from the makers' own pages or press coverage and have not been tested here.

### In short

- **For school and university students, the idea is now common.** Khan Academy, Turnitin and several smaller tools have coaches that refuse to write the work, and the big chat products have "study" or "learning" modes. Most are US-focused, tied to one platform, and paired with a teacher dashboard.
- **For professionals and writers, it is almost empty.** Commercial tools split into **rewriters** (Grammarly, ProWritingAid, Hemingway Plus) and **company style-guide enforcers** (Writer). The only "teach, don't rewrite" examples found for adults were a research prototype for business communication and journalism prompt advice. This supports the professional ladder in section 9.2.
- **The claims-check idea has close cousins for fact-checkers, not for writers.** Full Fact's tools flag checkable claims for human checkers and never verify them automatically. Journalism prompt guides suggest the same thing (list the claims, do not verify them). Nobody seems to package it as a tutor for the writer.
- **Reflective practice has guidance and prototypes, not a maintained toolkit.** Universities publish advice on using AI as a Gibbs coach, one question at a time. Reflective Writer looks unusual in being a maintained, multi-library set.
- **What looks distinctive about this project:** it works in any AI chat (or in Draft Desk), it is free and open (MIT), its prompts can be read, it is pitched for UK levels, it has named tools with defined modes, and the student keeps the process record rather than an institution.

### How fast this is changing (Mark, 17 December 2026)

Mark ran a similar survey about six months earlier (mid-2026) and found little or nothing. Most of what is listed below is recent: Grammarly's agents, the chat study and learning modes and Turnitin Clarity date from 2025, and several items are from the last six months (StoryCoach and Writor, published in 2026; Tutor Copilot, November 2026; Grammarly's "Expert Review" row, March 2026). Khan Academy's Writing Coach (2024) is the main older one. What follows:

- **The student gap has closed.** "An AI that coaches without writing for you" is no longer unusual for students, so Draft Desk's difference is its approach: works with any AI, free and open, named tools with tested modes, UK levels, and the student owning the record.
- **The professional and writer gap is still open, but under time pressure.** Given the pace, someone may fill it within months.
- **Re-scan every few months.** A light repeat of this scan (same categories, new entries dated) keeps the picture current. Added to the to-do list in `roadmaps/README.md`.

### What exists, by kind

| Kind | Examples | What they do | Compared with TutorPrompts and Draft Desk |
| --- | --- | --- | --- |
| **School and student coaches** | Khan Academy Writing Coach; Tutor Copilot (built by a Wisconsin high-school student) | Writing Coach guides students through understanding the assignment, outlining, drafting and revising, and says it "never does the work for students". It is free for US teachers and shows them time spent at each stage, chats and paste alerts. Tutor Copilot scores a draft against a rubric, suggests improvements and "never changes their words". | Same principle. They are a platform you sign in to, with a teacher view and a rubric score. Ours works in any chat or in Draft Desk, has no teacher view, and avoids grades. |
| **Process records for institutions** | Turnitin Clarity; Grammarly Authorship | Clarity records drafting, pasted text, time and the student's chats with its assistant, which is designed to refuse to complete the assignment. It shows the record to the teacher as context, not proof. Authorship records where text came from. | Close to Draft Desk's versions and AI-use record, but owned by the institution. Draft Desk's record stays with the student, who decides whether to share it. |
| **Chat "learning modes"** | ChatGPT Study mode, Gemini Guided Learning, Claude's learning style | General Socratic modes: questions and step-by-step guidance instead of answers. | Not about writing in particular, no tool menu, and the user can switch them off. A library gives the same chat a defined writing tutor. |
| **Mainstream checkers and assistants** | Grammarly (proofreader, paraphraser, reader reactions, AI grader, citation finder, "Expert Review"); ProWritingAid; LanguageTool; Hemingway Editor | Explain some rules, but mostly fix or rewrite. Grammarly's paraphraser rewrites in a chosen tone. Hemingway's free editor only highlights problems; its Plus version adds AI rewriting. Carleton College's AI blog warns that Grammarly's AI grader can write text that "fixes" its own suggestions. | Rung 1 of the professional ladder, but they rewrite. "Reader reactions" (how a reader might take this) is a good idea for a teaching tool too. |
| **Workplace style governance** | Writer (writer.com), Grammarly Business style guides | Enforce a company's terms, tone and style rules across teams. | Rules for consistency, not teaching. No overlap. |
| **Research prototypes** | StoryCoach (business communication, 2026); Writor (writing-centre pedagogy, 2026); iReflect (reflection feedback, National University of Singapore) | StoryCoach never writes or rewrites. It gives one strength, one opportunity and one reflective question, and drafts became much more vivid (57 paired drafts). Writor was rated above general chat tools but below human tutors, and "specificity" was its weakest score. iReflect gave rubric scores on student reflections; students improved but found it rigid and formulaic. | StoryCoach is the closest thing to "professional, teaching, no rewrite" found, and it backs a short, focused format. Writor's weak specificity supports our rule of quoting the writer's own text. iReflect warns against scores. |
| **Journalism and fact-checking** | Full Fact AI; Online Journalism Blog's guide to AI review prompts | Full Fact's tools (used by more than 40 fact-checking organisations in 30 countries) flag checkable claims and match them to existing fact checks; humans do the checking. The blog guide uses AI as a reviewer that flags without editing: spelling, jargon, a list of claims and their sources (not verified), red-teaming and brevity. It warns that tools drift towards promotional, US-style writing. | Very close to the rung 4 ideas (claims check, jargon, brevity). Nobody packages them as a tutor for the writer with explanations. |
| **Reflective practice** | University of Southampton GenAI guide (AI as a Gibbs coach); Queen Mary blog on AI and reflective practice | Southampton: one question at a time through Gibbs, and the AI must not write or change the student's answers. Queen Mary names the tensions: AI smooths out the productive struggle, turns reflection into a performance, and becomes formulaic. | Matches Reflective Writer's design closely. The tensions are the ones its global rules already address. |

### Gaps this project could fill

1. **Professional and writer coaching that teaches.** Adults get rewriters or style police. A tutor that explains, offers alternatives of the writer's own wording (section 5, level 2) and leaves the choice to them appears to be rare.
2. **A claims check for writers.** Fact-checkers have claim spotting; writers do not. A tool that lists claims, marks which need a source and never verifies them would fit journalism, reports and science writing (section 9.2).
3. **Reflective practice as a maintained toolkit**, including the NMC and GMC contexts. Advice exists; maintained libraries seem rare.
4. **Portable and open.** Nearly every alternative is a platform you sign in to. A library that works in the AI a student or writer already uses, with readable prompts, is unusual.
5. **UK levels.** Most coaches are built for US schools.

### Lessons to borrow

- **Be specific and quote the writer's text.** This was Writor's weakest point. Our quoting rules already aim at it.
- **Keep feedback short and focused.** StoryCoach's one strength, one opportunity and one question is close to our "most important issue first" rule and worked for business writers.
- **Avoid scores.** iReflect's scores felt formulaic and inconsistent.
- **Never attribute feedback to named real experts.** Grammarly's "Expert Review" was criticised in March 2026 for presenting AI critiques under the names of real journalists and academics who had not agreed. If a specialism cites a style authority (for example Orwell or Plain English guidance), it should cite published guidance, never pretend to be a person.
- **Treat process records as context, not proof**, as Turnitin presents Clarity. Draft Desk already frames its history this way.
- **"Reader reactions"** (how a named reader may take the piece) is worth considering as a professional tool idea.

### A closer look: Revise (revise.io), 17 December 2026

Mark asked how Revise works compared with TutorPrompts. This is based on Revise's own pages (home, pricing, essay checker, incorporate feedback, about, and a student post on its blog), not on hands-on use.

**What it is.** A free word processor in the browser, made by Migraine, Inc. (Boston, US). It opens and saves Word (`.docx`) files with formatting, comments and tracked changes kept, as well as ODT, RTF, Markdown and PDF (PDFs are converted with a vision model). It has live collaboration, templates, APA 7 formatting, translation, "reconcile drafts" (merge several drafts and flag conflicts), and a developer kit for putting the editor in other apps.

**How the AI sits in the editor.** You give its agent an instruction. It reads the document, can do research, and **writes its suggested edits into the document as tracked changes**, which you accept or reject one by one. It can also leave comments in the margin that you reply to. You can switch models (it lists Grok, GPT, Gemini, Claude and its own). Its "tools" pages are mostly entry points to the same agent: essay checker, AI rewriter, proofreader, contract review, document review, incorporate feedback. You can also drive Revise from your own ChatGPT or Claude subscription through a plugin or connector (MCP), which costs nothing extra on Revise's side.

**Rewrite or teach?** It edits. The essay checker "reads the way a writing tutor would" but answers with proposed changes, not explanations. "Incorporate feedback" applies reviewer comments to the draft as edits. One good rule stands out: it says it will not invent facts, citations or evidence to satisfy a comment, and flags the gap instead. There is no academic integrity statement. "Ownership" is defined as approving each change ("get help without giving up ownership of the work", in the student post).

**Audience and price.** Everyone: students (essays, APA papers), professionals (contracts, proposals), writers, technical users. Free with a daily AI allowance; Plus $8 a month (no daily limit); Pro $20 a month (more usage, stronger models).

**Compared with TutorPrompts and Draft Desk**

| | Revise | Draft Desk | A library in a chat |
| --- | --- | --- | --- |
| Editor | Full Word-compatible editor, tracked changes, collaboration | Markdown underneath, plain or Word-like writing area, `.docx` open and download, tables and footnotes | None (the chat) |
| Where AI text goes | Into the document, as tracked changes | Never into the draft; feedback beside it | In the chat |
| Who changes the words | The AI proposes, the writer accepts | The writer | The writer |
| Teaching | Not stated; edits without explanation | Core: diagnose, explain, model on other content, the writer tries | Same as Draft Desk |
| Choosing a kind of help | Free-text instruction, a few preset tools | 19 named tools plus variants, with levels and options | 32 named tools |
| AI access | Its own models; or your ChatGPT or Claude subscription via plugin or MCP | Copy and paste (free), sign in, or API key | Any chat |
| Record | Edit history shows what the AI changed | Versions, comparisons, AI-use record, analysis report | None unless SW3 is run |
| Integrity stance | None stated | Built in | Built in |
| Cost and openness | Freemium, closed | Free, open (MIT) | Free, open |

**What this means.** Revise is level 3 to 4 of the modelling scale (section 5) built into a very good editor: the "accept or reject" model of ownership. It shows where the market for adults is going, and it confirms the gap in section 10: nobody pairs an editor like this with teaching. Draft Desk should not try to beat Revise as an editor; its reason to exist is the tutor and the rule that the writer makes the change.

**Worth borrowing**

1. **Use the writer's own AI subscription through a connector.** Revise's ChatGPT and Claude plugins give unlimited use with no API key. A Draft Desk connector (MCP) or the existing sign-in route, extended, would let a student or writer use a subscription they already pay for. Worth a separate look.
2. **Comments anchored to the text.** Revise puts comments in the margin next to the words they are about. Draft Desk's feedback sits beside the draft but is not anchored; with paragraph numbers (R3) it could point each feedback item to its paragraph, without changing the draft.
3. **"Map the tutor's feedback onto my draft" (without applying it).** Revise's "incorporate feedback" applies comments. A teaching version would place each comment from a teacher or editor next to the passage it is about and say what kind of change it asks for, leaving the change to the writer. This is SW2 (Tutor Feedback to Action Plan) inside Draft Desk.
4. **"Never invent facts to satisfy a comment; flag the gap instead."** The same as our rule, phrased well for the claims check (section 9.2).
5. **A Word file with the writer's own changes as tracked changes.** Draft Desk could download a `.docx` that shows the changes between two versions as tracked changes, all made by the writer, so a teacher sees the revision in Word.
6. **Templates.** Report, briefing and Gibbs-cycle headings as starting drafts.

**Not to borrow:** AI edits written into the draft as tracked changes, even for Work and Writer. Level 2 alternatives belong beside the draft, as comments, where the writer chooses and types.

#### Using the writer's own Claude or ChatGPT through a connector, 17 December 2026

Mark asked what idea 1 means and whether Draft Desk's screens and guard rails would still work.

**How it would work.** Claude and ChatGPT can both add "connectors" (built on a standard called MCP). Revise runs a small server that lets the AI read and edit a Revise document; the user adds it once in Claude's or ChatGPT's settings and then works in a normal chat, paid for by their own subscription. For Draft Desk, the connector would offer only a few actions: *list my drafts*, *get this draft*, *get the prompt for a tool* (for example WT4), and *save the feedback*. The student says in Claude "run Find my mistakes on my essay draft"; Claude fetches the draft and the tutor prompt, answers in the chat, and saves the reply back into the draft's history. The desktop app could run the server on the student's own computer (Claude's desktop app supports local connectors), so drafts stay local. The website would need a hosted server with sign-in, a much bigger step.

**Good and bad.** No copy and paste, no API key, a strong model, and a subscription the student may already pay for. But it only works in Claude and ChatGPT (not free chats generally), custom connectors may need a paid plan, and it is a new route beside paste, sign-in and API key, not a replacement for them.

**What survives, and what does not**

- **Side by side:** works, but across two windows: the chat in Claude, the draft in Draft Desk. Draft Desk's own screen does not show the conversation as it happens.
- **The Review screen (WT4-S sentence review) and other app screens:** work only for what is saved back. If *save the feedback* carries the reply in the expected format, Draft Desk can open the Review screen from it as it does from a paste. The chat itself is just text in Claude.
- **The tutor's rules:** as strong as in a chat library, no weaker and no stronger. The tool prompt carries the same global rules. The risk is the usual chat one: a long conversation drifts, whereas Draft Desk sends a fresh single-tool prompt each time.
- **"The writer makes every change":** stronger than Revise if the connector offers **no action that edits the draft**. Claude could read the draft and save feedback, but never write into it.
- **Draft Desk's checks** (reply format, the AI-use record, the report) apply only to what is saved back, not to everything said in the chat. A student could still ask Claude for a rewrite in the chat, exactly as they can today with any chat.

**Conclusion.** A connector would be a "chat library that saves into Draft Desk": handy for students who already use Claude or ChatGPT, keeping the draft, history and record in Draft Desk. It would not replace Draft Desk's own screens and guard rails, which depend on Draft Desk holding the conversation. Not started; worth scoping (including what each Claude and ChatGPT plan allows) only if the idea appeals.

### Revise's editor engine and open alternatives, 17 December 2026

Mark asked what Revise's editor is built on and whether open versions exist ("add both these"). From the projects' own pages; nothing has been tried here. Editor libraries change quickly, so check licences again before relying on them.

**Revise's own engine, sold as a kit (SDK).** Revise says its developer kit uses "the same engine that powers the Revise editor" and does not name an open-source base. It opens and saves Word files with Word-style layout (and ODT, RTF, Markdown, HTML, text), and keeps tracked changes, comments, footnotes, tables with merged cells, columns, headers and footers, numbering and styles. It has a tools interface for AI agents (any model with tool calling), live collaboration and headless editing on a server. **Licence: proprietary.** Free for evaluation, personal non-commercial apps and accredited schools; production use by businesses, charities and government needs a commercial licence, listed at $2,000 for one application (billed quarterly or yearly; the page does not say whether that is per period); enterprise pricing includes source code. The free schools licence makes it a possible option for Draft Desk, but closed source and a possible fee for the desktop app or wider use are real drawbacks.

**Open alternatives**

| Project | Licence | What it is | Tracked changes and comments | Footnotes | Notes |
| --- | --- | --- | --- | --- | --- |
| [docx-editor](https://github.com/eigenpal/docx-editor) (EigenPal) | Core Apache 2.0; review, collaboration and some other packages under a paid "Pro" licence | Word editor for the browser, React and Vue | Yes, but in the paid Pro review package | Not mentioned | Closest in shape to Revise. "Agent-ready" editor interface modelled on Word's Office.js. About 500 stars. (Earlier notes called it MIT; its page, as read here, says Apache 2.0 core plus Pro packages. Check before use.) |
| [Docxodus](https://github.com/JSv4/Docxodus) | MIT (contributors sign a CLA) | Word toolkit (.NET, compiled to WebAssembly for the browser, npm and Python packages) with a basic browser editor | Yes: compares two documents into real Word tracked changes; the editor accepts and rejects them and has comments | Yes, footnotes and endnotes kept and editable | No server needed. Its compare engine fits idea 5 above (a Word file showing the writer's own changes between versions). WebAssembly .NET is a heavy addition. About 100 stars. |
| [SuperDoc](https://github.com/superdoc-dev/superdoc) | AGPL-3.0, or a commercial licence | Word editor for the browser | Yes, threaded comments | Not mentioned | The most mature (about 1,100 stars, regular releases). AGPL means Draft Desk's source must stay open if it is used (it already is, under MIT, but the licences would need checking together) or a commercial licence. |

**More candidates (Mark's links, 17 December 2026).** Checked from each project's own page; star counts are approximate and change quickly.

| Project | Licence | What it is | Tracked changes, comments, footnotes | Notes |
| --- | --- | --- | --- | --- |
| [edit.chaxus.com](https://edit.chaxus.com/) ([ranuts/document](https://github.com/ranuts/document)) | AGPL-3.0 | A modified ONLYOFFICE (Word, Excel, PowerPoint, PDF) compiled to run in the browser; local processing, installable | Not mentioned on its pages (ONLYOFFICE itself has them) | About 2,000 stars. A whole office suite: far too heavy for Draft Desk's writing area, and AGPL. |
| [WordInWeb](https://github.com/theRealestAEP/wordinweb) | MIT | React Word viewer and editor aiming at near-Word visual parity | Yes to all three: a "suggesting" mode records Word insertions and deletions with accept and reject, comments in margin balloons, and an `addFootnote` call | The best feature match on paper, but very small (about 40 stars). Worth a test. |
| [docen](https://github.com/DemoMacro/docen) | MIT | Canvas Word editor aiming at Office layout fidelity, built on TipTap and ProseMirror (the family Milkdown belongs to), with headless Markdown to Word conversion | Not mentioned | About 70 stars, active, but its README says it is not yet stable for production. Its Markdown to Word conversion is close to what Draft Desk already does. |
| [docx-editor-mcp-app](https://github.com/eigenpal/docx-editor-mcp-app) (EigenPal) | Apache 2.0 plugin; bundled Pro parts free only inside the official plugin | A plugin that previews and edits Word files inside the ChatGPT, Codex and Claude desktop apps, locally | Uses EigenPal's editor | A working example of the connector route (see "Using the writer's own Claude or ChatGPT" above): the agent edits the file and a live preview shows the changes. Desktop apps only. |

**So far:** nothing is both mature and MIT. The three to try, in order: **Docxodus** (MIT, compare into tracked changes, footnotes), **WordInWeb** (MIT, tracked changes, comments and footnotes, but tiny) and **docen** (MIT, layout fidelity, unstable). SuperDoc remains the mature choice if AGPL or a commercial licence is acceptable.

**What it means for Draft Desk.** Draft Desk keeps drafts as Markdown, with a Plain text (CodeMirror) or Word-like (Milkdown, on ProseMirror) writing area, and converts to and from Word (`draft-desk-and-chat-libraries.md`, section 8; `draft-desk-ideas.md`, "Writing area"). That is simpler for prompts, comparisons and the AI-use record. A real Word editor would mainly add lossless Word round trips (nothing lost when a student opens and saves their own Word file) and tracked changes. It would also make "Markdown underneath" no longer true, which touches prompts, diffs, versions and the report. So the sensible next step is a test, not a switch: recorded as an idea in `draft-desk-ideas.md` ("Try a real Word editor"). The cheapest first use is probably Docxodus's compare engine, only for the Word download, leaving the writing area as it is.

### Sources

- Revise, [developer kit (SDK)](https://revise.io/sdk); [docx-editor](https://github.com/eigenpal/docx-editor), [Docxodus](https://github.com/JSv4/Docxodus) and [SuperDoc](https://github.com/superdoc-dev/superdoc) on GitHub
- Revise, [home page](https://revise.io/), [pricing](https://revise.io/pricing), [essay checker](https://revise.io/essay-checker), [incorporate feedback](https://revise.io/incorporate-feedback), [about](https://revise.io/about), [a student's post](https://revise.io/blog/how-revise-changed-the-way-i-write-papers)
- Khan Academy, [Meet Khan Academy Writing Coach](https://blog.khanacademy.org/meet-khanmigo-writing-coach-helping-learners-become-better-writers)
- Wisconsin Watch, [Could the right AI tool teach students to write better?](https://wisconsinwatch.org/2026/11/wisconsin-high-school-brookfield-teen-ai-tool-tutor-copilot-teach-students-better-writing/) (November 2026)
- Queen Mary University of London, [Exploring Turnitin Clarity](https://www.qmul.ac.uk/technology-enhanced-learning-team/telt-magazine/items/exploring-turnitin-clarity-rethinking-academic-writing-in-the-age-of-ai.html)
- Grammarly, [Grammarly Authorship](https://www.grammarly.com/edu/authorship); Tom's Guide, [Grammarly just added 9 AI agents](https://www.tomsguide.com/ai/grammarly-just-added-9-ai-agents-heres-how-they-can-help-your-writing)
- Nieman Lab, [Journalism folks offering editing advice as Grammarly's AI experts](https://www.niemanlab.org/2026/03/a-lot-of-journalism-folks-are-offering-editing-advice-as-grammarlys-ai-experts/) (March 2026)
- Carleton College, [Grammarly Revisited](https://www.carleton.edu/ai/blog/grammarly-revisited/)
- Tom's Guide, [Claude's learning modes and ChatGPT's Study Mode](https://www.tomsguide.com/ai/claudes-new-learning-modes-take-on-chatgpts-study-mode-heres-what-they-do); Pearson, [Gemini's Guided Learning and ChatGPT's Study mode](https://pearson.com/international-schools/international-schools-blog/2026/02/what-is-gemini_s-guided-learning-and-chatgpts-study-mode-.html)
- Hemingway Editor, [Highlighted issues](https://hemingwayapp.com/help/docs/highlighted-issues) and [Hemingway Editor Plus](https://hemingwayapp.com/hemingway-editor-plus)
- Schultz, [Feedback-Only AI for Writing Instruction](https://journals.sagepub.com/doi/10.1177/23294906251414835) (StoryCoach, 2026)
- [From Crafting Text to Crafting Thought](https://arxiv.org/html/2602.04047) (Writor, 2026)
- [iReflect: Enhancing Reflective Learning with LLMs](https://scitepress.org/publishedPapers/2025/134358/pdf/index.html)
- Full Fact, [About Full Fact AI](https://fullfact.org/ai/about/)
- Online Journalism Blog, [Using generative AI to help review your reporting](https://onlinejournalismblog.com/2024/10/08/using-generative-ai-to-help-review-your-reporting-subbing-jargon-and-brevity/)
- University of Southampton, [Teaching reflective writing with GenAI as a writing coach](https://genaiessentials.soton.ac.uk/2025/07/12/teaching-reflective-writing-with-genai-as-a-writing-coach/)
- Queen Mary University of London, [AI for reflective practice: thoughts and tensions](https://www.qmul.ac.uk/queenmaryacademy/educators/innovation-and-scholarship/innovative-pedagogies/centre-for-excellence-in-ai-in-education/blog/items/ai-for-reflective-practice-thoughts-and-tensions.html)
- Revise, [AI essay feedback tools for teachers compared](https://revise.io/blog/best-ai-tools-for-teachers-essay-feedback) (a vendor's comparison, used only to find tools)

## 11. Follow-up, 17 December 2026: is modular prompt text where this falls down?

Mark's questions: does splitting `01-global-rules.md` into an engine part and a content part (section 6) affect efficiency, whether an AI can cope with the rules, or maintainability? How often do rules mix shared mechanics with teaching content? And so is this where modular reuse falls down, so that it is better to keep the text specific to each library and use case?

### 11.1 The split has no effect at run time

The AI never sees a split. The two source files would be joined back together at build time, so every library would be the same text, character for character (the fingerprint check proves it). Length, cost per request and how well a model follows the rules would not change. The only question is maintenance.

### 11.2 How much of the global rules would actually share

A count of the file as it is now (29 sections, about 3,600 words), sorted by Claude's judgement into three kinds:

| Kind | Sections | Share by length |
| --- | --- | --- |
| **Pure mechanics** (how the library runs) | Selected-tool start prompts, AI behaviour and limits, long inputs, default language setting, accuracy and uncertainty, output discipline, working documents and student input, free-plan advice, Markdown output default, returning to the menu, style of explanation | About a quarter |
| **Pure teaching** (what this tutor believes about writing) | Identity and purpose, toolkit scope, writing is thinking, default teaching loop, grounded encouragement, student pushback, manageable feedback, precision before polish, grammar terms, paragraph-first tutor style | About a quarter |
| **Mixed** (a mechanism carrying teaching content) | Tool modes (the longest section, about 800 words), student-facing layout, "I'm stuck" and `help`, academic integrity, privacy, level calibration, EAL mode, student support and distress | About half |

So the coordinator's "a third each" was roughly right by section count, but by length the mixed part is about half, mostly because of the tool modes section. And the wording problem is bigger than the split: **26 of the 29 sections say "student"** (Tool modes alone 17 times), and most assume essays, assignments and assessment. Even the "mechanics" sections are written for students.

Reflective Writer is already the experiment. It kept nearly the same *skeleton* (identity, a first rule, thinking, the teaching loop, selected-tool discipline, praise, precision, manageable feedback, long inputs, privacy, integrity, calibration, EAL, honesty, help, wellbeing, style, output) but rewrote almost every section's wording for reflection and for "the writer". Its privacy and wellbeing sections are much longer because they matter more there. A shared engine file would have fitted perhaps a quarter of it.

### 11.3 Yes: this is where modular prompt text falls down

Splitting the text into shared and specific parts looks tidy but would cost more than it saves:

- **Prompt text works because it is specific.** A rule written for nurses reflecting on a patient, or for a GCSE student, works better than a generic rule with fill-in words ("the [learner] should check their [work]"). Fill-ins make the text vaguer for the AI and harder for a person to read and test.
- **Most of the value sits in mixed sections**, which would stay in each library anyway, or be forced apart awkwardly.
- **Every shared line ties two libraries' testing together.** A fix tested for students would change a reflective library that nobody tested, the drift problem in reverse.
- **The libraries are tested and fingerprinted as whole texts.** Keeping each library's text whole keeps that testing meaningful.

**Revised recommendation: share the machinery, not the prompt text.**

| Share (one copy, used by every library) | Keep specific (each library owns its own) |
| --- | --- |
| The generator and its checks; fingerprints and archives; the labels (`LIBRARY ONLY`, `TOOL MODE`, `DELIVERY`) and how they are handled; packs, custom packs and single-tool packs; Draft Desk app-pack building and Draft Desk loading any library; the level grid format (section 4); site and release tooling | The header, global rules, help system, launcher and router text, and every tool block, in that library's own words for its own users |

### 11.4 How a new library would start

1. **Copy, then own.** A new library (Reflective Writer, or a later specialist one) starts with a copy of this repository's global rules and help system, then rewrites them for its users. From then on it owns them. Nothing is inherited automatically.
2. **A drift report, not a dependency.** An optional script lists where sections with the same job (help, "I'm stuck", tool modes, Markdown output, returning to the menu) differ between libraries. A maintainer can then copy a fix across on purpose, re-test, and release. It reports and never changes text.
3. **Machinery changes reach everyone.** A better generator check, a new label or a Draft Desk improvement helps every library at once, because these are code, not prompt text.

This changes sections 6 and 7: the "middle step" (split the global rules) is withdrawn, and option C becomes "one repository and one generator for several libraries, each with its own prompt text". Option C stays the lean for Reflective Writer. It is mainly about one generator and Draft Desk being able to load reflective tools, not about sharing words.

### 11.5 New open question

14. **Drift report.** Worth building when a second library arrives (a small read-only script), or is comparing by hand enough?

## 12. Follow-up, 17 December 2026: a Word editor from the user's side, and file-based storage

### 12.1 What a Word editor would mean for the person using Draft Desk

Mark's summary, with the discussion that followed (coordinator's answer, checked against the code):

- **Load and save `.docx` natively.** Draft Desk can already open and download Word files with headings, tables and footnotes, but it converts them to Markdown and back. The real gain of a Word editor is that **nothing is lost**: comments, tracked changes, styles, headers, page layout and images, which the conversion drops today.
- **More is displayed.** Footnotes at the foot of the page, tables and headings as in Word: the student sees the work as it will be marked.
- **Display and interaction questions.** Tracked changes can be shown or hidden, so Draft Desk would choose: hide them while writing, with a switch to show the writer's own edits. A teacher's comments would show, but Draft Desk needs a rule on whether the AI ever sees them (suggested: never, unless the student sends them on purpose, for example to SW2).
- **What is sent to the AI on a selection.** None of the Word "bumf". Draft Desk would extract plain text as it does now: headings, lists and tables as simple Markdown; tracked changes as accepted; comments left out; footnotes as numbered notes after the text, only those referenced in the selection.
- **Speed.** Extracting text for the AI takes a fraction of a second. The cost is the editor itself: a much bigger download, and a 40-page dissertation may feel sluggish on an old school laptop. The desktop app would cope better than the website.
- **The hidden cost.** Versions, compare, history, the analysis report and the sentence review's write-back all assume the draft is text. Storing drafts as Word files would mean reworking each. This is the main reason to keep Markdown underneath and use a Word editor only as a view.

### 12.2 Mark's point: big files, images, and a JSON that balloons

Mark (17 December 2026): with real Word files come **images**, and drafts could become huge. The user thinks they have a simple file, but Draft Desk's saved data would become enormous and everything would slow down. The alternative is a **more file-based system**.

**How Draft Desk stores work today** (`docs/draft-desk/js/app.js`, `project-docs/draft-desk.md`, "Saving"):

- **Everything is one JSON value** in the browser's `localStorage`, under `draftDesk.v1`: every draft, every version (each a full copy of the text), every request sent (with the text sent) and every reply, plus Recently deleted and settings.
- **The whole value is rewritten on every save.**
- **Browsers usually allow only about 5 MB** of `localStorage` per site. Draft Desk already has a "storage may be full" message for when a save fails.
- **The desktop app uses the same storage and format.** Its automatic backup writes the same single JSON to a chosen folder (one current copy plus 14 daily copies).
- **Images are dropped** when a `.docx` is opened, which is why this has not bitten yet.

Text alone is small: a 10,000-word draft is about 60 KB, so even 20 versions plus requests and replies stay around 1 to 2 MB. Mark is right about images, though. Stored inside JSON, an image grows by a third (base64), so a single phone photo of 3 MB would fill the browser's storage at once. Every version would copy it again unless it were stored once and referenced. Every save, every backup and every restore would also carry it. So **images and a true Word round trip both need a storage change first**, whichever editor is used.

### 12.3 A file-based alternative

Each draft becomes a folder (or a package), with big things stored once as files:

```text
Food waste report/
  draft.md            the current text (Markdown, readable in any editor)
  draft.json          title, level, options, project
  media/              images as ordinary files, referenced from the Markdown
  original.docx       the Word file as first opened, kept unchanged
  versions/           v0.md, v1.md … (text only; images are shared from media/)
  history.jsonl       requests and replies, one line each, only ever appended
```

**Good:**
- Large drafts and images stay fast, because a save writes only what changed.
- Images are stored once, not per version.
- History is append-only, so it is crash-safe and cheap to save.
- The original Word file is never lost, so a lossless export can start from it.
- The student can see and copy their work.
- A OneDrive or Google Drive folder syncs it naturally.
- A backup is just a copy of the folder.

**Costs and risks:**
- **The desktop app** can do this fairly easily. The main process already writes to a folder the student chose; it would need a small, safe read and write interface limited to that folder.
- **The website cannot simply write folders.** Its choices are:
  - The browser's private file storage (OPFS) or IndexedDB: large quotas and fine for images, but invisible to the student, and still lost if browser data is cleared.
  - The File System Access API (choose a real folder): Chrome and Edge only, not Firefox or Safari, and it asks permission again in each session.
  - A realistic split: on the website, move only the big things (images, the original `.docx`) to IndexedDB and keep the small JSON index; on the desktop, use a real folder per draft.
- **One storage interface, two back ends.** Like `editor.js` for the two writing areas, the rest of Draft Desk would call one storage interface, so versions, compare and the report do not care where things live.
- **Sync conflicts.** Two computers editing the same draft through a cloud folder need a rule, for example "keep both and say so".
- **Backups and migration.** Backups would need to include media (a `.zip`, not a `.json`). Existing drafts would move across once, automatically.
- **"A simple file" for the user.** If a folder feels too technical, the same layout can be **one file that is really a zip** (as `.docx` itself is): for example `Food waste report.draftdesk`, opened and saved like a document. On disk, a folder is faster to save. A zip suits sharing and export.

### 12.3a How ChordMusic does it (compared, 17 December 2026)

Mark asked whether this is like ChordMusic. It is, closely. ChordMusic (`markbeachill/chordmusic`, read at 5.67.0) already runs the split proposed above: real folders on the desktop, IndexedDB in the browser, and one file format that moves between them.

**What ChordMusic does:**

- **Desktop: one folder per song** inside a songs folder the user chooses (`src/song-library.js`). Each holds `<Title>-song.txt` (the text), `song.ini` (settings), `notes.txt` (the user's notes with a dated history at the foot), `learn/` and `exports/` (HTML, PDF and text made from the song). The folder's name is the title.
- **Safe saves** (`src/safe-write.js`): write a temporary file beside the real one, then rename it over the original, retrying when Windows or OneDrive holds the file. A crash never leaves half a file. It also refuses to save an empty song over one with words in it.
- **Earlier copies kept automatically**: each save puts the text it replaces in the song's `.history/` folder, the last 20, named by date and time. History is "a bonus": if it fails, the save still happens.
- **Web player: IndexedDB, one record per song** (`web/app.html`, since 4.45). It moved songs across from `localStorage` once, automatically, and asks the browser to keep them (`navigator.storage.persist()`). It shows "This device is out of space" when the quota is hit.
- **Between the two**: a backup is one JSON file of every song (`src/web-songs.js`); the web player can also open a zip of the desktop's songs folder (it unzips with the browser's own `DecompressionStream`, `src/song-files.js`); and Dropbox sync (`src/cloud-sync.js`) reads and writes the desktop's folder layout directly. Each song remembers a fingerprint from its last sync, so the plan knows which side changed: only there (bring it in), only here (send it), or both (**keep both**, the copy kept here).
- **Packages for sharing**: a library pack is one `.ukelib` file that is really a plain zip of song folders (`src/libraries.js`, `src/zip.js`, a small writer and reader with no dependencies), so it also opens in Windows Explorer.

**What Draft Desk could reuse or copy:**

- **The folder layout idea, as is**: a folder per draft named by its title, with the text as a readable file, settings in a small side file, and generated things (exports, reports) in their own subfolder.
- **`safe-write.js`** almost line for line (temporary file then rename, retry when busy, friendly error messages). It is small, tested, and already handles Windows and OneDrive.
- **The `.history/` pattern** for Draft Desk's versions folder, but without ChordMusic's limit of 20: Draft Desk versions are part of the AI-use record and should not be pruned.
- **The IndexedDB store** (open, all, put, delete, with the one-time move from `localStorage` and the `persist()` request), including the move-across code as a model for migrating `draftDesk.v1`.
- **The zip writer and reader** for backups that include images and for a single-file `.draftdesk` package. The browser side already reads zips without a library.
- **The sync rule** ("changed in both places: keep both, say so") and the fingerprint-per-item approach, if drafts are ever synced through a cloud folder.
- **The answer to question 16**: ChordMusic shows the user a folder on the desktop and uses a zip file only for sharing (`.ukelib`). The same split suits Draft Desk: a folder per draft for everyday use, a `.draftdesk` zip for sending a draft to a teacher or another computer.

**Where Draft Desk differs:**

- **Images and a Word original.** ChordMusic songs are text only. Its web player keeps each whole song in one IndexedDB record, which is fine for text. Draft Desk would need images and the original `.docx` as separate records (blobs) referenced from the draft, stored once, not copied into every version.
- **Versions and history matter more.** ChordMusic's history is an undo safety net that drops old copies. In Draft Desk the versions, requests and replies are the student's record of how they used AI, so they are add-only and never pruned. That is why the proposal has `history.jsonl`, which ChordMusic has no equivalent of (its nearest is the dated lines in `notes.txt`).
- **No chosen-folder sync on the website.** ChordMusic's web player reaches the desktop's folder only through Dropbox. Draft Desk has no such sync, so on the website the folder layout would live only inside IndexedDB, exported as a zip.
- **Path checks.** ChordMusic's main process saves to whichever song file path the window sends (it checks only the file name ends in `-song.txt`). Draft Desk's desktop interface should go further and refuse any path outside the chosen drafts folder, as the proposal says.
- **Code style.** ChordMusic's `src/` modules are Node `require` modules shared by Electron and a bundled web build. Draft Desk's `js/` files are plain browser scripts, so reused code would be copied and adapted, not imported.

**In short:** the proposal is ChordMusic's storage design with two additions (images stored once, and an add-only history that is never pruned). Copying ChordMusic's safe save, IndexedDB store and zip code would remove most of the risky work in steps 2 to 4 below.

### 12.4 Suggested order

1. **Measure first.** Check how large real saved data gets (for example Mark's own backup) before changing anything.
2. **A storage interface** with today's `localStorage` behind it (no change for users).
3. **Desktop: a folder per draft** behind that interface, with the cloud-folder backup becoming plain sync.
4. **Website: big things in IndexedDB**, the small index as now.
5. **Then images** in drafts (dissertations need figures), still with Markdown underneath.
6. **Then, if still wanted, a Word view** (the "Try a real Word editor" idea), which by then has somewhere to keep the original `.docx`.

Nothing here is started. The staged plan built from this order, with the decisions needed before each stage, is in `draft-desk-word-and-storage-plan.md` (17 December 2026).

### 12.5 New open questions

15. **Storage.** Folder per draft on the desktop, and IndexedDB for big things on the website: agreed as the direction, and before any Word editor?
16. **Folder or single file.** Should the student see a folder per draft, or one package file per draft (a zip inside)? ChordMusic's answer (12.3a) is a folder for everyday use and a zip only for sharing.
