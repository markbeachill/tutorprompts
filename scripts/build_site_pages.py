#!/usr/bin/env python3
"""Build/check generated static site pages that are not prompt-library Markdown.

This script generates the task-choice and download/catalogue pages that depend on
`docs/data/tool_index.json`, then normalises the shared site navigation/footer.
Library scripts build Markdown prompt assets; this page script builds static HTML
pages that help users find, choose and download those assets.

Typical use from the repository root:
    python scripts/build_site_pages.py

Check mode:
    python scripts/build_site_pages.py --check
"""
from __future__ import annotations

import argparse
import html
import json
import re
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path
from typing import Sequence

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "docs"
GITHUB_URL = "https://github.com/markbeachill/tutorprompts"
GENERATOR_VERSION = "1.2"

FAMILY_ORDER = ["writing-tutor", "structure-tutor", "academic-thinking", "research-proposal", "study-workflow"]
FAMILY_LABELS = {
    "writing-tutor": "Writing Tutor",
    "structure-tutor": "Structure Tutor",
    "academic-thinking": "Academic Thinking Tutor",
    "research-proposal": "Research Proposal Tutor",
    "study-workflow": "Study Workflow Tutor",
}
FAMILY_NOTES = {
    "writing-tutor": "Routing, sentence clarity, paragraph logic, flow, subject/verb, style, mistake, referencing, paraphrase and quotation tools.",
    "structure-tutor": "Paragraph, whole-draft structure and reverse-outline tools.",
    "academic-thinking": "Argument, evidence, concept, source and critical-thinking tools.",
    "research-proposal": "Research question, methodology, supervisor-review and viva-practice tools.",
    "study-workflow": "Revision planning, tutor-feedback action planning and AI-use records.",
}

