# Draft Desk UI review

Double-click **Review Draft Desk.cmd** on Windows. It builds the gallery and opens **UI review/index.html** in your browser. You need Node 22 or later and an installed copy of Chrome, Edge or Firefox. There are no npm dependencies. Set `DD_BROWSER` to the full executable path to choose a browser.

The capture script serves just the local app files on a temporary loopback port. Each picture uses a separate temporary profile with a sample draft, feedback and versions. It does not open your own drafts, use your saved settings or call an AI. The gallery stays on your computer and works offline. To share a review, keep the PNG files and index.html together.

## If a capture fails

Each capture run writes `UI review/run-log.txt` (or the chosen output folder). Save it before the next run. It records the browser, requests, progress, JavaScript errors, process output and exit status. Search for `!!` to find screens that failed twice. The browser gets a fresh profile for each attempt. The editor gets 14 seconds on the first attempt and 35 seconds on retry. A failed screen does not stop the rest of the run.

The gallery marks failures in orange and gives a command to retake each screen. It labels any retained picture as a previous capture. The failure list persists across partial runs until the screen succeeds. A failed run returns a nonzero exit code. The **--page** and **--check** commands leave the capture log intact.

## Commands from the repository root

```sh
node tools/ui-review/run.mjs
node tools/ui-review/run.mjs desktop D1
node tools/ui-review/run.mjs laptop ipad T V
node tools/ui-review/run.mjs --page
node tools/ui-review/run.mjs --check
node tools/ui-review/run.mjs --out "UI review 0.6.0"
node tools/ui-review/run.mjs dark D
node tools/ui-review/run.mjs steady
node tools/ui-review/run.mjs --guide
```

You can also use `npm --prefix desktop run ui-review`. Try **desktop D1** for a single picture first. A partial run replaces only the selected images. Use **--page** to regenerate the viewer without taking new pictures. Use **--check** to verify the server, scene templates, assets and viewer syntax without launching a browser. Use a fresh output folder for each release to avoid mixing old and new images.

The default run takes a picture of every screen in `catalog.json` at four sizes. Desktop is 1440 × 900, laptop is 1280 × 720, iPad landscape is 1024 × 768, and **dark** is the desktop size with Settings, Screen set to Dark. On Linux as root, set `DD_BROWSER_ARGS=--no-sandbox`. These are viewport comparisons of the shared web interface. They do not emulate Safari, touch input or the native Electron menus.

| Group | Screens |
| --- | --- |
| D | Writing, File, focus mode, all drafts and redrafting |
| T | Tool picker, later tools, scope, options, send, paste and feedback |
| V | Word comparison, history and the analysis report |
| D | Also Recently deleted (D6), Read aloud (D7) and the practice drafts in New draft (D8) |
| R | The Review tab: overview, one sentence, one paragraph (a sample sentence review) |
| S | Draft options, global Settings, Screen and simple view, automatic backup |

Choose a size or **Compare**. Under every screen is a **Review notes** box: notes are kept in this browser only, and the **Review notes** button lists them all in screen order with **Copy all notes**, ready to paste into a written review (`project-docs/draft-desk-ui-review.md`) or to an AI assistant.

**Steadiness** (after ChordMusic's practice-steady): a whole run, or `run.mjs steady`, goes through every tab, the four Ask steps, the Drafts page and Settings at the desktop, laptop and iPad sizes, and lists anything that moves or spills over: tabs that move or wrap, a ribbon of more than two rows or a group that wraps inside itself, the draft starting lower on one tab than another, Back and Next moving between Ask steps, and pages wider than the window. The **Steadiness** button shows the table. Don't add to it.

**The guide's pictures.** `run.mjs --guide` copies eleven of the laptop and dark pictures into `docs/draft-desk/img/` for the student guide (`guide.html`); the list is `GUIDE` in `run.mjs`. The navigation counts show which pictures are available. Click a picture to enlarge it. Use the arrow keys to move, **Z** to switch between fit and actual size, and **Esc** to close. Refer to a screen by size and ID, for example *laptop V1*.

To add a screen, edit catalog.json: the next free id in its group, and keep ids stable when a screen changes, so reviews from different versions can be compared. Each entry gives the group, label, starting tab and optional button ID or wizard step; `"button#part"` presses the button, then scrolls to that part (for example a Settings section), and `"trash"` starts with a draft in Recently deleted. Add special setup to scene.js only. The script checks for the styled editor, tutor tools, tab overflow and a full-page diff before accepting the relevant captures.

## For AI assistants

When you change a screen, run the review for it, add new screens as above and look at the pictures before you finish (see `CLAUDE.md` 3.10 and `project-docs/draft-desk-tasks.md`). Retake the guide's pictures when a screen it shows changes.
