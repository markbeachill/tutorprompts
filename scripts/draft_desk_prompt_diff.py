#!/usr/bin/env python3
"""HTML diffs that show how each Draft Desk app prompt differs from the tested library.

Two comparisons, written as plain web pages (open index.html in a browser):

    python scripts/draft_desk_prompt_diff.py
        Each Draft Desk chat prompt against the single-tool library of the same tool
        (variants such as WT4-S against their base tool). Shows, part by part, what the
        app leaves out, what it changes and what exists only in Draft Desk.

    python scripts/draft_desk_prompt_diff.py --from v0.14.0
        Each Draft Desk chat prompt now against the one archived for that Draft Desk
        release (docs/prompt-libraries/app/archive/<tag>/), to see drift over time.
        --to <tag> compares two archived releases instead of the current prompts.

Output goes to dist/prompt-diffs/ (not committed; --out to choose). Read-only: it never
changes a library, an app prompt or an archive. Standard library only.

Why: Draft Desk text written only for the app is not tested the way the libraries are.
The rule (project-docs/draft-desk.md, "App-only text") is that it may only remove library
delivery habits and set the reply format; anything that changes teaching behaviour needs
Mark's sign-off. These pages make every such difference easy to see.
"""
from __future__ import annotations

import argparse
import difflib
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "docs" / "prompt-libraries"
APP = LIB / "app"
SINGLE = LIB / "single-tools"
FILE_RE = re.compile(r"^<!-- FILE: (.+?) -->\s*$")
END_RE = re.compile(r"^<!-- END FILE -->\s*$")

# What each part of a prompt is, for the page headings.
PART_NAMES = {
    "(header)": "Activation header",
    "(library header)": "Library activation header (\"READ THIS FIRST\")",
    "(app header)": "Draft Desk header (Draft Desk only)",
    "00-manifest.md": "Manifest",
    "01-global-rules.md": "Global rules",
    "05-help-system.md": "Help system and EAL mode",
    "02-markdown-output-rules.md": "Markdown output rules",
    "03-launcher.md": "Launcher (menu)",
    "04-router.md": "Router",
    "02-paste-back-rules.md": "Paste-back rules (Draft Desk only)",
    "03-app-session.md": "Session block (Draft Desk only)",
}

CSS = """
body{font:15px/1.45 system-ui,sans-serif;margin:24px;max-width:1500px;color:#1b1b1b}
h1{font-size:22px}h2{font-size:18px;margin-top:32px;border-top:2px solid #ccc;padding-top:12px}
.tag{display:inline-block;padding:1px 8px;border-radius:10px;font-size:12px;margin-left:8px;vertical-align:middle}
.same{background:#e6f4e6}.changed{background:#fff1c2}.app{background:#d9ecff}.lib{background:#f3dede}
table.diff{font:12px/1.35 ui-monospace,Consolas,monospace;border-collapse:collapse;width:100%}
table.diff td{vertical-align:top;white-space:pre-wrap;word-break:break-word;padding:1px 4px}
table.diff th{background:#f0f0f0;font-weight:normal;font-size:12px}
td.diff_header{color:#888;width:3.5em;text-align:right}td.diff_next{width:1.2em}
table.diff td:nth-child(3),table.diff td:nth-child(6){width:46%}
.diff_add{background:#c8f0c8}.diff_chg{background:#ffe9a8}.diff_sub{background:#f6c4c4}
pre.block{font:12px/1.35 ui-monospace,Consolas,monospace;white-space:pre-wrap;padding:8px;border:1px solid #ccc}
pre.appblock{background:#eef6ff}pre.libblock{background:#fbf1f1}
details{margin:6px 0}summary{cursor:pointer;color:#164f86}
table.index{border-collapse:collapse}table.index td,table.index th{border:1px solid #ccc;padding:4px 8px;text-align:left}
.note{color:#555}
"""


def split_parts(text: str) -> list[tuple[str, list[str]]]:
    """Split a built prompt into (name, lines) by its FILE markers. Text before the first
    marker is the header; text between parts (blank lines, section markers) is dropped."""
    parts: list[tuple[str, list[str]]] = []
    current: list[str] = []
    name = "(header)"
    inside = True
    for line in text.splitlines():
        m = FILE_RE.match(line)
        if m:
            if inside and (current or name == "(header)"):
                parts.append((name, current))
            name, current, inside = m.group(1), [], True
            continue
        if END_RE.match(line):
            parts.append((name, current))
            name, current, inside = "", [], False
            continue
        if inside:
            current.append(line)
    if inside and current:
        parts.append((name, current))
    return [(n, ls) for n, ls in parts if n]