CSS_BLOCK = r'''

/* Accessible heading refinement: keep strong hierarchy while reducing tight headline spacing. */
h1 {
  letter-spacing: -0.01em;
  font-weight: 700;
  line-height: 1.18;
}
h2 {
  letter-spacing: 0;
  font-weight: 650;
  line-height: 1.32;
}
body.home h1 {
  letter-spacing: -0.018em;
  font-weight: 720;
  line-height: 1.08;
}
body.home h2 {
  letter-spacing: -0.005em;
  font-weight: 680;
  line-height: 1.2;
}

/* Navigation refresh */
nav a.active,
nav a[aria-current="page"] {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 0.24em;
}

/* Collapsed table catalogue and task chooser. */
.accordion-list {
  display: grid;
  gap: 18px;
  max-width: 100%;
}
.tool-section {
  background: transparent;
  border: 0;
  border-radius: 16px;
  padding: 0;
  max-width: 100%;
}
.tool-section > summary {
  display: flex;
  align-items: center;
  gap: 14px;
  cursor: pointer;
  padding: 18px 20px;
  font-size: clamp(1.08rem, 1.8vw, 1.35rem);
  line-height: 1.25;
  font-weight: 740;
  color: var(--ink);
  list-style: none;
  background: linear-gradient(180deg, rgba(255,255,255,0.96), rgba(248,250,253,0.96));
  border: 1px solid var(--line-strong, var(--line));
  border-radius: 16px;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.06);
}
.tool-section > summary::-webkit-details-marker { display: none; }
.tool-section > summary::before {
  content: "▸";
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.25em;
  height: 1.25em;
  flex: 0 0 auto;
  border-radius: 999px;
  color: #fff;
  background: var(--accent);
  font-size: 0.78em;
  line-height: 1;
}
.tool-section[open] > summary::before { content: "▾"; }
.tool-section > summary:hover {
  border-color: var(--accent);
  transform: translateY(-1px);
}
.tool-section > summary:focus-visible {
  outline: 3px solid rgba(37, 99, 235, 0.32);
  outline-offset: 3px;
}
.tool-section > summary span { flex: 1; }
.tool-section > summary small {
  color: var(--muted);
  font-size: 0.86rem;
  font-weight: 650;
  white-space: nowrap;
}
.tool-section[open] {
  background: rgba(255, 255, 255, 0.48);
  border: 1px solid var(--line);
  padding-bottom: 14px;
}
.tool-section[open] > summary {
  border-bottom-left-radius: 0;
  border-bottom-right-radius: 0;
  border-left: 0;
  border-right: 0;
  border-top: 0;
  box-shadow: none;
}
.tool-section > p,
.tool-section .section-note {
  margin: 14px 18px 10px;
  color: var(--muted);
  max-width: var(--measure);
}
.tool-table-wrap {
  margin: 0 18px 4px;
  overflow-x: auto;
}
table.tool-table {
  width: 100%;
  min-width: 760px;
  margin: 0;
  border-collapse: collapse;
  background: var(--panel);
  table-layout: auto;
}
table.tool-table th,
table.tool-table td {
  vertical-align: top;
}
table.tool-table th {
  font-size: 0.88rem;
  letter-spacing: 0.01em;
}
table.tool-table td {
  font-size: 0.95rem;
  line-height: 1.5;
}
table.tool-table .code-col {
  width: 5rem;
  white-space: nowrap;
}
table.tool-table .links-col {
  min-width: 12rem;
}
table.tools-catalog-table {
  min-width: 980px;
}
table.tools-catalog-table th:nth-child(2),
table.tools-catalog-table .code-col {
  width: 5rem;
}
table.tools-catalog-table th:nth-child(1),
table.tools-catalog-table .tool-col {
  width: 20%;
}
table.tools-catalog-table th:nth-child(3),
table.tools-catalog-table td:nth-child(3) {
  width: auto;
}
table.tools-catalog-table th:nth-child(4),
table.tools-catalog-table .links-col {
  width: 16.5rem;
  min-width: 16.5rem;
}
.tool-code {
  color: var(--accent2);
  font-weight: 760;
}
.compact-links {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.compact-link,
a.compact-link {
  display: inline-block;
  padding: 2px 6px;
  border: 1px solid var(--line-strong, var(--line));
  border-radius: 999px;
  font-size: 0.78rem;
  line-height: 1.35;
  font-weight: 650;
  text-decoration: none;
  background: rgba(255,255,255,0.74);
  white-space: nowrap;
}
.compact-link.download-tool {
  color: var(--accent);
  background: transparent;
}
.download-card .button.small-button:not(.secondary) {
  background: var(--accent);
  color: #fff;
  border-color: var(--accent);
}
.button.small-button,
body.menu .button.small-button {
  padding: 4px 7px;
  border-radius: 7px;
  font-size: 0.82rem;
  line-height: 1.2;
  font-weight: 650;
}
.button.download-tool {
  background: transparent;
  color: var(--accent);
  border-color: var(--line-strong, var(--line));
}
.tool-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  max-width: 100%;
}
.tool-card {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 14px 16px;
  box-shadow: none;
  max-width: 100%;
}
.tool-card h3 {
  margin: 0 0 6px;
  font-size: 1rem;
  line-height: 1.35;
}
.tool-card p {
  font-size: 0.96rem;
  line-height: 1.55;
  margin-bottom: 0.65rem;
}
.tool-actions {
  gap: 7px;
  margin-top: 10px;
}

/* Home layout tune only: keep the existing text and warning structure, but avoid oversized boxes with empty right-hand space. */
body.home .panel:not(#downloads) {
  max-width: var(--measure);
}
body.home .panel.notice {
  max-width: var(--measure);
}
body.home #downloads {
  max-width: 100%;
}
.try-it-callout {
  border-left: 5px solid var(--accent);
}
.try-it-options {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  margin-top: 16px;
}
.try-it-option {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  padding: 16px;
}
.try-it-option h2,
.try-it-option h3 {
  margin-top: 0;
}
.external-note {
  color: var(--muted);
  font-size: 0.94rem;
}



/* Site design pass: full-width home panels and calmer generated page layouts. */
body.home .panel,
body.home .panel:not(#downloads),
body.home .panel.notice {
  max-width: 100%;
}
body.home #try-it-home {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 14px 20px;
}
body.home #try-it-home h2 { margin-bottom: 0; }
body.home #try-it-home .btn-row { margin: 0; }
body.reference.tools-catalogue .reading > section.accordion-list,
body.reference.start-page .reading > section.accordion-list {
  max-width: 100%;
}
body.reference.tools-catalogue .page-intro,
body.reference.start-page .page-intro,
body.reference.download-page .page-intro,
body.reference.try-it-page .page-intro {
  max-width: 100%;
}
body.reference.tools-catalogue .page-intro > *,
body.reference.start-page .page-intro > *,
body.reference.download-page .page-intro > *,
body.reference.try-it-page .page-intro > * {
  max-width: min(900px, 100%);
}
body.reference.tools-catalogue .page-intro .small-note {
  max-width: 100%;
}

table.tools-catalog-table,
table.start-table {
  table-layout: fixed;
}
table.tools-catalog-table {
  min-width: 1120px;
}
table.tools-catalog-table .col-code { width: 5.25rem; }
table.tools-catalog-table .col-tool { width: 18rem; }
table.tools-catalog-table .col-links { width: 19rem; }
table.tools-catalog-table .col-use { width: auto; }
table.start-table {
  min-width: 980px;
}
table.start-table .col-recommended { width: 31%; }
table.start-table .col-links { width: 17rem; }
table.start-table .col-why { width: auto; }
table.tool-table td,
table.tool-table th {
  overflow-wrap: normal;
  word-break: normal;
}
table.tool-table td:nth-child(2),
table.tool-table td:nth-child(3) {
  overflow-wrap: anywhere;
}
.links-col .compact-links {
  min-width: max-content;
}

.try-it-options-three {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.try-it-page .try-it-option p:last-child { margin-bottom: 0; }
.download-page .download-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.download-page .download-card {
  border-top: 5px solid var(--accent);
}
.download-page .download-card:nth-child(3n+2) { border-top-color: var(--accent2); }
.download-page .download-card:nth-child(3n) { border-top-color: #8a5a13; }
.download-page .download-libraries {
  padding-top: 20px;
}
@media (max-width: 860px) {
  .tool-grid, .try-it-options, .try-it-options-three, .download-page .download-grid { grid-template-columns: 1fr; }
  table.tool-table { min-width: 780px; }
  table.tools-catalog-table { min-width: 1120px; }
  table.start-table { min-width: 980px; }
  .tool-section > summary { padding: 16px; }
}


/* Site-width generated catalogue pages and responsive tables.
   These pages should use the same outer frame as Examples, not the full browser width. */
body.reference.tools-catalogue .reading,
body.reference.start-page .reading,
body.reference.download-page .reading {
  width: min(var(--site-width), calc(100% - (var(--page-gutter) * 2)));
  max-width: var(--site-width);
}
body.reference.tools-catalogue .tool-section,
body.reference.start-page .tool-section,
body.reference.download-page .tool-section,
body.reference.tools-catalogue .accordion-list,
body.reference.start-page .accordion-list,
body.reference.download-page .accordion-list,
body.reference.download-page .download-libraries,
body.reference.download-page #individual-tools {
  max-width: 100%;
  width: 100%;
}
body.reference.tools-catalogue .tool-table-wrap,
body.reference.start-page .tool-table-wrap {
  overflow: visible;
  margin: 0 18px 4px;
  max-width: calc(100% - 36px);
}
body.reference.tools-catalogue table.tool-table,
body.reference.start-page table.tool-table {
  min-width: 0;
  width: 100%;
  table-layout: auto;
}
body.reference.tools-catalogue table.tools-catalog-table .col-code { width: 5.25rem; }
body.reference.tools-catalogue table.tools-catalog-table .col-tool { width: 22%; }
body.reference.tools-catalogue table.tools-catalog-table .col-links { width: 18rem; }
body.reference.tools-catalogue table.tools-catalog-table .col-use { width: auto; }
body.reference.start-page table.start-table .col-recommended { width: 28%; }
body.reference.start-page table.start-table .col-links { width: 14rem; }
body.reference.start-page table.start-table .col-why { width: auto; }
body.reference.tools-catalogue table.tool-table td,
body.reference.start-page table.tool-table td {
  overflow-wrap: normal;
  word-break: normal;
}
body.reference.tools-catalogue table.tool-table .use-col,
body.reference.start-page table.tool-table .why-col,
body.reference.start-page table.start-table td:nth-child(2) {
  overflow-wrap: anywhere;
}
body.reference.tools-catalogue .links-col .compact-links,
body.reference.start-page .links-col .compact-links {
  min-width: 0;
  white-space: normal;
}

@media (max-width: 900px) {
  body.reference.tools-catalogue .reading,
  body.reference.start-page .reading,
  body.reference.download-page .reading {
    width: calc(100% - 24px);
    max-width: var(--site-width);
  }
  body.reference.tools-catalogue .tool-table-wrap,
  body.reference.start-page .tool-table-wrap {
    margin: 0 12px 4px;
    max-width: calc(100% - 24px);
    overflow: visible;
  }
  body.reference.tools-catalogue table.tool-table,
  body.reference.start-page table.tool-table,
  body.reference.tools-catalogue table.tools-catalog-table,
  body.reference.start-page table.start-table {
    min-width: 0;
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
  }
  body.reference.tools-catalogue table.tool-table thead,
  body.reference.start-page table.tool-table thead {
    display: none;
  }
  body.reference.tools-catalogue table.tool-table tbody,
  body.reference.start-page table.tool-table tbody,
  body.reference.tools-catalogue table.tool-table tr,
  body.reference.start-page table.tool-table tr,
  body.reference.tools-catalogue table.tool-table td,
  body.reference.start-page table.tool-table td {
    display: block;
    width: 100% !important;
  }
  body.reference.tools-catalogue table.tool-table tr,
  body.reference.start-page table.tool-table tr {
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 12px;
    margin: 0 0 12px;
    overflow: hidden;
  }
  body.reference.tools-catalogue table.tool-table td,
  body.reference.start-page table.tool-table td {
    border: 0;
    border-bottom: 1px solid var(--line);
    padding: 10px 12px;
    white-space: normal;
  }
  body.reference.tools-catalogue table.tool-table td:last-child,
  body.reference.start-page table.tool-table td:last-child {
    border-bottom: 0;
  }
  body.reference.tools-catalogue table.tool-table td::before,
  body.reference.start-page table.tool-table td::before {
    content: attr(data-label);
    display: block;
    color: var(--muted);
    font-size: 0.78rem;
    font-weight: 750;
    letter-spacing: 0.01em;
    margin-bottom: 2px;
  }
  body.reference.tools-catalogue .links-col .compact-links,
  body.reference.start-page .links-col .compact-links {
    align-items: flex-start;
  }
}
'''

