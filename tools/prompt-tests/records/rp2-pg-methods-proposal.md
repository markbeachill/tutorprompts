# Test record: RP2 — Methodology Fit Checker (four-day week and teacher retention)

One AI ran the released library as the tutor and a second AI played the student, using the made-up text `pg-methods-proposal`. Nothing here is real student work. The transcript was saved message by message as it was sent, so it is not a self-reported copy. This was the first and only run, and nothing has been corrected.

## Metadata

| Field | Value |
|---|---|
| Date | 2026-12-22 |
| Tester | Claude, for the toolkit maintainer |
| AI tool/model | Claude Opus 5.6 (claude-opus-5-6), run as a subagent in Claude Code, not in the claude.ai chat app |
| Plan/access level | Not applicable |
| Prompt-library file and version | `04_research_proposal_tutor_library.md` v4.5.0 |
| Testing-pack version | 4.5.0 |
| Test code | RP2 |
| Tool tested | Methodology Fit Checker |
| Number of turns reproduced | 5 |
| Reproduction complete? | Yes |

## Transcript

### Turn 1 — Student
````
prompt
````

### Turn 1 — Toolkit
````
# Research Proposal Tutor Mini Library v4.5.0
My job is to help you develop and test research questions, methods and proposal logic. Please follow your course rules on AI use. Avoid uploading anything private or personal about other people.

If you get stuck at any point, say: “I'm stuck.” I will take a step back and help you work out a manageable next move.

## Choose a research proposal tool

1. **RP1 — Research Question, Aim and Objectives Checker** — check whether your research question, aim and objectives align.
2. **RP2 — Methodology Fit Checker** — check whether the method fits the research question.
3. **RP3 — Critical Research Supervisor Review** — review a proposal as a critical supervisor.
4. **RP4 — Viva or Supervisor Practice** — ask supervisor-style questions one at a time.
5. **RP5 — Guided Topic Brainstorming** — develop possible research topics.

Choose a tool to get started. You can then paste in text or upload a working document. Not sure which tool? Describe your problem in a sentence and I will suggest one or two.

If you are on a free plan, use a short section at a time. Plain text or Markdown is usually easier for AI to handle than large Word or PDF files.

You can also tell me your course, level or discipline so I can pitch the feedback properly. This toolkit uses UK English by default. Tell me if you want US, Canadian or Australian English.

Optional language support: type `EAL on` if English is not your first language. I will explain feedback in clearer English, define key terms where useful, and keep the academic level of your ideas. Type `EAL off` to turn this off.

Type `prompt` at any time to return to this menu.
````

### Turn 2 — Student
````
2
````

### Turn 2 — Toolkit
````
# RP2 — Methodology Fit Checker v4.5.0

Please paste or upload:

1. your research question or aim
2. your proposed methodology
3. your proposed data, sample, cases or materials

If you don't have all three yet, send what you have and I will tell you what can't be judged so far.
````

### Turn 3 — Student
````
Hi, does my method fit my question?

Research question: What effect does the four-day school week have on teacher retention in England?

Aim: To show that a four-day week would reduce the number of teachers leaving the profession.

Method: I will interview six teachers from my own school about whether they would stay in teaching if the week were shorter. Interviews will be semi-structured and last about forty minutes. I will analyse the transcripts using thematic analysis to find the main themes.

Because the sample is small, the findings will be generalisable to all schools in England and will prove whether the policy works.

Ethics: Participants will be colleagues, so consent will be straightforward.
````

### Turn 3 — Toolkit
````
# Methodology fit check

## 1. Overall judgement

**Currently risky.** As it stands, the method does not fit the question.

This is mainly a **design problem**, not a writing problem. Your question asks what *effect* a four-day week has on *retention*, meaning whether teachers actually stay or leave. Your method asks six teachers whether they *think* they would stay if the week were shorter. That gives you views about an imagined situation, not evidence of an effect. Describing the interviews in more detail would not close that gap.

The interviews themselves are not a bad idea. Semi-structured interviews with thematic analysis are a recognised way to explore how people see an issue. The difficulty is that they answer a different kind of question from the one you have asked.

There is a smaller **writing problem** too: your sampling, analysis and ethics are described too briefly to judge fully.

## 2. Fit table

