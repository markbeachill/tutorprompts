# Draft Desk UI decisions

Read this before redesigning Write, Feedback or Corrections. It records the reasoning behind the 0.23.0 interface, agreed in December 2026. It is for future contributors, including AI assistants. A later explicit user decision can supersede one here. Update the reason and the corresponding review example together.

The student owns the writing. They should be able to read advice, try wording, compare it with the original and decide what enters the draft. They should also be able to leave halfway through and recognise where they were when they return.

## Two different ways of editing

**The writer chooses a passage.** In Word, the writer copied a paragraph or a single sentence into another document, pasted it twice and edited the lower copy. They enlarged the text, borrowed phrases from the upper copy and tried to reduce the word count. They read the result in context after pasting it back. This is the model for **Edit in focus**.

**The tutor has flagged particular sentences.** The student wants to understand each suggestion, make their own decision and keep track of the remaining work. The relevant unit is one tutor reply. This is the model for **Corrections**.

These tasks share an editor but have different starting points. A general Revise tab made it unclear which reply was active. A Rewrite para button on a reply implied that the app knew which paragraph the writer wanted to rewrite. A reply can cover several paragraphs, or refer to wording that has since disappeared. Let the writer choose a passage and let the reply identify a correction set.

## Write and Edit in focus

- Keep display controls visible together on Write. Adjusting type, spacing and line width is part of reading and editing. A writer may change them repeatedly in one session.
- Focus gives the current draft more room. Edit in focus opens a working copy. Use the selection if there is one, otherwise use the paragraph containing the cursor. The same action is available in the draft pane beside Feedback.
- Keep the original selectable above an editable lower copy. Both benefit from the full line width. Allow enlargement and scrolling. A second column or paragraph navigator takes space and draws attention away from the sentence being edited.
- Show the change in word count while the writer types. The writer decides whether a shorter or longer version works better. **Replace in draft** applies the chosen change. Cancel leaves the draft intact.
- Preserve older saved paragraph copies when changing this flow. Their recovery path exists for students with unfinished work from earlier versions.

Check D1, D3 and D5 for the controls. W14 shows the real comparison task with an 80-word original and a 33-word edit. Try selecting just one sentence in a repeated paragraph too.

## Feedback is the reading surface

Tutor feedback is the part students cannot see in their original document. A dropdown hid the existence of older replies and made comparison awkward. Keep the headings and previews visible in a list, newest first. Give each heading an obvious expand or collapse action. Several replies can stay open. Remember that choice per draft.

| Decision | Why it matters | Check |
| --- | --- | --- |
| Give Paste reply its own tab, including No linked prompt. | Entering a reply is a separate task. Students may bring comments from elsewhere. A missing prompt gives no reliable passage link. | T6, then save an unlinked reply. |
| Keep Expand, Collapse and Feedback only together above the replies. | A reader can scan a long history or give one reply the full width without losing their place. | W4 and W5 |
| Set the draft appearance on Write. Offer Default, Like draft and Customise for feedback. | A student may prefer larger feedback while keeping the draft compact. One route to custom settings avoids two controls that appear to do the same thing. | W5, then Show draft |
| Put Find passage and any matching problem inside the relevant reply. | A page-wide warning leaves the student guessing which passage changed and what to do next. Show the text sent and explain missing or repeated wording. | W6 and W13 |
| Keep the draft reading position across Write and Feedback. | After finding a passage the writer expects to edit that same paragraph in Write. Rewrapping at a new width changes pixel offsets. Preserve the text position. | W6, W9 and W10 |

Find passage should reveal the draft and bring the paragraph to the top where scrolling permits. Near the end of the document there may be too little text below it. If several matches are possible, let the student inspect them. Never silently substitute the first occurrence.

## Corrections belong to one reply

Imagine two sentence reviews of different versions of the same essay. Both refer to sentence 3. Number 3 alone cannot identify the advice, the saved edit or the place to return to.

1. Open corrections near the top of the relevant structured reply. Show progress there. **Work through corrections**, **Continue corrections** and **Review corrections** describe the state of that reply. Ordinary comments do not acquire a correction queue.
2. Carry the reply identity and sentence number together. Keep unfinished edits with that reply when moving with Previous, Next or the sentence list. The list is useful here because the tutor identified a finite set of sentences.
3. **Update draft** applies the student's edit. Check a changed match before replacing text. **Mark as complete** leaves the draft alone and asks before discarding a typed edit. Completion and changing the text are separate decisions.
4. Move to the next unfinished sentence after either decision. Make the end of the set clear and keep undo available. A completed review can include sentences deliberately left unchanged.
5. **Back to feedback** restores the originating reply, its position and reading mode. Opening a different set starts from its own reply. Internal names such as `review` support this screen and older saved work. They do not imply a permanent navigation tab.

Check W6 through W10 as one journey. W11 and W12 cover resuming and completing work. Also try two reviews of the same passage, a deliberately unchanged sentence and an undo. A screenshot of one reply cannot verify isolation between two sets.