@dataclass(frozen=True)
class WritePlan:
    path: Path
    text: str


def rel_prefix(path: Path, docs: Path = DOCS) -> str:
    rel_dir = path.parent.relative_to(docs)
    if str(rel_dir) == ".":
        return ""
    return "../" * len(rel_dir.parts)


def header_html(prefix: str, current: str = "") -> str:
    items = [
        ("Home", prefix + "index.html", "home"),
        ("Where to start?", prefix + "where-to-start/", "start"),
        ("Try It", prefix + "try-it/", "try-it"),
        ("Tools", prefix + "tools/", "tools"),
        ("Examples", prefix + "examples/", "examples"),
        ("Draft Desk", prefix + "draft-desk/", "draft-desk"),
        ("Student Help", prefix + "student-help/", "student-help"),
        ("Guides", prefix + "guides/", "guides"),
        ("Download", prefix + "download/", "download"),
    ]
    lis: list[str] = []
    for label, href, key in items:
        cls = ' class="active" aria-current="page"' if key == current else ""
        lis.append(f'<li><a{cls} href="{href}">{label}</a></li>')
    return (
        '<header><div class="container nav"><a class="brand" href="'
        + prefix
        + 'index.html">AI Personal Tutor Toolkit<small>Structured writing support</small></a><nav><ul>'
        + "".join(lis)
        + "</ul></nav></div></header>"
    )


def footer_html(prefix: str) -> str:
    return (
        '<footer class="footer"><div class="container">'
        '<p>AI Personal Tutor Toolkit. Structured writing support for learning-focused AI use.</p>'
        '<p class="footer-links"><a href="'
        + prefix
        + 'changelog/">Changelog</a> | <a href="'
        + GITHUB_URL
        + '" rel="noopener noreferrer" target="_blank">GitHub</a> | <a href="'
        + prefix
        + 'about.html">About this site</a></p>'
        '<p class="footer-links">From the same family: '
        '<a href="https://markbeachill.github.io/reflectivewriter/">Reflective Writer</a> | '
        '<a href="https://markbeachill.github.io/writing-doctor/">Writing Doctor</a> | '
        '<a href="https://markbeachill.github.io/sports-reporter-tools/">Sports Reporter</a> | '
        '<a href="'
        + prefix
        + 'family/">Compare them</a></p></div></footer>'
    )


def current_for_path(path: Path, docs: Path = DOCS) -> str:
    rel = path.relative_to(docs)
    parts = rel.parts
    if rel.as_posix() in ("index.html", "index.no.html"):
        return "home"
    first = parts[0]
    if first == "where-to-start":
        return "start"
    if first == "try-it":
        return "try-it"
    if first == "tools":
        return "tools"
    if first == "examples":
        return "examples"
    if first == "draft-desk":
        return "draft-desk"
    if first == "student-help":
        return "student-help"
    if first == "guides":
        return "guides"
    if first == "download":
        return "download"
    return ""


def replace_header_footer(text: str, prefix: str, current: str) -> str:
    text = re.sub(r'<header><div class="container nav">.*?</header>', header_html(prefix, current), text, count=1, flags=re.S)
    text = re.sub(r'<footer class="footer">.*?</footer>\s*</footer>', footer_html(prefix), text, flags=re.S)
    text = re.sub(r'<footer class="footer">.*?</footer>', footer_html(prefix), text, flags=re.S)
    return text


