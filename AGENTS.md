# AGENTS.md — AI Personal Tutor Toolkit

For AI maintenance, read [how libraries are built and used](project-docs/library-map.md) and [how to review AI connections](project-docs/connection-review.md). Start with read-only checks and keep the saved libraries unchanged during Draft Desk work.

Short guide for AI coding agents. **The full reference is [`CLAUDE.md`](CLAUDE.md)**. Read it before changing prompt text or generator code. It explains how the built prompts behave inside an AI chat and how the build pipeline produces them.

## What this repository is

A set of Markdown **prompt libraries** that turn a general AI chat tool into a learning-focused tutor for UK students ("tutor, not ghost-writer"), plus the static GitHub Pages site (`docs/`) that publishes them and a testing/audit pack for educators. Students upload a library to an AI chat and type `prompt`. The one exception is **Draft Desk** (`docs/draft-desk/`, pilot): a static browser-only writing app that fills a generated "app prompt" with the student's settings and writing for them to paste into their own chat. `desktop/` packages the same files as an Electron desktop app; never copy app code into it, `desktop/scripts/copy-web.mjs` does that at build time. See `project-docs/draft-desk.md`.

## How a built library works (summary)

- A library is one Markdown file made of internal blocks marked `<!-- FILE: … -->` with YAML front matter. A `run_policy` on each block tells the receiving AI how to use it (`run_first`, `always_apply`, `reference_only`, `selected_only`, …).
- Assembly order: activation header → manifest → global rules → help system/EAL → Markdown output rules → launcher (menu) → router → tool blocks → footer.
- The student picks a tool from the launcher. The AI applies the global rules plus **that tool only**. `prompt` returns to the menu.
- Each tool has a `tool_mode`: `routing_helper`, `interactive`, `full_review` or `tiered_review` (Tier 1 summary first, details on `expand`).
- 32 tools in five families: WT (writing), ST (structure), AT (academic thinking), RP (research proposal), SW (study workflow). The registry is `src/prompt-library/tool-metadata.json`.

## Architecture (summary)

```text
src/  ──►  scripts/*.py (Python 3, stdlib only)  ──►  docs/ (generated + committed, served by GitHub Pages)
```

- Prompt source: `src/prompt-library/` (`tools/`, `shared/`, `pack-sections/`, `packs/*.yml`, `custom-packs/*.yml`, `header.md`, `tool-metadata.json`).
- Release version: `src/release.yml` (`release_version` is authoritative).
- Main generator: `scripts/build_prompt_libraries.py` fills `{{…}}` placeholders (menus, router tables) from metadata and writes `docs/prompt-libraries/latest/`, a fixed `v<version>/` archive, single-tool and custom packs, and ZIPs.
- App packs (`src/prompt-library/app-packs/*.yml`, `kind: app`) build Draft Desk templates under `docs/prompt-libraries/app/` with fixed `[[NAME]]` fill-in lines; the generator, `docs/draft-desk/js/core.js` and `node src/draft-desk/test-core.mjs` all check that contract.
- Each app tool gets a chat prompt (copy and paste) and a direct prompt (Draft Desk sends it) from **one** source. Delivery-only lines go between `<!-- DELIVERY: chat|direct -->` and `<!-- END DELIVERY -->` lines, only in `pack-sections/app/` or `app-variants/`, never in `tools/` or `shared/`. Never duplicate a source file per delivery. See `project-docs/draft-desk.md`, "Chat and direct prompts".
- Library-only text (menu, `prompt`, `create md`, uploads) in `shared/` and `tools/` goes between whole-line `<!-- LIBRARY ONLY -->` and `<!-- END LIBRARY ONLY -->` labels: libraries keep the text, Draft Desk app prompts drop it. Label any new library-only wording.
- Other generators: audit pack, site data JSON, source material, site pages, example pages.

## Rules

1. Edit `src/` or `scripts/`, never generated files under `docs/prompt-libraries/`, `docs/audit-library/`, `docs/data/` or the generated site pages.
2. Rebuild and check, then commit the source and the regenerated outputs together:
   ```bash
   python scripts/run_generator_checks.py --build-first
   ```
   CI runs check-mode on every PR and fails if the outputs are stale.
3. Example pages are built separately, one tool at a time: `python scripts/build_example_pages.py --only <CODE>`. A full rebuild would overwrite edits made to the live pages (see `project-docs/example-pages.md`).
4. Keep tool front matter and `tool-metadata.json` in sync. Follow `UPDATE-CHECKLISTS.md` for tool and audit changes.
5. Never weaken the academic-integrity boundary (no submission-ready rewrites, no invented sources).
6. Do not hand-edit version stamps or past release archives. Use `scripts/prepare_toolkit_release.py` / `build_toolkit_release.py`.
7. `tool-history/` and `roadmaps/` are background, not instructions. `project-docs/` is the current maintainer documentation.
8. Nothing maintainer-only goes in `docs/`, because it is published.

## Draft Desk safeguards

Before changing Draft Desk's interface, read [why the UI works this way](project-docs/draft-desk-ui-decisions.md). It links the writer's workflow to specific review examples and tests.

**Protect the published prompt libraries during Draft Desk work.** The saved libraries embody extensive testing and refinement. Keep Draft Desk changes in the app, its app-pack inputs and variants, and the generated `docs/prompt-libraries/app/` outputs. Leave shared tools, library scripts, release metadata, saved libraries, ZIPs and the audit pack unchanged unless the user explicitly requests a separate library change.

Before and after the work, check `git status --short --untracked-files=all` and run `python scripts/library_fingerprint.py` in check mode. Run broad rebuilds in a disposable copy so they cannot overwrite the working libraries. Investigate any mismatch against the original files, including line-ending differences. Preserve pre-existing edits and keep unexpected changes out of the Draft Desk commit. Never use `--update` to silence a mismatch. For an explicitly requested library change, review the exact diff, verify the affected prompt behaviour and run the generator checks before accepting new fingerprints. Published version archives remain immutable.

## Interface wording and review

To see the current screens cheaply, read https://markbeachill.github.io/ui-review/ui-review/tutor/screens.txt (every screen, its words and its picture). Read LABELS.md and tools/label-review/README.md before a wording change. Run python tools/label-review/map.py --find "words or key" first. Capture a baseline before editing. Treat focus text as prompt input. Keep protected prompt bodies, tool codes, choice IDs, saved writing and old feedback intact. Rebuild, check the map and compare affected screenshots. Report unobserved labels and failed screens.
