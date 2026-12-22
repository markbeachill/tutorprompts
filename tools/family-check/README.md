# One check for all three apps

Writing Doctor and Sports Reporter are built from Draft Desk (`tools/product-app`). This check builds a Draft Desk change into all three apps before it is merged, runs the other two products' own tests, and makes one page showing every screen that changes, side by side, before and after. Mark looks once, instead of trying each app after its release.

It runs by itself on pull requests that touch Draft Desk (`.github/workflows/check-family.yml`). The run's summary has a link to the page, which opens in the browser.

## Reading the page

- **Problems** come first: an app that no longer builds, a failed test, or a screen that did not open. The check fails until they are fixed.
- Each changed screen shows the three apps in a row, with an orange box around the area that changes. **Before** and **After** switch every picture. Select one to enlarge it.
- Screens that look the same are only listed by name.

The writing is made up and nothing is sent to an AI. The pictures cannot show whether saving, backups or signing in to an AI service work: try those in one installed app. Reflective Writer has its own screens and is not included.

## Running it yourself

Commit first: it checks commits, in temporary copies, and never changes your folders. It needs Node 22, Python, git, and Playwright with Chromium (`npm install --no-save --no-package-lock playwright@1.56.1`, then `npx playwright install chromium`).

```bash
node tools/family-check/run.mjs                        # this commit against main
node tools/family-check/run.mjs --only S,T1            # only some screens (tools/label-review/draft-desk/catalog.json)
node tools/family-check/run.mjs --base v0.25.0         # against another commit
node tools/family-check/run.mjs --products ..          # use the product repositories in this folder, at their current commit
```

The page is `Family check/index.html`.

## When a product needs a change too

The product builder stops if Draft Desk no longer has something a product's settings name. Make the product's change on a branch **with the same name** as the Draft Desk branch and open its pull request: the check then uses that branch instead of the product's `main`. The product's own checks still use the Draft Desk commit it is pinned to, so move that pin after Draft Desk is merged.

## Adding screens or products

Screens come from the UI review (`catalog.json` and `scene.js` in `tools/label-review/draft-desk/`), so a screen added there is checked here. Whole pages, products, their tests and the scenes they leave out are in `products.mjs`.
