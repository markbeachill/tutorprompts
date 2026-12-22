# CLAUDE.md — AI Personal Tutor Toolkit

For AI maintenance, read [how libraries are built and used](project-docs/library-map.md) and [how to review AI connections](project-docs/connection-review.md). Start with read-only checks and keep the saved libraries unchanged during Draft Desk work.

This file is the orientation guide for AI coding assistants (Claude Code and similar) working in this repository. It explains **what the project is**, **how the built prompt libraries behave when a student uses them**, and **how the source → generator → public-site architecture produces them**. `AGENTS.md` is a shorter companion for other agents and points back here.

It is a map, not a replacement for the detailed docs. When this file and the detailed docs disagree, trust the code and `src/` first, then `BUILD_AND_GENERATOR_GUIDE.md` and `project-docs/`, and flag the mismatch to the user.

---

## 1. What this project is

The **AI Personal Tutor Toolkit** is a set of Markdown *prompt libraries* that turn a general-purpose AI chat tool (ChatGPT, Claude, Gemini, Copilot, etc.) into a learning-focused writing and study tutor for UK students. The core design principle is **"tutor, not ghost-writer"**: the AI diagnoses, explains, gives made-up examples and practice, and reviews the student's own revisions, but never writes assessed work for them.

There is no application server. The "product" is:

1. **Prompt-library Markdown files** that a student uploads or pastes into an AI chat, then types `prompt`.
2. **A static GitHub Pages website** (`docs/`) that explains the toolkit and links to those files.
3. **A testing/audit pack** that educators use to check how a given AI tool behaves with the libraries.
4. **Draft Desk (pilot)**: a static, browser-only writing app on the site (`docs/draft-desk/`). It builds one prompt from a chosen tool, the student's settings and their writing, which the student pastes into their own AI chat (the default), or which Draft Desk sends for them if they sign in to an AI service or add their own API key in Settings; the feedback is kept beside the draft. It never writes AI text into the draft. Its prompts are generated "app packs" (see 3.10). The same files are also packaged as an Electron desktop app (`desktop/`).

Everything in the repository exists to author, assemble, check, version and publish those three things.

- Live site: https://markbeachill.github.io/tutorprompts/
- Current release version: see `src/release.yml` (`release_version`). Do not hard-code a version from this file; it will go stale.

---

## 2. How the built prompts work at runtime

This section describes what happens *inside the AI chat* when a student uses a generated library such as `docs/prompt-libraries/latest/01_writing_tutor_library.md`. Understanding this is essential before editing any prompt source, because the files are written as instructions to another AI, not as documentation.

### 2.1 The library is one Markdown file made of marked internal "files"

A built library is a single concatenated Markdown document. Each component starts with an HTML comment marker and a YAML front-matter block:

```text
<!-- FILE: clarity-clinic.md -->
---
id: clarity-clinic
tool_code: WT2
title: Clarity Clinic
type: tool
tool_mode: interactive
menu_number: 2
run_policy: selected_only
...
---
# WT2 — Clarity Clinic v4.4.1
...
<!-- END FILE -->
```

The receiving AI is told (by the header and manifest) **not** to treat the document as one prompt, not to run every section, and not to show the library to the student. The `run_policy` field tells it how to treat each block:

| `run_policy`                     | Meaning for the AI                                             | Used by                     |
|----------------------------------|----------------------------------------------------------------|-----------------------------|
| `run_first`                      | Show/run this at activation                                    | `03-launcher`               |
| `always_apply`                   | Apply to every turn and every tool                             | global rules, help system, router |
| `reference_only`                 | Internal lookup only; never output it                          | `00-manifest`               |
| `apply_when_markdown_requested`  | Use only when the student asks for a Markdown version          | `02-markdown-output-rules`  |
| `selected_only`                  | Run only when the student has chosen this tool                 | every tool block            |

### 2.2 Order of components in a built library

`scripts/build_prompt_libraries.py` assembles each library in this fixed order:

1. **Activation header** — `src/prompt-library/header.md`. "READ THIS FIRST": tells the AI the file is operating instructions, that it must *activate* (show the menu) rather than summarise the upload, and that the launcher is the only allowed source of menu text. It also allows the AI to discuss the file itself only if the user explicitly asks to inspect, audit, debug or edit it.
2. **Manifest** (`00-manifest`) — library name, release stamp, operating instruction, and a generated table of available tools. Reference only.
3. **Global rules** (`01-global-rules`) — the behavioural core shared by every tool (see 2.4).
4. **Help system and EAL mode** (`05-help-system`) — `help`, `I'm stuck`, post-output footers, and the `EAL on` / `EAL off` flag.
5. **Markdown output rules** (`02-markdown-output-rules`) — how to produce a clean Markdown copy when the student types `create md`.
6. **Launcher** (`03-launcher`) — the exact menu text the student sees.
7. **Router** (`04-router`) — how to map the student's reply (number, code, title, id or natural-language intent) to exactly one tool.
8. **Tool blocks** — one per tool, in menu order. The master library inserts **section markers** (`<!-- SECTION: Writing Tutor tools -->`) between families.
9. **Footer** — optional per-pack closing text.

