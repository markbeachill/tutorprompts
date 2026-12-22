# Release process

Public releases use a single release version. The release version, prompt-library version and testing/audit version should match.

The release metadata source is:

```text
src/release.yml
```

Expected policy:

```yaml
release_version: X.Y.Z
toolkit_version: X.Y.Z
prompt_library_version: X.Y.Z
testing_pack_version: X.Y.Z
```

`release_version` is the public source of truth. Legacy keys are kept for compatibility but must match.

## Normal release build

Before you start: add the two test cards, and the Evidence Gap Checker line if Mark has approved it, waiting in [`test-cards-for-next-release.md`](test-cards-for-next-release.md), then delete that file and this line.

In the commands below, replace `X.Y.Z` with the current `release_version` from `src/release.yml`.

```bash
python scripts/run_generator_checks.py --build-first
python scripts/build_site_package.py --run-generator-check --version X.Y.Z
python scripts/build_site_package.py --include-generator --run-generator-check --version X.Y.Z
```

For orchestrated releases, see `scripts/build_toolkit_release.py` and the root `BUILD_AND_GENERATOR_GUIDE.md`.

## Changelog

Root `CHANGELOG.md` points to the public changelog and release manifest. Detailed public release notes are served from `docs/changelog/`.
