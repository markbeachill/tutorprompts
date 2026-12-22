# Draft Desk: UI review papers

Written reviews of the Draft Desk UI gallery (`node tools/label-review/run.mjs`), after ChordMusic's `docs/ui-improvements.md`. Each finding has an id, says what was seen (with the gallery's screen id and size, such as *laptop D4*), where it is in the code, what to change, and how to tell it is done. Keep finding ids stable; record what each release did in the table, and what was left and why. Ideas that are not findings go in `roadmaps/plans/draft-desk-ideas.md`.

## Review 1: Draft Desk 0.7.0 and 0.8.0 (14 December 2026)

Reviewed from the gallery of 0.7.0 (48 pictures) and of 0.8.0 (19 screens at desktop, laptop, iPad and dark sizes, plus the first Steadiness check). Nothing here changes the prompt libraries.

### Where this stands

| Release | Done |
|---|---|
| 0.8.0 | H1, H2, H3, H4, H5, H6 |

**Not done yet:** R1 to R8 below, found in the 0.8.0 gallery. Each is small; none blocks a release.

### Done in 0.8.0

- **H1. The Drafts page looked like a draft page** (*laptop D4*, 0.7.0): the draft's title, version badge, Save version, all seven tabs and the Collapse and Hide buttons showed above the list of drafts. Now `body[data-home="yes"]` gives it its own top bar (Draft Desk, Help, Settings). Done when D4 shows no tabs (the gallery's scene checks it).
- **H2. One wrong click deleted a whole draft** behind a browser `confirm()`. Now Recently deleted (*laptop D6*), Undo, and Delete for good asks first in Draft Desk's own box.
- **H3. Browser message boxes** (`alert`, `confirm`) looked foreign and could not say what each button does. Now `tell()` and `askFirst()`; `test-ui.mjs` keeps the browser's out of `app.js`.
- **H4. Light only.** Now Settings, Screen (*laptop S3*): follow the computer, light or dark (*dark* size, every screen).
- **H5. The easy-read font was Verdana**, which is not on every computer. Now the bundled Atkinson Hyperlegible Next.
- **H6. No help in the app.** Now Help and F1 open the student guide.

### Open findings (0.8.0)

**R1. The Draft ribbon wraps at iPad size.** *ipad D1*, Steadiness: the Screen only group wraps inside itself (70px tall, with "Use for all new drafts" on a second line) and the draft starts 24px lower on Draft than on File; the File ribbon takes three rows. *Where:* `.dd-rb-display` in `draft-desk.css`; the File ribbon groups in `app.html`. *Change:* let "Use for all new drafts" sit at the end of the row and shorten it ("For new drafts"), or move it to Options only; give the File ribbon's Record group's Delete button its own group. *Done when:* the Steadiness view is green at iPad size.

**R2. Step 1 of Ask hides the chosen tool.** *laptop T1*: the row at the bottom says "ST2 Whole-Work Structure Review" but no tool in view is selected, because ST2 is further down the list. *Where:* `renderTools()` and `setAskStep()` in `app.js`. *Change:* scroll the chosen tool into view on step 1, or show "Chosen: ST2 …" above the list with a link to it. *Done when:* T1 shows the selected tool without scrolling.

**R3. Tool descriptions start with a small letter.** *laptop T1*: "check whether one paragraph gets its idea across". *Where:* the descriptions come from the app manifest (`docs/prompt-libraries/app/app_manifest.json`, generated from `tool-metadata.json`), so capitalise in `renderTools()` rather than in the metadata, which the libraries share. *Done when:* every description in T1 and T2 starts with a capital.

**R4. Drafts tiles say "reply", the tab says "Feedback".** *laptop D4*: "67 words · v1 · 1 reply". The names table calls saved replies feedback. *Where:* `renderPieceGrid()` in `app.js`. *Change:* "1 feedback" reads badly; use "feedback: 1" or "1 tutor reply" and add the choice to the names table. *Done when:* the tile and the Feedback tab use the same word.