The numeric prefixes (`00`, `01`, `05`, `02`, `03`, `04`) are stable section ids used for cross-referencing inside the prompts (for example, "apply `02-markdown-output-rules`"). They are not the assembly order.

### 2.3 The student flow

1. **Upload or paste** a library into an AI chat. With no other request, the AI activates.
2. **Menu.**
   - *Master library*: shows a family menu, `A`–`E` (Writing, Structure, Academic Thinking, Research Proposal, Study Workflow). Choosing a letter shows that family's mini-library menu; choosing from that menu starts a tool. Tool codes (e.g. `WT2`) work directly. `list tools` shows the full numbered list; `not sure` routes via a helper.
   - *Mini-library / custom pack*: shows a numbered list of tools with codes.
   - *Single-tool pack*: no menu; the tool starts immediately and asks for its minimum input.
3. **Tool runs** under the global rules plus that tool's instructions **only**. The prompts repeatedly forbid blending instructions from tools the student did not choose.
4. **Follow-up** behaviour depends on the tool's mode (2.5) and the help system (2.6).
5. **`prompt`** (also `menu`, `start again`, `back to menu`) at any point stops the current tool and shows the launcher again. In a single-tool pack it restarts the tool.

Other commands the prompts recognise: `help`, `I'm stuck`, `expand` / `expand all` (tiered tools), `create md`, `EAL on` / `EAL off` (also `ESL on/off`), and English-variety changes such as `use US English`.

### 2.4 Global rules (the behavioural contract)

`src/prompt-library/shared/01-global-rules.md` applies to every tool. Key ideas any edit must preserve:

- **Identity**: a personal learning tutor for UK students; plain UK English by default.
- **Writing is thinking**: support the student's struggle rather than removing it.
- **Default teaching loop**: diagnose the most useful issue → explain it plainly → show the move with a short *made-up example on different content* → ask the student to apply it → review their attempt. Requests to "fix/rewrite/polish" return to this loop instead of producing submission-ready text.
- **Academic integrity boundary**: no writing assessed work, no invented arguments, evidence, quotations or references, no disguising AI use.
- **Precision before polish**: do not swap key terms for more "academic" ones without explaining the meaning change and letting the student choose.
- **Grounded encouragement**: no inflated praise; do not call unclear writing clear.
- **Manageable feedback**: most important issue first; long inputs are reviewed in part and summarised as patterns (WT4 Find My Mistakes is the exception).
- **Level/discipline calibration**, **EAL mode**, **pushback handling**, **privacy cautions**, **student distress signposting**, **free-plan advice** (work in small chunks).
- **Output discipline**: one selected tool at a time; end with a next step and the `prompt` return line or a help footer.

### 2.5 Tool modes

Every tool has a `tool_mode`, set both in its source front matter and in `src/prompt-library/tool-metadata.json` (the build checks they match). The global rules define how each mode behaves:

| Mode             | First response                                                                 | Follow-up                                  | Examples                       |
|------------------|--------------------------------------------------------------------------------|--------------------------------------------|--------------------------------|
| `routing_helper` | Light triage only; recommend at most two tools, say what to paste; no review   | Student chooses a tool                     | WT1                            |
| `interactive`    | Starts the teaching loop immediately; student does the work                    | Stuckness handled inline (no help menu)    | WT2, WT5, WT8–WT10, AT10, RP4, RP5 |
| `full_review`    | Full structured review as the tool specifies                                   | Teaching loop; `help` opens the help menu  | WT3, WT4, WT6, WT7, ST4, AT1–AT6, AT8, RP1–RP3, SW1–SW3 |
| `tiered_review`  | Analyses the whole input but shows **Tier 1 summary only**, ending at an expansion line | Tier 2 detail only on `expand`, a named paragraph/section, etc. | ST1, ST2, ST3, AT7, AT9 |

Use `tool-metadata.json` as the source of truth for the current mode of each tool, not this table.

### 2.6 Help system and EAL mode

`src/prompt-library/shared/05-help-system.md`. The core rule is **help = help me use the last feedback**, never "review again", "pick a new tool" or "rewrite".

- After a full review: footer offering `help`; `help` shows a fixed five-option menu (explain differently, one first step, three takeaways, an example, back to menu).
- After a Tier 1 output: footer offering `help` *and* `expand`. They are different: `expand` = more detail, `help` = help using the summary.
- At a menu: `help` explains how to use the menu; it never reviews writing.
- In interactive tools: no help menu; the tutor slows down and steps back inline.
- Ambiguous state: a fixed safe-fallback menu; do not guess or launch a new review.
- `EAL on` makes explanations more concrete and defines terms **without** lowering the academic level of the ideas or turning into proofreading.

### 2.7 Tool families and codes

There are currently 32 tools in five families. Codes are stable identifiers used in menus, routing, examples, tests and site pages:

