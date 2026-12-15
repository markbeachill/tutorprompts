# How TutorPrompts builds and uses libraries

Read this first when asked to trace a prompt, change Draft Desk, or audit a generated file. Paths below start at the repository root. This map describes toolkit 4.4.1 and Draft Desk 0.7.0. Read `src/release.yml` and `desktop/package.json` for the current versions.

**Preserve published prompts.** For a Draft Desk task, leave the library sources, generators, saved libraries, audit pack, fingerprint baseline and archives alone. Check before and after. A prompt change requires explicit scope and verification. Never regenerate the baseline to silence a mismatch.

## Follow the source

Under `src/prompt-library/`, `tools/*.md` holds the teaching instructions and front matter for individual tools. `tool-metadata.json` indexes their codes, families, modes and descriptions. Match a tool by code and stable ID. Check both sources if they disagree. WT means writing, ST structure, AT academic thinking, RP research proposal and SW study workflow.

`scripts/build_prompt_libraries.py` reads the YAML pack definitions, assembles selected Markdown blocks in order, expands build-time placeholders such as `{{TOOL_CODE}}` and writes the files that GitHub Pages serves. No student text is needed to build a library.

| Product | Source under `src/prompt-library/` | Published under `docs/prompt-libraries/` | How it runs |
|---|---|---|---|
| Master | `packs/master.yml` and `pack-sections/master/` | `latest/ai_personal_tutor_master_library.md` and a versioned archive | Upload one Markdown file. Type `prompt` to choose a tool across families. |
| Five standard mini libraries | Other `packs/*.yml` and matching `pack-sections/` folders | `latest/01_*.md` through `05_*.md`, mini ZIP and archives | Each menu and router covers one family. |
| Single tool | Registry selection and `pack-sections/single-tool/` | `single-tools/` including its manifest and ZIP | One tool with the rules needed to use it independently. |
| Custom | `custom-packs/*.yml`, ordered `include_tools` and `pack-sections/custom/` | `custom/` | A curated selection can span families. Check the manifest before assuming a tool belongs. |
| Draft Desk | `app-packs/draft-desk.yml`, `pack-sections/app/`, selected tools and `app-variants/` | `app/*_app.md`, `app/app_manifest.json` and `app/app_prompts.js` | Draft Desk chooses the tool and fills in the student's session at runtime. |

The shared instructions are Markdown code for the receiving tutor. `shared/01-global-rules.md` and `shared/05-help-system.md` carry the integrity boundary, defaults and help across products. Standard packs also use `shared/02-markdown-output-rules.md`. The header, manifest, launcher, router and tool blocks have distinct roles. Inspect the `<!-- FILE: ... -->` boundaries and `run_policy` values to see which instructions apply throughout and which activate when selected. Check `tool_mode` before expecting a complete review on the first turn. A shared edit can affect many products.

The separate educator audit pack comes from `src/audit-library/` via `scripts/build_audit_pack.py` into `docs/audit-library/`. The teaching source materials come from `src/source-material/items/` via `scripts/build_source_material_library.py` into `docs/source-material/`. Neither supplies executable Draft Desk templates. See [audit testing](audit-testing.md) and [source material](source-material.md).

## Trace a Draft Desk request

1. Read `src/prompt-library/app-packs/draft-desk.yml`. The base set is WT2, WT3, WT4, WT6, WT9, WT10, ST1–ST4, AT2–AT7, AT9, RP2 and RP3 (shown in the Ask tutor list under family headings). App variants are WT3-P (paragraph map from WT3), WT4-S (sentence review from WT4) and WT5-E (a hidden WT5 lesson launched by Explain). Check each variant's front matter for its base and screen.
2. For WT4-S, follow `tools/find-mistakes.md` and `app-variants/wt4-sentence-review.md`. The app header, `02-paste-back-rules.md` and `03-app-session.md` live in `pack-sections/app/`. They supply the app-specific response and session instructions in place of menu navigation. Compare the built `wt4_s_find_my_mistakes_sentence_by_sentence_app.md` with ordinary WT4 to isolate the differences.
3. `docs/draft-desk/app.html` loads `app_prompts.js` as `window.DRAFT_DESK_PROMPTS`. Under `docs/draft-desk/js/`, `app.js` selects a template and `core.js` fills `[[NAME]]` placeholders for settings, brief, previous version and student writing. This second substitution happens on the student's device. `sentences.js` attaches sentence numbers and keeps character offsets. `word.js` imports writing before that step.
4. Every Draft Desk tool has a generated chat prompt (`<tool>_app.md`, copy and paste) and a direct prompt (`<tool>_app_direct.md`, sign in or API key), built from one source with `<!-- DELIVERY: chat|direct -->` blocks in app-side files only. Text labelled `<!-- LIBRARY ONLY -->` in `shared/` and `tools/` is kept in libraries and dropped from app prompts; of the four `TOOL MODE` blocks in the global rules, app prompts keep only their tool's mode. `app-packs/all-tools.yml` also builds an app prompt for every tool into `app/all-tools/`, which Draft Desk does not load. Direct WT4-S asks for JSON Lines; `review.js` validates the records but no longer edits prompts. See [Draft Desk: chat and direct prompts](draft-desk.md#chat-and-direct-prompts-deliveries). `app.js` runs sections sequentially. `connect.js` and `ai.js` deliver the request. See [connection review](connection-review.md).
5. The browser and desktop use the same app code. `desktop/scripts/copy-web.mjs` stages assets and the generated bundle in ignored `desktop/web/`. Editing that copy will lose changes on the next build.

