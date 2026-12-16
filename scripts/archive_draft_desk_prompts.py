#!/usr/bin/env python3
"""Keep a fixed copy of the Draft Desk app prompts for every Draft Desk release.

The prompt libraries get a fixed archive per toolkit release (docs/prompt-libraries/v<version>/).
Draft Desk has its own releases (git tags v0.14.0, or desktop-v0.7.0), and its app prompts
in docs/prompt-libraries/app/ were only kept as "latest". This script copies the prompts a
release shipped, exactly as committed at its tag, into

    docs/prompt-libraries/app/archive/v<version>/

and records every file's SHA-256 in docs/prompt-libraries/app/archive/archive_index.json.
It also writes archive/README.md, a table of the releases and which ones changed the prompts.

What is archived: the app prompts Draft Desk loads (<tool>_app.md, <tool>_app_direct.md) and
app_manifest.json, from the top of docs/prompt-libraries/app/. Not archived: app_prompts.js
(the same templates wrapped as JavaScript; its SHA-256 and size go in the index so a copy from
an installed desktop app can be checked against it) and all-tools/ (prompts the app does not load).

    python scripts/archive_draft_desk_prompts.py                    # check (default, read-only)
    python scripts/archive_draft_desk_prompts.py --tag v0.15.0      # archive one release
    python scripts/archive_draft_desk_prompts.py --all-tags         # archive every release tag not yet archived
    python scripts/archive_draft_desk_prompts.py --all-tags --dry-run

Archiving reads from git, not the working tree, so it is exact whenever it runs, and it never
overwrites: a version that is already archived is skipped (--all-tags) or refused (--tag).
The check fails if an archived file changed, went missing or was added, if the index and the
folders disagree, or if README.md is out of date. Archives are never edited by hand.
Line endings are read as LF, so a Windows checkout gives the same hashes.
Standard library only. Run from anywhere; paths are relative to the repository root.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "docs/prompt-libraries/app"
ARCHIVE = ROOT / SOURCE / "archive"
INDEX = ARCHIVE / "archive_index.json"
README = ARCHIVE / "README.md"
BUNDLE = "app_prompts.js"
MANIFEST = "app_manifest.json"
TAG = re.compile(r"^(desktop-)?v(\d+)\.(\d+)\.(\d+)$")
FOLDER = re.compile(r"^v(\d+)\.(\d+)\.(\d+)$")


def lf(data: bytes) -> bytes:
    return data.replace(b"\r\n", b"\n")


def sha(data: bytes) -> str:
    return hashlib.sha256(lf(data)).hexdigest()


def vkey(version: str) -> tuple[int, ...]:
    return tuple(int(p) for p in version.split("."))


def git(*args: str) -> bytes:
    return subprocess.run(["git", *args], cwd=ROOT, check=True, capture_output=True).stdout


def archived_name(name: str) -> bool:
    return name == MANIFEST or name.endswith("_app.md") or name.endswith("_app_direct.md")


def load_index() -> dict:
    if not INDEX.exists():
        return {"note": "", "releases": {}}
    return json.loads(INDEX.read_text(encoding="utf-8"))


def write_index(index: dict) -> None:
    index["note"] = (
        "Written by scripts/archive_draft_desk_prompts.py. Do not edit by hand. "
        "SHA-256 values are of the file with LF line endings."
    )
    index["releases"] = dict(sorted(index["releases"].items(), key=lambda kv: vkey(kv[0])))
    INDEX.write_text(json.dumps(index, indent=1) + "\n", encoding="utf-8", newline="\n")


def readme_text(index: dict) -> str:
    rel = index["releases"]
    first_direct = next((v for v, e in rel.items() if any(n.endswith("_app_direct.md") for n in e["files"])), None)
    direct = f", from {first_direct}" if first_direct else ""
    lines = [
        "# Draft Desk app prompts, one folder per Draft Desk release",
        "",
        "Each `v<version>/` folder holds the app prompts a Draft Desk release shipped, copied",
        "exactly from the git tag of that release: the chat prompts (`<tool>_app.md`), the direct",
        f"prompts (`<tool>_app_direct.md`{direct}) and `app_manifest.json`. They are never edited.",
        "",
        "Not kept here: `app_prompts.js` (the same prompts wrapped for the app; its SHA-256 is in",
        "`archive_index.json`) and `all-tools/` (prompts the app does not load). The current prompts",
        "are in the folder above. Written by `scripts/archive_draft_desk_prompts.py`; do not edit.",
        "",
        "| Draft Desk | Tag | Date | Library rules | Prompts | Changed since the release before? |",
        "|---|---|---|---|---|---|",
    ]
    previous: dict | None = None
    for version, entry in rel.items():
        files = entry["files"]
        prompts = sum(1 for n in files if n != MANIFEST)
        if previous is None:
            changed = "First release"
        else:
            old, new = previous["files"], files
            names_same = set(old) == set(new)
            text_same = all(old.get(n) == new[n] for n in new if n != MANIFEST)
            if names_same and text_same:
                changed = "No"
            else:
                added = len(set(new) - set(old))
                altered = sum(1 for n in new if n in old and n != MANIFEST and old[n] != new[n])
                parts = []
                if altered:
                    parts.append(f"{altered} changed")
                if added:
                    parts.append(f"{added} new")
                changed = "Yes: " + ", ".join(parts) if parts else "Yes"
        lines.append(
            f"| [{version}](v{version}/) | `{entry['tag']}` | {entry['commit_date']} | "
            f"{entry.get('prompt_library_version') or '?'} | {prompts} | {changed} |"
        )
        previous = entry
    lines += [
        "",
        "\"Library rules\" is the prompt-library version the app prompts were built from",
        "(`release_version` in that release's `app_manifest.json`).",
        "",
    ]
    return "\n".join(lines)


def release_tags() -> dict[str, str]:
    """version -> tag. A plain v<version> tag wins over desktop-v<version>."""
    found: dict[str, str] = {}
    for tag in git("tag", "--list").decode().split():
        m = TAG.match(tag)
        if not m:
            continue
        version = ".".join(m.group(2, 3, 4))
        if version not in found or not m.group(1):
            found[version] = tag
    return found


def archive_tag(tag: str, index: dict, *, dry_run: bool) -> str:
    m = TAG.match(tag)
    if not m:
        raise SystemExit(f"{tag}: not a release tag (expected v1.2.3 or desktop-v1.2.3).")
    version = ".".join(m.group(2, 3, 4))
    folder = ARCHIVE / f"v{version}"
    if version in index["releases"] or folder.exists():
        raise SystemExit(f"v{version} is already archived; archives are never overwritten.")
    try:
        commit = git("rev-parse", f"{tag}^{{commit}}").decode().strip()
    except subprocess.CalledProcessError:
        raise SystemExit(f"{tag}: no such tag here. Fetch tags first: git fetch --tags origin")
    listing = git("ls-tree", "--name-only", commit, f"{SOURCE}/").decode().splitlines()
    names = sorted(Path(p).name for p in listing if archived_name(Path(p).name))
    if not names:
        raise SystemExit(f"{tag}: no Draft Desk app prompts at {SOURCE}/.")
    data = {n: lf(git("cat-file", "blob", f"{commit}:{SOURCE}/{n}")) for n in names}
    entry: dict = {
        "tag": tag,
        "commit": commit,
        "commit_date": git("show", "-s", "--format=%cs", commit).decode().strip(),
    }
    if MANIFEST in data:
        manifest = json.loads(data[MANIFEST].decode("utf-8"))
        entry["prompt_library_version"] = manifest.get("release_version") or manifest.get("prompt_library_version")
    try:
        bundle = git("cat-file", "blob", f"{commit}:{SOURCE}/{BUNDLE}")
        entry["app_prompts_js"] = {"sha256": sha(bundle), "bytes": len(lf(bundle))}
    except subprocess.CalledProcessError:
        pass
    entry["files"] = {n: sha(b) for n, b in data.items()}
    print(f"{'Would archive' if dry_run else 'Archived'} {tag} ({commit[:7]}): {len(names)} files -> {folder.relative_to(ROOT).as_posix()}/")
    if not dry_run:
        folder.mkdir(parents=True)
        for n, b in data.items():
            (folder / n).write_bytes(b)
        index["releases"][version] = entry
    return version


def check() -> int:
    problems: list[str] = []
    if not INDEX.exists():
        print(f"Missing {INDEX.relative_to(ROOT).as_posix()}. Run: python scripts/archive_draft_desk_prompts.py --all-tags")
        return 1
    index = load_index()
    rel = index.get("releases", {})
    folders = {p.name for p in ARCHIVE.iterdir() if p.is_dir()}
    for name in sorted(folders):
        if not FOLDER.match(name):
            problems.append(f"Unexpected folder: archive/{name}")
        elif name[1:] not in rel:
            problems.append(f"Not in archive_index.json: archive/{name}/")
    for p in ARCHIVE.iterdir():
        if p.is_file() and p.name not in (INDEX.name, README.name):
            problems.append(f"Unexpected file: archive/{p.name}")
    for version, entry in rel.items():
        folder = ARCHIVE / f"v{version}"
        if not folder.is_dir():
            problems.append(f"Missing folder: archive/v{version}/")
            continue
        on_disk = {p.name: sha(p.read_bytes()) for p in folder.rglob("*") if p.is_file() and p.name != ".DS_Store"}
        recorded = entry.get("files", {})
        for n in sorted(on_disk.keys() - recorded.keys()):
            problems.append(f"New: archive/v{version}/{n}")
        for n in sorted(recorded.keys() - on_disk.keys()):
            problems.append(f"Missing: archive/v{version}/{n}")
        for n in sorted(on_disk.keys() & recorded.keys()):
            if on_disk[n] != recorded[n]:
                problems.append(f"Changed: archive/v{version}/{n}  (published archive: must not change)")
    if not README.exists() or lf(README.read_bytes()).decode("utf-8") != readme_text(index):
        problems.append("archive/README.md is out of date. Run: python scripts/archive_draft_desk_prompts.py --readme")
    if problems:
        print("\n".join(problems))
        print("\nThe Draft Desk prompt archive differs from archive_index.json. Archives are never edited;\n"
              "add a new release with --tag or --all-tags instead.")
        return 1
    latest = max(rel, key=vkey) if rel else "none"
    print(f"Draft Desk prompt archive unchanged ({len(rel)} releases, newest v{latest}).")
    return 0


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--tag", action="append", default=[], help="archive the release with this git tag (repeatable)")
    ap.add_argument("--all-tags", action="store_true", help="archive every release tag that is not archived yet")
    ap.add_argument("--readme", action="store_true", help="rewrite archive/README.md from the index")
    ap.add_argument("--dry-run", action="store_true", help="say what would be archived, write nothing")
    args = ap.parse_args(argv)

    if not (args.tag or args.all_tags or args.readme):
        return check()

    index = load_index()
    index.setdefault("releases", {})
    done: list[str] = []
    for tag in args.tag:
        done.append(archive_tag(tag, index, dry_run=args.dry_run))
    if args.all_tags:
        tags = release_tags()
        if not tags:
            print("No release tags found. Fetch them first: git fetch --tags origin")
        for version in sorted(tags, key=vkey):
            if version in index["releases"] or version in done or (ARCHIVE / f"v{version}").exists():
                continue
            done.append(archive_tag(tags[version], index, dry_run=args.dry_run))
    if args.dry_run:
        if not done:
            print("Nothing to archive.")
        return 0
    if done or args.readme:
        ARCHIVE.mkdir(parents=True, exist_ok=True)
        write_index(index)
        README.write_text(readme_text(index), encoding="utf-8", newline="\n")
    if not done and not args.readme:
        print("Nothing to archive: every release tag is already archived.")
    return check()


if __name__ == "__main__":
    raise SystemExit(main())