- **WT** — Writing Tutor (WT1–WT10): routing helper, clarity, paragraph analysis, mistakes, style, referencing, paraphrase/quotation, flow, grammar parsing.
- **ST** — Structure Tutor (ST1–ST4): paragraph structure across a draft, whole-work structure, expert meaning review, reverse outline.
- **AT** — Academic Thinking Tutor (AT1–AT10): brief checker, argument map, descriptive vs analytical, evidence gaps, concepts, literature use, counterarguments, source reliability, critical opponent, Socratic tutor.
- **RP** — Research Proposal Tutor (RP1–RP5): research question, methodology fit, supervisor review, viva practice, topic brainstorming.
- **SW** — Study Workflow Tutor (SW1–SW3): revision plan, feedback to action plan, AI-use record.

For the authoritative list (id, code, title, family, menu descriptions, mode), read `src/prompt-library/tool-metadata.json` or the generated `docs/data/tool_index.json`.

### 2.8 Anatomy of a tool block

Source files live in `src/prompt-library/tools/<tool-id>.md`. A typical tool has:

- front matter: `id`, `tool_code`, `title`, `type: tool`, `tool_mode`, `menu_number`, `master_number`, `run_policy: selected_only`, `input_required`, `output_style`, `interaction_type`;
- a heading with the code, title and version stamp (e.g. `# WT2 — Clarity Clinic v4.4.1`);
- "Apply `global-rules`. Run only this tool.";
- a one-paragraph **tool contract** summarising permitted behaviour and boundaries;
- **Purpose**, **If input is missing** (the minimum-input ask), working rules, the required output structure, and ending instructions.

In mini-libraries, single-tool packs and custom packs the build rewrites `menu_number` to the local position and removes `master_number`.

### 2.9 Launcher and menu rules that are easy to break

- The launcher is the **only** source for menu output. The AI is told not to build menus from the manifest, router or tool headings, and not to reformat the launcher (no tables, emojis or preambles).
- Launchers have a required **minimum content** (title + version, purpose, course-rules reminder, privacy warning, the "I'm stuck" line, the choices, and `prompt`/`list tools`/`not sure` guidance). The full list is in `header.md`. The generator checks some of it: the "I'm stuck" line in every multi-tool launcher, the master's A–E choices and the `list tools` / `not sure` line. Check the rest by eye. Do not trim it.
- Menu lists, the manifest tools table and the router's number mapping are **generated** from `tool-metadata.json` via placeholders (see 3.3). Never hand-edit them in a built file.

---

## 3. Architecture: how the libraries and site are built

### 3.1 The big picture

```text
src/  (human-edited source)  ──►  scripts/ (Python generators + checks)  ──►  docs/ (generated public site, served by GitHub Pages)
```

- **`src/`** holds everything a human edits for content: prompt blocks, pack definitions, tool metadata, release metadata, audit-pack files, source-material items, example chat snippets.
- **`scripts/`** holds the generators, checkers and release/packaging helpers. All scripts are plain Python 3 (standard library only, no `requirements.txt`) and are run from the repository root.
- **`docs/`** is the published website *and* the location of every generated download. GitHub Pages serves from `docs/` (or from the Actions build; see 3.8). Generated files are committed.

The rule: **edit `src/` or `scripts/`, then rebuild. Never treat a generated file under `docs/` as the source of truth.**

### 3.2 Prompt-library source layout (`src/prompt-library/`)

```text
header.md                     Activation header, prepended to every library
tool-metadata.json            Canonical tool registry: id, code, title, family, menu descriptions, tool_mode
tools/<tool-id>.md            One source block per tool (32)
shared/01-global-rules.md     Global rules (all packs)
shared/05-help-system.md      Help system + EAL mode (all packs)
shared/02-markdown-output-rules.md
pack-sections/<pack>/         Per-pack 00-manifest.md, 03-launcher.md, 04-router.md, footer.md
                              (packs: master, writing-tutor, structure-tutor, academic-thinking,
                               research-proposal, study-workflow, custom, single-tool)
section-markers/*.md          Family dividers used only in the master library
packs/*.yml                   Pack definitions for the master + five mini-libraries
custom-packs/*.yml            Custom pack definitions (select tools by code)
app-packs/*.yml               App pack definitions (kind: app) for Draft Desk
app-variants/*.md             App-only variants of a tool (e.g. WT4-S), added after the base tool block
pack-sections/app/            App header, paste-back rules and app-session block (replace header, manifest,
                              Markdown output rules, launcher and router in app prompts)
```

A **pack YAML** (`packs/writing-tutor.yml`) lists `id`, `title`, `latest_output`, `archive_output`, `tool_metadata_mode` (`master` or `mini`), the ordered `sections`, the ordered `tools`, and an optional `footer`. A **custom pack YAML** is shorter: `id`, `title`, `kind: custom`, `latest_output`, and `include_tools` by code; the generator fills in the sections from `pack-sections/custom/`. **Single-tool packs** have no YAML: they are generated in memory, one per tool in `tool-metadata.json`, using `pack-sections/single-tool/`.