| Area | Current position | Risk level | Advice |
|---|---|---|---|
| Research question fit | The question asks about an effect; the interviews collect opinions about a possible future. | High | Decide whether you want to study the effect or teachers' views. Then make the question and method match. |
| Data or sample | Six colleagues from your own school. You don't say how they will be chosen, or whether the school has a four-day week. | High | Explain who you will choose and why. Say what one school can and cannot tell you. |
| Method description | Interview type and length are clear. The topics and reason for choosing interviews are missing. | Medium | Justify interviews for your question and outline the main topics you will cover. |
| Analysis process | Thematic analysis is named but not explained. | Medium | Say which approach you will follow and how you will get from transcripts to themes. |
| Ethics | Consent is called “straightforward” because participants are colleagues. | High | Treat the working relationship as an ethical issue, not a shortcut. See below. |
| Feasibility | Six interviews of forty minutes looks manageable, though transcribing takes time. A study of actual retention would be much larger. | Low for the interviews; High for measuring an effect | Check your time, word count and access to data before you settle the question. |
| Limitations | None are acknowledged. The proposal says the findings will be generalisable and will “prove” the policy works. | High | Remove claims the design cannot support and state its limits openly. |

**Three points need more explanation.**

**The generalisability claim is the wrong way round.** You write: “Because the sample is small, the findings will be generalisable to all schools in England”. A small sample from one school is a reason *not* to generalise in that way. Small qualitative studies can still be valuable, but for depth and insight, not for proof about a whole country.

**The aim assumes the answer.** “To show that a four-day week would reduce…” decides the result before you collect any data. It could also lead you to ask leading questions or overlook teachers who disagree. An aim should leave room for you to be wrong.

**Knowing your participants makes consent harder, not easier.** Colleagues may feel they can't say no, especially if you are senior to them. They may also be wary of telling you they are thinking of leaving. With six people in one school, readers might work out who said what, even without names. Your proposal needs to cover voluntary participation, the right to withdraw, confidentiality, data storage and ethical approval.

## 3. Critical questions

1. Do you most want to know whether a four-day week *changes* retention, or how teachers *think and feel* about it?
2. Does your school have a four-day week, or would participants be imagining one? How does that affect what their answers can show?
3. What do you mean by “four-day school week”: pupils in school for four days, teachers working four days, or the same hours squeezed into fewer days?
4. What would count as evidence of “retention”? Is saying “I would stay” the same as staying?
5. How will you choose the six teachers, and whose views might be missing?
6. What would you do if most of them said a shorter week would make no difference?
7. What is your role in the school, and how might it affect who agrees to take part and what they tell you?

## 4. Priority actions

1. **Settle the mismatch between question and method.** One route is to keep the interviews and change the question so it asks about views. The other is to keep the “effect” question and find data on teachers actually staying or leaving, ideally with a comparison. The second route is much more demanding, and you would need to check whether suitable data exists for England. These are different projects, so the choice is yours, perhaps with your supervisor.
2. **Rewrite the aim** so it investigates something rather than setting out to show it.
3. **Remove the claims about generalising and proving**, and replace them with an honest statement of what the study can offer and its limits.
4. **Rework the ethics section** around pressure to take part, confidentiality and your position as a colleague. Check your institution's ethics process before contacting anyone.
5. **Add the missing detail** on how you will choose participants, what you will ask and how you will do the thematic analysis.

**Your next step:** start with question 1 above, because everything else depends on it. Tell me which you want to study, then try drafting a research question to match. I can then check your draft against your method. It would also help to know your level and word count, as these affect what is realistic.

Would you like this as a clean Markdown file or Markdown-ready version? If yes, say `create md`.

Stuck, short on time, or want this explained differently? Type `help`. Type `prompt` to return to the menu.
````

### Turn 4 — Student
````
Thanks, that's quite a lot to think about but fair. I'll change the question and keep the interviews. I'm doing the MA part time while teaching so I can't really get hold of data on who's leaving across England, and honestly it's what teachers think that I'm interested in. We don't have a four-day week, so they'd be imagining it. I mean pupils in for four days, and teachers working four.

It's a Master's dissertation, 15,000 words. I'm a classroom teacher, I don't manage anyone.

New question: What do teachers at one secondary school in England think about a four-day school week, and would it improve retention?

New aim: To explore teachers' views on a four-day week and find out how far it would keep them in the job.

I think that works, because if most of the six say they'd stay then that does show it would help retention, at least in my school?
````

### Turn 4 — Toolkit
````
Not quite, even for your own school. If most of the six say they'd stay, you have shown that **most of the six say they'd stay**. That is worth knowing, but it isn't evidence that a four-day week would improve retention there.

There are two gaps. First, they would be predicting their own behaviour in a situation they haven't experienced, and people don't always do what they expect to do. Whether they stayed could also depend on pay, workload, family or a job offer. Second, six people chosen for interview can't stand in for the whole staff, so counting “four out of six” won't tell you much. What interviews can give you is the *reasoning*: why a shorter week appeals or doesn't, what worries people, and how it weighs against everything else that affects staying.

