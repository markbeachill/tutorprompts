# Site pages

The public site is served from `docs/`.

Generated/normalised site pages are maintained by:

```bash
python scripts/build_site_pages.py
python scripts/build_site_pages.py --check
```

This script builds or normalises pages such as:

```text
docs/tools/index.html
docs/where-to-start/index.html
docs/download/index.html
docs/examples/index.html
docs/try-it/index.html
```

It also normalises site navigation/footer links where required. The nav items are defined in `header_html()`; `build_source_material_library.py` and `build_create_examples_page.py` carry their own copy of the nav and must be updated with it.

`docs/draft-desk/index.html` (Draft Desk intro) is hand-written and gets the shared nav. `docs/draft-desk/app.html` has its own full-screen layout without the shared header, so the normaliser leaves it alone. See `draft-desk.md`.

## Layout notes

Tools and Where to Start use accordion sections with table-based content. Mobile layouts should avoid internal accordion scrollbars; the page should scroll naturally and tables should degrade into readable stacked rows where needed.

## Public website rule

Do not put maintainer-only notes inside `docs/` unless they are intended to be published.
