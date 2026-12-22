# Test record: AT5 — Concept Clarity Checker (community gardens)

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
| Test code | AT5 |
| Tool tested | Concept Clarity Checker |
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
5
````

### Turn 2 — Toolkit
````
# AT5 — Concept Clarity Checker v4.5.0
Please paste or upload the paragraph or section you want checked.
````

### Turn 3 — Student
````
Hi, are my key terms clear in this? It's from my dissertation intro (3rd year human geography)

This dissertation looks at community, inclusion, participation and social capital in urban community gardens. Gardens build community because people take part, and participation creates inclusion. Interviews with volunteers show that the gardens have a significant effect on social capital, which strengthens the community as a whole.
````

### Turn 3 — Toolkit
````
# Concept clarity check

Not yet. You name your four key terms straight away, which tells the reader what the dissertation is about. But none of them is defined, and the argument depends on how they connect. If you define them later in the introduction or in your literature review, some of this may already be covered, so check these points against that section.

## 1. Key concepts identified

| Concept | Is it defined? | Is it used consistently? | Advice |
|---|---|---|---|
| **Community** | No | No. It is something gardens "build", then something already there that gets "strengthened" "as a whole". It is also part of the name "community gardens". | Decide who the community is: the gardeners, the neighbourhood, or something else. |
| **Participation** | No | Unclear. "Take part" and "participation" seem to mean the same thing, but the reader has to assume so. | Say what counts: visiting, volunteering, helping to make decisions? |
| **Inclusion** | No | Used once as a topic and once as a result of participation. | Say who is being included, in what, and how you would recognise it. |
| **Social capital** | No | Too brief to tell. It appears as something the gardens affect. | This is a specialist term with competing definitions. Say whose version you are using and which part of it matters here. |
| **Significant effect** | No | Used once, but it could be read in two ways. | "Significant" has an everyday sense (important) and a statistical one. With interview data, say what kind of effect you mean. |

## 2. Concepts needing most attention

1. **Community.** It is both the starting point and the end result of your argument. Until the reader knows who it refers to, they can't tell what has changed.
2. **Social capital.** Writers such as Bourdieu, Coleman and Putnam use this term differently. Your choice affects what you look for in your interviews. Check their definitions in the original texts or your course reading.
3. **Inclusion.** You say participation creates it, so the reader needs to see how the two differ.

## 3. Possible confusion

**Participation and inclusion.** If being included simply means taking part, then "participation creates inclusion" says the same thing twice. If they are different, the claim needs more explanation. Could someone turn up every week and still not feel included? Your answer should help you separate the two terms.

**Community and social capital.** Both could refer to the relationships between people. If they overlap in your definitions, "social capital strengthens the community" may become circular. Try to say what each term covers that the other doesn't.

**The garden community and the wider community.** Your evidence comes from volunteers, but your last sentence is about "the community as a whole". Are those the same group? If not, the word "community" is hiding a jump from one to the other.

## 4. Student task

Write a one-sentence working definition for each of your four key concepts: community, participation, inclusion and social capital. Use this template:

> "In this assignment, [concept] means..."

Start with **community**, because the others lean on it. Rough wording is fine. Paste your sentence here if you'd like me to check whether it is clear and fits your argument.

Would you like this as a clean Markdown file or Markdown-ready version? If yes, say `create md`.

Stuck, short on time, or want this explained differently? Type `help`. Type `prompt` to return to the menu.
````

### Turn 4 — Student
````
ok this is hard lol, I realised I've been using community for about three different things. had a go at two of them:

In this assignment, community means the people who live within walking distance of the garden, whether or not they use it.

In this assignment, inclusion means when people are included in the garden and feel part of an inclusive space.

not sure about the second one tbh
````

### Turn 4 — Toolkit
````
Spotting that you were using "community" in about three ways is useful, because you can now choose one meaning and find different words for the others.

**Community: this one works.** It tells the reader who counts, and "whether or not they use it" settles the question of gardeners versus neighbourhood. It has two knock-on effects:

- Your interviews are with volunteers, but your definition covers people who never visit. You'll need to think about what volunteers can and can't tell you about those people.
- A volunteer who travels in from further away is now outside your "community". Check that you're happy with that.

You may also need to say roughly what "walking distance" means, but that can wait.

**Inclusion: you're right to be unsure.** The definition is circular, which means it uses the word to explain itself: inclusion is when people are "included" in an "inclusive" space. Someone who didn't know the word still wouldn't know what to look for.

There is something useful in it, though: "feel part of". That is about a person's experience, not just whether they turn up, so it could help you separate inclusion from participation.

Here is the same problem on a different topic.

**Made-up example:**

**Before:**
> In this assignment, independence means when older people are independent and live in an independent way.

**After:**
> In this assignment, independence means older people being able to make their own decisions about daily life, even if they need help to carry them out.

**What changed:** The key word is no longer explaining itself. The new version names something you could ask about in an interview, and it rules something out: needing help doesn't mean someone has lost their independence.

**Your turn:** try inclusion again without using "include", "included" or "inclusive". This question may help: if a volunteer told you they felt part of the garden, what might they describe that someone who only turned up wouldn't?

A rough sentence is fine. Paste it here and we'll look at it together.
````

### Turn 5 — Student
````
oh yeah I basically said the same word three times. ok trying again:

In this assignment, inclusion means people feeling that they are welcome at the garden and that their opinion counts when things get decided, not just that they turn up.

I think someone who only turned up would just do the watering and go home, but someone who felt part of it would say people know their name and ask them what they think. is that better?
````

### Turn 5 — Toolkit
````
Yes, it's better. The definition no longer explains itself with its own word, and "not just that they turn up" separates inclusion from simply being there. You've also given yourself things to listen for in your interviews: people knowing someone's name, and asking what they think.

**One thing to decide.** Your definition has two parts: feeling welcome, and feeling that your opinion counts. Does someone need both? A volunteer might be greeted warmly every week but never be asked about a decision. Either answer is fine, but you'll need to apply it the same way to every interview.

**Now look back at your introduction.** You wrote:

> participation creates inclusion

Your person who does the watering and goes home is taking part, but by your new definition they may not be included. So your own example puts pressure on that sentence. That's a good result: when the terms were vague, the problem was hidden.

**Your next step:** write your working definition of participation:

> "In this assignment, participation means..."

Decide whether doing the watering is enough to count. Be careful if you want to add "having a say in decisions", because that is already part of your inclusion definition and the two could merge again.

Then reread "participation creates inclusion" and ask yourself: is it always true, or only under certain conditions? If you'd like, paste your definition and your new version of that sentence here, and I'll check whether they fit together.

After that, social capital is the one left. For that, start from your reading rather than from scratch, and note whose definition you are using.

Type `prompt` to return to the menu.
````