## How to evaluate a proposed change

Start with the action the student is trying to finish. Record what should stay visible, what may change the draft and where the student should land afterwards. When simplifying a screen, check whether fewer visible controls would force a reader to remember hidden choices or repeatedly reopen a panel.

From the repository root, run the relevant checks and inspect the pictures in `UI review/index.html`.

```sh
node tools/ui-review/run.mjs laptop W
node tools/ui-review/run.mjs ipad W5 W6 W7 W9 W14
node tools/ui-review/run.mjs steady
```

- **Screen review** uses short examples for isolated screens. **Working review** restores a fictional ZIP in a fresh profile for each checkpoint. It includes a 2,000-word report with eight replies. **Guide images** shows the selected examples used to teach the interface. Keep personal backups out of the test data.
- Check the laptop first, then narrower widths, enlarged text and dark mode. Look for an obscured completion button, clipped explanation, unexpected jump or a lost selection. An iPad-sized browser window tests layout only.
- Check both plain and Word-like editors for passage selection, scrolling and undo. The browser tests exercise both. The screenshot gallery alone cannot establish that the correct occurrence was changed or saved.

## Where to look in the repository

| Concern | Starting point |
| --- | --- |
| Labels, tabs and layout | `docs/draft-desk/app.html` and `docs/draft-desk/css/draft-desk.css` |
| Selection, feedback and return position | `docs/draft-desk/js/app.js` — search for `editInFocus`, `renderFeedbackList`, `showPassage`, `openCorrections` and `restoreFeedback` |
| Editor behaviour | `src/draft-desk/editor/entry.js` and `src/draft-desk/milkdown/entry.js`. Rebuild the bundles after changing the source. |
| Behaviour checks | `src/draft-desk/test-revisions.cjs` and `src/draft-desk/test-storage-browser.mjs` |
| Review questions and replay steps | `tools/ui-review/catalog.json` and `tools/ui-review/working.js` |

Use the [technical overview](draft-desk.md) for implementation details, [maintenance tasks](draft-desk-tasks.md) for build and test commands, [gallery instructions](../tools/ui-review/README.md) for capture options and [UI review papers](draft-desk-ui-review.md) for historical findings. Earlier screenshots and proposals may show controls that were subsequently removed.

## Conversations

Students may ask the same tutor about two different passages. Open the conversation from its feedback card so they never have to guess which question they are answering. Keep the discussion chronological, the reply box visible and unfinished replies with their own request. Let students bring the editable draft alongside when they need context. Showing the draft never adds its current contents to the request.

A change of AI provider could send the entire discussion somewhere unexpected. Keep the stored discussion readable and pause sending until the original connection method, provider and model match. Copy and paste users record both sides themselves. Keep test exports separate from ordinary copying because they can contain the full tutor prompt and assignment details.

### Import from an external chat

Keep single replies and whole conversations on Paste reply. People using their own chat app should be able to finish a discussion without switching windows after each message. Give them the collection instruction only at the end so it cannot influence earlier tutor responses. Most people want their original writing and the discussion. Testers also need the full opening prompt, so entering a test card requests that version. Tester notes stay local until exported.

Preview the returned Markdown as literal messages so formatting and unexpected content can be checked. Match the original request and protect existing exchanges from replacement. A collector can report success even when it missed a turn. Label imported discussions and ask the reader to compare them with the original. Direct connections already have the conversation. Sentence corrections have their own review workflow.

## Storage and project backups

Put the space breakdown under Settings so it never competes with writing. Show the largest drafts first, separating versions and conversations so a short draft with a long history makes sense. Use the existing project filter to choose an export. Label the action Back up this project to distinguish it from the all-drafts copy. Keep the source in place and restore additively. Writers can keep separate collections without needing to understand a database or risk losing work by switching projects.

## Desktop libraries

A writer may test tutors against the same paragraph many times. Those drafts and results need their own search, project list, history and backups. Switching changes the entire collection. Keep the Library link beside the collection name on All drafts only. The window title still identifies the current library while writing. Keep the draft toolbar and desktop menu free of switching controls.

Keep switching distinct from restoring. Switch opens an independent collection. Restore adds drafts to the open collection. Open backup as new library lets someone inspect an old snapshot without mixing it into current work. Save library as makes an independent working copy. No separate Save button is needed because edits already save automatically. Keep the original My Writing in place and show the folder controls only in the desktop app.

## One conversation per send

A long Socratic exchange can involve many short questions. Showing each turn as a feedback card obscures the other advice on the draft. Group chat replies by the original send ID, including pasted and imported exchanges. A second send to the same tutor starts a separate conversation. Keep the Conversation link visible in the collapsed heading. Preserve the transcript, AI-use history, separate unlinked feedback and sentence reviews.

Regression check with synthetic data. Send three requests and continue one to ten tutor replies. Expect three entries in Feedback and on All drafts. Reopen the long conversation after a reload and check all twenty messages including the original question. Keep personal backups out of test fixtures.