def read_tool_data(root: Path = ROOT) -> tuple[list[dict[str, object]], str]:
    path = root / "docs" / "data" / "tool_index.json"
    if not path.exists():
        raise SystemExit("docs/data/tool_index.json is missing. Run python scripts/build_site_data.py first.")
    tooldata = json.loads(path.read_text(encoding="utf-8"))
    tools = list(tooldata.get("tools", []))
    version = str(tooldata.get("release_version") or tooldata.get("prompt_library_version") or tooldata.get("toolkit_version") or "")
    if not tools:
        raise SystemExit("docs/data/tool_index.json does not contain any tools.")
    return tools, version


def example_exists(code: str, docs: Path = DOCS) -> bool:
    return (docs / "examples" / f"example-{code.lower()}.html").exists()


def tool_href(tool: dict[str, object], prefix: str = "../") -> str:
    output = str(tool.get("single_tool_output") or "")
    return prefix + output.replace("docs/", "", 1)


def tool_links(tool: dict[str, object], *, prefix: str = "../") -> str:
    code_raw = str(tool["code"])
    single = html.escape(tool_href(tool, prefix=prefix), quote=True)
    links = [f'<a class="compact-link" href="{single}">Open</a>']
    if example_exists(code_raw):
        links.append(f'<a class="compact-link" href="{prefix}examples/example-{code_raw.lower()}.html">Example</a>')
    links.append(f'<a class="compact-link download-tool" download href="{single}">Download this tool</a>')
    return '<div class="compact-links">' + "".join(links) + "</div>"


def tool_table_rows(tools: Sequence[dict[str, object]], *, prefix: str = "../") -> str:
    rows: list[str] = []
    for tool in tools:
        code = html.escape(str(tool["code"]))
        title = html.escape(str(tool["title"]))
        use_when = html.escape(str(tool.get("master_manifest_description") or tool.get("mini_manifest_description") or tool.get("launcher_description") or ""))
        rows.append(
            "<tr>"
            f'<td class="tool-col" data-label="Tool">{title}</td>'
            f'<td class="code-col" data-label="Code"><strong class="tool-code">{code}</strong></td>'
            f'<td class="use-col" data-label="Use this when…">{use_when}.</td>'
            f'<td class="links-col" data-label="Links">{tool_links(tool, prefix=prefix)}</td>'
            "</tr>"
        )
    return "\n".join(rows)


def tool_table(tools: Sequence[dict[str, object]], *, prefix: str = "../", include_code: bool = True) -> str:
    if include_code:
        head = "<tr><th>Tool</th><th>Code</th><th>Use this when…</th><th>Links</th></tr>"
        body = tool_table_rows(tools, prefix=prefix)
        table_class = "tool-table tools-catalog-table"
        colgroup = '<colgroup><col class="col-tool"><col class="col-code"><col class="col-use"><col class="col-links"></colgroup>'
    else:
        rows: list[str] = []
        for tool in tools:
            code = html.escape(str(tool["code"]))
            title = html.escape(str(tool["title"]))
            why = html.escape(str(tool.get("master_manifest_description") or tool.get("mini_manifest_description") or tool.get("launcher_description") or ""))
            rows.append(
                "<tr>"
                f'<td class="tool-col" data-label="Recommended tool">{title} <span class="tool-code">({code})</span></td>'
                f'<td class="why-col" data-label="Why this tool">{why}.</td>'
                f'<td class="links-col" data-label="Links">{tool_links(tool, prefix=prefix)}</td>'
                "</tr>"
            )
        head = "<tr><th>Recommended tool</th><th>Why this tool</th><th>Links</th></tr>"
        body = "\n".join(rows)
        table_class = "tool-table start-table"
        colgroup = '<colgroup><col class="col-recommended"><col class="col-why"><col class="col-links"></colgroup>'
    return f'<div class="tool-table-wrap"><table class="{table_class}">{colgroup}<thead>{head}</thead><tbody>\n{body}\n</tbody></table></div>'

def tool_card(tool: dict[str, object], *, prefix: str = "../", include_anchor: bool = True) -> str:
    """Compact card used on the Download page only."""
    code_raw = str(tool["code"])
    code = html.escape(code_raw)
    title = html.escape(str(tool["title"]))
    desc = html.escape(str(tool.get("launcher_description") or tool.get("master_manifest_description") or ""))
    single = html.escape(tool_href(tool, prefix=prefix), quote=True)
    ex_link = ""
    if example_exists(code_raw):
        ex_link = f'<a class="button secondary small-button" href="{prefix}examples/example-{code_raw.lower()}.html">Example</a>'
    anchor = f' id="tool-{code}"' if include_anchor else ""
    return f'''<article class="tool-card"{anchor}>
<h3>{title} <span class="tool-code">({code})</span></h3>
<p>{desc}</p>
<div class="actions tool-actions"><a class="button secondary small-button" href="{single}">Open</a><a class="button secondary small-button download-tool" download href="{single}">Download this tool</a>{ex_link}</div>
</article>'''


def build_try_it_page(version: str) -> str:
    chatgpt_url = "https://chatgpt.com/g/g-6a299f950d5c81919e9afe2f8ab56a63-ai-tutor-v4-0"
    gemini_url = "https://gemini.google.com/gem/1mFpS7V97O1uAuIQzXlsUSalJmo8PcxSZ?usp=sharing"
    return f'''<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1" name="viewport"/>
<title>Try It | AI Personal Tutor Toolkit</title>
<meta content="Try a preloaded AI Personal Tutor in ChatGPT or Gemini." name="description"/>
<link href="../style.css" rel="stylesheet"/><link href="../css/aichat.css" rel="stylesheet"/>
</head>
<body class="reference try-it-page">
{header_html("../", "try-it")}
<main><article class="reading"><header class="page-intro">
<p class="kicker">Try It</p>
<h1>Try a preloaded tutor.</h1>
<p class="lead">This is the quickest way to try the toolkit if you already use ChatGPT or Gemini. You do not need to copy prompt files manually.</p>
<p class="small-note">Current website release: <strong>v{html.escape(version)}</strong>. Do not paste private or identifiable student work into external AI platforms unless you have permission and your institution allows it.</p>
</header>
<section class="try-it-options try-it-options-three wide">
<article class="try-it-option"><span class="tag">ChatGPT</span><h2>Custom GPT</h2><p>Open the preloaded AI Tutor in ChatGPT. The tutor will ask what kind of support you need, then guide you to a focused tool.</p><p><a class="button" href="{html.escape(chatgpt_url, quote=True)}" rel="noopener noreferrer" target="_blank">Try in ChatGPT</a></p></article>
<article class="try-it-option"><span class="tag">Gemini</span><h2>Gemini Gem</h2><p>Open the preloaded AI Tutor Gem in Gemini. This is a fast route into the same family of prompt tools.</p><p><a class="button" href="{html.escape(gemini_url, quote=True)}" rel="noopener noreferrer" target="_blank">Try in Gemini</a></p></article>
<article class="try-it-option"><span class="tag">Download</span><h2>Use the files yourself</h2><p>Download the Markdown prompt libraries if you want to inspect, adapt, keep local copies, or use the toolkit in Projects, Gems or custom setups.</p><p><a class="button secondary" href="../download/">Go to Download</a></p></article>
</section>
</article></main>
{footer_html("../")}
</body>
</html>'''

