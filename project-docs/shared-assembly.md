# Shared prompt assembly

The existing build_prompt_libraries.py script still owns this product's release paths, metadata and output files. Its renderer now calls prompt_engine. The additional compose.py command builds selectable recipes without changing the published downloads. Run from the repository root using Python 3.12 or later.

    python scripts/test_prompt_engine.py
    python scripts/run_generator_checks.py
    python scripts/compose.py src/prompt-library/recipes/style.json
    python scripts/compose.py src/prompt-library/recipes/style.json --out ../tutorprompts-preview

Omit --out to inspect the manifest. Use an empty destination for a new build. Duplicate a JSON recipe to change the order or membership. Check the profile's approved list in src/prompt-library/catalogue.json. For cross-project work pass --root once per product, and use qualified selectors. The shared platform provides a tested reflective-revision.json example.

TutorPrompts' standard master, mini, custom, single-tool and Draft Desk commands still use the existing YAML definitions. The original release is 4.5.0. No content change or new toolkit version is required. Check python scripts/library_fingerprint.py and node src/draft-desk/test-core.mjs after assembly changes. Run a broad rebuild in a disposable copy.

## Maintenance

The platform owns scripts/prompt_engine.py, scripts/compose.py and scripts/test_prompt_engine.py. The pin is scripts/prompt-platform.sha256. Run the platform's vendor.py with the product path to verify it. Use --install only to adopt a reviewed release. Keep the vendored files, pin and product changes in the same review. Revert the full adoption change to roll back. No sibling repository is needed for local builds.
