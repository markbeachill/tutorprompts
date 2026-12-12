# Generated files

This project keeps editable source files and generated public outputs separate.

## Editable source areas

```text
src/prompt-library/        Prompt-library source files and pack definitions.
src/audit-library/         Testing/audit source files.
src/source-material/       Source-material items and metadata.
src/release.yml            Release metadata.
src/draft-desk/            Draft Desk editor bundle source and contract tests.
desktop/                   Draft Desk desktop app (Electron). desktop/web/ and desktop/dist/ are build output and not committed.
scripts/                   Generators and checks.
```

## Generated public outputs

```text
docs/prompt-libraries/     Master, mini-library, custom and single-tool Markdown files, and Draft Desk app prompts (app/).
docs/audit-library/        Audit/testing pack outputs.
docs/data/                 Generated JSON metadata.
docs/source-material/      Copy-ready source-material page and downloads.
docs/tools/                Generated and normalised tool pages.
docs/where-to-start/       Generated decision-support page.
docs/download/             Generated download page.
docs/examples/             Example index and example pages.
docs/draft-desk/vendor/    Vendored CodeMirror bundle (built from src/draft-desk/editor/, not by the Python generators).
```

`docs/draft-desk/index.html`, `app.html`, `css/` and `js/` are hand-written.

## Usual commands

```bash
python scripts/run_generator_checks.py --build-first
python scripts/run_generator_checks.py
```

## Commit rule

Commit both the source change and the generated output change unless the project deliberately moves to deploy-time-only generated output.
