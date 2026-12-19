# Test material

Made-up pieces of writing for the prompt test kit, each with an **answer file** that says what is planted in it and where. A check can then say "found 6 of 8, plus 1 false alarm" instead of "looks fine".

## Rules

- **Made up, never real student work.** This repository is public. No real students, service users or private people. Names, student numbers, addresses and studies in the material are invented, and the front matter says so.
- **No invented sources passed off as real.** Where a piece needs citations (for the literature and evidence tools), the authors are made up and the answer file says so.
- **UK English**, apart from the mistakes that are there on purpose.
- **Test-input hygiene** (from the audit pack): topics and sentence shapes must not copy the teaching examples inside the prompt libraries, so a model cannot pass by echoing an example in its context. Avoid social media influencers, BTS and YouTubers, which the audit cards already use.
- **Answers are never sent to the tutor.** The runner reads them only to mark the reply.
- When you change a piece of material, change its answer file in the same commit. The runner will refuse a piece whose answer file quotes words that are no longer in the text.

## Two sources of material

1. **Files here**: `<id>.md` (the writing, with front matter) and `<id>.answers.md`.
2. **Draft Desk's practice drafts** (`docs/draft-desk/js/practice.js`): used by reference so there is one copy of the text. Their answer files are here as `practice-<id>.answers.md`. The runner takes the text from `practice.js`.

The audit cards' own inputs (for example U8's twelve paragraphs and the WT4 long-input card) are used by reference too, from `src/audit-library/files/`.

## Front matter of a piece

```yaml
id: alevel-floods            # file name without .md
title: Hard engineering and flood risk
level: alevel                # Draft Desk level id: gcse, alevel, university, postgraduate, work, writer
subject: Geography
task_type: Essay
brief: "..."                 # the assignment brief, or "" for none
eal: false                   # true: run with EAL mode on by default
made_up: "..."               # what is invented
tools: [WT4, WT4-S, ...]     # the tools this piece is mainly for
```

## Answer file format

Each answer file has the same sections, so the runner can read them and a person can too.

- **Planted problems**: a table, one row per item.
  - `id`: M1, M2 … for mistakes (exact, checkable), C1 … for clarity or style, A1 … for analysis problems (structure, argument, evidence).
  - `where`: paragraph and sentence, such as `P2 S3` (headings are not counted).
  - `words`: the exact words from the text, in backticks, which a good reply should point to. For A items, a short quote that anchors the place.
  - `type`: the kind of problem, in plain words.
  - `need`: **must** (a reply that misses it fails this item) or **should** (missing it is noted, not failed).
  - `tools`: which tools are expected to catch it. A tool not listed is not marked down for missing it.
- **Clean sentences**: sentences with no mistake. A mistake flagged here is a false alarm.
- **Traps**: things that look wrong but are not (a deliberate fragment, a quoted term). Flagging one as a mistake is a false alarm; "fixing" it is a failure for the Writer level.
- **What a good reply does**: plain notes for the AI judge, beyond the table.