### 3.3 The prompt-library generator (`scripts/build_prompt_libraries.py`)

For each pack it:

1. Loads `tool-metadata.json` and `src/release.yml`.
2. Reads `header.md`, then each listed section, replacing placeholders with generated content:
   - `{{AVAILABLE_TOOLS_TABLE}}` (manifest), `{{LAUNCHER_MENU}}` (launcher), `{{MENU_MAPPING}}` and `{{NUMBER_ROUTING_TABLE}}` (router), `{{MASTER_FAMILY_MENUS}}` and `{{MASTER_FULL_TOOL_MENU}}` (master router only), plus `{{PACK_ID}}`, `{{PACK_TITLE}}`, `{{PACK_KIND}}`.
   - Any unreplaced `{{…}}` is an error.
3. Appends each tool block (renumbering for mini/custom/single packs) and any footer.
4. Validates: tool front matter matches metadata (`tool_code`, `tool_mode`, etc.), generated menus/router/manifest rows agree, and required structural sections exist (help system, the "I'm stuck" launcher line, master mini-library choices, menu mapping, single-tool activation).
5. Writes `latest_output` and the fixed `archive_output`, only if the content changed.
6. With the right flags, also rebuilds the mini-library ZIP, the single-tool packs + README + manifest + ZIP, and the custom packs + README + ZIP.

App packs (`kind: app`) are built with the core packs by default and checked by `--check` and `--ci` (see 3.10).

Useful flags: `--check` (fail if outputs are stale), `--validate`, `--ci` (no-write checks for GitHub Actions), `--list-packs`, `--include-single-tools`, `--single-tool WT2`, `--include-custom`, `--custom-pack <yml>`.

### 3.4 Generated prompt-library outputs (`docs/prompt-libraries/`)

```text
latest/                       Current downloads: master library, five mini-libraries (01_…05_), mini-library ZIP
v<version>/                   Fixed archive copy for each release (v2.1 … current). Never rewrite old archives.
single-tools/                 One .md per tool + README + manifest + ZIP
custom/                       Built custom packs + README + ZIP
app/                          Draft Desk fill-in templates (chat and direct, per app tool) + app_manifest.json + app_prompts.js;
                              app/all-tools/ has an app prompt for every tool (not loaded by Draft Desk);
                              app/archive/v<version>/ keeps the prompts each Draft Desk release shipped (never edited)
```

The website's download links point directly at `latest/`, so the file names there are part of the public interface.

### 3.5 Other generators

| Script                                   | Source                                     | Output                                                                 |
|------------------------------------------|--------------------------------------------|------------------------------------------------------------------------|
| `build_audit_pack.py`                    | `src/audit-library/audit-pack.yml`, `files/` | `docs/audit-library/latest/`, `v<version>/`, testing-pack ZIP          |
| `build_site_data.py`                     | tool metadata, pack YAMLs, `release.yml`    | `docs/data/tool_index.json`, `prompt_library_packs.json`, `release.json` |
| `build_source_material_library.py`       | `src/source-material/items/*.md`           | `docs/source-material/index.html`, `latest/*.md`, `docs/data/source_material_index.json` |
| `build_site_pages.py`                    | `docs/data/tool_index.json` + page logic in the script | `docs/tools/index.html`, `where-to-start/`, `download/`, `examples/index.html`, `try-it/`; also normalises nav/footer and CSS across the site |
| `build_example_pages.py`                 | `src/examples/<code>-example-chat.html` snippets | `docs/examples/example-<code>.html` (wrapped in page furniture)       |
| `build_create_examples_page.py`          | output-collector prompt, example cards, `src/examples-tools/collector-to-snippet.js` | `docs/create-examples/index.html` |

`run_generator_checks.py` builds and checks the create-examples page. It does **not** run `build_example_pages.py`, because the published example pages have been edited after generation and a full rebuild would overwrite their lead lines and stylesheet. Read `project-docs/example-pages.md` before running it, and prefer `--only <CODE>` for a single tool.

Most other site pages (home page, about, guides, student-help, testing pages, changelog) are **hand-written HTML** under `docs/`. Edit them directly, but run `build_site_pages.py` afterwards, because it normalises shared navigation and footer markup.

### 3.6 Orchestration and checks

