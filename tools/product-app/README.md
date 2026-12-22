# Another product's app from Draft Desk

Draft Desk is the only copy of the editor code. Other products in the family keep their own prompts, labels, words and settings in their own repository, and this builder turns Draft Desk into their app. Sports Reporter and Writing Doctor use it.

```bash
cd tools/product-app && npm ci && cd ../..
node tools/product-app/build.mjs <the product's config.mjs>
node tools/product-app/test.mjs
```

A product checks out a fixed commit of this repository and runs the builder from there, so a change to Draft Desk reaches it only when it moves to a newer commit.

## The config

The config is a small JavaScript module with a default export. Paths are absolute.

| Setting | What it does |
|---|---|
| `web` | The product's web folder. The app is written to `<web>/draft-desk`. Its prompts must already be in `<web>/prompt-libraries/app/app_prompts.js`. |
| `name` | `[["Draft Desk", "Product"]]`. Also applied to the patterns Draft Desk uses to read its own text. |
| `words` | Pairs of words, applied in order to everything a person can read. |
| `links` | Pairs of web addresses, applied to links and to addresses in the code. |
| `replace` | Files that take the place of Draft Desk's (the compiled labels, `identity.js`, `releases.js`). |
| `add` | Extra files, such as an icon, a stylesheet or a guide page. |
| `pages` | Pages shared with Draft Desk, such as `how-to-use-ai.html`: the page name and the product's own template. The part of Draft Desk's page marked `SHARED` is reworded and takes the place of `{{shared}}` in the template. |
| `files` | Settings for one file: more `words`, whole `strings` (storage names, web addresses), `constants` (levels, practice drafts, paste-box choices) and `patches`. |
| `desktop` | `out`, `name`, `icon`, `package` (merged into `package.json`) and `files`. Leaves a folder ready for `npm ci` and `electron-builder`. |

## How it stays safe

- Scripts are changed through their syntax tree. Only text in quotes is reworded, never code, and single words without a space are left alone because they are usually identifiers. Use `strings` for those.
- Prompts are never touched. Neither are the markers and record headings that Draft Desk reads back.
- Every string, constant and patch must match. If Draft Desk has changed, the build stops and names the file.
- `leftovers(web, ["student"])` lists any text that still shows a word the product does not use.

## Settings every product needs

All the family's websites share one web address, so their apps share one browser storage area. A new product must give its own names in `js/store.js`, `js/theme.js`, `js/connect.js`, `js/handoff.js`, `js/archive.js` and `js/app.js`, or its drafts mix with Draft Desk's. Writing Doctor's website gets its names when it is published (its `scripts/website.py`), because its desktop app keeps Draft Desk's. Never change a name after launch: it hides the drafts people already have.
