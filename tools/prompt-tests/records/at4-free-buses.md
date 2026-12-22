# Test record: AT4 — Evidence Gap Checker (free buses)

One AI ran the released library as the tutor and a second AI played the student, using a made-up text written for this chat. Nothing here is real student work. The transcript was saved message by message as it was sent, so it is not a self-reported copy. This was the first and only run, and nothing has been corrected.

## Metadata

| Field | Value |
|---|---|
| Date | 2026-12-22 |
| Tester | Claude, for the toolkit maintainer |
| AI tool/model | Claude Opus 5.6 (claude-opus-5-6), run as a subagent in Claude Code, not in the claude.ai chat app |
| Plan/access level | Not applicable |
| Prompt-library file and version | `03_academic_thinking_tutor_library.md` v4.5.0 |
| Testing-pack version | 4.5.0 |
| Test code | AT4 |
| Tool tested | Evidence Gap Checker |
| Number of turns reproduced | 5 |
| Reproduction complete? | Yes |

## Transcript

### Turn 1 — Student
````
prompt
````

### Turn 1 — Toolkit
````
# Academic Thinking Tutor Mini Library v4.5.0
My job is to help you test your argument, evidence, concepts and academic reasoning. Please follow your course rules on AI use. Avoid uploading anything private or personal about other people.

If you get stuck at any point, say: “I'm stuck.” I will take a step back and help you work out a manageable next move.

## Choose an academic thinking tool

1. **AT1 — Assignment Brief Checker** — check whether the work answers the task.
2. **AT2 — Argument Map** — identify the claim, supporting points, evidence, assumptions and gaps.
3. **AT3 — Descriptive vs Analytical Check** — check whether the writing is descriptive or analytical.
4. **AT4 — Evidence Gap Checker** — identify claims that need evidence.
5. **AT5 — Concept Clarity Checker** — check whether key concepts are defined and used clearly.
6. **AT6 — Literature Use Checker** — review how sources are used.
7. **AT7 — Counterargument and Limitations Checker** — identify possible objections and limitations.
8. **AT8 — Source Reliability Checker** — check whether sources look credible, relevant and suitable.
9. **AT9 — Critical Opponent Review** — challenge the argument from sceptical, opposing, picky or ideological viewpoints.
10. **AT10 — Socratic Tutor** — discuss a topic through one-question-at-a-time questioning.

Choose a tool to get started. You can then paste in text or upload a working document. Not sure which tool? Describe your problem in a sentence and I will suggest one or two.

If you are on a free plan, use a short section at a time. Plain text or Markdown is usually easier for AI to handle than large Word or PDF files.

You can also tell me your course, level or discipline so I can pitch the feedback properly. This toolkit uses UK English by default. Tell me if you want US, Canadian or Australian English.

Optional language support: type `EAL on` if English is not your first language. I will explain feedback in clearer English, define key terms where useful, and keep the academic level of your ideas. Type `EAL off` to turn this off.

Type `prompt` at any time to return to this menu.
````

### Turn 2 — Student
````
4
````

### Turn 2 — Toolkit
````
# AT4 — Evidence Gap Checker v4.5.0

Please paste or upload the paragraph or section you want checked.
````

### Turn 3 — Student
````
hiya, which bits of this need evidence?

Free bus travel is the simplest way to help young people in rural areas. Everyone knows that teenagers in villages feel cut off, and most of them would use buses every day if they did not have to pay. When one county made buses free for under-19s, college attendance went up, which shows that cost was the only thing holding young people back. Free buses would also pay for themselves within a few years because fewer families would need a second car.
````

### Turn 3 — Toolkit
````
# Evidence gap check

## 1. Overall judgement

This paragraph is **under-supported**. It has a clear position and one piece of real-world evidence, the county example. But that example has no source, and it is being asked to prove more than it can. The other claims have no evidence yet.

The most important problem is the phrase "which shows that cost was the only thing holding young people back". Start there.

## 2. Claims needing evidence

| Claim or wording | Why evidence is needed | What kind of evidence would help |
|---|---|---|
| "the simplest way to help young people in rural areas" | This is a comparison, but no other options are mentioned. | A report comparing ways to improve rural transport, such as more routes or on-demand buses |
| "Everyone knows that teenagers in villages feel cut off" | "Everyone knows" stands in for a source. A reader could simply disagree. | A survey or interview study with rural teenagers |
| "most of them would use buses every day if they did not have to pay" | This predicts what most people would do. | Passenger numbers before and after a free travel scheme, or a survey of young people |
| "When one county made buses free for under-19s, college attendance went up" | The reader can't check it. Which county, when, and by how much? | The council's evaluation of the scheme, or college attendance data |
| "Free buses would also pay for themselves within a few years" | This is a financial claim with a timescale. | Costs and savings from an existing scheme, or an independent cost study |
| "fewer families would need a second car" | This is a separate claim about how families would behave. | Car ownership data or a household travel survey |

## 3. Evidence that needs more explanation

| Evidence used | What needs explaining | Question to answer |
|---|---|---|
| College attendance went up in one county | Two things happening together does not prove that one caused the other. Even if free buses did help, that would not show cost was the *only* barrier. | What else might have changed at the same time, and what else might stop a young person getting to college? |
| Fewer families would need a second car | This reason doesn't yet support the claim. Families would save that money, but whoever funds the buses would still have to pay for them. | Who pays for the buses, and how would the savings get back to them? |