## Identify what JSON means before editing

| File or stream | Producer and reader | Why it exists |
|---|---|---|
| `src/prompt-library/tool-metadata.json` | Maintainers to generator | Structured registry for menus, routing and consistency checks. |
| `docs/data/*.json` | Site and source-material generators to public pages | Indexes for browsing tools, packs, release and sources. |
| `app_manifest.json` | Generator to maintainers and contract tests | Tool identifiers, fill-ins, markers, hashes and version agreement. The JS bundle carries the actual runtime templates. |
| Provider request and reply JSON | `ai.js` to provider and back | Model, messages, limits and provider-specific response fields. These envelopes can contain ordinary Markdown. A streamed event is a separate layer again. |
| **Direct WT4-S JSON Lines** | Tutor output to `review.js` and `app.js` | Validate and save one complete sentence at a time. A broken final line leaves earlier lines usable. |
| `draftDesk.v1` and exported backups | App to local storage and restore | Private writing, versions, sent steps, progress and feedback. Never commit them. |
| `src/library-fingerprints.json` | `scripts/library_fingerprint.py` to CI | SHA-256 comparison of published prompt and audit files. The app subfolder is excluded and needs its own checks. |

Only direct WT4-S asks the model for JSON Lines in this release; the format is written in the direct block of `src/prompt-library/app-variants/wt4-sentence-review.md`. Ordinary chat libraries, copied WT4-S and other Draft Desk tools use text. A provider's JSON response envelope does not change the requested teaching format.

```jsonl
{"n":1,"mistakes":[]}
{"n":2,"mistakes":[{"words":"walks","type":"Agreement","correction":"walk","explanation":"The subject is plural.","note":"Check subject and verb."}]}
```

An empty list positively records a checked sentence. A missing record means unchecked. Validate numbers against the requested set, reject duplicates and check quoted words against the original. A malformed line cannot count as clean. The app builds a readable report and maps the results back to the student's sentences. The student makes the edits. This is prompt-directed formatting with local validation, so provider compliance must be tested.

## Safe review procedure for an AI agent

Start at the root. Capture the starting Git status and run read-only checks first.

```sh
git status --short
python scripts/library_fingerprint.py
python scripts/build_prompt_libraries.py --list-packs
python scripts/build_prompt_libraries.py --ci
node src/draft-desk/test-core.mjs
node src/draft-desk/test-release.mjs
```

For a Draft Desk release, run `node desktop/scripts/copy-web.mjs` then `node desktop/scripts/check-web.mjs`. These replace the ignored web staging copy. Compare `git diff --name-only HEAD` and `git status --short` to the starting state. Check the generated app files separately. A Windows CRLF checkout can change byte hashes. Verify against an LF checkout or compare Git blobs before attributing a mismatch to content. Report any raw check failure.

For a **deliberately commissioned library build**, use a disposable copy first. Run `python scripts/run_generator_checks.py --build-first` there. For targeted investigation the prompt generator supports `--single-tool WT4`, `--custom-pack src/prompt-library/custom-packs/example-first-year-writing-support.yml` and `--include-single-tools --include-custom`. Add `--check` to compare without writing. Review the exact generated diffs, all shared consumers, archives, academic-integrity behaviour and test results. Follow [release process](release-process.md) for approved toolkit changes. Keep example-page builds separate. Never rewrite a published archive.

Report the reviewed commit, products affected, source and output paths, commands and results, unresolved mismatches and whether any library bytes changed. Keep the Draft Desk version independent of `src/release.yml`.
