# Draft Desk app prompts, one folder per Draft Desk release

Each `v<version>/` folder holds the app prompts a Draft Desk release shipped, copied
exactly from the git tag of that release: the chat prompts (`<tool>_app.md`), the direct
prompts (`<tool>_app_direct.md`, from 0.8.0) and `app_manifest.json`. They are never edited.

Not kept here: `app_prompts.js` (the same prompts wrapped for the app; its SHA-256 is in
`archive_index.json`) and `all-tools/` (prompts the app does not load). The current prompts
are in the folder above. Written by `scripts/archive_draft_desk_prompts.py`; do not edit.

| Draft Desk | Tag | Date | Library rules | Prompts | Changed since the release before? |
|---|---|---|---|---|---|
| [0.1.0](v0.1.0/) | `v0.1.0` | 2026-12-12 | 4.4.1 | 4 | First release |
| [0.2.0](v0.2.0/) | `v0.2.0` | 2026-12-12 | 4.4.1 | 4 | Yes: 4 changed |
| [0.3.0](v0.3.0/) | `v0.3.0` | 2026-12-13 | 4.4.1 | 6 | Yes: 2 new |
| [0.4.0](v0.4.0/) | `v0.4.0` | 2026-12-13 | 4.4.1 | 6 | No |
| [0.5.0](v0.5.0/) | `v0.5.0` | 2026-12-13 | 4.4.1 | 6 | No |
| [0.6.0](v0.6.0/) | `v0.6.0` | 2026-12-13 | 4.4.1 | 9 | Yes: 3 new |
| [0.7.0](v0.7.0/) | `desktop-v0.7.0` | 2026-12-14 | 4.4.1 | 9 | No |
| [0.8.0](v0.8.0/) | `v0.8.0` | 2026-12-14 | 4.4.1 | 18 | Yes: 9 new |
| [0.9.0](v0.9.0/) | `v0.9.0` | 2026-12-14 | 4.4.1 | 18 | No |
| [0.10.0](v0.10.0/) | `v0.10.0` | 2026-12-14 | 4.4.1 | 18 | No |
| [0.11.0](v0.11.0/) | `v0.11.0` | 2026-12-14 | 4.4.1 | 18 | No |
| [0.12.0](v0.12.0/) | `v0.12.0` | 2026-12-14 | 4.4.1 | 18 | No |
| [0.13.0](v0.13.0/) | `v0.13.0` | 2026-12-15 | 4.4.1 | 44 | Yes: 18 changed, 26 new |
| [0.14.0](v0.14.0/) | `v0.14.0` | 2026-12-15 | 4.4.1 | 44 | Yes: 44 changed |
| [0.15.0](v0.15.0/) | `v0.15.0` | 2026-12-16 | 4.5.0 | 44 | Yes: 44 changed |
| [0.16.0](v0.16.0/) | `v0.16.0` | 2026-12-16 | 4.5.0 | 44 | Yes: 44 changed |
| [0.18.0](v0.18.0/) | `v0.18.0` | 2026-12-17 | 4.5.0 | 44 | No |
| [0.20.0](v0.20.0/) | `v0.20.0` | 2026-12-17 | 4.5.0 | 44 | No |
| [0.21.0](v0.21.0/) | `desktop-v0.21.0` | 2026-12-18 | 4.5.0 | 44 | No |
| [0.22.0](v0.22.0/) | `desktop-v0.22.0` | 2026-12-18 | 4.5.0 | 44 | No |
| [0.23.0](v0.23.0/) | `desktop-v0.23.0` | 2026-12-18 | 4.5.0 | 44 | No |
| [0.24.0](v0.24.0/) | `desktop-v0.24.0` | 2026-12-19 | 4.5.0 | 46 | Yes: 2 new |

"Library rules" is the prompt-library version the app prompts were built from
(`release_version` in that release's `app_manifest.json`).