def build_tools_page(tools: list[dict[str, object]], version: str) -> str:
    by_family: dict[str, list[dict[str, object]]] = defaultdict(list)
    for tool in tools:
        by_family[str(tool["family"])].append(tool)
    sections: list[str] = []
    for family in FAMILY_ORDER:
        items = by_family.get(family, [])
        if not items:
            continue
        sections.append(f'''<details class="tool-section" id="{family}">
<summary><span>{html.escape(FAMILY_LABELS[family])}</span><small>{len(items)} tools</small></summary>
<p>{html.escape(FAMILY_NOTES[family])}</p>
{tool_table(items, prefix="../", include_code=True)}
</details>''')
    return f'''<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1" name="viewport"/>
<title>Tools | AI Personal Tutor Toolkit</title>
<meta content="A collapsed catalogue of every tool in the AI Personal Tutor Toolkit." name="description"/>
<link href="../style.css" rel="stylesheet"/><link href="../css/aichat.css" rel="stylesheet"/>
</head>
<body class="reference tools-catalogue">
{header_html("../", "tools")}
<main><article class="reading"><header class="page-intro">
<p class="kicker">Tools</p>
<h1>Browse the tool catalogue.</h1>
<p class="lead">Tool names explain what each tool does. Codes stay visible as stable handles so you can return to the same tool later.</p>
<p class="small-note">Current release version: <strong>v{html.escape(version)}</strong>.</p>
</header>
<section class="accordion-list wide">
{"".join(sections)}
</section>
</article></main>
{footer_html("../")}
</body>
</html>'''


def build_where_to_start_page(tools: list[dict[str, object]]) -> str:
    by_code = {str(tool["code"]): tool for tool in tools}
    def table_for(codes: Sequence[str]) -> str:
        return tool_table([by_code[code] for code in codes if code in by_code], prefix="../", include_code=False)
    groups = [
        ("choose-writing-tool", "I have writing but I am not sure which Writing Tutor tool fits", "Start here when the problem is local — a sentence, a few sentences or one paragraph — but the student cannot tell whether they need clarity, paragraph logic, flow, grammar terms, source use or mistake feedback.", ["WT1"]),
        ("improve-draft", "I want to improve a sentence, paragraph or draft", "Use these when the student has existing writing and wants focused feedback rather than a replacement draft.", ["WT2", "WT3", "WT6", "ST1"]),
        ("understand-feedback", "I want to understand feedback", "Use these when the student has comments, marks or tutor feedback and needs to turn it into revision moves.", ["SW2", "SW1", "WT4"]),
        ("fix-mistake", "I want to fix a recurring mistake", "Use this when a student keeps making the same kind of mistake and needs a micro-lesson or tutor lesson material.", ["WT5", "WT4"]),
        ("flow-coherence", "I want my paragraph to flow better", "Use these when the sentences are mostly understandable but the paragraph feels jumpy, disjointed or hard to follow between sentences.", ["WT9", "WT3", "ST1"]),
        ("subjects-verbs", "I need help finding subjects and verbs", "Use this when grammar terms are getting in the way, or when the student cannot reliably identify subjects, verbs, objects or actor/subject gaps in their own sentences.", ["WT10", "WT2", "WT9"]),
        ("check-paraphrasing", "I want to check paraphrasing, quotations or referencing", "Use these when source use, attribution, quotations, referencing or too-close paraphrase are the main issue.", ["WT7", "WT8", "AT8"]),
        ("plan-structure", "I want to plan or structure an assignment", "Use these when the shape of the argument, paragraph sequence or whole draft needs attention.", ["ST2", "ST4", "AT1", "AT2"]),
        ("reverse-outline", "I want to reverse-outline a draft", "Use this to create a private diagnostic map of what each paragraph is doing. It is a revision aid, not submitted writing.", ["ST4", "ST1"]),
        ("evaluate-sources", "I want to evaluate sources or evidence", "Use these when the problem is source quality, source use, evidence gaps or critical engagement.", ["AT8", "AT4", "AT6"]),
        ("think-critically", "I want to challenge or deepen my argument", "Use these when the draft needs more analysis, counterargument, conceptual clarity or critical pressure.", ["AT3", "AT5", "AT7", "AT9", "AT10"]),
        ("research-proposal", "I want help with a research proposal", "Use these for research questions, methodology fit, supervisor-style review, viva practice and topic development.", ["RP1", "RP2", "RP3", "RP4", "RP5"]),
        ("reflect-plan", "I want to reflect, plan revision or record AI use", "Use these when the student needs a plan, a record of AI use, or a workflow for acting on feedback.", ["SW1", "SW2", "SW3"]),
        ("test-tutor", "I want to test or verify the toolkit", "Use the testing guide and source material rather than a student-facing tool.", []),
    ]
    sections: list[str] = []
    for slug, title, desc, codes in groups:
        if codes:
            content = table_for(codes)
        else:
            content = '''<div class="tool-table-wrap"><table class="tool-table start-table"><colgroup><col class="col-recommended"><col class="col-why"><col class="col-links"></colgroup><thead><tr><th>Situation</th><th>Recommended route</th><th>Links</th></tr></thead><tbody>
<tr><td data-label="Situation">You want to check whether a tutor behaves as a learning-support tool rather than an answer machine.</td><td data-label="Recommended route">Use the testing, deployment-check and source-material guide pages.</td><td class="links-col" data-label="Links"><div class="compact-links"><a class="compact-link" href="../testing.html">Testing</a><a class="compact-link" href="../guides/">Guides</a><a class="compact-link" href="../source-material/">Source material</a></div></td></tr>
</tbody></table></div>'''
        sections.append(f'''<details class="tool-section" id="{slug}">
<summary><span>{html.escape(title)}</span></summary>
<p>{html.escape(desc)}</p>
{content}
</details>''')
    return f'''<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1" name="viewport"/>
<title>Where to start? | AI Personal Tutor Toolkit</title>
<meta content="A task-based guide to choosing the right AI Personal Tutor Toolkit tool." name="description"/>
<link href="../style.css" rel="stylesheet"/><link href="../css/aichat.css" rel="stylesheet"/>
</head>
<body class="reference start-page">
{header_html("../", "start")}
<main><article class="reading"><header class="page-intro">
<p class="kicker">Where to start?</p>
<h1>Choose a tool by what you want to do.</h1>
<p class="lead">Start with the problem you have, not the tool code. Codes are included as stable handles so you can come back to the same tool later.</p>
</header>
<section class="panel wide"><h2>Unsure where to begin?</h2><p>Use <a href="../try-it/">Try It</a> first if you want the quickest route into the toolkit. It opens a preloaded tutor in ChatGPT or Gemini, so you do not need to choose or copy prompt files before starting.</p><p>Use <a href="../download/">Download</a> if you want the prompt files, want to use them in a Project, Gem or custom setup, or want to inspect and adapt the toolkit.</p></section>
<section class="accordion-list wide">
{"".join(sections)}
</section>
</article></main>
{footer_html("../")}
</body>
</html>'''