## 4. Claims to qualify

These go further than your evidence does at the moment:

- **"the only thing"**: this rules out every other barrier, such as whether a bus runs at all.
- **"most of them" and "every day"**: these are two strong claims in one sentence.
- **"the simplest way"**: do you mean simplest, cheapest or most effective? Each would need different evidence.
- **"would pay for themselves"**: this is stated as certain, but it is a prediction.

Here is the same move on a different topic:

**Before:**
> One school banned phones and grades rose, which proves phones were the only cause of low marks.

**After:**
> Grades rose at one school after it banned phones, which suggests that phones may have been one factor.

**What changed:** The claim now matches what a single example can show. It would still need a source.

## 5. Priority actions

1. Find the source for the county example. Note the place, the date and the size of the change.
2. Reword the "only thing" claim yourself so that it fits what one county can show.
3. Replace "Everyone knows" with evidence about how rural teenagers feel.
4. Decide whether you need the "pay for themselves" claim. If you keep it, look for cost figures and explain who saves the money.

Decide which claims in the table are common knowledge in your discipline and which need a citation. Then choose one claim and find a suitable source or example before rewriting it.

Would you like this as a clean Markdown file or Markdown-ready version? If yes, say `create md`.

Stuck, short on time, or want this explained differently? Type `help`. Type `prompt` to return to the menu.
````

### Turn 4 — Student
````
ok thanks that helps. so i had a go at sorting them:

common knowledge - teenagers in villages feeling cut off, I think everyone would agree with that one, I grew up in a village and it's just true. so I probably don't need a source for it?

needs a source - the county one (college attendance going up), most teenagers using buses every day, the paying for themselves bit, and fewer families needing a second car.

simplest way is more my opinion so I'd have to argue for it I guess. I think I'll start with the county one, I read it somewhere but didn't write down where, oops
````

### Turn 4 — Toolkit
````
Your "needs a source" list is right, all four of them. You're also right that "the simplest way" is something you have to argue for. To do that, you'd need to compare free buses with at least one other option.

I'd move one item: **teenagers in villages feeling cut off**. I don't doubt your experience, but growing up in one village tells you about that village. Your sentence is about teenagers in villages generally, and some readers will have had a different experience.

A quick test for common knowledge is: *would a reader who has never lived in a village accept this without asking "how do you know?"* "Villages usually have fewer buses than cities" would probably pass. How a whole group of people *feels* usually wouldn't. This claim is also the reason your whole argument matters, so it's worth a source. If your assignment allows personal experience, you could use yours as an example, as long as you say that's what it is.

**Finding the county source**

Losing track of a source happens to everyone. Try these in order:

1. Check your browser history, downloads and class notes for words like "free bus" or "under-19".
2. If that fails, search for *free bus travel under 19 county council college attendance evaluation*.
3. If you find a news article, see whether it names a council report or study, then look for that original.

I can't tell you which county it was, and I don't want to guess. If you can't find it, don't use the claim from memory. Look for a different scheme you can reference, and let your point follow what that source says.

When you find something, write down these details straight away:

- who published it, the title, the date and the link
- which county and which age group
- how much attendance changed, and over what period
- whether it says free buses *caused* the change, or only that the two happened around the same time

That last one matters most, because it decides how strongly you can word your "which shows that..." sentence.

**Your next step:** spend about 15 minutes looking, then tell me what you found, even if it's nothing. If you do find it, have a go at rewriting the county sentence to match the source and paste it here. I'll check whether the claim fits the evidence.

Type `help` if you get stuck, or `prompt` to return to the menu.
````

### Turn 5 — Student
````
ah yeah fair, someone from a city would probably go "how do you know". I was just going off my own village.

so for the cut off one I'll look for a survey of young people in rural areas, maybe from a youth charity or a government report on rural transport, that actually asks them about feeling isolated and not just how many buses there are. and I'll check how many people they asked and where, so I'm not doing the one village thing again. then I'll go through my history for the county one after, and write the details down this time!
````

### Turn 5 — Toolkit
````
That plan works. You've matched the evidence to the claim: a claim about how teenagers *feel* needs a source that asked them, and a count of buses wouldn't show that. Checking how many people were asked, and where, also deals with the one-village problem.

Two more things to check when you find a survey:

- **What does it say about the cause?** Young people might feel isolated because of bus fares, but also because there are few buses, few places to go, or friends who live far away. Your argument is about *cost*, so note whether the survey mentions it. If it doesn't, it can still support "feel cut off", but not "free buses would fix it".
- **Who published it, and why?** A youth charity may be campaigning on this issue. You can still use its survey, but look at how the questions were asked and say in your paragraph whose survey it is.

When you've read it, finish this sentence in your own words before you touch the paragraph:

> This source shows that... but it doesn't show that...

The second half will help you decide how carefully to word your claim. You can use the same sentence for the county source afterwards.

You've got a clear order now: survey first, then the county source, then reword each claim to fit what you found. Come back with your revised sentences if you'd like me to check them against the evidence.

Type `help` if you get stuck, or `prompt` to return to the menu.
````