| Script                            | Role                                                                                         |
|-----------------------------------|----------------------------------------------------------------------------------------------|
| `run_generator_checks.py`         | **The main command.** `--build-first` rebuilds libraries (incl. single-tool and custom), audit pack, site data, source material, site pages and the create-examples page, then runs all checks. Without the flag it only checks. `--sync-release-metadata` helps with mixed-version states. |
| `generator_health_report.py`      | Read-only: expected files, metadata, packs, outputs, ZIPs and workflows exist.               |
| `release_consistency_check.py`    | Read-only: `release.yml`, generated libraries, archives, ZIPs and visible version labels agree. |
| `clean_generator_artifacts.py`    | Dry-run by default; `--apply` removes caches and temp folders.                               |
| `archive_draft_desk_prompts.py`   | Keeps the Draft Desk app prompts of every Draft Desk release in `docs/prompt-libraries/app/archive/v<version>/`, copied from the release's git tag. No options: read-only check (CI). Publishing a release runs it with `--all-tags` and opens a PR (`archive-draft-desk-prompts.yml`); by hand: `git fetch --tags origin` then `--all-tags`, and commit. Never edit an archived folder. |
| `tools/prompt-tests/run.mjs`      | Prompt test kit (Node): sends test cards (`tools/prompt-tests/cards/`, plus the audit cards) built from the **built** prompts to real AI models on Mark's computer, within a budget, and an AI judge marks the replies. Results stay local in `Prompt test results/` (ignored). `--check` (CI) costs nothing. Read `tools/prompt-tests/AI-EXPLAINER.md`. A test result never changes a prompt without Mark. |
| `tools/product-app/build.mjs`       | Builds another product's app (Sports Reporter, Writing Doctor's wording) from Draft Desk with that product's prompts, labels and settings. Draft Desk stays the only copy of the code. Read `tools/product-app/README.md`; test with `test.mjs`. |
| `library_fingerprint.py`          | CI guard: SHA-256 of every file in `docs/prompt-libraries/` (not `app/`) and `docs/audit-library/`, recorded in `src/library-fingerprints.json`. Fails if any library output changes. After an intended library change, run `--update` and commit the file (the release script does this itself). |

### 3.7 Release scripts and version policy

- `src/release.yml` is the single source of truth. `release_version` is authoritative; the legacy `toolkit_version`, `prompt_library_version` and `testing_pack_version` keys must equal it.
- Version stamps also appear **inside source files** (tool headings, manifests, launchers). Do not edit them by hand for a release. Use `prepare_toolkit_release.py --version X.Y.Z --date YYYY-MM-DD`, which stamps them mechanically.
- `build_toolkit_release.py --version … --date …` runs the full sequence: prepare stamps → rebuild libraries and audit pack → CI checks → site data and pages → consistency check → optional release-notes draft → site package.
- `generate_release_notes_draft.py` writes a template under `docs/changelog/site-update-notes/`; release prose is written by a human.
- `sync_release_metadata.py` recovers when generated outputs are newer than `release.yml`.
- `build_site_package.py` builds the public ZIP (`--include-generator` for the full-repository ZIP) into `dist/`.
- Every release gets new archive folders (`docs/prompt-libraries/v<version>/`, `docs/audit-library/v<version>/`). Do not modify past archives.

### 3.8 GitHub Actions (`.github/workflows/`)

- `prompt-library-generator-check.yml`: on every PR and on push to `main`/`master`, runs the health report, `--ci`/`--check` for libraries (including app prompts), audit pack, site data and source material, the release consistency check, the library fingerprint check, the Draft Desk contract, screen and release tests (Node), the UI review check, the reply test kit check and a check of the desktop app's copied web files.
- `check-family.yml`: on PRs that touch Draft Desk, builds the change into Draft Desk, Writing Doctor and Sports Reporter, runs their tests and makes one page of the changed screens side by side (`tools/family-check/README.md`).
- `deploy-github-pages.yml`: on push to `main`/`master`, runs `run_generator_checks.py --build-first` and deploys `docs/` to Pages (used when Pages is set to deploy from Actions).
- `build-desktop.yml`: Draft Desk desktop installers, after a smoke test that opens the real window on Linux and the packaged app on Windows (see 3.10).
- `archive-draft-desk-prompts.yml`: when a release is published (or by hand), archives the Draft Desk app prompts of release tags not yet archived and opens a pull request with them.
- `build-site-package.yml` and `build-toolkit-release.yml`: manual (`workflow_dispatch`) packaging and release builds that upload ZIP artifacts.

Because CI runs check-mode, **a PR that changes `src/` without committing the regenerated `docs/` outputs will fail CI.**

### 3.9 Testing / audit pack and examples

- `src/audit-library/files/` contains an audit prompt with its own menu, an output collector, universal and step-by-step test cards, a test-log template, and an educator testing guide. Educators run these against an AI tool to check that each tutor tool keeps its boundaries. When a tool's scope or mode changes, check the matching test cards (`UPDATE-CHECKLISTS.md` section B).
- Example conversations shown on the site are hand-editable HTML snippets in `src/examples/`. The create-examples page and `src/examples-tools/collector-to-snippet.js` turn a captured session (from the output collector) into such a snippet. `src/examples-tools/test-collector-to-snippet.mjs` is a Node test for the converter.

### 3.10 Draft Desk and app packs

**Protect the published prompt libraries during Draft Desk work.** The saved libraries embody extensive testing and refinement. Keep Draft Desk changes in the app, its app-pack inputs and variants, and the generated `docs/prompt-libraries/app/` outputs. Leave shared tools, library scripts, release metadata, saved libraries, ZIPs and the audit pack unchanged unless the user explicitly requests a separate library change.

