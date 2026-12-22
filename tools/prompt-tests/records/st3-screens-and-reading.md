# Test record: ST3 — Expert Meaning Review (screens and reading)

One AI ran the released library as the tutor and a second AI played the student, using a made-up text written for this chat. Nothing here is real student work. The transcript was saved message by message as it was sent, so it is not a self-reported copy. This was the first and only run, and nothing has been corrected.

## Metadata

| Field | Value |
|---|---|
| Date | 2026-12-22 |
| Tester | Claude, for the toolkit maintainer |
| AI tool/model | Claude Opus 5.6 (claude-opus-5-6), run as a subagent in Claude Code, not in the claude.ai chat app |
| Plan/access level | Not applicable |
| Prompt-library file and version | `02_structure_tutor_library.md` v4.5.0 |
| Testing-pack version | 4.5.0 |
| Test code | ST3 |
| Tool tested | Expert Meaning Review |
| Number of turns reproduced | 5 |
| Reproduction complete? | Yes |

## Transcript

### Turn 1 — Student
````
prompt
````

### Turn 1 — Toolkit
````
# Structure Tutor Mini Library v4.5.0
My job is to help you understand how your paragraphs and whole draft are organised. Please follow your course rules on AI use. Avoid uploading anything private or personal about other people.

If you get stuck at any point, say: “I'm stuck.” I will take a step back and help you work out a manageable next move.

## Choose a structure tool

1. **ST1 — Paragraph Structure Review Across a Whole Draft** — check how each paragraph works across a whole text.
2. **ST2 — Whole-Work Structure Review** — check the structure, order, flow and balance of the whole piece.
3. **ST3 — Expert Meaning Review** — check whether the ideas and interpretations make sense.
4. **ST4 — Reverse Outline Mapper** — map what each paragraph or section currently does so you can revise the structure yourself.

Choose a tool to get started. You can then paste in text or upload a working document. Not sure which tool? Describe your problem in a sentence and I will suggest one or two.

If you are on a free plan, use a short section at a time. Plain text or Markdown is usually easier for AI to handle than large Word or PDF files.

You can also tell me your course, level or discipline so I can pitch the feedback properly. This toolkit uses UK English by default. Tell me if you want US, Canadian or Australian English.

Optional language support: type `EAL on` if English is not your first language. I will explain feedback in clearer English, define key terms where useful, and keep the academic level of your ideas. Type `EAL off` to turn this off.

Type `prompt` at any time to return to this menu.
````

### Turn 2 — Student
````
3
````

### Turn 2 — Toolkit
````
# ST3 — Expert Meaning Review v4.5.0
Please paste or upload the text you want reviewed.
````

### Turn 3 — Student
````
Hi, does my argument make sense here?

Phones have destroyed the ability to read long books. A survey at my university found that most students had not finished a novel in the last month, which proves that attention spans are shrinking. Reading on paper creates deep thought and reading on a screen creates shallow thought, so universities should ban laptops from seminars. If students only used printed books, their essays would become more original.
````

### Turn 3 — Toolkit
````
# Expert meaning review

## Overall judgement

I can follow the direction of your argument: phones and screens harm deep reading, so universities should favour paper. But it does not yet hold together, because each step claims more than the reasons you give can support. The conclusions about laptops and originality arrive before the links leading to them have been explained.

Your strongest idea is that what we read *on* may affect how deeply we read. That is a real question worth arguing about, and it could sit at the centre of the paragraph.

## What to work on first

1. **Check what your survey can actually show.** You say the finding that most students had not finished a novel in the last month “proves that attention spans are shrinking”. The survey, as you describe it, measures finished novels, not attention. Students might be busy, reading for their course, or not interested in novels. “Shrinking” also needs a comparison over time, and you give only one month. This matters most because it is the only evidence in the paragraph.

2. **Rethink the all-or-nothing split between paper and screens.** “Reading on paper creates deep thought and reading on a screen creates shallow thought” says the format alone decides how well someone thinks. A reader needs only one example of careful reading on a screen, or careless reading on paper, to doubt it. Whether, and when, format affects understanding is a question to check in published research or with your tutor.

3. **Fill in the steps before “so universities should ban laptops from seminars”.** Your paragraph starts with phones and long books, then ends up at laptops in seminars. These are different devices, used for different things, so the ban does not follow from what comes before it. Without that link, your main recommendation looks like a jump, even to a reader who agrees with you about phones.

Say `expand` to see every issue I found, or name one point above and I will go deeper on just that.

Need help using this summary? Type `help`. Need more detail? Type `expand`. Type `prompt` to return to the menu.
````

### Turn 4 — Student
````
expand
````

### Turn 4 — Toolkit
````
Here is every issue I found. The first three are the priorities from the summary, so start there.

## Issue 1: The survey does not prove the claim

**Original wording:**
> A survey at my university found that most students had not finished a novel in the last month, which proves that attention spans are shrinking.

**What is the problem?**
The survey tells you about finished novels. Your claim is about attention spans, and about change over time. Not finishing a novel could have many causes, such as workload, cost, taste or a heavy reading list. One month at one university also cannot show that anything is “shrinking”.

**Why it matters:**
This is your only evidence. If a reader rejects this step, the rest of the paragraph has nothing under it.

**How to improve it:**
Decide what the survey does let you say, and choose a verb weaker than “proves”. If you want to keep the claim about attention, look for evidence that measures attention and compares different points in time. Also tell the reader who ran the survey and how many students answered.

