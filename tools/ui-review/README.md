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
```

You can also use `npm --prefix desktop run ui-review`. Try **desktop D1** for a single picture first. A partial run replaces only the selected images. Use **--page** to regenerate the viewer without taking new pictures. Use **--check** to verify the server, scene templates, assets and viewer syntax without launching a browser. Use a fresh output folder for each release to avoid mixing old and new images.

The default run takes 16 pictures at each of three browser sizes. Desktop is 1440 × 900, laptop is 1280 × 720 and iPad landscape is 1024 × 768. These are viewport comparisons of the shared web interface. They do not emulate Safari, touch input or the native Electron menus.

| Group | Screens |
| --- | --- |
| D | Writing, File, focus mode, all drafts and redrafting |
| T | Tool picker, later tools, scope, options, send, paste and feedback |
| V | Word comparison and history |
| S | Draft options and global Settings |

Choose a size or **Compare**. The navigation counts show which pictures are available. Click a picture to enlarge it. Use the arrow keys to move, **Z** to switch between fit and actual size, and **Esc** to close. Refer to a screen by size and ID, for example *laptop V1*.

To add a screen, edit catalog.json. Each entry gives the group, label, starting tab and optional button ID or wizard step. Add special setup to scene.js only. The script checks for the styled editor, tutor tools, tab overflow and a full-page diff before accepting the relevant captures.
