# Product terminology

Edit src/product.labels.json. Choose the app by its permanent ID and select an approved library. For another language add a locale beside en-GB. Resolution uses app, product, library and common defaults, in that order. References such as `$app-name` and `$library-name` apply only to labels. Keep identifiers and saved data paths stable. Never translate or substitute through the tutor instructions, feedback or a writer’s draft.

The optional compiler and renderer are pinned separately in labels.lock.json. Run python scripts/check_labels.py to verify them. Refresh only from reviewed prompt-platform/product_labels.py and desktop-platform/product-labels.js revisions. Confirm inheritance and rerun the product build and tests after changes.

## Trace wording across screens

See [the review guide](tools/label-review/README.md) for the searchable label map, comparison commands and limitations. Run the commands at the repository root. Rebuild this product with `python scripts/build_site_pages.py`. Use the pinned checkout specified in the product instructions when applicable.

Windows users can run `.\Review-UI.cmd` and then `.\Copy-to-Website.cmd` at the repository root. The second makes a website copy, opens it, and asks before publishing it to [UI Review](https://markbeachill.github.io/ui-review/). To see the published screens without running anything, read [screens.txt](https://markbeachill.github.io/ui-review/ui-review/tutor/screens.txt).