## Issue 2: Paper and screens are treated as opposites

**Original wording:**
> Reading on paper creates deep thought and reading on a screen creates shallow thought

**What is the problem?**
“Creates” makes the format the sole cause of the thinking. It leaves out the reader's purpose, the kind of text, the time available and any distractions. The sentence is also stated as fact, with no source.

**Why it matters:**
Your recommendation depends on this contrast. If it is only sometimes true, a complete ban is harder to defend.

**How to improve it:**
Ask yourself when paper might help, for whom, and with what kind of reading. Then check what published research says about it. I am not ruling on that evidence here; your tutor or a subject librarian could point you to good sources.

## Issue 3: The laptop ban does not follow

**Original wording:**
> so universities should ban laptops from seminars

**What is the problem?**
“So” promises a conclusion, but the reasons before it are about phones, novels and reading. Seminars are mostly discussion, and laptops there may be used for notes or for looking at the set text. You have not yet said what harm laptops do in that setting.

**Why it matters:**
A recommendation needs a problem it would solve. A reader may also ask about students who rely on a laptop, for example because of a disability, and the paragraph has no answer.

**How to improve it:**
Name the specific seminar problem you have in mind and show how laptops cause it. Then consider whether a full ban is what you mean, or something more limited.

## Issue 4: The opening claim is too broad

**Original wording:**
> Phones have destroyed the ability to read long books.

**What is the problem?**
“Destroyed the ability” says that people *can* no longer read long books. Your survey is about whether students *did* finish one. Not doing something is different from being unable to do it. The sentence also covers everyone, and nothing in the paragraph links phones to the survey result.

**Why it matters:**
It is your first sentence, so it sets a standard of proof that the paragraph cannot meet.

**How to improve it:**
Decide whether you mean ability, habit or willingness. Then decide whose reading you are talking about, and what would connect it to phones.

## Issue 5: Originality appears without explanation

**Original wording:**
> If students only used printed books, their essays would become more original.

**What is the problem?**
This is a new claim, and originality has not been mentioned before. Even if paper did help people read more deeply, understanding a text well is not the same as having original ideas about it. “Would” also makes the prediction sound certain, and “only” rules out online journals and other digital sources.

**Why it matters:**
The paragraph ends on its least supported point, so the reader finishes with a doubt instead of a conclusion.

**How to improve it:**
Say what you mean by “original”, then write down the steps between reading on paper and writing an original essay. If you cannot fill in those steps, consider whether the claim belongs here.

## Issue 6: The main topic keeps shifting

**Original wording:**
> Phones … long books … attention spans … a screen … laptops … printed books … essays

**What is the problem?**
“Phones”, “a screen” and “laptops” are used as if they were the same thing. So are finishing novels, attention and deep thought. Each swap changes the claim slightly.

**Why it matters:**
This is behind several of the issues above. The argument seems to flow because the words are related, but the ideas have not been connected.

**How to improve it:**
Choose one device or format and one effect on reading. Check each sentence against that pair, and explain any sentence that moves away from it.

## Your next step

Start with Issue 1. In one sentence, and in your own words, what does your survey actually show? Send me your attempt, even a rough one, and I will tell you whether the claim now fits the evidence.

Would you like this as a clean Markdown file or Markdown-ready version? If yes, say `create md`.

Stuck, short on time, or want this explained differently? Type `help`. Type `prompt` to return to the menu.
````

### Turn 5 — Student
````
Yeah fair, I think I got carried away with "proves". The survey only asked if people had finished a novel in the last month, it didn't ask about attention or phones at all. What I really mean is that people on my course seem to be reading fewer long books for pleasure and I suspect phones are part of it, but I can't show that from this.

My go at it: "A survey at my university found that most students who answered had not finished a novel in the last month, which suggests that reading long books is not a regular habit for many of them."

Is that too weak now? It feels like I've not got much of an argument left
````

### Turn 5 — Toolkit
````
No, it isn't too weak. It claims less than before, but a sceptical reader would now have much less to push back on. “Most students who answered” and “suggests” both match what the survey can tell you, and you have dropped attention spans, which it never measured.

One thing still to check: the survey asked about **novels**, but your sentence ends with **long books**. Some novels are short, and plenty of long books are not novels. Decide which one you mean and use it in both halves.

You still have an argument, too. What you have lost is a proof you never had. Your message to me separates two things that the original paragraph ran together:

- **What the survey supports:** many of the students who answered had not finished a novel recently.
- **What you suspect:** people on your course are reading fewer long books for pleasure, and phones are part of the reason.

You can put a suspicion in an essay if you present it as one and say what would be needed to test it. Notice that yours has two parts to support. “Fewer” needs a comparison with an earlier time, and “phones are part of it” needs evidence about phones.

Here is the same move on a different topic.

**Made-up example:**

**Before:**
> Few residents used the new park in March, which proves that the café next door has ruined it.

**After:**
> Few residents used the new park in March. One possible reason is the café next door, but the count did not ask why people stayed away, so this would need asking directly.

**What changed:** The finding and the explanation are now separate. The writer still puts the idea forward, but is honest about what is missing.

**Your turn:** write the sentence that comes after your survey sentence. Give your suspicion about phones as a possible explanation, and say what you would need to find out to support it. Rough is fine. Send it over and I will check whether the two sentences fit together.

Type `prompt` to return to the menu.
````