**R5. History lines read oddly.** *laptop V1*: "v1 saved Clarified the link". *Where:* `renderHistory()` in `app.js`. *Change:* "v1 saved: Clarified the link" (or "v1, Clarified the link"). *Done when:* V2's lines read as sentences.

**R6. Capital-letter labels.** The pilot badge (PILOT V0.8.0), the ribbon captions (FORMAT, REDRAFT, SCREEN ONLY) and the feedback card label (AI TUTOR FEEDBACK) are small capitals. ChordMusic dropped small capital labels on its website as decoration. *Change:* consider sentence case for the captions and the badge ("Pilot 0.8.0"). A matter of taste: decide before changing. *Done when:* decided, and the names table or ribbon rules say which.

**R7. Many drafts.** *laptop D4* has one draft; with twenty, the page has no search or sort. *Change:* a search box and Sort (last changed, title) above the tiles once a student has more than about eight drafts. *Done when:* a scene with twelve drafts (new catalog entry) finds one by typing.

**R8. Dark theme: disabled primary buttons are faint.** *dark D5*: "Update your draft with changes" when nothing is waiting. It is disabled, but its text is hard to read. *Where:* `.dd-btn:disabled` (opacity 0.5). *Change:* in dark, use a muted background with full-contrast text for disabled primary buttons. *Done when:* the label reads clearly in *dark D5*.

## Review 2: Draft Desk 0.9.0, the ChordMusic look (14 December 2026)

Mark asked for ChordMusic's ribbon, buttons, shorter words and headers like ChordMusic's Song screen, because the screens "all blend into one" and the buttons were random sizes and styles. Gallery: every screen at desktop, laptop, iPad and dark (`node tools/ui-review/run.mjs`), 21 screens each, no failures.

**Done in 0.9.0:**

- **R1 fixed.** The Steadiness view is green at every size: each ribbon is one row at 1280 wide, and at iPad size the large buttons become two rows of small ones, so the draft starts at the same place on File, Draft and Versions.
- **H7. One button set.** White buttons with a grey edge, one filled button per screen, small buttons only in cards, joined choices as `dd-seg` groups (Tiles | List, text style, review modes). The blue-outlined and quiet variants are one style now.
- **H8. ChordMusic ribbon.** Large buttons with a line drawing over one or two words, the group's name underneath, a line between groups (`js/icons.js`).
- **H9. Headers that separate the screen.** A blue tab band joined to its ribbon; coloured pane headers: green Your draft, blue Ask the tutor, purple Feedback. Page headings have a firm line under them.
- **H10. Shorter words.** Tabs Ask tutor and Versions; ribbon words of 16 characters or fewer, with the full description in each button's tooltip.
- **H11. About and new versions.** Help ▾ menu (guide, Check for new versions, About), the About box (S5), and the Pilot badge removed from the top bar.

**Still open from Review 1:** R2 to R8. R6 (small capital labels) is partly done: ribbon captions are no longer capitals; the feedback card's "AI TUTOR FEEDBACK" label still is.

## Review 2. Write, Feedback and Revise (0.19.0, 18 December 2026)

The review used the previous laptop gallery and traced the application code. The workflow tests cover the new behaviour. Fresh browser screenshots and a visual pass over the new build remain outstanding.

- **W1 (D1, D5).** All drafts opens the document list. Write edits the current draft. Display groups screen choices and Focus hides the controls. Check that the ribbon fits and both editors open the paragraph at the cursor.
- **W2 (T7).** Every reply arrives in Feedback. The selector and Show all replace the stack of open and closed replies. Check a selection that still matches, a changed passage and a direct follow-up.
- **W3 (R1, R2).** Revise is permanent, with a collapsible sentence summary. A skipped edit must remain unticked. Check that Apply and next updates only the chosen sentence and that Undo last change restores the box.
- **W4 (R3).** Paragraphs offers Side by side, With feedback when available and Compare. Verify stacking at narrow widths and check duplicate paragraphs, unmatched copies and intersecting edits.