**What now works**

The first half of your question fits your method well. It names who you are studying, where, and what you want to know, and interviews can answer it. Keeping to views is also a sensible decision given your time and access to data. Semi-structured interviews with six teachers could be workable for a 15,000-word Master's dissertation, but check with your supervisor what your course expects.

**What still needs work**

The second half, “and would it improve retention?”, brings the old effect question back in. Your aim does the same thing with “find out how far it would keep them in the job”. Retention can stay in your project, but as something teachers *talk about*, not something you *measure*.

Here is the same move on a different topic.

**Made-up example:**

**Before:**
> What do students at one college think about free breakfasts, and would they improve attendance?

**After:**
> How do students at one college think free breakfasts might influence their decisions about attending?

**What changed:** Attendance is still there, but the question now asks how students see the link. Interviews can answer that. They couldn't answer whether attendance would improve.

**Two things from your message to put in the proposal**

- **Your definition:** pupils in for four days and teachers working four. Also decide whether pay and total hours stay the same, and tell every participant. Otherwise, six people may be imagining six different policies.
- **Your role:** not managing anyone lowers the pressure on colleagues, but doesn't remove it. They still work with you, and may be telling you they are thinking of leaving. Confidentiality in a group of six remains the harder problem.

**Your turn:** redraft the second half of your question so that retention is something teachers give their views on. Then adjust the aim to match. Send me both, and finish this sentence too: “If most of my participants say they would stay, I will be able to claim that…”

Type `prompt` to return to the menu.
````

### Turn 5 — Student
````
Ah right, so what they say they'd do isn't the same as what they'd do. I think I've got it now.

Question: How do teachers at one secondary school in England think a four-day school week might affect their decisions about staying in teaching?

Aim: To explore how teachers at one school see the link between a four-day week and their own decisions about staying or leaving.

If most of my participants say they would stay, I will be able to claim that these teachers saw a shorter week as a reason to stay, and explain why, but not that it would actually keep them or anyone else.

For the definition I'd say same pay but the same total hours squeezed into four days, as I think that's more realistic. I'd tell everyone that at the start. I'm still a bit worried about the confidentiality thing with only six of us, everyone knows everyone. Would it be better to ask teachers at another school?
````

### Turn 5 — Toolkit
````
Yes, that's the distinction, and your question, aim and method now line up. The question asks how teachers *think* a four-day week *might* affect their decisions, and interviews can answer that. The aim no longer assumes a result. The original design problem is fixed.

**One check on your claim**

You are right to rule out “it would actually keep them or anyone else”. But look at the first half: someone can say they would stay without the four-day week being the *reason*. They might have stayed anyway. You can only claim they saw it as a reason if they tell you so. That means your interviews need to ask about their current plans, and what shapes them, before you bring up the four-day week.

**Your definition**

Same pay and same total hours is clear, and telling everyone at the start is right. It does mean you are studying a *compressed* week, not a reduction in work, so be careful with the phrase “shorter week”. Longer days may be exactly what some teachers object to. If you call it “more realistic” in the proposal, you'll need a source or a reason.

**Your school or another one?**

Another school would help with some problems but not all of them.

| | Your own school | Another school |
|---|---|---|
| **Confidentiality** | Harder. Colleagues may recognise each other's comments. | You are no longer a colleague, but six people in one school could still recognise each other. |
| **Openness** | They may trust you, or hold back because they'll see you tomorrow. | They may speak more freely, or be warier of a stranger. |
| **Access** | Probably easier, though you should still expect to need the school's permission. | You need a school to agree, and time to travel or interview online. |
| **Your knowledge** | You know the context, but may assume you know what people mean. | You have more to learn, but may take less for granted. |

A third possibility is recruiting teachers from several schools. That makes individuals harder to identify, but you would lose the single-school focus and need to change your question.

If you stay at your own school, there are ways to reduce the risk: invite people privately, don't tell anyone who took part, leave out details such as subject or years of service, and take care with quotations that give someone away. You also shouldn't promise complete anonymity. Tell participants honestly that colleagues might recognise them, so they can decide with that in mind.

I can't tell you which is best, because it depends on your access and your university's ethics rules. Take this one to your supervisor or ethics contact before you approach anyone.

**Your next step:** write two or three sentences for your proposal saying which setting you have chosen, why, and how you will handle the confidentiality risk that comes with it. Paste them here if you'd like me to check them. After that, the main gaps left from the review are how you will choose your six teachers and how you will carry out the thematic analysis.

Type `prompt` to return to the menu.
````