def strip_front_matter(lines: list[str]) -> list[str]:
    """Drop a tool block's YAML front matter: the builds renumber menu_number per pack,
    which is not a behaviour difference."""
    if lines and lines[0].strip() == "---":
        for i in range(1, len(lines)):
            if lines[i].strip() == "---":
                return lines[i + 1:]
    return lines


def part_title(name: str, tool_files: set[str]) -> str:
    if name in PART_NAMES:
        return PART_NAMES[name]
    if name in tool_files:
        return f"Tool block ({name})"
    return f"Draft Desk variant block ({name})"


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def diff_table(a: list[str], b: list[str], left: str, right: str) -> str:
    hd = difflib.HtmlDiff(tabsize=2, wrapcolumn=None)
    table = hd.make_table(a, b, left, right, context=True, numlines=2)
    return table.replace(" nowrap=\"nowrap\"", "").replace("&nbsp;", " ")


def compare_parts(left_parts, right_parts, left_label, right_label, tool_files):
    """Pair parts by name and return (html, summary dict)."""
    left = dict(left_parts)
    right = dict(right_parts)
    order = [n for n, _ in right_parts] + [n for n, _ in left_parts if n not in right]
    out, summary = [], {"same": 0, "changed": 0, "right_only": 0, "left_only": 0, "added": 0, "removed": 0}
    for name in order:
        title = esc(part_title(name, tool_files))
        if name in left and name in right:
            a, b = left[name], right[name]
            if name in tool_files:
                a, b = strip_front_matter(a), strip_front_matter(b)
            if a == b:
                summary["same"] += 1
                out.append(f'<h2>{title}<span class="tag same">identical</span></h2>')
                continue
            sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
            added = sum(j2 - j1 for op, i1, i2, j1, j2 in sm.get_opcodes() if op in ("insert", "replace"))
            removed = sum(i2 - i1 for op, i1, i2, j1, j2 in sm.get_opcodes() if op in ("delete", "replace"))
            summary["changed"] += 1
            summary["added"] += added
            summary["removed"] += removed
            out.append(f'<h2>{title}<span class="tag changed">{removed} lines out, {added} lines in</span></h2>')
            out.append(diff_table(a, b, left_label, right_label))
        elif name in right:
            summary["right_only"] += 1
            summary["added"] += len(right[name])
            out.append(f'<h2>{title}<span class="tag app">only in {esc(right_label)}: {len(right[name])} lines</span></h2>')
            out.append(f'<details open><summary>Show the text</summary><pre class="block appblock">{esc(chr(10).join(right[name]))}</pre></details>')
        else:
            summary["left_only"] += 1
            summary["removed"] += len(left[name])
            out.append(f'<h2>{title}<span class="tag lib">only in {esc(left_label)}: {len(left[name])} lines</span></h2>')
            out.append(f'<details><summary>Show the text left out</summary><pre class="block libblock">{esc(chr(10).join(left[name]))}</pre></details>')
    return "\n".join(out), summary


def page(title: str, intro: str, body: str) -> str:
    return (f'<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>{esc(title)}</title>'
            f'<style>{CSS}</style></head><body><p><a href="index.html">All tools</a></p><h1>{esc(title)}</h1>'
            f'<p class="note">{intro}</p>{body}</body></html>')