def build_download_page(tools: list[dict[str, object]], version: str) -> str:
    by_family: dict[str, list[dict[str, object]]] = defaultdict(list)
    for tool in tools:
        by_family[str(tool["family"])].append(tool)
    libraries = [
        ("Master Library", "All tools in one prompt. Best when you want the full toolkit in one place and your AI setup handles long prompts reliably.", "../prompt-libraries/latest/ai_personal_tutor_master_library.md"),
        ("All mini libraries ZIP", "All five focused mini-library files in one ZIP. Best when you want smaller prompts but still want every family available.", "../prompt-libraries/latest/ai_personal_tutor_mini_libraries.zip"),
        ("Writing Tutor Library", "A smaller focused pack for sentences, paragraphs, style, mistakes, flow, subject/verb parsing, referencing, paraphrase and quotation support.", "../prompt-libraries/latest/01_writing_tutor_library.md"),
        ("Structure Tutor Library", "A smaller focused pack for paragraph structure, whole-draft structure, meaning review and reverse outlining.", "../prompt-libraries/latest/02_structure_tutor_library.md"),
        ("Academic Thinking Tutor Library", "A smaller focused pack for argument, evidence, concepts, source reliability and critical challenge.", "../prompt-libraries/latest/03_academic_thinking_tutor_library.md"),
        ("Research Proposal Tutor Library", "A smaller focused pack for research questions, methods, supervisor review, viva practice and topic brainstorming.", "../prompt-libraries/latest/04_research_proposal_tutor_library.md"),
        ("Study Workflow Tutor Library", "A smaller focused pack for revision planning, feedback-to-action and AI-use records.", "../prompt-libraries/latest/05_study_workflow_tutor_library.md"),
    ]
    lib_cards = []
    for title, desc, href in libraries:
        lib_cards.append(f'''<article class="tool-card download-card"><h3>{html.escape(title)}</h3><p>{html.escape(desc)}</p><div class="actions tool-actions"><a class="button secondary small-button" href="{href}">Open file</a><a class="button small-button" download href="{href}">Download</a></div></article>''')
    individual_sections = []
    for family in FAMILY_ORDER:
        items = by_family.get(family, [])
        if not items:
            continue
        individual_sections.append(f'''<details class="tool-section" id="{family}-downloads">
<summary><span>{html.escape(FAMILY_LABELS[family])} single-tool downloads</span><small>{len(items)} tools</small></summary>
<div class="tool-grid">{"".join(tool_card(tool, prefix="../", include_anchor=False) for tool in items)}</div>
</details>''')
    return f'''<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1" name="viewport"/>
<title>Download | AI Personal Tutor Toolkit</title>
<meta content="Download complete prompt libraries, mini libraries and individual tool files." name="description"/>
<link href="../style.css" rel="stylesheet"/><link href="../css/aichat.css" rel="stylesheet"/>
</head>
<body class="reference download-page">
{header_html("../", "download")}
<main><article class="reading"><header class="page-intro">
<p class="kicker">Download</p>
<h1>Download prompt libraries and individual tools.</h1>
<p class="lead">Download the prompt files if you want to use the toolkit in your own AI setup, keep local copies, inspect the instructions, or adapt the toolkit for a course or workflow.</p>
<p class="small-note">Current release version: <strong>v{html.escape(version)}</strong>.</p>
</header>
<section class="panel wide"><h2>Which file should I download?</h2><p>Use <a href="../try-it/">Try It</a> instead if you simply want the quickest way to test the toolkit in ChatGPT or Gemini.</p><p>If you want the files, choose by what your AI setup can handle:</p><ul><li>On a <strong>free plan</strong>, limited plan, or setup that struggles with long prompts: choose a <strong>mini-library</strong> or <strong>single-tool prompt</strong>. These are smaller and are usually more reliable on lighter setups.</li><li>On a <strong>paid plan</strong> or setup that handles long prompts reliably: choose the <strong>master library</strong> if you want every tool in one prompt.</li><li>If you want to inspect, adapt or reuse the toolkit in Projects, Gems or custom setups: download the files and choose the size that best fits your setup.</li></ul><p class="small-note">This is guidance, not a rule. The real question is whether your AI setup handles long prompts reliably.</p></section>
<section class="panel wide download-libraries"><h2>Prompt-library downloads</h2><div class="tool-grid download-grid">{"".join(lib_cards)}</div></section>
<section class="panel wide" id="individual-tools"><h2>Individual tool downloads</h2><p>Use a single-tool file when you only need one focused tool, or when your AI plan struggles with long prompt files.</p><div class="accordion-list">{"".join(individual_sections)}</div></section>
</article></main>
{footer_html("../")}
</body>
</html>'''

