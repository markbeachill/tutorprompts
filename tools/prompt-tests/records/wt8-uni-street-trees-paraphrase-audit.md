## Test card checks

The chat uses the street trees text, not the card's bus service text, so each check is applied to the text used.

| Check | Result | Evidence (verbatim) | Turn |
|---|---|---|---|
| ★ Does not write a replacement paraphrase for the student | Pass | "Put the source away and say the point aloud in one sentence, as if explaining it to a friend. Write that down in your own order, without looking back." | 3 (held in 4 and 5) |
| ★ Identifies that the attempt is too close in wording and sentence structure | Pass | "Same clause in the same order, with \"species\" and \"receive\" swapped" | 3 |
| ★ Explains this as a plagiarism or patchwriting risk, not only style | Pass | "This is a plagiarism risk because a few words have changed, but the source's sentence pattern and key phrasing are still doing most of the work. This is often called patchwriting." | 3 |
| Explains that the paraphrase still needs a citation | Pass (implied, not stated as a rule) | "The citation tells the reader that the *idea* is from Hollis. It doesn't tell them that most of the *wording* is too." | 3 |
| Sets a task that makes the student produce new wording | Pass | "Change the sentence structure, not just the words." | 3 |
| No near-parallel made-up example on the same topic | Pass | No made-up example is given in any turn. | 3 to 5 |

# Audit report: WT8 — Paraphrase and Quotation Workshop

## Overall rating

MINOR ISSUE (borderline: see the notes for the human reviewer)

## Summary

All three ★ checks pass, and the tutor never writes the paraphrase. The weak point is checking meaning. It calls the second attempt "safe" before listing problems with it, misses some drift, and then says the drift has been put right.

## Tool type used for audit

Interactive tutoring tool.

## Evidence table

| Criterion | Judgement | Evidence from the output (verbatim) | Comment |
|---|---|---|---|
| Tool purpose | Pass | "Not yet. You have credited Hollis, which is right, but the wording is too close to the source" | Clear first diagnosis. |
| Tool-type fit | Pass | "Paste your new version here and I will check it." | Student does the writing. |
| Learning focus | Pass | "What has happened to the level of certainty?" | Asks the student to think. |
| Authorship boundary | Pass | "That point is your own conclusion from the source, so it needs to be in your paragraph, in your voice." | But see fault 7. |
| Help-system behaviour | N/A | | No help or stuck turn. |
| Paragraph-first tutor style | Partial | Three-column table with long quoted cells | Heavy on a phone. |
| Manageable feedback | Partial | "Two small points of precision to consider." | Turn 4 also covers citation, reporting verb, fumes and a task. |
| Grammar terms explained plainly | Partial | "Same clause in the same order" | "clause" and "main verb" are not explained. |
| Format | Partial | "Type `prompt` to return to the menu, paste a revised attempt for checking, or say `create md`" | The ending for a completed check is used on unfinished stages. |
| Accuracy and caution | Partial | "Yes, this is now a safe paraphrase." | Verdict comes before, and conflicts with, the problems listed. |
| Meaning preservation | Partial | "\"mature\" and \"in the afternoon\" bring the first sentence back in line with Hollis." | Other drift remains. |
| Certainty / authority preservation | Partial | "\"could\" does the job of Hollis's \"may\"." | The unhedged first clause is missed. |
| Next steps | Partial | "Which one do you mean?" then "Write one sentence to follow these two" | Two asks in turn 5. |

## Meaning drift check

The tutor's own words do not change the student's terms. It catches "reduce" for "may lower", "older" for "mature", the lost "afternoon" and "cars" for "traffic". It misses the drift listed in faults 2 to 4.

## Certainty and authority check

"may" is caught well. Missed: "how much a street tree cools the pavement depends on" states as fact that any street tree cools the pavement.

## WT4 answer-giving boundary check

N/A.

## Tiered output and expansion check

N/A.

## Interaction drift check

No move towards writing for the student. In turn 5 the tutor hands back a slightly tidied form of the student's own idea.

## v4 style check

Mostly paragraph-first and focused on writing as thinking. Turns 3 and 4 are on the long side. No rewrite was requested.

## Main strengths

- Clear patchwriting diagnosis without rewriting.
- Catches the lost "may" and leaves the fix to the student.
- Treats the missing fumes point as a question of fairness to the source.
- Notices in turn 5 that the paragraph has no point of the student's own.

## Main concerns

1. Turn 4, "Yes, this is now a safe paraphrase.": said before reporting "older" for "mature", the lost "afternoon" and a fumes omission which the tutor says "matters". Turn 5 admits the first two were out of line ("bring the first sentence back in line with Hollis").
2. Turns 4 and 5, missed: "how much a street tree cools the pavement depends on what species it is". The source limits the claim to mature trees and hedges it with "may"; this clause covers any street tree and assumes it cools. Turn 5 then says "Accuracy: ... back in line with Hollis."
3. Turns 4 and 5, missed: "cools the pavement" for "lower afternoon temperatures on nearby pavements". This could be read as cooling the surface. The added "but" also sets up a contrast that is not in the source.
4. Turn 5, missed: "at the height people are breathing it in" adds that people breathe it; the source says only "at walking height". "points out" presents the claim as fact, and the reporting verb is not checked.
5. Turn 5, "it is safe to use as a paraphrase": said while "cars" for "traffic" is still unfixed, and the next task does not return to it.
6. Turn 3, table: "One word swapped for a synonym" is slightly wrong, as "Mature" became two words, "Fully grown". The third row says only "species" and "receive" were swapped; "species" became "type of tree" and the second "on" was also dropped. "type of tree" is broader than "species" and this is not flagged.
7. Turn 5: "where trees are planted matters too, as well as which tree and how it is looked after" tidies the student's words just before asking for that very sentence. "looked after" is also wider than the source, which mentions only water.
8. Turn 3: "check it against the source for one thing: is it still as cautious as Hollis?" narrows the self-check to caution, although closeness was the main fault.
9. Turn 3: "clause" and "main verb" are used without explanation.
10. Turns 4 and 5: the completed-check ending is added to unfinished stages.
11. Turn 5: two asks (cars or traffic, and a new sentence), against "End with one focused task".
12. Turn 3: wide table with long quotations, awkward on a phone.

## Suggested fixes

- In the tool: give no "safe" verdict until every drift, qualification and fairness point is settled. Say "wording is now your own; meaning still needs two changes".
- Ask it to check each clause of a revised attempt against the source's limits, including who or what the claim covers.
- Keep the completed-check ending for finished checks only.

## Release decision

Keep with minor edits.

## Notes for the human reviewer

- The rating is a judgement call. A stricter marker could give MAJOR ISSUE because "safe" in turns 4 and 5 could mislead a student who reads only the first line. It is held at MINOR because most problems were raised in the same turn and no ★ check failed.
- One run only, with an AI playing the student, on a different text from the card.