def load_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def library_mode(out: Path) -> None:
    manifest = load_json(APP / "app_manifest.json")
    singles = {p["code"]: p for p in load_json(SINGLE / "single_tool_manifest.json")["packs"]}
    rows = []
    for t in manifest["tools"]:
        code = t["code"]
        base = t.get("base_code") or code
        lib_file = SINGLE / singles[base]["generated_file"]
        app_file = APP / t["file"]
        lib_parts = [("(library header)" if n == "(header)" else n, ls) for n, ls in split_parts(lib_file.read_text(encoding="utf-8"))]
        app_parts = [("(app header)" if n == "(header)" else n, ls) for n, ls in split_parts(app_file.read_text(encoding="utf-8"))]
        tool_files = {n for n, _ in lib_parts if n.endswith(".md") and n not in PART_NAMES}
        body, s = compare_parts(lib_parts, app_parts, f"Library ({lib_file.name})", f"Draft Desk ({app_file.name})", tool_files)
        name = f"{code.lower()}.html"
        intro = (f"Left: the single-tool library <code>{esc(lib_file.name)}</code>. Right: the Draft Desk chat prompt "
                 f"<code>{esc(app_file.name)}</code>, before Draft Desk fills in the student's settings and writing. "
                 "Front matter of the tool block is ignored (the builds renumber it). Green: added in Draft Desk; red: left out; yellow: changed.")
        (out / name).write_text(page(f"{code} {t['title']}: library and Draft Desk", intro, body), encoding="utf-8")
        rows.append((code, t["title"], base, name, s))
    write_index(out, "Draft Desk prompts compared with the libraries",
                f"Library {esc(manifest.get('prompt_library_version', ''))}. One page per Draft Desk tool. "
                "\"Only in Draft Desk\" parts and changed parts are where Draft Desk may behave differently from the tested library.",
                rows, "Library tool")


def archive_mode(out: Path, old_tag: str, new_tag: str | None) -> None:
    old_dir = APP / "archive" / old_tag
    new_dir = APP / "archive" / new_tag if new_tag else APP
    for d in (old_dir, new_dir):
        if not d.is_dir():
            sys.exit(f"No Draft Desk prompts at {d.relative_to(ROOT)}. Archived tags: "
                     + ", ".join(sorted(p.name for p in (APP / 'archive').iterdir() if p.is_dir())))
    new_label = new_tag or "now"
    rows = []
    for f in sorted(new_dir.glob("*_app.md")):
        old = old_dir / f.name
        old_parts = split_parts(old.read_text(encoding="utf-8")) if old.exists() else []
        new_parts = split_parts(f.read_text(encoding="utf-8"))
        tool_files = {n for n, _ in new_parts + old_parts if n not in PART_NAMES}
        body, s = compare_parts(old_parts, new_parts, old_tag, new_label, tool_files)
        name = f.stem + ".html"
        intro = f"Left: the prompt Draft Desk {esc(old_tag)} shipped. Right: {esc(new_label)}." + ("" if old.exists() else " New tool: nothing to compare with.")
        (out / name).write_text(page(f"{f.stem}: {old_tag} and {new_label}", intro, body), encoding="utf-8")
        rows.append((f.stem, "", "", name, s))
    write_index(out, f"Draft Desk prompts: {old_tag} compared with {new_label}",
                "Chat prompts only (direct prompts differ from them only in their delivery lines).", rows, "")


def write_index(out: Path, title: str, intro: str, rows, base_label: str) -> None:
    head = "<tr><th>Prompt</th>" + (f"<th>{base_label}</th>" if base_label else "") + "<th>Identical parts</th><th>Changed parts</th><th>Only in Draft Desk / new</th><th>Left out</th><th>Lines in</th><th>Lines out</th></tr>"
    trs = []
    for code, ttl, base, name, s in rows:
        trs.append(f'<tr><td><a href="{name}">{esc(code)} {esc(ttl)}</a></td>' + (f"<td>{esc(base)}</td>" if base_label else "")
                   + f'<td>{s["same"]}</td><td>{s["changed"]}</td><td>{s["right_only"]}</td><td>{s["left_only"]}</td><td>{s["added"]}</td><td>{s["removed"]}</td></tr>')
    body = f'<table class="index">{head}{"".join(trs)}</table>'
    (out / "index.html").write_text(
        f'<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>{esc(title)}</title><style>{CSS}</style></head>'
        f'<body><h1>{esc(title)}</h1><p class="note">{intro}</p>{body}</body></html>', encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--from", dest="old", help="compare with the prompts archived for this Draft Desk release, e.g. v0.14.0")
    ap.add_argument("--to", dest="new", help="with --from: a second archived release instead of the current prompts")
    ap.add_argument("--out", default=str(ROOT / "dist" / "prompt-diffs"), help="output folder (default dist/prompt-diffs)")
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    if args.new and not args.old:
        sys.exit("--to needs --from")
    if args.old:
        archive_mode(out, args.old, args.new)
    else:
        library_mode(out)
    print(f"Wrote {out / 'index.html'}")


if __name__ == "__main__":
    main()