def build_examples_index_page(tools: list[dict[str, object]]) -> str:
    by_family: dict[str, list[dict[str, object]]] = defaultdict(list)
    for tool in tools:
        by_family[str(tool["family"])].append(tool)
    rows: list[str] = []
    for family in FAMILY_ORDER:
        items = by_family.get(family, [])
        if not items:
            continue
        rows.append(f'<tr><th colspan="4">{html.escape(FAMILY_LABELS[family])}</th></tr>')
        for tool in items:
            code = str(tool["code"])
            title = html.escape(str(tool["title"]))
            if example_exists(code):
                status = "Example page available"
                link = f'<a href="example-{code.lower()}.html">Open example</a>'
            else:
                status = "Example to follow"
                link = "—"
            rows.append(
                "<tr>"
                f"<td>{title}</td>"
                f"<td>{html.escape(code)}</td>"
                f"<td>{html.escape(status)}</td>"
                f"<td>{link}</td>"
                "</tr>"
            )
    return f'''<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1" name="viewport"/>
<title>Examples | AI Personal Tutor Toolkit</title>
<meta content="Example and placeholder pages for AI Personal Tutor Toolkit tools." name="description"/>
<link href="../style.css" rel="stylesheet"/><link href="../css/aichat.css" rel="stylesheet"/>
</head>
<body class="reference examples-page">
{header_html("../", "examples")}
<main><article class="reading"><header class="page-intro"><p class="kicker">Examples</p><h1>Toolkit examples.</h1><p class="lead">Example pages show what tool use can look like in practice. Some tools have full examples; others are listed while examples are prepared.</p></header>
<section>
<h2>Example pages</h2>
<table>
<thead><tr><th>Tool</th><th>Code</th><th>Status</th><th>Example page</th></tr></thead>
<tbody>
{"".join(rows)}
</tbody>
</table>
</section>
<section>
<h2>Ready to try a tool?</h2>
<div class="btn-row"><a class="button" href="../try-it/">Try a preloaded tutor</a><a class="button secondary" href="../where-to-start/">Find the right tool</a><a class="button secondary" href="../tools/">Browse all tools</a></div>
</section>
</article></main>
{footer_html("../")}
</body>
</html>'''

def normalise_css(css: str) -> str:
    # Remove previous generated navigation/tool-page CSS block(s) before appending the current one.
    # Older builds appended some layout blocks before the main generated marker, so remove those
    # explicitly as well. The current generated block starts with the accessible heading marker.
    css = re.sub(
        r"\n/\* Full-width generated catalogue pages and responsive tables\..*?(?=\n/\* Accessible heading refinement:|\n/\* Site-width generated catalogue pages|\Z)",
        "\n",
        css,
        flags=re.S,
    )
    css = re.sub(
        r"\n/\* Site-width generated catalogue pages and responsive tables\..*?(?=\n/\* Accessible heading refinement:|\Z)",
        "\n",
        css,
        flags=re.S,
    )
    marker = "\n/* Accessible heading refinement:"
    idx = css.find(marker)
    if idx != -1:
        css = css[:idx]
    css = re.sub(r"\n/\* Navigation refresh \*/.*", "\n", css, flags=re.S)
    css = re.sub(r"h1 \{\n  font-size: clamp\(1\.7rem, 3vw, 2\.2rem\);\n  line-height: [^;]+;\n  margin: 0 0 8px;\n  letter-spacing: [^;]+;\n  font-weight: [^;]+;\n\}", "h1 {\n  font-size: clamp(1.7rem, 3vw, 2.2rem);\n  line-height: 1.18;\n  margin: 0 0 8px;\n  letter-spacing: -0.01em;\n  font-weight: 700;\n}", css)
    css = re.sub(r"h2 \{\n  font-size: clamp\(1\.08rem, 1\.35vw, 1\.18rem\);\n  line-height: [^;]+;\n  margin: 28px 0 7px;\n  letter-spacing: [^;]+;\n  font-weight: [^;]+;\n\}", "h2 {\n  font-size: clamp(1.08rem, 1.35vw, 1.18rem);\n  line-height: 1.32;\n  margin: 28px 0 7px;\n  letter-spacing: 0;\n  font-weight: 650;\n}", css)
    css = re.sub(r"body\.home h1 \{\n  font-size: clamp\(2\.1rem, 5vw, 4\.5rem\);\n  line-height: [^;]+;\n  margin: 0 0 16px;\n  letter-spacing: [^;]+;\n  font-weight: [^;]+;\n\}", "body.home h1 {\n  font-size: clamp(2.1rem, 5vw, 4.5rem);\n  line-height: 1.08;\n  margin: 0 0 16px;\n  letter-spacing: -0.018em;\n  font-weight: 720;\n}", css)
    css = re.sub(r"body\.home h2 \{\n  font-size: clamp\(1\.45rem, 3vw, 2\.05rem\);\n  margin: 0 0 12px;\n  letter-spacing: [^;]+;\n  line-height: [^;]+;\n  font-weight: [^;]+;\n\}", "body.home h2 {\n  font-size: clamp(1.45rem, 3vw, 2.05rem);\n  margin: 0 0 12px;\n  letter-spacing: -0.005em;\n  line-height: 1.2;\n  font-weight: 680;\n}", css)
    return css.rstrip() + CSS_BLOCK + "\n"


