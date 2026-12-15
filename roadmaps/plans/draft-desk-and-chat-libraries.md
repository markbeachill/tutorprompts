# Draft Desk or a library in a chat? A student's-eye view

Status: **discussion only** (asked for by Mark, 15 December 2026). Nothing here is built and nothing here changes the prompt libraries. Reviewed against `main` at toolkit 4.4.1 and Draft Desk 0.12.0. The current truth for Draft Desk is `project-docs/draft-desk.md`; unbuilt ideas are in `draft-desk-ideas.md`; the two earlier reviews are `draft-desk-prompt-formats.md` and `draft-desk-tool-formats.md`.

The document looks at the toolkit from the chair of the person who uses it: a student with a piece of writing, a laptop and (usually) a phone. It compares the two ways in, asks what each can do that the other cannot, looks at how they could work together, estimates what Draft Desk costs a student who connects an API, and asks whether Word, Google Docs, LibreOffice or Office Online plug-ins would help.

## In short

- **They are two doors into the same tutor.** Both are built from the same `src/` blocks, so the teaching rules, integrity boundary and tool behaviour are the same. What differs is who holds the context. In a chat, the chat holds it: the student types, uploads and talks. In Draft Desk, the app holds it: the draft, its versions, the settings, every request and reply.
- **A library in a chat is better for talk, breadth and reach.** It works on a phone, in any AI tool the student already has (including the one their school provides), with all 32 tools, uploads of briefs and feedback, and long back-and-forth conversation. It costs nothing extra and needs nothing installed.
- **Draft Desk is better for working on a draft over time.** It keeps versions and compares them, fills in level, subject, English variety and EAL every time, sends a fresh single-tool prompt each time (so the tutor does not drift in a long chat), turns WT4-S into a sentence-by-sentence correction screen, keeps the feedback beside the writing, and writes the AI-use record for the student.
- **They fit together better than they compete.** The best pattern is probably "chat for thinking, Draft Desk for drafting": a student uses a library in a chat to plan, brainstorm, practise or understand a brief, and Draft Desk to write and revise. Cheap links between them (a summary pasted into Draft Desk, a "use this in a chat" route for tools Draft Desk does not have) would make that easy without changing the libraries.
- **API costs are small for cheap models and real for top models.** At December 2026 prices, a typical evening's work (about 180,000 tokens in, 22,000 out) costs about **3 to 4 US cents** on Claude Haiku 5.5 or GPT-6 Luna, **about 20 to 45 cents** on Gemini 3.8 Flash or GPT-6.1 Terra, and **60 cents to $1.50** on Sonnet, Sol, Opus or Gemini 4. A heavy month is roughly ten times that. Draft Desk could cut the cost of follow-up turns by turning on prompt caching. Copy and paste into a free chat plan stays free.
- **Most students write in Word or Google Docs, not Markdown.** Before any plug-in, the lighter win is a better round trip: Draft Desk already opens `.docx` and pastes from Word and Google Docs with headings and bold kept, and downloads a Word file. Adding `.odt`, hiding the Markdown marks in the editor and helping the student carry changes back (for example with Word's own Compare) covers most of the need. If a plug-in is built, a **Word add-in** comes first (one build runs in Word on Windows, Mac, the web and iPad), a Google Docs add-on second, LibreOffice last.

## 1. The two ways in, as a student meets them

### A library in a chat

1. The student downloads a library (the master library, a family mini-library or a single-tool pack) from the website, or copies it.
2. They upload or paste it into ChatGPT, Claude, Gemini, Copilot or another chat and type `prompt`. The tutor shows a menu.
3. They choose a tool (for example `WT3`, or "help me with this paragraph") and paste or upload their writing.
4. The tutor works through the tool. The student replies, asks for `help`, `expand`, `EAL on`, `use US English` and so on, and goes back to the menu with `prompt`.
5. Nothing is saved anywhere except the chat itself. If they want a record of AI use, they can run SW3 in the chat.

What the student has to manage: finding the library, the first upload (the master library is about 250 KB, around 60,000 tokens, which some free plans struggle with), remembering the commands, saying their level and subject each time, and copying anything useful out of the chat.

### Draft Desk

1. The student opens Draft Desk on the website or installs the desktop app. They start a draft (typing, pasting from Word or Google Docs, opening a `.docx`, or starting a practice draft).
2. They set the draft's options once: level, subject, task type, English variety, EAL, the brief and what they are worried about.
3. On **Ask tutor** they pick a tool, choose the whole piece or a selection, and either copy the prompt into their own chat (the default) or, if they have connected an AI in Settings, send it straight from Draft Desk.
4. The reply comes back as feedback beside the draft (pasted back, or arriving directly). WT4-S opens the **Review** screen, where the student corrects each sentence themselves.
5. Every request, reply, version and decision is saved on their computer, and the AI-use record is written for them.

What the student has to manage: a separate app with its own ideas (versions, tabs, options), the copy-and-paste round trip if they do not connect an AI, an API key or sign-in if they do, and the fact that their work lives in this browser or this computer unless they back it up or download it.

## 2. Side by side

| What the student wants | Library in a chat | Draft Desk |
|---|---|---|
| Start with nothing installed | Yes: download and upload one file | Yes on the website; the desktop app is an install |
| Use it on a phone | Yes | No (laptops and desktops by design) |
| Use the AI tool the school gives them | Yes, if it accepts a large paste or upload | Yes by copy and paste; direct only for the listed providers |
| All 32 tools | Yes | 19 tools that review a draft, plus the WT3-P and WT4-S variants and the hidden WT5-E; the other 13 have app prompts in `app/all-tools/` but are not offered |
| Talk it through over many turns | Natural | Possible (WT2, follow-up replies), but each turn is a round trip or an API call |
| Upload a PDF brief, marking criteria or tutor feedback | Yes, in most chat apps | Text only: the brief is a box in Options |
| Say level, subject, English variety, EAL once | Per chat, by typing | Per draft, filled into every prompt |
| Keep the tutor on one tool | Relies on the AI obeying "one tool at a time" in a long chat | Each request is a fresh prompt with one tool |
| See versions of the draft and what changed | No | Yes: versions, word-level compare, saved comparisons |
| Correct mistakes sentence by sentence | Read WT4's table and fix in their own document | Review screen: original, edit box, explanation, Update the draft |
| Feedback beside the writing | Only if they arrange two windows | Built in, with older replies folded away |
| AI-use record | Run SW3 and copy it out | Written automatically from every step |
| A nudge if a reply looks like rewritten text | No | The rewrite check flags reply sentences that reword the student's |
| Read the draft aloud | Depends on the chat app (some read replies, not the draft) | Read aloud, sentence by sentence, on the computer |
| Practise on made-up writing | Paste their own or ask for an example | Six practice drafts with "what to look for" |
| Privacy | The chat provider's terms for that account | Copy and paste: the same. Direct: the API provider's terms. Drafts stay on the computer |
| Cost | Whatever their chat plan costs (often free) | Free by copy and paste; API use is pay as you go (section 5) |

## 3. What a library in a chat can do that Draft Desk cannot

1. **Reach.** Phones, tablets, school computers where nothing can be installed, any chat app that takes a paste. Draft Desk deliberately does not do phones, and its direct mode only knows five providers.
2. **The whole toolkit.** Routing (WT1), references (WT7), paraphrase and quotation (WT8), brief checking (AT1), source reliability (AT8), the Socratic tutor (AT10), research questions and viva practice (RP1, RP4), topic brainstorming (RP5) and the study workflow tools (SW1 to SW3). Most of these have no draft as their main input, which is why Draft Desk leaves them out.
3. **Conversation as the point.** The Socratic tutor, viva practice and Clarity Clinic are better as a conversation than as request and reply. A chat also lets the student ask "why?" in their own words at any moment, switch to voice on a phone, or share the chat with a teacher.
4. **Files the student already has.** Uploading the assignment brief as a PDF, a marked script, a tutor's feedback sheet or a reading list. Draft Desk takes typed or pasted text only.
5. **The student's chosen AI and its extras.** A school-licensed Copilot, a paid ChatGPT or Claude plan with higher limits, chat memory or projects that keep the library loaded. (Extras can also hurt: web search and memory can pull in things the toolkit did not ask for.)
6. **No new app to learn.** For a student who only wants "check this paragraph" now and then, a chat they already use is the shortest path.

## 4. What Draft Desk can do that a library in a chat cannot

1. **Hold the draft, not just the conversation.** Versions (v0, v1 …) at every save and every request, compare any two, go back without losing anything, and see which version each piece of feedback was about.
2. **Fill in the context every time.** Level, subject, task type, English variety, EAL, brief, worry, scope and (for a revision round) the text sent last time are written into every prompt. In a chat the student must remember to say them, and after a long conversation the AI may forget them.
3. **Fresh, single-tool prompts.** Each request carries only one tool's instructions, the shared rules and the writing. This avoids the drift that long chats suffer: a tutor that slowly starts rewriting, mixes tools, or loses the integrity rules many turns after the library was uploaded.
4. **Turn feedback into work the student does.** The Review screen (WT4-S) puts each sentence, its mistakes and an edit box side by side; **Rewrite beside** does the same for paragraphs; **Explain this mistake more** opens WT5-E on one mistake. The student types every change; nothing from the AI goes into the draft.
5. **Keep the integrity story honest and easy.** The AI-use record lists every prompt, reply, version and decision, and the rewrite check flags replies that look like reworded student text. In a chat, the student would have to write this record themselves.
6. **Direct mode.** With an API key or sign-in, the round trip disappears: send, read, reply. Long WT4-S reviews are split into sections and can be resumed.
7. **Things that need no AI at all.** Read aloud, practice drafts, word counts, version compare and Rewrite beside without feedback all work offline and cost nothing.

## 5. What neither can do well (yet)

- **Stop a determined student from ghost-writing.** A student can open a plain chat without the library. Draft Desk never inserts AI text, and the rewrite check is a gentle heuristic, not a detector. Both rely on the student wanting to learn.
- **Know the student over time.** Neither keeps a profile of "the mistakes I keep making" (idea A in `draft-desk-ideas.md`); chat memory, where it exists, is not under the toolkit's control.
- **Show a teacher the process with authority.** Draft Desk's history is on the student's computer and could be edited; a shared chat is a transcript, not a record of the writing.
- **Free-plan limits.** Large prompts (40 to 60 KB per Draft Desk prompt, up to 250 KB for the master library) use up free-plan allowances quickly, and small or free models follow long instructions less reliably. The reply test kit exists partly to find out which models cope.

## 6. How the two could work together

These options keep the libraries unchanged unless marked.

1. **"Chat for thinking, Draft Desk for drafting" as the advice on the site.** Brainstorm a topic (RP5), check the brief (AT1), plan revision (SW1) or practise a viva (RP4) in a chat on any device; write and revise in Draft Desk on a laptop. Cost: wording on the Draft Desk intro and student-help pages. No code.
2. **Send the student to the right library for tools Draft Desk lacks.** On Ask tutor, a short "More tools, in a chat" list that copies or downloads the single-tool pack (already built in `docs/prompt-libraries/single-tools/`) and opens the student's chosen chat app. Small. No library change.
3. **Bring a chat back into Draft Desk.** Draft Desk already accepts a reply or a `=== DRAFT DESK SUMMARY ===` block pasted back. A **Paste from a chat** route on the Feedback tab, not tied to a request Draft Desk made, would let a student file feedback from a chat they ran with a library, with a note that it came from outside. It would join the AI-use record. Small to medium. No library change; a library-side "summary for Draft Desk" command would be a library change and is a question for Mark.
4. **One AI-use record across both.** If a chat's SW3 record is pasted into Draft Desk, the draft's record could include it as "work done in a chat". Small, once option 3 exists.
5. **Draft Desk prompts as single-use chat starters.** In copy-and-paste mode Draft Desk is already a prompt builder for a chat: the student gets a tutor primed with one tool, their settings and their text, without the menu. This could be offered on the website without the editor (the paste box already does a version of this for six tools).
6. **Shared testing.** The reply test kit runs Draft Desk's readers over real replies. Library replies from the same tool on the same practice draft could be registered too, to see whether the app form and the library form of a tool behave alike. This is the safest way to keep the "one source, two doors" promise.

**Suggested order:** 1 and 2 first (cheap, they help students find the right door), then 3 and 4. Option 6 belongs with the agreed "test in real chats" step.

## 7. Research: what Draft Desk costs with an API key

### 7.1 Prompt sizes measured in the repository

Measured on `main` on 15 December 2026 (`docs/prompt-libraries/app/*_app_direct.md`):

| Prompt | Characters | Words | Tokens (about 3.9 characters a token) |
|---|---|---|---|
| AT3 Descriptive vs analytical (one of the smallest) | 37,400 | 6,100 | about 9,600 |
| WT3 Single paragraph analysis | 42,900 | 6,950 | about 11,000 |
| WT4-S Find my mistakes, sentence by sentence | 55,500 | 8,900 | about 14,200 |
| WT2 Clarity Clinic (the largest) | 58,900 | 9,600 | about 15,100 |
| For comparison: the Writing Tutor mini-library | 173,000 | 28,400 | about 44,000 |
| For comparison: the master library | 250,000 | 40,800 | about 64,000 |

Of a typical prompt, about 30 KB is the same in every tool (global rules about 20 KB, help system about 6 KB, paste-back rules about 4 KB); the tool block is 7 to 25 KB. Open PR 21 (each prompt keeps only its own tool mode) will make every prompt a little smaller. Claude 4.7 and later models use a tokenizer that Anthropic says gives about 30% more tokens for the same text, so the Claude figures below are multiplied by 1.3.

The student's writing adds little: a 200-word paragraph is about 270 tokens and a 1,500-word essay about 2,000. **The fixed instructions, not the student's text, are most of the cost.**

### 7.2 Session patterns used

- **One request:** WT3 on one paragraph. About 14,300 tokens in, 1,500 out.
- **A typical evening:** WT4-S on a 1,500-word essay (three sections of about 600 words, each a full prompt: 45,000 in, 9,000 out), WT3 twice (29,000 in, 3,000 out), ST2 on the whole piece (16,000 in, 2,500 out) and a five-turn WT2 conversation (each turn sends the whole conversation again: about 90,000 in, 7,500 out). In total about **180,000 tokens in and 22,000 out**.
- **A heavy month:** ten such evenings, about 1.8 million in and 220,000 out. A student working on three or four assignments a term might have one or two months like this; many months would be much lighter.

### 7.3 Prices and estimates

Standard (not batch) prices in US dollars per million tokens, as published on the dates shown. Costs are worked out from 7.2; no caching assumed.

| Model (as offered in Draft Desk's list) | In / out per million | One request | Typical evening | Heavy month |
|---|---|---|---|---|
| Claude Haiku 5.5 | $0.10 / $0.50 | $0.003 | $0.04 | $0.38 |
| GPT-6 Luna | $0.10 / $0.50 | $0.002 | $0.03 | $0.29 |
| Gemini 3.5 Flash-Lite | $0.30 / $2.50 | $0.008 | $0.11 | $1.09 |
| Gemini 3.8 Flash (introductory, to 31 Dec 2026) | $0.75 / $3.75 | $0.016 | $0.22 | $2.18 |
| Gemini 3.8 Flash (from 1 Jan 2027) | $1.50 / $7.50 | $0.033 | $0.44 | $4.35 |
| GPT-6.1 Terra | $1 / $5 | $0.022 | $0.29 | $2.90 |
| GPT-6.2 Sol | $2 / $10 | $0.044 | $0.58 | $5.80 |
| Claude Sonnet 5.5 | $2 / $10 | $0.057 | $0.75 | $7.54 |
| Gemini 4 Carbon (Argon's replacement) | $4 / $20 | $0.087 | $1.16 | $11.60 |
| Claude Opus 5.5 | $4 / $20 | $0.113 | $1.51 | $15.08 |

For a sense of scale, the cheapest models cost less in a heavy month than one printed page, and the dearest cost about as much as a monthly chat subscription. The middle models are a few pence an evening.

**Things that could push the cost up:**

- **Reasoning.** Models that "think" before answering bill their thinking as output on most providers, and output is the dear part. A reasoning setting could double or triple the output figures.
- **Long WT4-S replies.** JSON Lines for every sentence of a long essay is more output than prose feedback.
- **Follow-up turns.** Draft Desk resends the whole conversation each turn. A ten-turn WT2 session costs roughly four times a five-turn one.
- **Price changes.** Google's Gemini 3.8 Flash doubles on 1 January 2027, and model ids change often (see 7.6).

### 7.4 Free and nearly free routes

- **Copy and paste into a free chat plan:** no API cost at all. Limits are the chat plan's own message and length limits.
- **OpenRouter free models** (Draft Desk's sign-in default, `openrouter/free`): 20 requests a minute and **50 requests a day** without credit, 1,000 a day once $10 of credit has been bought (OpenRouter's own figures, updated September 2026). Fifty requests is enough for a normal evening; WT4-S on a long piece uses several. Which model answers is OpenRouter's choice, so quality varies, and some free providers may log or train on prompts.
- **Google AI Studio free tier:** rate-limited access to some Gemini models. Google's pricing page says free-tier content **is used to improve Google's products**; paid-tier content is not. That matters for student writing, and especially for under-18s.
- **Ollama on the student's own computer:** free and private, but needs a capable computer, and small local models may not follow a 10,000 to 15,000-token prompt reliably.
- **Anthropic:** no free API tier; credits start at $5. **OpenAI:** pay as you go. **ChatGPT sign-in** (desktop app) uses the student's Plus or Pro plan rather than a separate bill.

### 7.5 Making direct use cheaper (app-side, no library change)

1. **Prompt caching.** Draft Desk sends no caching hints today. Within one conversation, every follow-up resends the same first prompt. OpenAI caches long repeated prefixes automatically (cached input is a tenth of the price or less); Anthropic needs a `cache_control` field and then charges 5% to 10% of the input price for a cache hit; Gemini has its own caching. For the five-turn WT2 example this could cut the input cost of turns 2 to 5 by around 80% to 90%.
2. **Put the shared rules first.** The tool's code and title appear in the first 311 characters of every app prompt, so no two tools share a cacheable start. Moving tool-specific lines after the shared rules would let a cache cover the 30 KB of shared rules across tools within a few minutes. This is an app-pack change (`pack-sections/app/header.md`), but it changes every app prompt's hash, so it is worth doing once, with other prompt changes.
3. **Show the cost.** After each direct reply the providers report the tokens used. Draft Desk could show "about 0.4p" beside the reply and a running total per draft, from a small price table kept with the model list.
4. **Suggest a model by job.** Cheap models for WT4-S and WT3 (well-structured, checked by the app), a stronger model for ST2, AT9 or RP3 (judgement across a whole piece).

### 7.6 An aside found during the research

The Gemini model list in `docs/draft-desk/js/ai.js` offers `gemini-4-argon`. A pricing tracker (benchlm.ai, data refreshed 14 December 2026) says Gemini 4 Argon retires from the API on 15 December 2026 and requests go to Gemini 4 Carbon. Google's own pricing page, as fetched, did not list the newer models, so this needs checking against Google's model list before changing anything.

### 7.7 Sources and dates

- Anthropic, Claude API pricing (platform.claude.com/docs/en/about-claude/pricing), read 15 December 2026: Haiku 5.5, Sonnet 5.5, Opus 5.5, caching multipliers, tokenizer note, no free tier.
- OpenAI, API pricing (developers.openai.com/api/docs/pricing), stored copy of 13 December 2026: GPT-6 Luna, GPT-6.1 Terra, GPT-6.2 Sol standard prices. Techzine, 23 September 2026, on the GPT-6 Sol and Luna launch prices.
- Google, Gemini API pricing (ai.google.dev/gemini-api/docs/pricing): free-tier data use. benchlm.ai "Gemini API pricing (December 2026)", refreshed 14 December 2026: Gemini 3.8 Flash, 3.5 Flash-Lite, Gemini 4 prices and the 1 January 2027 increase (a secondary source; check Google's page before relying on it).
- OpenRouter, "Free LLM APIs compared" (openrouter.ai/blog), updated 24 September 2026, and openrouter.ai/docs/limits: free-model limits.

## 8. Word, Google Docs, LibreOffice, Office Online: would plug-ins help?

### 8.1 The starting point

Mark's point stands: very few students do developed writing in Markdown. Most write in Word (often through a school or university Microsoft 365 licence, on Windows, Mac or the web), Google Docs (common in schools on Google Workspace for Education), Pages on a Mac, and a few in LibreOffice. Their final document has to end up in one of those, with the formatting their course wants.

Draft Desk today already meets them part way:

- **In:** paste from Word or Google Docs keeps headings, bold, italic, lists and links (`js/word.js`); **Open a file** takes `.docx`, `.txt` and `.md`.
- **Out:** **Word file** downloads a simple `.docx` (headings, paragraphs, bold, italic, lists, quotes); **Markdown** downloads the source; comparisons and the AI-use record save as web pages.
- **Lost on the way:** footnotes, tables, images, comments, tracked changes, reference-manager fields, page layout and styles. That is fine for revising the prose, but means Draft Desk cannot be where the final document lives.

So the real question for a student is: **how do I get my writing into the tutor and my improvements back into my real document without losing anything?** There are two families of answers: a better round trip, or a plug-in that brings the tutor to the document.

### 8.2 Option A: a better round trip (no plug-in)

1. **Hide the Markdown.** Show headings, bold and lists as formatting in the editor and dim or hide the marks, so the student never has to know Markdown is there. Markdown stays the internal format, which keeps the prompts and diff simple. (The earlier editor research named Milkdown as a WYSIWYG option; CodeMirror can also hide marks with decorations.) Medium.
2. **`.odt` in and out**, for LibreOffice users and for schools that standardise on it. `.odt` is a ZIP of XML, like `.docx`, and `js/docx.js` shows the pattern. Small to medium.
3. **Google Docs:** the honest lightweight route is "File, Download, Microsoft Word (.docx)" then Open in Draft Desk, and "File, Open, Upload" the Word file Draft Desk makes. A help page with pictures would do. Opening straight from Google Drive needs a Google sign-in and Google's app verification, which is a plug-in-sized job (see Option C).
4. **Carry changes back without retyping.** After revising in Draft Desk, the student needs their changes in the real document. Options, cheapest first:
   - a help page showing Word's **Review, Compare** (and Google Docs' **Tools, Compare documents**) between their original and Draft Desk's Word download, which turns the differences into tracked changes they accept one by one in their own document;
   - a **"Changes to make"** list from Draft Desk's word diff (paragraph by paragraph, before and after), printable or as a web page beside their Word window;
   - a `.docx` download with the changes as real tracked changes. Medium, and fragile across Word versions.
5. **Desktop: link to a file.** The desktop app could watch a `.docx` the student chooses and offer "Your Word file has changed: bring it in as a new version?". Medium, desktop only, fits "Save pieces as files in a folder".

**Trade-offs.** Cheap, works with any editor, nothing to install, no app-store reviews, no school admin to persuade. But the student still moves between two windows, and anything beyond prose (tables, footnotes, references) stays in their real document.

### 8.3 Option B: a Word add-in (covers Office Online too)

**What it is.** A Word add-in is a small web page shown in a task pane beside the document, using Microsoft's JavaScript API. One add-in runs in Word on the web, Word 2016 or later on Windows, Word on Mac and Word on iPad. "Office Online" is Word on the web, so it is covered by the same build.

**What it could do for a student.**
- Read the selection or the whole document's paragraphs, build the same Draft Desk prompt (the same `core.js` fill-in contract and `app_prompts.js`), and either copy it for a chat or send it with their key.
- Show the feedback in the task pane, beside their real document, with the WT4-S review as a list they click to jump to each sentence.
- Optionally attach each point as a **Word comment** on the sentence it is about. Comments are notes beside the writing, not text in it, so they fit the "feedback beside the draft" rule. The add-in must never insert or replace document text with AI words.
- Leave versions to Word (and OneDrive's version history), and keep the AI-use record in the add-in's storage or as a downloadable file.

**Trade-offs.**
- *For:* meets most students where they already write; one build for four platforms; reuses Draft Desk's web code and prompts; school IT can deploy it centrally to everyone.
- *Against:* hosting a manifest and HTTPS pages (GitHub Pages can serve them); Microsoft Marketplace review for public listing; some school and university tenants block add-ins or allow only approved ones; the task pane is narrow, so the Review screen would need a simpler form; keys stored in an add-in's browser storage, much like the website; it competes, in schools with a licence, with Copilot in Word, which will happily rewrite.
- *Rough size:* a prototype that sideloads, builds prompts from a selection and shows feedback is medium; a polished, listed add-in with comments and the review list is large.

### 8.4 Option C: a Google Docs add-on

**What it is.** An Editor add-on written in Apps Script, with an HTML sidebar beside the document, published in the Google Workspace Marketplace. With the narrow "this document only" scope (`documents.currentonly`), it can read and comment on the open document.

**Trade-offs.**
- *For:* Google Docs is common in UK schools; the sidebar can reuse Draft Desk's web code; comments and highlights are possible.
- *Against:* Marketplace review, and OAuth verification for some scopes; calls to an AI run through Apps Script on Google's servers, so the provider keys and student text pass through Google's script runtime; in school Workspace domains the admin decides which add-ons are allowed, and pupils under 18 are often limited to approved apps; Apps Script is a separate code base to maintain.
- *Rough size:* medium to large, plus the review process.

### 8.5 Option D: a LibreOffice extension

**What it is.** An `.oxt` extension written in Python or Basic. Open-source projects (for example WriterAgent, GPL) show a sidebar with AI calls is possible.

**Trade-offs.** Few students use LibreOffice for coursework; extensions are installed by hand; the code would share little with Draft Desk's web code. `.odt` import and export (Option A2) meets most of this need for far less work. **Not recommended** unless a school partner asks.

### 8.6 Other ideas considered

- **A browser extension over Google Docs or Word on the web.** Both draw their pages in ways that make outside scripts fragile, and an extension that reads every page is a big privacy ask. Not recommended.
- **Apple Pages.** No plug-in model. The `.docx` round trip is the route.
- **Writing in Draft Desk and exporting a polished document.** Possible for short pieces, but students will not leave Word or Docs for their final formatting, and Draft Desk should not try to become a word processor.

### 8.7 Suggested order

1. **Option A first:** hide the Markdown marks, add `.odt`, write the Google Docs and "Compare in Word" help pages, and add a "Changes to make" list. Small to medium, and every student benefits.
2. **Then a Word add-in prototype** (sideloaded, selection in, feedback out, no comments yet) to see whether students prefer it to Draft Desk's own editor. If they do, add comments and the review list, then think about a public listing.
3. **Google Docs add-on** only if the Word add-in proves the idea and schools on Google Workspace ask for it.
4. **LibreOffice** last, if at all.

## 9. Recommendations

1. **Present the two as partners on the website.** "Use a library in a chat for planning, understanding and practice; use Draft Desk to write and revise." Add a short "which should I use?" box to the Draft Desk intro and the student-help page.
2. **Add the cheap bridges:** "More tools, in a chat" (single-tool packs for the tools Draft Desk lacks) and "Paste from a chat" into Feedback and the AI-use record.
3. **For direct use, add prompt caching and a cost line** before encouraging API keys widely, and recommend a cheap default model for checking tools.
4. **Improve the Word and Google Docs round trip before any plug-in.** Hide the Markdown, add `.odt`, and show students how to carry changes back with Compare.
5. **If a plug-in, prototype a Word add-in** (it covers Office Online, Mac and iPad as well as Windows).
6. **Check the Gemini model list** (Argon retiring, Flash price doubling) when next touching `js/ai.js`.

## 10. Questions for Mark

1. **Who is Draft Desk for first?** Home users with their own laptop (the current direction) favour the round trip and Draft Desk's own editor; schools with Microsoft 365 or Google Workspace would favour an add-in that IT can deploy.
2. **Should a library gain a "summary for Draft Desk" command,** so a chat can hand over cleanly? It would be a deliberate library change with a release.
3. **Do you want Draft Desk to show the cost of each direct request,** and to suggest a model per tool?
4. **Comments in Word or Google Docs:** acceptable as "feedback beside the writing", or too close to putting AI text in the document?
5. **Free-tier data use:** should Draft Desk warn when a provider route (Gemini free tier, some OpenRouter free models) may use the student's writing to improve its products, especially for under-18s?
6. **Hiding the Markdown:** happy to move the editor towards "looks like Word", keeping Markdown underneath?
7. **Is the phone really out?** A library in a chat already covers phones; a read-only Draft Desk view on a phone (read the feedback, read aloud) might be a small, useful middle ground.