Before and after the work, check `git status --short --untracked-files=all` and run `python scripts/library_fingerprint.py` in check mode. Run broad rebuilds in a disposable copy so they cannot overwrite the working libraries. Investigate any mismatch against the original files, including line-ending differences. Preserve pre-existing edits and keep unexpected changes out of the Draft Desk commit. Never use `--update` to silence a mismatch. For an explicitly requested library change, review the exact diff, verify the affected prompt behaviour and run the generator checks before accepting new fingerprints. Published version archives remain immutable.

Full details: `project-docs/draft-desk.md`. Unbuilt ideas: `roadmaps/plans/draft-desk-ideas.md` (context, not instructions).

- `src/prompt-library/app-packs/draft-desk.yml` lists the tools that get an app prompt (WT2–WT4, WT6, WT9, WT10, ST1–ST4, AT2–AT7, AT9, RP2, RP3; `whole_piece` marks non-tiered tools that suggest the whole piece) and, under `include_variants`, app variants such as WT3-P (paragraph map) and WT4-S (WT4 with a sentence review output for Draft Desk's Review and correct screen; WT4 itself is unchanged). For each, the generator assembles: `pack-sections/app/header.md` → global rules → help system → `pack-sections/app/02-paste-back-rules.md` → the tool block → `pack-sections/app/03-app-session.md` (settings and the student's writing, always last). No manifest, launcher or router. Library-only text in `shared/` and `tools/` (menu, `prompt`, `create md`, uploads) sits between whole-line `<!-- LIBRARY ONLY -->` / `<!-- END LIBRARY ONLY -->` labels: library builds drop only the label lines (libraries stay byte-identical), app builds drop the text too. Label any new library-only wording. Each mode's subsection of the global rules' "Tool modes" sits between `<!-- TOOL MODE: <tool_mode> -->` / `<!-- END TOOL MODE -->` labels: libraries keep all four, app prompts keep only their tool's mode. `app-packs/all-tools.yml` builds app prompts for every tool into `app/all-tools/` (not loaded by the app).
- **Chat and direct prompts.** Each app tool is built twice from one source (`deliveries: [chat, direct]` in the YAML): `<tool>_app.md` for copy and paste and `<tool>_app_direct.md` for when Draft Desk sends the prompt itself. Lines for one delivery only sit between whole-line `<!-- DELIVERY: chat -->` / `<!-- DELIVERY: direct -->` and `<!-- END DELIVERY -->` markers, **only** in `pack-sections/app/` and `app-variants/`, never in `tools/` or `shared/` (a library build refuses any marker). Do not create a second copy of a source file for a delivery. The generator also fails if a direct prompt tells the student to copy or paste into Draft Desk. `app.js` picks the prompt with `delivered(tool, delivery)` and records each prompt's SHA-256 on the step. Details: `project-docs/draft-desk.md`, "Chat and direct prompts".
- The app session block holds fixed `[[NAME]]` fill-in lines that Draft Desk fills when the student copies the prompt. The list is `APP_FILL_INS` in `build_prompt_libraries.py` and goes into `app_manifest.json`. `validate_app_template` checks every template carries each line exactly once; `docs/draft-desk/js/core.js` checks again before filling; `node src/draft-desk/test-core.mjs` (run in CI) tests both together. Changing a name or the `=== DRAFT DESK SUMMARY ===` markers is a breaking change.
- The app itself is hand-written: `docs/draft-desk/app.html`, `css/`, `js/` (`core.js` pure logic, `sentences.js` and `diff.js` pure review and version-diff logic, `layout.js` and `docx.js` pure draft layout and Word download, `editor.js` wrapper, `app.js` UI and `localStorage`). Tabs are File, Write, Ask tutor, Paste reply, Feedback and Versions, then Options (0.21.0 onwards; internal tab ids such as `draft` and `review` stay as they were). Write has **Edit in focus** (a working copy of the selection or paragraph under its original, committed only by Replace in draft); each sentence review in Feedback opens its own **Corrections** for that reply (Update draft or Mark as complete, one sentence at a time). Read `project-docs/draft-desk-ui-decisions.md` before changing Write, Feedback or Corrections; **Options** are per draft (their own tab), **Settings** only hold what applies to all drafts (AI connection and defaults) and is a full page with a section list and About at its foot (0.11.0). Versions are whole-piece snapshots (v0, v1 …) made only by Save version, copying a prompt, and applying revisions (before the first edit and on leaving Corrections). The Drafts page sorts by any column and by project (`piece.project`), and has Back up and Restore at the top. Versions can save a comparison, and the AI-use record, as a self-contained web page (`C.webPage`). **Analysis report** (File and Versions): `js/report.js` (pure, no scripts in the page) builds one self-contained page per draft for the student or a teacher, with drill-down, from what Draft Desk already holds (no AI call); it reads each reply's short summary (`step.shortSummary`) when there is one. `docs/draft-desk/vendor/codemirror-editor.js` is a vendored CodeMirror 6 build from `src/draft-desk/editor/` (`npm run build`); never edit it by hand. Settings, Screen, **Writing area** offers a second, Word-like editor (a trial): `vendor/milkdown-editor.js`, a vendored Milkdown build from `src/draft-desk/milkdown/`, behind the same `editor.js` interface. The draft stays Markdown and every position is a Markdown offset in both, so other code must only use that interface (see `project-docs/draft-desk.md`, "The writing area"). Opening a Word file uses `vendor/mammoth.browser.min.js` (mammoth.js, copied by `src/draft-desk/mammoth/`) behind `js/word.js`, with Draft Desk's own reader as the fallback; superscript and subscript are kept in the draft as `<sup>`/`<sub>` tags and pictures as `[picture]` lines (see `project-docs/draft-desk.md`, "Tables and footnotes"). The intro page `docs/draft-desk/index.html` uses the site nav; `app.html` deliberately does not.
- **Desktop app**: `desktop/` (Electron + electron-builder). `desktop/scripts/copy-web.mjs` copies `app.html`, `css/`, `js/`, `vendor/`, `fonts/` and `app_prompts.js` from `docs/` into `desktop/web/` (ignored) at build time; `main.js` serves them from `app://local/`. Never put app code in `desktop/` itself. `.github/workflows/build-desktop.yml` builds Windows and Linux installers (no Mac build during early development) on Draft Desk PRs and manual runs, and attaches installers to a GitHub Release when a release is published, when it is run by hand with a `release_tag`, or when a `desktop-v<version>` tag is pushed (the tag sets the app version). Installers are unsigned.
- **How to use AI** (the first section of Settings; its Help button opens `docs/draft-desk/how-to-use-ai.html`, which the product builder also turns into the other products' pages): copy and paste (default), sign in (OpenRouter; ChatGPT in the desktop app only) or an API key (OpenAI, Anthropic, Google, OpenRouter, Ollama). `js/ai.js` is the pure provider layer (requests, replies, model ids, PKCE), `js/connect.js` the settings UI, key storage and transport, `desktop/ai-bridge.js` the desktop main-process side (host allow-list, encrypted keys, loopback sign-in). Direct replies go through the same feedback path as a paste. Model ids go stale: check provider docs when touching them.
- **Read aloud, practice drafts, the paste box and the reply test kit** (0.12.0): `js/speech.js` (the browser's own voice, nothing sent; voices grouped with natural online voices marked) with `js/builtin-voice.js` and `js/voice-worker.js` (an optional built-in Kokoro voice, downloaded once from Hugging Face on request, runs on the computer; `vendor/kokoro.web.js` from `src/draft-desk/kokoro/`), `js/practice.js` (made-up drafts; never real student work), `js/handoff.js` with `js/pastebox.js` (the website's paste box, via `sessionStorage`), and `tools/reply-test-kit/` with `src/draft-desk/replies/registry.json` (real AI replies run through Draft Desk's readers; register only replies about practice drafts, because the repository is public). See `project-docs/draft-desk.md`.
- Draft Desk must never get a button that puts AI text into the draft, and must not offer settings that loosen the integrity rules.
- **App-only prompt text is delivery and format only.** Text in `pack-sections/app/`, `app-variants/` or app code that changes what the tutor teaches, allows or refuses needs Mark's sign-off and a test card, and goes in `roadmaps/plans/draft-desk-app-only-rules.md`. Check with `python scripts/draft_desk_prompt_diff.py` (HTML diffs against the libraries; `--from v<version>` against an earlier release).
- **Look and About** (0.9.0, after ChordMusic): one button set (`.dd-btn`, `dd-btn-primary`, `dd-btn-small`, `dd-seg`; do not add another style), ribbon buttons with drawings from `js/icons.js`, coloured pane headers, and Help ▾ with About Draft Desk and Check for new versions. `js/updates.js` (pure, tested in `test-release.mjs`) reads release tags in either style (`v0.9.0`, `desktop-v0.9.0`) for the About box (the desktop app asks GitHub through `main.js`) and the intro page's download links (`js/downloads.js`, which start at its `FALLBACK` release). See `project-docs/draft-desk.md`, "Look" and "About Draft Desk".
- **One look before a screen change goes out** (Mark, 2026-12-22): when `check-family.yml` lists changed screens on a PR, give Mark its page of all three apps in the thread and wait for his OK before merging. With no changed screens, merge as usual. A problem on the page is fixed first, never merged past. If a product needs its own change, use a branch of the same name there (`tools/family-check/README.md`).
- **To see what the screens look like now**, read https://markbeachill.github.io/ui-review/ui-review/tutor/screens.txt (every screen, its words and its picture) before running or capturing anything. It says which commit it shows.
- **When you change a Draft Desk screen**, run the UI review for it (`node tools/label-review/run.mjs laptop D`, see `tools/label-review/draft-desk/README.md`), add a `catalog.json` entry there and keep ids stable for a new screen, and do not add to the Steadiness list. A new control belongs to a row of `js/features.js` (the simple view) and follows the ribbon rules and the names table in `project-docs/draft-desk.md`; colours are CSS variables with a dark value. `node src/draft-desk/test-ui.mjs` checks these. Retake the guide's pictures (`node tools/label-review/run.mjs --guide`) when a screen it shows changes. All commands: `project-docs/draft-desk-tasks.md`.

---

## 4. Repository map

```text
README.md                        Public front door
CLAUDE.md / AGENTS.md            AI assistant orientation (this file / short companion)
BUILD_AND_GENERATOR_GUIDE.md     Canonical build guide
UPDATE-CHECKLISTS.md             Step-by-step checklists for tool edits, audit edits and rebuilds
CONTRIBUTING.md                  Shortest safe workflow
CUSTOMISING_PROMPTS.md           How educators cut down a library by hand
SOURCE_MATERIAL_INDEX_EXPLAINER.md
PACKAGE_GENERATOR_START_HERE.md  Pointer to the build guide
CHANGELOG.md                     Pointer to docs/changelog/ and docs/release_manifest.md
src/                             Editable source (see 3.2)
scripts/                         Generators, checks, release helpers
docs/                            Public GitHub Pages site + all generated downloads
project-docs/                    CURRENT maintainer docs ("current truth")
tool-history/                    Past design decisions ("how we got here"). Not instructions.
roadmaps/                        Future proposals ("where we may go next"). Not instructions.
.github/workflows/               CI and deploy
desktop/                         Draft Desk desktop app (Electron); loads the web files from docs/
```

Do not put maintainer-only notes in `docs/`. Everything there is published.

---

## 5. Working rules for AI assistants

1. **Edit source, then rebuild.** Tool text → `src/prompt-library/tools/`. Shared behaviour → `src/prompt-library/shared/`. Menus and descriptions → `tool-metadata.json` (and the pack-section templates). Never patch `docs/prompt-libraries/**` directly.
2. **Rebuild and check before committing:**
   ```bash
   python scripts/run_generator_checks.py --build-first
   ```
   Commit both the source changes and the regenerated outputs. For check-only, drop `--build-first`.
3. **Keep metadata in sync.** Adding, renaming or re-moding a tool touches the tool file's front matter, `tool-metadata.json`, the relevant `packs/*.yml`, natural-language routing lines in the pack routers, possibly global-rules mode examples, the audit test cards, and site examples. Follow `UPDATE-CHECKLISTS.md` section A.
4. **Preserve the tutor-not-ghost-writer boundary.** Do not add prompt text that lets a tool produce submission-ready rewrites, invent sources, or skip the student's own attempt. If a requested change would weaken this, say so before making it.
5. **Write prompt text for another AI.** The prompts are instructions to a chat model, often a free-tier one. Be explicit and imperative, avoid ambiguity between tools, use UK English, and keep student-facing output phone-readable (no wide tables or code blocks for prose examples).
6. **Respect tool modes.** A change in one mode's behaviour must not leak into another (especially Tier 1 limits for `tiered_review`).
7. **Do not hand-edit version stamps or old archives.** Use the release scripts; never modify `docs/prompt-libraries/v*/` or `docs/audit-library/v*/` for past versions.
8. **`tool-history/` and `roadmaps/` are context, not instructions.** Implement from them only when the user explicitly asks.
9. **Changing a tool used by Draft Desk** (see `app-packs/draft-desk.yml`) also changes its app prompt. Rebuild, run `node src/draft-desk/test-core.mjs`, and check the tool still reads sensibly without a menu (`project-docs/draft-desk.md` has manual test cards).
10. **Example pages are a separate build.** After changing a snippet in `src/examples/`, run `build_example_pages.py --only <CODE>` and then `build_site_pages.py`. Do not rebuild all example pages until the snippets match the live pages (see `project-docs/example-pages.md`).

### Quick command reference

```bash
python scripts/run_generator_checks.py --build-first   # rebuild everything + check
python scripts/run_generator_checks.py                 # check only
python scripts/build_prompt_libraries.py --list-packs  # see packs and menu order
python scripts/build_prompt_libraries.py --single-tool WT2
python scripts/build_prompt_libraries.py --custom-pack src/prompt-library/custom-packs/<pack>.yml
python scripts/build_example_pages.py --only WT2       # one example page (not in the main run)
node src/draft-desk/test-core.mjs                      # Draft Desk contract tests
cd desktop && npm install && npm start                 # Draft Desk desktop app (Node 22)
python scripts/build_toolkit_release.py --version X.Y.Z --date YYYY-MM-DD --dry-run
```

### Where to read more

- Build details and what to commit: `BUILD_AND_GENERATOR_GUIDE.md`
- Change checklists: `UPDATE-CHECKLISTS.md`
- Current maintainer docs: `project-docs/README.md` and the files it lists (`build-system.md`, `release-process.md`, `generated-files.md`, `site-pages.md`, `example-pages.md`, `tool-index.md`, `audit-testing.md`, `source-material.md`, `draft-desk.md`, `tooling/`)
- Hand-customising a library: `CUSTOMISING_PROMPTS.md`
