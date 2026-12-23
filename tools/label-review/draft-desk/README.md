# Draft Desk's detailed screens

These 53 screens are part of the [screen review](../README.md). `.\Review-UI.cmd` takes them with the rest. `tools/family-check` also uses them to compare a change in all three apps made from Draft Desk.

| Group | Screens |
| --- | --- |
| D | Writing, File, focus mode, all drafts, Recently deleted, Read aloud (also while a voice starts, and choosing a voice), practice drafts |
| T | Choosing a tool, what to send, options, send, paste and feedback |
| C | The Socratic conversation and bringing in an outside chat |
| R | Feedback with corrections, editing a sentence and reading it in context |
| V | Comparing versions, history, the AI-use record and the analysis report |
| S | Draft options, Settings, Read aloud settings, simple view, backup, About |
| W | Working review: follows six made-up assignments step by step |

```sh
node tools/label-review/run.mjs laptop D1
node tools/label-review/run.mjs laptop dark T V
node tools/label-review/run.mjs W6 W7 W8 W9 W10
node tools/label-review/run.mjs --steady
node tools/label-review/run.mjs --guide
```

## The working review

Each checkpoint restores the same made-up student's drafts in a fresh browser and works through the app's own buttons up to that point. A lost edit, a wrong selection or a wrong return position fails the screen. For a change to the correction flow, start with W6 to W10.

| Checkpoints | What to check |
| --- | --- |
| W1–W3 | Restore all six assignments, open an empty interview plan and read the first reply on the railways essay. A clean profile also has the app's own blank first draft. |
| W4–W5 | Scan eight feedback headings on a 2,000-word report, then read the expanded replies in larger text with the draft hidden. |
| W6–W10 | Find a passage halfway through the report. Edit one sentence, update the draft, advance to the next sentence, go back to the same reply and read the change in Write. |
| W11–W12 | Resume an unfinished edit in the school uniform essay and complete the last correction. |
| W13 | Check the explanation and original text when a recommendation has changed since the tutor saw it. |
| W14 | Compare an 80-word paragraph with a 33-word edit in the lower copy. |
| W15 | Inspect the AI-use record for the completed reading room proposal. |

The review page links to `fictional-student.zip`, so you can try the same drafts yourself with Restore on the Drafts page. Never replace it with a real student's backup.

## Steadiness

A whole run, or `--steady`, goes through every tab, the four Ask steps, the Drafts page and Settings at desktop, laptop and iPad size. It lists tabs that move or wrap, a ribbon that takes too many rows, a draft that starts lower on one tab than another, Back and Next moving between steps, and pages wider than the window. Don't add to it.

## The guide's pictures

`--guide` takes the eleven pictures in `docs/draft-desk/guide.html` and copies them to `docs/draft-desk/img/`. The list is `pictures` in `../product.json`. The Draft Desk page shows three of the same pictures. Do this when a screen the guide shows changes, then read the guide again.

## Files

| File | What it holds |
| --- | --- |
| `catalog.json` | Every screen: group, name, starting tab, action, and a question for the working review |
| `scene.js` | Sets up each screen inside the app, checks it, and measures Steadiness |
| `working.js` | The working review's steps |
| `student.mjs`, `canteen.md` | The made-up student's drafts and scripted replies |
| `detail.mjs` | Connects these to the review |

To add a screen, give it the next free ID in its group in `catalog.json`. Keep IDs the same when a screen changes, so that reviews can be compared. The action is a button's ID or an Ask step. `"button#part"` presses the button, then scrolls to that part. Anything else is handled in `scene.js`.

Read [Draft Desk UI decisions](../../../project-docs/draft-desk-ui-decisions.md) before proposing changes. It says what each working example is meant to test. Refer to a screen by size and ID, such as *laptop V1*.