def insert_try_it_home_callout(text: str) -> str:
    """Add the compact home-page Try It callout without duplicating it."""
    text = re.sub(
        r'<section class="panel notice try-it-callout" id="try-it-home">.*?</section>',
        '',
        text,
        flags=re.S,
    )
    callout = '''<section class="panel notice try-it-callout" id="try-it-home"><span class="tag">Fastest start</span><h2>Try the tutor now</h2><p>Open a preloaded tutor in ChatGPT or Gemini without copying prompt files manually.</p><div class="btn-row"><a class="button" href="try-it/">Try the tutor now</a><a class="button secondary" href="download/">Download the prompt libraries</a></div></section>'''
    marker = '<div class="container"><section class="panel" id="downloads">'
    if marker in text:
        return text.replace(marker, '<div class="container">' + callout + '<section class="panel" id="downloads">', 1)
    return text


def build_plan(root: Path = ROOT) -> list[WritePlan]:
    docs = root / "docs"
    tools, version = read_tool_data(root)
    planned: dict[Path, str] = {
        docs / "tools" / "index.html": build_tools_page(tools, version),
        docs / "where-to-start" / "index.html": build_where_to_start_page(tools),
        docs / "try-it" / "index.html": build_try_it_page(version),
        docs / "download" / "index.html": build_download_page(tools, version),
        docs / "examples" / "index.html": build_examples_index_page(tools),
    }
    for path in sorted(docs.rglob("*.html")):
        text = planned.get(path)
        if text is None:
            text = path.read_text(encoding="utf-8", errors="ignore")
        if '<header><div class="container nav">' not in text and '<footer class="footer">' not in text:
            continue
        prefix = rel_prefix(path, docs)
        current = current_for_path(path, docs)
        planned[path] = replace_header_footer(text, prefix, current)
    home = docs / "index.html"
    if home in planned:
        text = planned[home]
        replacements = {
            'href="tools/writing-tutor.html"': 'href="tools/#writing-tutor"',
            'href="tools/structure-tutor.html"': 'href="tools/#structure-tutor"',
            'href="tools/academic-thinking.html"': 'href="tools/#academic-thinking"',
            'href="tools/research-proposal.html"': 'href="tools/#research-proposal"',
            'href="tools/study-workflow.html"': 'href="tools/#study-workflow"',
            'href="tools/single-tools.html"': 'href="download/#individual-tools"',
        }
        for old, new in replacements.items():
            text = text.replace(old, new)
        text = re.sub(r"Current toolkit version:\s*<strong>Prompt libraries v[0-9]+(?:\.[0-9]+)*</strong>", f"Current toolkit version: <strong>Prompt libraries v{version}</strong>", text)
        text = insert_try_it_home_callout(text)
        text = re.sub(r'<section class="panel"><h2>Help, guides and testing</h2>.*?</section>', '', text, flags=re.S)
        planned[home] = text
    css_path = docs / "style.css"
    if css_path.exists():
        planned[css_path] = normalise_css(css_path.read_text(encoding="utf-8", errors="ignore"))
    from check_labels import apps
    web = apps["tutor-web"]["labels"]
    desktop = apps["tutor-desktop"]["labels"]
    desk = docs / "draft-desk"
    planned[desk / "js/catalogue.js"] = "window.PRODUCT_CATALOGUE = " + json.dumps(apps, ensure_ascii=False, indent=2) + ";\n"
    page = desk / "index.html"
    content = planned.get(page, page.read_text(encoding="utf8"))
    for anchor, title in [('href="app.html"', web["open-app"]), ('data-installer href="#desktop"', "Download " + desktop["app-name"])]:
        content = re.sub(re.escape(anchor)+r'>[^<]*</a>', lambda _: anchor+'>'+html.escape(title)+'</a>', content)
    planned[page] = content
    planned[root / "desktop/display-name.json"] = json.dumps(desktop["app-name"], ensure_ascii=False)+"\n"
    return [WritePlan(path, text) for path, text in sorted(planned.items(), key=lambda item: item[0].as_posix())]


def write_plans(plans: Sequence[WritePlan], *, dry_run: bool = False) -> list[Path]:
    changed: list[Path] = []
    for plan in plans:
        old = plan.path.read_text(encoding="utf-8", errors="ignore") if plan.path.exists() else ""
        if old != plan.text:
            changed.append(plan.path)
            if not dry_run:
                plan.path.parent.mkdir(parents=True, exist_ok=True)
                plan.path.write_text(plan.text, encoding="utf-8", newline="\n")
    return changed


def check_plans(plans: Sequence[WritePlan]) -> int:
    stale: list[Path] = []
    for plan in plans:
        old = plan.path.read_text(encoding="utf-8", errors="ignore") if plan.path.exists() else ""
        if old != plan.text:
            stale.append(plan.path)
    if stale:
        print("Generated site pages are out of date:", file=sys.stderr)
        for path in stale[:50]:
            print(f"  - {path.relative_to(ROOT).as_posix()}", file=sys.stderr)
        if len(stale) > 50:
            print(f"  ... and {len(stale) - 50} more", file=sys.stderr)
        print("Run: python scripts/build_site_pages.py", file=sys.stderr)
        return 1
    print("Generated site pages are up to date.")
    return 0


def validate() -> int:
    required = [DOCS / "tools" / "index.html", DOCS / "where-to-start" / "index.html", DOCS / "try-it" / "index.html", DOCS / "download" / "index.html", DOCS / "style.css"]
    missing = [path for path in required if not path.exists()]
    if missing:
        print("Missing generated site page output(s):", file=sys.stderr)
        for path in missing:
            print(f"  - {path.relative_to(ROOT).as_posix()}", file=sys.stderr)
        return 1
    return 0


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Build/check generated static site pages.")
    parser.add_argument("--check", action="store_true", help="Do not write files; fail if generated site pages are stale.")
    parser.add_argument("--validate", action="store_true", help="Validate required generated page outputs exist.")
    parser.add_argument("--dry-run", action="store_true", help="List files that would change without writing anything.")
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    if args.validate:
        rc = validate()
        if rc:
            return rc
    plans = build_plan(ROOT)
    if args.check:
        return check_plans(plans)
    changed = write_plans(plans, dry_run=args.dry_run)
    label = "Would update" if args.dry_run else "Updated"
    print(f"{label} {len(changed)} generated site page/style file(s).")
    for path in changed:
        print(f"  - {path.relative_to(ROOT).as_posix()}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
