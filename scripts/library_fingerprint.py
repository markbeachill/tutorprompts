#!/usr/bin/env python3
"""Guard the published prompt libraries and testing pack against accidental change.

Keeps a SHA-256 for every file under docs/prompt-libraries/ (except the Draft Desk
app prompts in docs/prompt-libraries/app/) and docs/audit-library/, in
src/library-fingerprints.json.

    python scripts/library_fingerprint.py            # check (default); exit 1 on any difference
    python scripts/library_fingerprint.py --update   # record the current files

CI runs the check. A pull request that changes a library on purpose (a tool edit or a
release) runs --update and commits the new fingerprint file with the rebuilt outputs, so
every library change is visible in review. build_toolkit_release.py runs --update itself.
Archive folders (v<version>/) must never change once published; the check says so.
Standard library only.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RECORD = ROOT / "src" / "library-fingerprints.json"
ROOTS = ["docs/prompt-libraries", "docs/audit-library"]
EXCLUDE_PREFIXES = ["docs/prompt-libraries/app/"]
ARCHIVE = re.compile(r"^docs/(prompt-libraries|audit-library)/v\d")


def current() -> dict[str, str]:
    out: dict[str, str] = {}
    for base in ROOTS:
        for path in sorted((ROOT / base).rglob("*")):
            if not path.is_file():
                continue
            rel = path.relative_to(ROOT).as_posix()
            if any(rel.startswith(p) for p in EXCLUDE_PREFIXES) or path.name == ".DS_Store":
                continue
            out[rel] = hashlib.sha256(path.read_bytes()).hexdigest()
    return out


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--update", action="store_true", help="record the current files")
    args = ap.parse_args(argv)

    now = current()
    if args.update:
        data = {
            "note": "Written by scripts/library_fingerprint.py --update. Do not edit by hand.",
            "files": now,
        }
        RECORD.write_text(json.dumps(data, indent=1, sort_keys=False) + "\n", encoding="utf-8")
        print(f"Recorded {len(now)} library files in {RECORD.relative_to(ROOT)}.")
        return 0

    if not RECORD.exists():
        print(f"Missing {RECORD.relative_to(ROOT)}. Run: python scripts/library_fingerprint.py --update")
        return 1
    recorded = json.loads(RECORD.read_text(encoding="utf-8")).get("files", {})
    changed = sorted(k for k in now.keys() & recorded.keys() if now[k] != recorded[k])
    added = sorted(now.keys() - recorded.keys())
    removed = sorted(recorded.keys() - now.keys())
    if not (changed or added or removed):
        print(f"Library outputs unchanged ({len(now)} files).")
        return 0
    for label, items in (("Changed", changed), ("New", added), ("Missing", removed)):
        for rel in items:
            flag = "  (published archive: must not change)" if ARCHIVE.match(rel) and label != "New" else ""
            print(f"{label}: {rel}{flag}")
    print(
        "\nThe prompt libraries or testing pack differ from src/library-fingerprints.json.\n"
        "If this change is meant (a tool edit or a release), run\n"
        "  python scripts/library_fingerprint.py --update\n"
        "and commit the result. If not, find what changed the libraries."
    )
    return 1


if __name__ == "__main__":
    sys.exit(main())
