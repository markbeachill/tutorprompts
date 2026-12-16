#!/usr/bin/env python3
"""Build AI Personal Tutor prompt libraries from source blocks.

Package Generator v1.5

v1.5 keeps the public prompt-library outputs behaviourally unchanged by default,
and adds distribution polish for single-tool packs: generated README/index,
JSON manifest, deterministic ZIP entries and stronger checks.
A single-tool pack is generated from the same canonical metadata and source tool block
as the master/mini/custom packs, so the visible menu, router and local menu number stay
in sync. The --ci command runs the no-write checks intended for GitHub Actions.

v1.1 improves stale-output diagnostics. If generated prompt-library files differ
mainly because the repository has been prepared for a newer toolkit version but
src/release.yml still contains an older version, the check now prints a targeted
release-metadata hint instead of only a raw diff.

The default build still builds only the master library and five mini-libraries.
Custom packs and single-tool packs are built explicitly with --custom-pack,
--include-custom, --single-tool or --include-single-tools.

Run from the repository root:
    python scripts/build_prompt_libraries.py

Check mode:
    python scripts/build_prompt_libraries.py --check

List packs:
    python scripts/build_prompt_libraries.py --list-packs

Validate without writing files:
    python scripts/build_prompt_libraries.py --validate

Build one custom pack:
    python scripts/build_prompt_libraries.py --custom-pack src/prompt-library/custom-packs/example-first-year-writing-support.yml

Build core packs plus every custom pack in src/prompt-library/custom-packs/:
    python scripts/build_prompt_libraries.py --include-custom

Build all single-tool packs and their ZIP:
    python scripts/build_prompt_libraries.py --include-single-tools

Build one single-tool pack by code or stable tool id:
    python scripts/build_prompt_libraries.py --single-tool WT1

CI check used by GitHub Actions:
    python scripts/build_prompt_libraries.py --ci

App prompts (kind: app, src/prompt-library/app-packs/*.yml) are built with the core
packs by default, and checked by --check and --ci. They write one fill-in template
per tool, app_manifest.json and app_prompts.js under docs/prompt-libraries/app/ for
the Draft Desk page (docs/draft-desk/).
"""
from __future__ import annotations

import argparse
import difflib
import hashlib
import io
import json
import re
import sys
import zipfile
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, Iterable, List, Sequence

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src" / "prompt-library"
PACK_DIR = SRC / "packs"
CUSTOM_PACK_DIR = SRC / "custom-packs"
SINGLE_TOOL_OUTPUT_DIR = ROOT / "docs" / "prompt-libraries" / "single-tools"
CUSTOM_OUTPUT_DIR = ROOT / "docs" / "prompt-libraries" / "custom"
HEADER = SRC / "header.md"
TOOL_METADATA = SRC / "tool-metadata.json"
MINI_ZIP = ROOT / "docs" / "prompt-libraries" / "latest" / "ai_personal_tutor_mini_libraries.zip"
SINGLE_TOOL_ZIP = ROOT / "docs" / "prompt-libraries" / "single-tools" / "ai_personal_tutor_single_tool_packs.zip"
SINGLE_TOOL_README = SINGLE_TOOL_OUTPUT_DIR / "README.md"
SINGLE_TOOL_MANIFEST = SINGLE_TOOL_OUTPUT_DIR / "single_tool_manifest.json"
CUSTOM_PACK_ZIP = CUSTOM_OUTPUT_DIR / "ai_personal_tutor_custom_packs.zip"
CUSTOM_PACK_README = CUSTOM_OUTPUT_DIR / "README.md"
RELEASE_YML = ROOT / "src" / "release.yml"
APP_PACK_DIR = SRC / "app-packs"
APP_HEADER = "pack-sections/app/header.md"
APP_SECTIONS = [
    "shared/01-global-rules.md",
    "shared/05-help-system.md",
    "pack-sections/app/02-paste-back-rules.md",
]
APP_SESSION = "pack-sections/app/03-app-session.md"
APP_BUNDLE_NAME = "app_prompts.js"
APP_MANIFEST_NAME = "app_manifest.json"
# The fill-in lines Draft Desk replaces at run time. This list is the contract between
# the generated app templates and docs/draft-desk/ (see project-docs/draft-desk.md).
# Each name must appear exactly once in every app template, as [[NAME]].
APP_FILL_INS = [
    ("ENGLISH_VARIETY", "English variety", "line"),
    ("LEVEL", "Level", "line"),
    ("SUBJECT", "Subject", "line"),
    ("TASK_TYPE", "Task type", "line"),
    ("EAL_MODE", "EAL mode", "line"),
    ("FOCUS", "What the student is worried about", "line"),
    ("SCOPE", "What is being sent", "line"),
    ("RETURN_MODE", "What to bring back", "line"),
    ("BRIEF", "Assignment brief", "block"),
    ("PREVIOUS_TEXT", "Previous version", "block"),
    ("STUDENT_TEXT", "Student writing", "block"),
    ("PREVIOUS_SUMMARY", "Short summary of earlier feedback", "block"),
]
# Request options: parts of an app template that Draft Desk keeps only when the student
# switches them on for one request (all off by default). They sit between whole-line
# markers in app sources (pack-sections/app/ and app-variants/ only, never tools/ or shared/):
#   <!-- OPTION: reply_summary -->
#   ...text for this option only...
#   <!-- END OPTION -->
# Unlike delivery blocks, the generator leaves option blocks in the template, and Draft Desk
# (docs/draft-desk/js/core.js, applyOptions) keeps or drops each one when it fills the
# prompt. With every option off, the filled prompt is the same as one built without them.
# name -> label. See project-docs/draft-desk.md, "Request options".
APP_OPTIONS = {
    "reply_summary": "Ask for a short summary at the end of the reply",
    "previous_summary": "Include a short summary of earlier feedback",
    "paragraph_numbers": "Number the paragraphs ([P1], [P2] ...)",
}
# Fill-ins that sit inside an option block: present only when that option is on.
APP_OPTION_FILL_INS = {"PREVIOUS_SUMMARY": "previous_summary"}
OPTION_BLOCK_RE = re.compile(r"^<!-- OPTION: ([a-z_]+) -->\n(.*?)^<!-- END OPTION -->\n", re.MULTILINE | re.DOTALL)
OPTION_MARKER_RE = re.compile(r"<!-- (?:OPTION: [^>]*|END OPTION) -->")
APP_VARIANT_DIR = SRC / "app-variants"
# Sentence review replies (app variants with review_screen: sentences) sit between these lines.
APP_REVIEW_START = "=== DRAFT DESK SENTENCE REVIEW ==="
APP_REVIEW_END = "=== END DRAFT DESK SENTENCE REVIEW ==="
APP_SUMMARY_START = "=== DRAFT DESK SUMMARY ==="
APP_SUMMARY_END = "=== END DRAFT DESK SUMMARY ==="
# The short summary at the end of a reply (request option reply_summary).
APP_SHORT_SUMMARY_START = "=== DRAFT DESK SHORT SUMMARY ==="
APP_SHORT_SUMMARY_END = "=== END DRAFT DESK SHORT SUMMARY ==="
APP_WRITING_START = "<<<STUDENT WRITING START>>>"
APP_WRITING_END = "<<<STUDENT WRITING END>>>"
# Deliveries: each Draft Desk app prompt is built once for each delivery, from one source.
#   chat   - the student copies the prompt into their own AI chat and pastes the reply back.
#   direct - Draft Desk sends the prompt to an AI service itself and reads the reply.
# Text that applies to one delivery only sits between whole-line markers in app sources
# (pack-sections/app/ and app-variants/ only, never tools/ or shared/):
#   <!-- DELIVERY: direct -->
#   ...lines for the direct prompt only...
#   <!-- END DELIVERY -->
# Everything outside the markers is shared by both prompts, so they cannot drift apart.
APP_DELIVERIES = ("chat", "direct")
DELIVERY_BLOCK_RE = re.compile(r"^<!-- DELIVERY: ([a-z]+) -->\n(.*?)^<!-- END DELIVERY -->\n", re.MULTILINE | re.DOTALL)
DELIVERY_MARKER_RE = re.compile(r"<!-- (?:DELIVERY: [^>]*|END DELIVERY) -->")
# Library-only text: whole-line labels in any source (shared/, tools/, pack sections) around
# text that only makes sense in a prompt library with a menu, such as `prompt`, `create md`,
# the launcher or uploads:
#   <!-- LIBRARY ONLY -->
#   ...text...
#   <!-- END LIBRARY ONLY -->
# Library builds remove only the two label lines, so every library is byte-identical to the
# unlabelled source. Draft Desk app builds remove the labels and the text between them.
LIBRARY_ONLY_BLOCK_RE = re.compile(r"^<!-- LIBRARY ONLY -->\n(.*?)^<!-- END LIBRARY ONLY -->\n", re.MULTILINE | re.DOTALL)
LIBRARY_ONLY_MARKER_RE = re.compile(r"<!-- (?:END )?LIBRARY ONLY -->")
# Tool-mode blocks: the global rules describe all four tool modes, which a library needs
# because it holds many tools. A Draft Desk app prompt holds one tool, so it keeps only the
# block for that tool's mode. Whole-line labels, with the names used for tool_mode:
#   <!-- TOOL MODE: interactive -->
#   ...text for interactive tools...
#   <!-- END TOOL MODE -->
# Library builds remove only the label lines (libraries stay byte-identical).
TOOL_MODES = ("routing_helper", "interactive", "full_review", "tiered_review")
TOOL_MODE_BLOCK_RE = re.compile(r"^<!-- TOOL MODE: ([a-z_]+) -->\n(.*?)^<!-- END TOOL MODE -->\n", re.MULTILINE | re.DOTALL)
TOOL_MODE_MARKER_RE = re.compile(r"<!-- (?:TOOL MODE: [^>]*|END TOOL MODE) -->")
# Direct prompts must not tell the student to copy or paste the reply into Draft Desk.
DIRECT_FORBIDDEN_RE = re.compile(r"\b(?:copy|paste)\b[^.\n]{0,60}\binto Draft Desk|presses Copy", re.IGNORECASE)

MINI_LIBRARY_LATEST = [
    "docs/prompt-libraries/latest/01_writing_tutor_library.md",
    "docs/prompt-libraries/latest/02_structure_tutor_library.md",
    "docs/prompt-libraries/latest/03_academic_thinking_tutor_library.md",
    "docs/prompt-libraries/latest/04_research_proposal_tutor_library.md",
    "docs/prompt-libraries/latest/05_study_workflow_tutor_library.md",
]

FAMILY_ORDER = [
    "writing-tutor",
    "structure-tutor",
    "academic-thinking",
    "research-proposal",
    "study-workflow",
]

MINI_MANIFEST_HEADINGS = {
    "writing-tutor": "Writing and referencing tools",
    "structure-tutor": "Structure tools",
    "academic-thinking": "Academic thinking tools",
    "research-proposal": "Research proposal tools",
    "study-workflow": "Study workflow tools",
}

MASTER_LIBRARY_CHOICES = [
    ("A", "writing-tutor", "Writing Tutor"),
    ("B", "structure-tutor", "Structure Tutor"),
    ("C", "academic-thinking", "Academic Thinking Tutor"),
    ("D", "research-proposal", "Research Proposal Tutor"),
    ("E", "study-workflow", "Study Workflow Tutor"),
]


SECTION_MARKERS = {
    "manifest": "00-manifest.md",
    "launcher": "03-launcher.md",
    "router": "04-router.md",
}

SINGLE_TOOL_SECTIONS = [
    "pack-sections/single-tool/00-manifest.md",
    "shared/01-global-rules.md",
    "shared/05-help-system.md",
    "shared/02-markdown-output-rules.md",
    "pack-sections/single-tool/03-launcher.md",
    "pack-sections/single-tool/04-router.md",
]

REQUIRED_TOOL_FRONT_MATTER = {"id", "tool_code", "title", "type", "menu_number", "run_policy"}


@dataclass(frozen=True)
class ToolMeta:
    id: str
    code: str
    title: str
    family: str
    family_label: str
    master_manifest_description: str
    mini_manifest_description: str
    mini_family_label: str
    launcher_description: str
    tool_mode: str


def read_simple_yaml(path: Path) -> Dict[str, object]:
    """Read the deliberately small pack-manifest YAML subset used by this project.

    This is not a general YAML parser. It supports top-level scalar keys and top-level
    lists only, which keeps the generator dependency-free for Windows/macOS/Linux users.
    """
    data: Dict[str, object] = {}
    current_list: str | None = None
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.rstrip()
        stripped = line.strip()
        if not stripped or stripped.startswith("#"):
            continue
        if not line.startswith(" ") and stripped.endswith(":"):
            current_list = stripped[:-1]
            data[current_list] = []
            continue
        if current_list and line.startswith("  - "):
            data[current_list].append(_unquote(line[4:].strip()))
            continue
        if not line.startswith(" ") and ":" in line:
            key, value = line.split(":", 1)
            data[key.strip()] = _unquote(value.strip())
            current_list = None
            continue
        raise ValueError(f"Unsupported line in {path}: {raw!r}")
    return data


def _unquote(value: str) -> str:
    if len(value) >= 2 and value[0] == value[-1] and value[0] in {'\"', "'"}:
        return value[1:-1]
    return value




def read_release_metadata() -> Dict[str, str]:
    """Read src/release.yml using the generator's deliberately small YAML subset."""
    if not RELEASE_YML.exists():
        return {}
    raw = read_simple_yaml(RELEASE_YML)
    return {str(key): str(value) for key, value in raw.items() if not isinstance(value, list)}


def extract_version_tokens(text: str) -> set[str]:
    """Extract toolkit/prompt/testing version tokens from generated prompt-library text."""
    tokens: set[str] = set()
    patterns = [
        r"^version:\s*v?([0-9]+(?:\.[0-9]+)*)\s*$",
        r"^\*\*Version:\*\*\s*v?([0-9]+(?:\.[0-9]+)*)\s*$",
        r"Toolkit version\s+v?([0-9]+(?:\.[0-9]+)*)",
        r"Prompt-library suite\s+v?([0-9]+(?:\.[0-9]+)*)",
        r"Testing pack\s+v?([0-9]+(?:\.[0-9]+)*)",
        r"prompt-libraries/v([0-9]+(?:\.[0-9]+)*)/",
    ]
    for pattern in patterns:
        for match in re.finditer(pattern, text, flags=re.MULTILINE):
            tokens.add(match.group(1))
    return tokens


def format_version_set(values: set[str]) -> str:
    if not values:
        return "not detected"
    return ", ".join(sorted(values, key=lambda v: [int(part) for part in v.split('.')]))


def print_stale_output_diagnostics(changes: Sequence[str], diffs: Sequence[str], generated_texts: Sequence[tuple[Path, str]] | None = None) -> None:
    """Print consistent stale-output diagnostics for --check and --ci.

    v1.1 adds a targeted hint for the common case where a user has prepared generated
    files for a new release version, but the source release metadata still points at
    the previous version. In that situation the generator correctly tries to rebuild
    back to the old metadata, but the raw diff alone is confusing.
    """
    print("Generated prompt-library files are out of date:", file=sys.stderr)
    for change in changes:
        print(f"  - {change}", file=sys.stderr)

    release = read_release_metadata()
    current_versions: set[str] = set()
    generated_versions: set[str] = set()
    for rel in changes:
        path = ROOT / rel
        if path.suffix.lower() == ".md" and path.exists():
            current_versions.update(extract_version_tokens(path.read_text(encoding="utf-8")))
    for path, text in generated_texts or []:
        generated_versions.update(extract_version_tokens(text))

    if release or current_versions or generated_versions:
        print("\nVersion diagnostic:", file=sys.stderr)
        if release:
            print(
                "  - src/release.yml: "
                f"toolkit_version={release.get('toolkit_version', 'unset')}, "
                f"prompt_library_version={release.get('prompt_library_version', 'unset')}, "
                f"testing_pack_version={release.get('testing_pack_version', 'unset')}, "
                f"release_date={release.get('release_date', 'unset')}",
                file=sys.stderr,
            )
        if current_versions:
            print(f"  - current generated files contain version(s): {format_version_set(current_versions)}", file=sys.stderr)
        if generated_versions:
            print(f"  - rebuilding from source would produce version(s): {format_version_set(generated_versions)}", file=sys.stderr)
        source_versions = {
            value.lstrip("v")
            for key, value in release.items()
            if key.endswith("_version") and value
        }
        if current_versions and source_versions and not current_versions.issubset(source_versions):
            likely = sorted(current_versions - source_versions, key=lambda v: [int(part) for part in v.split('.')])[-1]
            release_date = release.get("release_date", "YYYY-MM-DD")
            print("\nLikely cause:", file=sys.stderr)
            print("  The generated files appear to have been prepared for a version that is not in src/release.yml.", file=sys.stderr)
            print("\nLikely fix from the repository root:", file=sys.stderr)
            print(f"  python scripts\\prepare_toolkit_release.py --version {likely} --date {release_date}", file=sys.stderr)
            print("  python scripts\\build_prompt_libraries.py", file=sys.stderr)
            print("  python scripts\\build_prompt_libraries.py --ci", file=sys.stderr)
        else:
            print("\nLikely fix from the repository root:", file=sys.stderr)
            print("  python scripts\\build_prompt_libraries.py", file=sys.stderr)
            print("  python scripts\\build_prompt_libraries.py --ci", file=sys.stderr)

    if diffs:
        print("\nFirst diff lines:", file=sys.stderr)
        print("\n".join(diffs), file=sys.stderr)


def load_tool_metadata() -> Dict[str, ToolMeta]:
    if not TOOL_METADATA.exists():
        raise FileNotFoundError(f"Missing tool metadata file: {TOOL_METADATA}")
    raw = json.loads(TOOL_METADATA.read_text(encoding="utf-8"))
    tools = raw.get("tools")
    if not isinstance(tools, list):
        raise ValueError(f"{TOOL_METADATA}: expected a top-level 'tools' list")
    by_id: Dict[str, ToolMeta] = {}
    seen_codes: set[str] = set()
    required = {"id", "code", "title", "family", "family_label", "master_manifest_description", "mini_manifest_description", "mini_family_label", "launcher_description", "tool_mode"}
    for item in tools:
        if not isinstance(item, dict):
            raise ValueError(f"{TOOL_METADATA}: every tool entry must be an object")
        missing = sorted(required - set(item))
        if missing:
            raise ValueError(f"{TOOL_METADATA}: tool entry missing {', '.join(missing)}")
        meta = ToolMeta(**{key: str(item[key]) for key in required})
        if meta.id in by_id:
            raise ValueError(f"{TOOL_METADATA}: duplicate tool id {meta.id}")
        if meta.code in seen_codes:
            raise ValueError(f"{TOOL_METADATA}: duplicate tool code {meta.code}")
        if meta.family not in FAMILY_ORDER:
            raise ValueError(f"{TOOL_METADATA}: unknown family {meta.family!r} for {meta.id}")
        if not meta.launcher_description.endswith("."):
            raise ValueError(f"{TOOL_METADATA}: launcher_description for {meta.id} should end with a full stop")
        allowed_tool_modes = {"routing_helper", "interactive", "full_review", "tiered_review"}
        if meta.tool_mode not in allowed_tool_modes:
            raise ValueError(f"{TOOL_METADATA}: unsupported tool_mode {meta.tool_mode!r} for {meta.id}")
        by_id[meta.id] = meta
        seen_codes.add(meta.code)
    return by_id


def resolve_tool_modes(text: str, mode: str | None, where: str) -> str:
    """Keep every tool-mode block (mode None, for libraries) or only the block for one mode
    (Draft Desk app prompts). The label lines are always removed."""
    found: List[str] = []
    def one(match: "re.Match[str]") -> str:
        name, body = match.group(1), match.group(2)
        if name not in TOOL_MODES:
            raise ValueError(f"{where}: unknown TOOL MODE {name!r}; use one of {', '.join(TOOL_MODES)}")
        if TOOL_MODE_MARKER_RE.search(body):
            raise ValueError(f"{where}: TOOL MODE blocks are nested or a closing label is missing")
        found.append(name)
        return body if mode is None or name == mode else ""
    out = TOOL_MODE_BLOCK_RE.sub(one, text)
    if TOOL_MODE_MARKER_RE.search(out):
        raise ValueError(f"{where}: unmatched or malformed TOOL MODE label (labels must be whole lines)")
    if mode is not None and found and mode not in found:
        raise ValueError(f"{where}: no TOOL MODE block for this tool's mode {mode!r}")
    return out


def resolve_library_only(text: str, keep: bool, where: str) -> str:
    """Keep (libraries) or drop (Draft Desk app prompts) the text inside LIBRARY ONLY labels.
    The label lines themselves are always removed."""
    def one(match: "re.Match[str]") -> str:
        body = match.group(1)
        if LIBRARY_ONLY_MARKER_RE.search(body):
            raise ValueError(f"{where}: LIBRARY ONLY labels are nested or a closing label is missing")
        return body if keep else ""
    out = LIBRARY_ONLY_BLOCK_RE.sub(one, text)
    if LIBRARY_ONLY_MARKER_RE.search(out):
        raise ValueError(f"{where}: unmatched or malformed LIBRARY ONLY label (labels must be whole lines)")
    return out


def resolve_deliveries(text: str, delivery: str | None, where: str) -> str:
    """Keep the blocks for one delivery and drop the others. delivery None drops all blocks."""
    def keep(match: "re.Match[str]") -> str:
        name, body = match.group(1), match.group(2)
        if name not in APP_DELIVERIES:
            raise ValueError(f"{where}: unknown delivery {name!r}; use one of {', '.join(APP_DELIVERIES)}")
        if DELIVERY_MARKER_RE.search(body):
            raise ValueError(f"{where}: delivery blocks cannot be nested")
        return body if name == delivery else ""
    out = DELIVERY_BLOCK_RE.sub(keep, text)
    if DELIVERY_MARKER_RE.search(out):
        raise ValueError(f"{where}: unmatched or malformed delivery marker (markers must be whole lines)")
    return out


def option_blocks(text: str, where: str) -> List[tuple[str, str]]:
    """The (name, body) of every request option block in an app template, checked."""
    found: List[tuple[str, str]] = []
    for match in OPTION_BLOCK_RE.finditer(text):
        name, body = match.group(1), match.group(2)
        if name not in APP_OPTIONS:
            raise ValueError(f"{where}: unknown option {name!r}; use one of {', '.join(APP_OPTIONS)}")
        if OPTION_MARKER_RE.search(body):
            raise ValueError(f"{where}: option blocks cannot be nested")
        found.append((name, body))
    if OPTION_MARKER_RE.search(OPTION_BLOCK_RE.sub("", text)):
        raise ValueError(f"{where}: unmatched or malformed option marker (markers must be whole lines)")
    return found


def apply_options(text: str, on: set[str] | frozenset[str] = frozenset()) -> str:
    """What Draft Desk does when it fills a prompt (core.js applyOptions): keep the text of the
    options that are on, drop the rest, and always drop the marker lines."""
    return OPTION_BLOCK_RE.sub(lambda m: m.group(2) if m.group(1) in on else "", text)


def read_source(rel_path: str) -> str:
    path = SRC / rel_path
    if not path.exists():
        raise FileNotFoundError(f"Missing source block: {path}")
    return path.read_text(encoding="utf-8")


def extract_front_matter(block: str, rel_path: str) -> Dict[str, str]:
    """Extract simple YAML-like front matter from a source block.

    The source files use a deliberately small front-matter subset. This parser is
    enough for validation; it is not intended to be a general YAML parser.
    """
    match = re.search(r"^---\n(.*?)\n---\n", block, flags=re.MULTILINE | re.DOTALL)
    if not match:
        raise ValueError(f"{rel_path}: missing front matter block")
    data: Dict[str, str] = {}
    for raw in match.group(1).splitlines():
        if not raw.strip() or raw.startswith("  - ") or raw.startswith(" "):
            continue
        if ":" in raw:
            key, value = raw.split(":", 1)
            data[key.strip()] = _unquote(value.strip())
    return data


def extract_generated_section(text: str, marker_name: str, pack_id: object) -> str:
    """Return the rendered body for a marked generated section."""
    pattern = rf"<!-- FILE: {re.escape(marker_name)} -->\n(.*?)<!-- END FILE -->"
    match = re.search(pattern, text, flags=re.DOTALL)
    if not match:
        raise ValueError(f"Pack {pack_id}: generated output is missing section {marker_name}")
    return match.group(1)


def source_tool_id(rel_path: str) -> str | None:
    if not rel_path.startswith("tools/"):
        return None
    block = read_source(rel_path)
    front_matter = extract_front_matter(block, rel_path)
    tool_id = front_matter.get("id")
    if not tool_id:
        raise ValueError(f"{rel_path}: missing id field in tool front matter")
    return tool_id


def tool_source_paths_by_id() -> Dict[str, str]:
    mapping: Dict[str, str] = {}
    for path in sorted((SRC / "tools").glob("*.md")):
        rel = path.relative_to(SRC).as_posix()
        tool_id = source_tool_id(rel)
        if not tool_id:
            continue
        if tool_id in mapping:
            raise ValueError(f"Duplicate tool source id found: {tool_id}")
        mapping[tool_id] = rel
    return mapping


def tool_id_from_selector(selector: str, metadata: Dict[str, ToolMeta]) -> str:
    selector = str(selector).strip()
    if selector in metadata:
        return selector
    selector_upper = selector.upper()
    matches = [tool.id for tool in metadata.values() if tool.code.upper() == selector_upper]
    if matches:
        return matches[0]
    raise ValueError(f"Unknown tool selector {selector!r}. Use a stable tool id such as clarity-clinic or a code such as WT1.")


def normalise_pack_spec(spec: Dict[str, object], metadata: Dict[str, ToolMeta]) -> Dict[str, object]:
    """Return a pack spec with an explicit tools list.

    Core packs already list source file paths under `tools`. Custom packs may
    instead list user-friendly tool selectors under `include_tools`; each selector
    can be either a stable tool id or a short code such as WT1.
    """
    spec = dict(spec)
    if "tools" in spec:
        return spec
    include = spec.get("include_tools")
    if not isinstance(include, list):
        raise ValueError(f"Pack {spec.get('id')}: expected either tools: or include_tools:")
    source_by_id = tool_source_paths_by_id()
    tool_ids = [tool_id_from_selector(str(item), metadata) for item in include]
    try:
        spec["tools"] = [source_by_id[tool_id] for tool_id in tool_ids]
    except KeyError as exc:
        raise ValueError(f"Pack {spec.get('id')}: no source file found for tool id {exc.args[0]}") from exc
    spec.setdefault("sections", [
        "pack-sections/custom/00-manifest.md",
        "shared/01-global-rules.md",
        "shared/05-help-system.md",
        "shared/02-markdown-output-rules.md",
        "pack-sections/custom/03-launcher.md",
        "pack-sections/custom/04-router.md",
    ])
    spec.setdefault("tool_metadata_mode", "mini")
    spec.setdefault("footer", [])
    pack_id = str(spec.get("id", "custom-pack"))
    safe_id = re.sub(r"[^a-zA-Z0-9_-]+", "_", pack_id).strip("_").lower() or "custom_pack"
    spec.setdefault("latest_output", f"docs/prompt-libraries/custom/{safe_id}.md")
    return spec



def slugify(value: str) -> str:
    safe = re.sub(r"[^a-zA-Z0-9]+", "_", value).strip("_").lower()
    return safe or "pack"


def single_tool_spec(tool: ToolMeta, source_by_id: Dict[str, str]) -> Dict[str, object]:
    """Return an in-memory pack spec for one tool.

    Single-tool packs are generated, not hand-maintained YAML files. This keeps
    them in sync with the canonical source tool block and metadata.
    """
    code = tool.code.lower()
    slug = slugify(tool.title)
    return {
        "id": f"single-{tool.code.lower()}",
        "title": f"{tool.code} — {tool.title} Single-Tool Pack",
        "kind": "single-tool",
        "latest_output": f"docs/prompt-libraries/single-tools/{code}_{slug}.md",
        "sections": SINGLE_TOOL_SECTIONS,
        "tools": [source_by_id[tool.id]],
        "tool_metadata_mode": "mini",
        "footer": [],
    }


def configured_single_tool_specs(metadata: Dict[str, ToolMeta], selector: str | None = None) -> List[Dict[str, object]]:
    source_by_id = tool_source_paths_by_id()
    if selector:
        tool_id = tool_id_from_selector(selector, metadata)
        return [single_tool_spec(metadata[tool_id], source_by_id)]
    # Preserve the canonical order from tool-metadata.json. This avoids lexical sorting
    # problems such as AT10 appearing before AT2.
    return [single_tool_spec(tool, source_by_id) for tool in metadata.values()]

def pack_tool_ids(spec: Dict[str, object], metadata: Dict[str, ToolMeta] | None = None) -> List[str]:
    if metadata is not None:
        spec = normalise_pack_spec(spec, metadata)
    tools = spec.get("tools")
    if not isinstance(tools, list):
        raise ValueError("Pack spec has no tools list")
    ids: List[str] = []
    for rel in tools:
        tool_id = source_tool_id(str(rel))
        if tool_id:
            ids.append(tool_id)
    return ids


def ordered_tool_meta(spec: Dict[str, object], metadata: Dict[str, ToolMeta]) -> List[ToolMeta]:
    ordered: List[ToolMeta] = []
    for tool_id in pack_tool_ids(spec, metadata):
        if tool_id not in metadata:
            raise ValueError(f"Pack {spec.get('id')}: no metadata for tool id {tool_id}")
        ordered.append(metadata[tool_id])
    return ordered


def grouped_tools(tools: Sequence[ToolMeta]) -> List[tuple[str, List[ToolMeta]]]:
    groups: List[tuple[str, List[ToolMeta]]] = []
    for family in FAMILY_ORDER:
        items = [tool for tool in tools if tool.family == family]
        if items:
            groups.append((family, items))
    return groups


def generate_available_tools_table(spec: Dict[str, object], tools: Sequence[ToolMeta]) -> str:
    is_master = spec.get("id") == "master"
    is_custom = str(spec.get("kind", "")).lower() == "custom" or "include_tools" in spec
    groups = grouped_tools(tools) if (is_master or is_custom) else [(tools[0].family, list(tools))]
    lines: List[str] = []
    number = 1
    for family, items in groups:
        heading = items[0].family_label if is_master else items[0].mini_family_label
        if lines:
            lines.append("")
        lines.append(f"**{heading}**")
        lines.append("")
        lines.append("| Menu | Code | ID | Tool title | Use when the student wants to... |")
        lines.append("|---:|---|---|---|---|")
        for tool in items:
            desc = tool.master_manifest_description if is_master else tool.mini_manifest_description
            lines.append(f"| {number} | {tool.code} | {tool.id} | {tool.title} | {desc} |")
            number += 1
    return "\n".join(lines)


def _tool_menu_lines(tools: Sequence[ToolMeta], *, grouped: bool = False, master_numbering: bool = False) -> List[str]:
    """Return visible tool menu lines.

    master_numbering=True preserves the historic full master tool list numbering.
    grouped=True adds family headings before each group.
    Otherwise numbering restarts at 1 for the supplied tool sequence, which is what
    mini-library menus use.
    """
    lines: List[str] = []
    if grouped:
        number = 1
        for _family, items in grouped_tools(tools):
            if lines:
                lines.append("")
            lines.append(f"**{items[0].family_label}**")
            for tool in items:
                lines.append(f"{number}. **{tool.code} — {tool.title}** — {tool.launcher_description}")
                number += 1
        return lines
    for number, tool in enumerate(tools, start=1):
        lines.append(f"{number}. **{tool.code} — {tool.title}** — {tool.launcher_description}")
    return lines


def generate_launcher_menu(spec: Dict[str, object], tools: Sequence[ToolMeta]) -> str:
    is_master = spec.get("id") == "master"
    is_custom = str(spec.get("kind", "")).lower() == "custom" or "include_tools" in spec
    if is_master:
        # The master launcher now shows mini-library choices rather than the full tool list.
        # The full tool list is available through the router when the student asks for `list tools`.
        return "\n".join(
            f"{letter}. **{label}**"
            for letter, _family, label in MASTER_LIBRARY_CHOICES
        )
    if is_custom:
        return "\n".join(_tool_menu_lines(tools, grouped=True))
    return "\n".join(_tool_menu_lines(tools))


def generate_master_full_tool_menu(tools: Sequence[ToolMeta]) -> str:
    return "\n".join(_tool_menu_lines(tools, grouped=True, master_numbering=True))


def generate_master_family_menus(tools: Sequence[ToolMeta]) -> str:
    lines: List[str] = []
    by_family = {family: [tool for tool in tools if tool.family == family] for family in FAMILY_ORDER}
    for letter, family, label in MASTER_LIBRARY_CHOICES:
        items = by_family.get(family, [])
        if not items:
            continue
        if lines:
            lines.append("")
        lines.append(f"### {letter} — {label}")
        lines.extend(_tool_menu_lines(items))
    return "\n".join(lines)

def generate_number_routing_table(tools: Sequence[ToolMeta]) -> str:
    lines = ["| Student choice | Code | Tool ID |", "|---:|---|---|"]
    for number, tool in enumerate(tools, start=1):
        lines.append(f"| {number} | `{tool.code}` | `{tool.id}` |")
    return "\n".join(lines)


def generate_menu_mapping(spec: Dict[str, object], tools: Sequence[ToolMeta]) -> str:
    is_custom = str(spec.get("kind", "")).lower() == "custom" or "include_tools" in spec
    families = {tool.family for tool in tools}
    if is_custom or len(families) > 1:
        heading = "Included tools"
    else:
        heading = tools[0].mini_family_label
    lines = [f"**{heading}**"]
    for number, tool in enumerate(tools, start=1):
        lines.append(f"- `{number}`, `{tool.code}` or `{tool.title}` → run `{tool.id}`")
    return "\n".join(lines) + "\n"


def render_generated_sections(text: str, spec: Dict[str, object], tools: Sequence[ToolMeta]) -> str:
    replacements = {
        "{{PACK_ID}}": str(spec.get("id", "custom-pack")),
        "{{PACK_TITLE}}": str(spec.get("title", spec.get("id", "Custom Prompt Pack"))),
        "{{PACK_KIND}}": str(spec.get("kind", "pack")),
        "{{AVAILABLE_TOOLS_TABLE}}": generate_available_tools_table(spec, tools),
        "{{LAUNCHER_MENU}}": generate_launcher_menu(spec, tools),
        "{{MASTER_FULL_TOOL_MENU}}": generate_master_full_tool_menu(tools) if spec.get("id") == "master" else "",
        "{{MASTER_FAMILY_MENUS}}": generate_master_family_menus(tools) if spec.get("id") == "master" else "",
        "{{NUMBER_ROUTING_TABLE}}": generate_number_routing_table(tools),
        "{{MENU_MAPPING}}": generate_menu_mapping(spec, tools),
    }
    if str(spec.get("kind", "")).lower() == "app":
        release = read_release_metadata()
        replacements.update({
            "{{RELEASE_VERSION}}": release.get("prompt_library_version", release.get("release_version", "")),
            # An app variant (for example WT4-S) runs under its own code and title.
            "{{TOOL_CODE}}": str(spec.get("app_tool_code") or tools[0].code),
            "{{TOOL_TITLE}}": str(spec.get("app_tool_title") or tools[0].title),
            "{{BASE_TOOL_CODE}}": tools[0].code,
            "{{BASE_TOOL_TITLE}}": tools[0].title,
            "{{REVIEW_START}}": APP_REVIEW_START,
            "{{REVIEW_END}}": APP_REVIEW_END,
        })
    for marker, generated in replacements.items():
        text = text.replace(marker, generated)
    if "{{" in text or "}}" in text:
        raise ValueError(f"Unresolved template marker in generated section for pack {spec.get('id')}")
    return text


def mini_tool_metadata(block: str, menu_number: int) -> str:
    """Convert a master tool block to a mini-library block.

    Mini-libraries need local menu numbering, and they do not include the optional
    master_number field. Stable tool identity lives in the tool front matter; pack-
    specific menu_number remains generated during the build.
    """
    block = re.sub(r"^master_number: .*\n", "", block, flags=re.MULTILINE)
    block = re.sub(r"^menu_number: .*\n", f"menu_number: {menu_number}\n", block, count=1, flags=re.MULTILINE)
    return block


def build_pack_from_spec(spec: Dict[str, object], metadata: Dict[str, ToolMeta]) -> tuple[Path, Path | None, str]:
    spec = normalise_pack_spec(spec, metadata)
    required = ["id", "latest_output", "sections", "tools"]
    missing = [key for key in required if key not in spec]
    if missing:
        raise ValueError(f"{pack_file} missing required keys: {', '.join(missing)}")

    sections = spec["sections"]
    tools = spec["tools"]
    footer = spec.get("footer", [])
    mode = str(spec.get("tool_metadata_mode", "master"))
    if not isinstance(sections, list) or not isinstance(tools, list) or not isinstance(footer, list):
        raise ValueError(f"{pack_file}: sections, tools and footer must be lists")

    tool_meta = ordered_tool_meta(spec, metadata)
    if spec.get("header"):
        # App packs replace the library activation header with their own.
        header_text = render_generated_sections(read_source(str(spec["header"])), spec, tool_meta)
    else:
        header_text = HEADER.read_text(encoding="utf-8")
    parts: List[str] = [header_text]
    for rel in sections:
        section = read_source(str(rel))
        section = render_generated_sections(section, spec, tool_meta)
        parts.append(section)

    menu_i = 0
    for rel in tools:
        block = read_source(str(rel))
        if str(rel).startswith("tools/"):
            menu_i += 1
            if mode == "mini":
                block = mini_tool_metadata(block, menu_i)
        elif str(rel).startswith("app-variants/"):
            # App variant blocks follow their base tool block and may use app placeholders.
            block = render_generated_sections(block, spec, tool_meta)
        parts.append(block)
    footer_parts = [render_generated_sections(read_source(str(rel)), spec, tool_meta) for rel in footer]

    output_text = "\n\n\n".join(part.rstrip("\n") for part in parts).rstrip()
    if footer_parts:
        joiner = "\n\n\n" if str(spec.get("kind", "")).lower() == "app" else ""
        output_text += "".join(joiner + part.rstrip("\n") for part in footer_parts)
    output_text += "\n"
    is_app = str(spec.get("kind", "")).lower() == "app"
    output_text = resolve_library_only(output_text, keep=not is_app, where=str(spec.get("id")))
    # An app prompt holds one tool (the first tool block; a variant follows its base tool).
    app_mode = ordered_tool_meta(spec, metadata)[0].tool_mode if is_app else None
    output_text = resolve_tool_modes(output_text, app_mode, str(spec.get("id")))
    if is_app:
        # One app source, one prompt per delivery (see APP_DELIVERIES).
        delivery = str(spec.get("app_delivery", "chat"))
        output_text = resolve_deliveries(output_text, delivery, str(spec.get("id")))
    elif DELIVERY_MARKER_RE.search(output_text):
        # Delivery blocks belong to Draft Desk sources only. A library must never carry one.
        raise ValueError(f"{spec.get('id')}: delivery markers are only allowed in pack-sections/app/ and app-variants/")
    if not is_app and OPTION_MARKER_RE.search(output_text):
        # Request options belong to Draft Desk sources only, like delivery blocks.
        raise ValueError(f"{spec.get('id')}: option markers are only allowed in pack-sections/app/ and app-variants/")
    latest = ROOT / str(spec["latest_output"])
    archive = ROOT / str(spec["archive_output"]) if spec.get("archive_output") else None
    return latest, archive, output_text


def build_pack(pack_file: Path, metadata: Dict[str, ToolMeta]) -> tuple[Path, Path | None, str]:
    return build_pack_from_spec(read_simple_yaml(pack_file), metadata)


def write_if_changed(path: Path, text: str) -> bool:
    old = path.read_text(encoding="utf-8") if path.exists() else None
    if old == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8")
    return True


def expected_manifest_row(number: int, tool: ToolMeta) -> str:
    return f"| {number} | {tool.code} | {tool.id} | {tool.title} |"


def expected_launcher_line(number: int, tool: ToolMeta) -> str:
    return f"{number}. **{tool.code} — {tool.title}** — {tool.launcher_description}"


def expected_master_family_choice(letter: str, label: str) -> str:
    return f"{letter}. **{label}**"


def expected_number_routing_row(number: int, tool: ToolMeta) -> str:
    return f"| {number} | `{tool.code}` | `{tool.id}` |"


def expected_menu_mapping_line(number: int, tool: ToolMeta) -> str:
    return f"- `{number}`, `{tool.code}` or `{tool.title}` → run `{tool.id}`"


def validate_tool_source_metadata(rel_path: str, metadata: Dict[str, ToolMeta]) -> None:
    block = read_source(rel_path)
    fm = extract_front_matter(block, rel_path)
    missing = sorted(REQUIRED_TOOL_FRONT_MATTER - set(fm))
    if missing:
        raise ValueError(f"{rel_path}: missing required front-matter field(s): {', '.join(missing)}")
    if fm.get("type") != "tool":
        raise ValueError(f"{rel_path}: expected type: tool")
    tool_id = fm["id"]
    if tool_id not in metadata:
        raise ValueError(f"{rel_path}: no metadata entry for tool id {tool_id}")
    meta = metadata[tool_id]
    if fm.get("tool_code") != meta.code:
        raise ValueError(f"{rel_path}: tool_code {fm.get('tool_code')!r} does not match metadata code {meta.code!r}")
    if fm.get("title") != meta.title:
        raise ValueError(f"{rel_path}: title {fm.get('title')!r} does not match metadata title {meta.title!r}")
    heading_pattern = rf"^#\s+{re.escape(meta.code)}\s+—\s+{re.escape(meta.title)}(?:\s+v[0-9]+(?:\.[0-9]+)*\s*)?$"
    if not re.search(heading_pattern, block, flags=re.MULTILINE):
        raise ValueError(f"{rel_path}: top heading does not match {meta.code} — {meta.title}")


def validate_rendered_pack_semantics(spec: Dict[str, object], text: str, tools: Sequence[ToolMeta]) -> None:
    pack_id = spec.get("id")
    manifest = extract_generated_section(text, SECTION_MARKERS["manifest"], pack_id)
    launcher = extract_generated_section(text, SECTION_MARKERS["launcher"], pack_id)
    router = extract_generated_section(text, SECTION_MARKERS["router"], pack_id)
    if "<!-- FILE: 05-help-system.md -->" not in text:
        raise ValueError(f"Pack {pack_id}: generated output is missing shared help system section")

    is_master = pack_id == "master"
    is_single = str(spec.get("kind", "")).lower() == "single-tool"
    if is_master:
        if "## Master mini-library choices" not in router:
            raise ValueError(f"Pack {pack_id}: master router is missing mini-library choices")
        if "## Mini-library menus" not in router:
            raise ValueError(f"Pack {pack_id}: master router is missing generated mini-library menus")
        if "## Full tool menu" not in router:
            raise ValueError(f"Pack {pack_id}: master router is missing the generated full tool menu")
        if "| Student choice | Code | Tool ID |" not in router:
            raise ValueError(f"Pack {pack_id}: master router is missing the generated number-routing table header")
        for letter, _family, label in MASTER_LIBRARY_CHOICES:
            expected = expected_master_family_choice(letter, label)
            if expected not in launcher:
                raise ValueError(f"Pack {pack_id}: master launcher missing mini-library choice {letter} / {label}")
        if "list tools" not in launcher or "not sure" not in launcher:
            raise ValueError(f"Pack {pack_id}: master launcher missing list tools or not sure instruction")
    if not is_single and "I'm stuck" not in launcher:
        # header.md lists the "I'm stuck" support line as required launcher content for
        # master, mini-library and custom multi-tool packs.
        raise ValueError(f"Pack {pack_id}: launcher missing the required \"I'm stuck\" support line")
    if not is_master:
        if is_single:
            if "# Single-tool activation" not in launcher:
                raise ValueError(f"Pack {pack_id}: single-tool pack is missing single-tool activation launcher")
            if "Included tool mapping" not in router:
                raise ValueError(f"Pack {pack_id}: single-tool router is missing included tool mapping")
        elif "## Menu mapping" not in router:
            raise ValueError(f"Pack {pack_id}: mini-library router is missing Menu mapping heading")

    for number, tool in enumerate(tools, start=1):
        if expected_manifest_row(number, tool) not in manifest:
            raise ValueError(f"Pack {pack_id}: Available tools table missing row prefix for {number} / {tool.code} / {tool.id}")
        if is_master:
            # The master launcher intentionally shows mini-library choices only. The full tool menu
            # remains generated in the router for `list tools`.
            if expected_launcher_line(number, tool) not in router:
                raise ValueError(f"Pack {pack_id}: full tool menu missing generated line for {number} / {tool.code}")
            expected = expected_number_routing_row(number, tool)
        else:
            if expected_launcher_line(number, tool) not in launcher:
                raise ValueError(f"Pack {pack_id}: launcher menu missing exact generated line for {number} / {tool.code}")
            expected = expected_menu_mapping_line(number, tool)
        if expected not in router:
            raise ValueError(f"Pack {pack_id}: router missing exact generated mapping for {number} / {tool.code} / {tool.id}")

        # Each generated file should contain exactly one tool section for every included tool.
        if len(re.findall(rf"^id:\s*{re.escape(tool.id)}\s*$", text, flags=re.MULTILINE)) != 1:
            raise ValueError(f"Pack {pack_id}: expected exactly one tool section with id {tool.id}")
        if len(re.findall(rf"^tool_code:\s*{re.escape(tool.code)}\s*$", text, flags=re.MULTILINE)) != 1:
            raise ValueError(f"Pack {pack_id}: expected exactly one tool_code {tool.code}")

    # Mini-library and single-tool outputs must not expose menu entries for tools outside the pack.
    if not is_master:
        included = {tool.id for tool in tools}
        for meta in load_tool_metadata().values():
            if meta.id in included:
                continue
            if f"| {meta.code} | {meta.id} |" in manifest:
                raise ValueError(f"Pack {pack_id}: manifest includes excluded tool {meta.code}")
            if f"**{meta.code} — {meta.title}**" in launcher:
                raise ValueError(f"Pack {pack_id}: launcher includes excluded tool {meta.code}")
            if f"`{meta.code}`" in router and f"`{meta.id}`" in router:
                raise ValueError(f"Pack {pack_id}: router appears to include excluded tool {meta.code}")


def validate_mini_zip_contents() -> None:
    if not MINI_ZIP.exists():
        raise FileNotFoundError(f"Mini-library ZIP does not exist: {MINI_ZIP}")
    expected = [Path(rel).name for rel in MINI_LIBRARY_LATEST]
    with zipfile.ZipFile(MINI_ZIP, "r") as zf:
        actual = sorted(zf.namelist())
    if actual != sorted(expected):
        raise ValueError(f"Mini-library ZIP contents differ. Expected {sorted(expected)}, got {actual}")


def build_mini_zip_bytes() -> bytes:
    """Build deterministic mini-library ZIP bytes.

    Python's ZipFile.write() stores source file timestamps, which can make the ZIP
    change even when the Markdown content has not changed. v0.3 writes fixed
    timestamps so --check can reliably detect real changes only.
    """
    buffer = io.BytesIO()
    fixed_time = (2026, 1, 1, 0, 0, 0)
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for rel in MINI_LIBRARY_LATEST:
            path = ROOT / rel
            if not path.exists():
                raise FileNotFoundError(f"Cannot add missing mini-library to ZIP: {path}")
            info = zipfile.ZipInfo(filename=Path(rel).name, date_time=fixed_time)
            info.compress_type = zipfile.ZIP_DEFLATED
            zf.writestr(info, path.read_bytes())
    return buffer.getvalue()


def mini_zip_is_current() -> bool:
    if not MINI_ZIP.exists():
        return False
    return MINI_ZIP.read_bytes() == build_mini_zip_bytes()


def rebuild_mini_zip() -> bool:
    MINI_ZIP.parent.mkdir(parents=True, exist_ok=True)
    before = MINI_ZIP.read_bytes() if MINI_ZIP.exists() else None
    after = build_mini_zip_bytes()
    if before == after:
        return False
    MINI_ZIP.write_bytes(after)
    return True



def expected_single_tool_relpaths(metadata: Dict[str, ToolMeta]) -> List[str]:
    return [Path(str(spec["latest_output"])).name for spec in configured_single_tool_specs(metadata)]


def single_tool_manifest_data(metadata: Dict[str, ToolMeta]) -> Dict[str, object]:
    release = read_release_metadata()
    packs = []
    for spec in configured_single_tool_specs(metadata):
        tools = ordered_tool_meta(spec, metadata)
        tool = tools[0]
        packs.append({
            "code": tool.code,
            "id": tool.id,
            "title": tool.title,
            "family": tool.family,
            "family_label": tool.family_label,
            "generated_file": Path(str(spec["latest_output"])).name,
            "pack_title": str(spec.get("title", "")),
        })
    return {
        "generator_feature": "single-tool-packs",
        "toolkit_version": release.get("toolkit_version", ""),
        "prompt_library_version": release.get("prompt_library_version", ""),
        "release_date": release.get("release_date", ""),
        "pack_count": len(packs),
        "packs": packs,
    }


def build_single_tool_manifest_text(metadata: Dict[str, ToolMeta]) -> str:
    return json.dumps(single_tool_manifest_data(metadata), indent=2, ensure_ascii=False) + "\n"


def build_single_tool_readme_text(metadata: Dict[str, ToolMeta]) -> str:
    release = read_release_metadata()
    version = release.get("prompt_library_version", "")
    lines = [
        "# AI Personal Tutor single-tool packs",
        "",
        "This folder contains generated single-tool prompt packs. Each file contains the shared operating/help rules, a one-tool launcher/router, and one tool instruction block.",
        "",
        f"Prompt-library version: v{version}" if version else "Prompt-library version: not set",
        "",
        "Build all single-tool packs from the repository root with:",
        "",
        "```bash",
        "python scripts/build_prompt_libraries.py --include-single-tools",
        "```",
        "",
        "Check all single-tool packs without writing changes with:",
        "",
        "```bash",
        "python scripts/build_prompt_libraries.py --include-single-tools --check",
        "```",
        "",
        "## Included single-tool packs",
        "",
        "| Code | Tool | Family | Generated file |",
        "|---|---|---|---|",
    ]
    for spec in configured_single_tool_specs(metadata):
        tool = ordered_tool_meta(spec, metadata)[0]
        filename = Path(str(spec["latest_output"])).name
        lines.append(f"| {tool.code} | {tool.title} | {tool.family_label} | `{filename}` |")
    lines.extend([
        "",
        "The ZIP `ai_personal_tutor_single_tool_packs.zip` contains this README, `single_tool_manifest.json`, and all generated single-tool Markdown files.",
    ])
    return "\n".join(lines).rstrip() + "\n"


def rebuild_single_tool_readme(metadata: Dict[str, ToolMeta]) -> bool:
    SINGLE_TOOL_README.parent.mkdir(parents=True, exist_ok=True)
    return write_if_changed(SINGLE_TOOL_README, build_single_tool_readme_text(metadata))


def rebuild_single_tool_manifest(metadata: Dict[str, ToolMeta]) -> bool:
    SINGLE_TOOL_MANIFEST.parent.mkdir(parents=True, exist_ok=True)
    return write_if_changed(SINGLE_TOOL_MANIFEST, build_single_tool_manifest_text(metadata))


def single_tool_readme_is_current(metadata: Dict[str, ToolMeta]) -> bool:
    return SINGLE_TOOL_README.exists() and SINGLE_TOOL_README.read_text(encoding="utf-8") == build_single_tool_readme_text(metadata)


def single_tool_manifest_is_current(metadata: Dict[str, ToolMeta]) -> bool:
    return SINGLE_TOOL_MANIFEST.exists() and SINGLE_TOOL_MANIFEST.read_text(encoding="utf-8") == build_single_tool_manifest_text(metadata)


def build_single_tool_zip_bytes(metadata: Dict[str, ToolMeta]) -> bytes:
    buffer = io.BytesIO()
    fixed_time = (2026, 1, 1, 0, 0, 0)
    specs = configured_single_tool_specs(metadata)
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        readme_info = zipfile.ZipInfo(filename="README.md", date_time=fixed_time)
        readme_info.compress_type = zipfile.ZIP_DEFLATED
        zf.writestr(readme_info, build_single_tool_readme_text(metadata).encode("utf-8"))
        manifest_info = zipfile.ZipInfo(filename="single_tool_manifest.json", date_time=fixed_time)
        manifest_info.compress_type = zipfile.ZIP_DEFLATED
        zf.writestr(manifest_info, build_single_tool_manifest_text(metadata).encode("utf-8"))
        for spec in specs:
            path = ROOT / str(spec["latest_output"])
            if not path.exists():
                raise FileNotFoundError(f"Cannot add missing single-tool pack to ZIP: {path}")
            info = zipfile.ZipInfo(filename=Path(str(spec["latest_output"])).name, date_time=fixed_time)
            info.compress_type = zipfile.ZIP_DEFLATED
            zf.writestr(info, path.read_bytes())
    return buffer.getvalue()


def single_tool_zip_is_current(metadata: Dict[str, ToolMeta]) -> bool:
    if not SINGLE_TOOL_ZIP.exists():
        return False
    return SINGLE_TOOL_ZIP.read_bytes() == build_single_tool_zip_bytes(metadata)


def rebuild_single_tool_zip(metadata: Dict[str, ToolMeta]) -> bool:
    SINGLE_TOOL_ZIP.parent.mkdir(parents=True, exist_ok=True)
    before = SINGLE_TOOL_ZIP.read_bytes() if SINGLE_TOOL_ZIP.exists() else None
    after = build_single_tool_zip_bytes(metadata)
    if before == after:
        return False
    SINGLE_TOOL_ZIP.write_bytes(after)
    return True


def validate_single_tool_zip_contents(metadata: Dict[str, ToolMeta]) -> None:
    if not SINGLE_TOOL_ZIP.exists():
        raise FileNotFoundError(f"Single-tool ZIP does not exist: {SINGLE_TOOL_ZIP}")
    expected = sorted(["README.md", "single_tool_manifest.json"] + expected_single_tool_relpaths(metadata))
    with zipfile.ZipFile(SINGLE_TOOL_ZIP, "r") as zf:
        actual = sorted(zf.namelist())
        if "single_tool_manifest.json" in zf.namelist():
            data = json.loads(zf.read("single_tool_manifest.json").decode("utf-8"))
            if data.get("pack_count") != len(expected_single_tool_relpaths(metadata)):
                raise ValueError("Single-tool ZIP manifest pack_count does not match expected single-tool count")
    if actual != expected:
        raise ValueError(f"Single-tool ZIP contents differ. Expected {expected}, got {actual}")


def custom_pack_files_for_distribution(metadata: Dict[str, ToolMeta]) -> List[Path]:
    """Return generated custom-pack Markdown files that should be included in the custom ZIP."""
    files: List[Path] = []
    if CUSTOM_PACK_DIR.exists():
        for pack_file in sorted(CUSTOM_PACK_DIR.glob("*.yml")):
            spec = normalise_pack_spec(read_simple_yaml(pack_file), metadata)
            files.append(ROOT / str(spec["latest_output"]))
    return files


def build_custom_pack_readme_text(metadata: Dict[str, ToolMeta]) -> str:
    lines = [
        "# AI Personal Tutor custom prompt packs",
        "",
        "This folder contains generated custom packs built from YAML files in `src/prompt-library/custom-packs/`.",
        "Each custom pack includes the shared operating/help rules, the generated menu/router, and the selected tool instructions.",
        "",
        "Build all custom packs from the repository root with:",
        "",
        "```bash",
        "python scripts/build_prompt_libraries.py --include-custom",
        "```",
        "",
        "Check all custom packs without writing changes with:",
        "",
        "```bash",
        "python scripts/build_prompt_libraries.py --include-custom --check",
        "```",
        "",
        "## Included custom packs",
        "",
    ]
    if not CUSTOM_PACK_DIR.exists() or not list(CUSTOM_PACK_DIR.glob("*.yml")):
        lines.append("No custom-pack YAML files were found.")
        return "\n".join(lines).rstrip() + "\n"

    for pack_file in sorted(CUSTOM_PACK_DIR.glob("*.yml")):
        spec = normalise_pack_spec(read_simple_yaml(pack_file), metadata)
        tools = ordered_tool_meta(spec, metadata)
        output = str(spec.get("latest_output", ""))
        lines.extend([
            f"### {spec.get('title', spec.get('id', 'Custom pack'))}",
            "",
            f"- Source YAML: `{pack_file.relative_to(ROOT).as_posix()}`",
            f"- Generated file: `{output}`",
            f"- Tool count: {len(tools)}",
            "- Tools: " + ", ".join(f"{tool.code} — {tool.title}" for tool in tools),
            "",
        ])
    return "\n".join(lines).rstrip() + "\n"


def build_custom_pack_zip_bytes(metadata: Dict[str, ToolMeta]) -> bytes:
    files = custom_pack_files_for_distribution(metadata)
    if not files:
        raise FileNotFoundError(f"No generated custom packs found under {CUSTOM_OUTPUT_DIR}")
    buffer = io.BytesIO()
    fixed_time = (2026, 1, 1, 0, 0, 0)
    with zipfile.ZipFile(buffer, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        readme_text = build_custom_pack_readme_text(metadata)
        info = zipfile.ZipInfo(filename="README.md", date_time=fixed_time)
        info.compress_type = zipfile.ZIP_DEFLATED
        zf.writestr(info, readme_text.encode("utf-8"))
        for path in files:
            if not path.exists():
                raise FileNotFoundError(f"Cannot add missing custom pack to ZIP: {path}")
            info = zipfile.ZipInfo(filename=path.name, date_time=fixed_time)
            info.compress_type = zipfile.ZIP_DEFLATED
            zf.writestr(info, path.read_bytes())
    return buffer.getvalue()


def custom_pack_zip_is_current(metadata: Dict[str, ToolMeta]) -> bool:
    if not CUSTOM_PACK_ZIP.exists():
        return False
    return CUSTOM_PACK_ZIP.read_bytes() == build_custom_pack_zip_bytes(metadata)


def rebuild_custom_pack_readme(metadata: Dict[str, ToolMeta]) -> bool:
    CUSTOM_PACK_README.parent.mkdir(parents=True, exist_ok=True)
    return write_if_changed(CUSTOM_PACK_README, build_custom_pack_readme_text(metadata))


def rebuild_custom_pack_zip(metadata: Dict[str, ToolMeta]) -> bool:
    CUSTOM_PACK_ZIP.parent.mkdir(parents=True, exist_ok=True)
    before = CUSTOM_PACK_ZIP.read_bytes() if CUSTOM_PACK_ZIP.exists() else None
    after = build_custom_pack_zip_bytes(metadata)
    if before == after:
        return False
    CUSTOM_PACK_ZIP.write_bytes(after)
    return True


def validate_custom_pack_zip_contents(metadata: Dict[str, ToolMeta]) -> None:
    if not CUSTOM_PACK_ZIP.exists():
        raise FileNotFoundError(f"Custom-pack ZIP does not exist: {CUSTOM_PACK_ZIP}")
    expected = sorted(["README.md"] + [path.name for path in custom_pack_files_for_distribution(metadata)])
    with zipfile.ZipFile(CUSTOM_PACK_ZIP, "r") as zf:
        actual = sorted(zf.namelist())
    if actual != expected:
        raise ValueError(f"Custom-pack ZIP contents differ. Expected {expected}, got {actual}")

# ---------------------------------------------------------------------------
# App packs (kind: app)
#
# An app pack builds one fill-in template per tool for the Draft Desk web app.
# Each template is assembled from the same global rules, help system and tool
# block as every other pack. The library header, manifest, launcher, router and
# Markdown output rules are replaced by pack-sections/app/. Draft Desk fills the
# [[NAME]] lines at run time, so the generator checks every template carries the
# full fill-in contract exactly once.
# ---------------------------------------------------------------------------

def configured_app_pack_files() -> List[Path]:
    return sorted(APP_PACK_DIR.glob("*.yml")) if APP_PACK_DIR.exists() else []


def app_pack_definition(pack_file: Path) -> Dict[str, object]:
    raw = read_simple_yaml(pack_file)
    if str(raw.get("kind", "")).lower() != "app":
        raise ValueError(f"{pack_file}: app packs must set kind: app")
    for key in ("id", "title", "output_dir", "include_tools"):
        if key not in raw:
            raise ValueError(f"{pack_file}: app pack missing required key {key}")
    if not isinstance(raw["include_tools"], list) or not raw["include_tools"]:
        raise ValueError(f"{pack_file}: include_tools must be a non-empty list")
    return raw


def app_deliveries(app: Dict[str, object]) -> List[str]:
    raw = app.get("deliveries", ["chat"])
    if not isinstance(raw, list) or not raw or raw[0] != "chat":
        raise ValueError(f"app pack {app.get('id')}: deliveries must be a list starting with chat")
    bad = [str(d) for d in raw if d not in APP_DELIVERIES]
    if bad or len(set(raw)) != len(raw):
        raise ValueError(f"app pack {app.get('id')}: deliveries must be distinct values from {', '.join(APP_DELIVERIES)}")
    return [str(d) for d in raw]


def app_delivery_spec(spec: Dict[str, object], delivery: str) -> Dict[str, object]:
    """The chat prompt keeps the original file name; other deliveries add _<delivery>."""
    if delivery == "chat":
        return dict(spec, app_delivery="chat")
    latest = str(spec["latest_output"])
    return dict(spec, app_delivery=delivery, id=f"{spec['id']}-{delivery}",
                latest_output=latest[: -len("_app.md")] + f"_app_{delivery}.md")


def app_tool_spec(app: Dict[str, object], tool: ToolMeta, source_by_id: Dict[str, str], variant: Dict[str, str] | None = None) -> Dict[str, object]:
    output_dir = str(app["output_dir"]).rstrip("/")
    code = variant["code"] if variant else tool.code
    title = variant["title"] if variant else tool.title
    tools = [source_by_id[tool.id]]
    if variant:
        tools.append(variant["source"])
    spec: Dict[str, object] = {
        "id": f"{app['id']}-{code.lower()}",
        "title": f"{code} — {title} ({app['title']})",
        "kind": "app",
        "app_id": str(app["id"]),
        "header": APP_HEADER,
        "latest_output": f"{output_dir}/{slugify(code)}_{slugify(title)}_app.md",
        "sections": APP_SECTIONS,
        "tools": tools,
        "tool_metadata_mode": "mini",
        "footer": [APP_SESSION],
    }
    if variant:
        spec.update({"app_tool_code": code, "app_tool_title": title, "app_variant": variant})
    return spec


# App variants (src/prompt-library/app-variants/*.md) give one tool a second app prompt
# with a different output, for a Draft Desk screen built around it. The variant block is
# added after the base tool's block, which stays word for word, so the base tool's scope
# and boundaries still apply. Variants exist only in app packs: no library, menu or
# tool-metadata entry.
APP_VARIANT_KEYS = ("id", "variant_code", "base_tool", "title", "description", "review_screen")
# sentences: replies open Draft Desk's sentence editor. none: an ordinary reply.
APP_REVIEW_SCREENS = {"sentences", "none"}
# picker: shown (in the tool list) or hidden (built by a Draft Desk button, such as
# "Explain this mistake more" on the sentence editor).
APP_PICKER_VALUES = {"shown", "hidden"}


def read_app_variant(name: str, metadata: Dict[str, ToolMeta]) -> Dict[str, str]:
    rel = f"app-variants/{name}"
    block = read_source(rel)
    fm = extract_front_matter(block, rel)
    missing = [key for key in APP_VARIANT_KEYS if not fm.get(key)]
    if missing:
        raise ValueError(f"{rel}: app variant missing front matter {', '.join(missing)}")
    if fm.get("type") != "app-variant":
        raise ValueError(f"{rel}: app variants must set type: app-variant")
    if fm["review_screen"] not in APP_REVIEW_SCREENS:
        raise ValueError(f"{rel}: unknown review_screen {fm['review_screen']!r}")
    picker = fm.get("picker", "shown")
    if picker not in APP_PICKER_VALUES:
        raise ValueError(f"{rel}: picker must be shown or hidden")
    if re.search(r"^tool_code:", block, flags=re.MULTILINE):
        raise ValueError(f"{rel}: an app variant must not carry tool_code (it is not a tool block)")
    base_id = tool_id_from_selector(fm["base_tool"], metadata)
    codes = {meta.code for meta in metadata.values()}
    if fm["variant_code"] in codes:
        raise ValueError(f"{rel}: variant_code {fm['variant_code']} clashes with a tool code")
    return {
        "source": rel,
        "id": fm["id"],
        "code": fm["variant_code"],
        "title": fm["title"],
        "description": fm["description"],
        "base_id": base_id,
        "review_screen": fm["review_screen"],
        "picker": picker,
    }


def configured_app_specs(metadata: Dict[str, ToolMeta]) -> List[tuple[Dict[str, object], List[Dict[str, object]]]]:
    source_by_id = tool_source_paths_by_id()
    result: List[tuple[Dict[str, object], List[Dict[str, object]]]] = []
    seen_ids: set[str] = set()
    for pack_file in configured_app_pack_files():
        app = app_pack_definition(pack_file)
        if str(app["id"]) in seen_ids:
            raise ValueError(f"Duplicate app pack id: {app['id']}")
        seen_ids.add(str(app["id"]))
        if [str(item) for item in app["include_tools"]] == ["all"]:  # type: ignore[union-attr]
            # Every tool, in the order of tool-metadata.json (the master menu order).
            tool_ids = list(metadata)
        else:
            tool_ids = [tool_id_from_selector(str(item), metadata) for item in app["include_tools"]]  # type: ignore[union-attr]
        if len(tool_ids) != len(set(tool_ids)):
            raise ValueError(f"{pack_file}: duplicate tools in include_tools")
        variant_names = app.get("include_variants", [])
        if not isinstance(variant_names, list):
            raise ValueError(f"{pack_file}: include_variants must be a list")
        variants = [read_app_variant(str(name), metadata) for name in variant_names]
        codes = [v["code"] for v in variants]
        if len(codes) != len(set(codes)):
            raise ValueError(f"{pack_file}: duplicate variant codes")
        specs: List[Dict[str, object]] = []
        for tool_id in tool_ids:
            specs.append(app_tool_spec(app, metadata[tool_id], source_by_id))
            # A variant is listed straight after its base tool.
            for variant in variants:
                if variant["base_id"] == tool_id:
                    specs.append(app_tool_spec(app, metadata[tool_id], source_by_id, variant))
        for variant in variants:
            # A hidden variant (built by a Draft Desk button) does not need its base tool
            # in the tool list; a shown one is listed after its base tool.
            if variant["base_id"] not in tool_ids:
                if variant["picker"] != "hidden":
                    raise ValueError(f"{pack_file}: variant {variant['code']} needs its base tool in include_tools")
                specs.append(app_tool_spec(app, metadata[variant["base_id"]], source_by_id, variant))
        result.append((app, specs))
    return result


def app_recommended_scope(tool: ToolMeta, app: Dict[str, object] | None = None) -> str:
    """Whole pieces go to tiered tools and to tools the app pack lists under whole_piece
    (such as a reverse outline or an argument map); everything else works on a selection."""
    whole = [str(code) for code in (app or {}).get("whole_piece", []) or []]  # type: ignore[union-attr]
    return "whole" if tool.tool_mode == "tiered_review" or tool.code in whole else "selection"


def app_tool_options(variant: Dict[str, str] | None) -> List[str]:
    """The request options Draft Desk offers for one app prompt. A sentence review (WT4-S)
    already numbers sentences and replies in its own fixed shape, and a hidden variant
    (WT5-E) is built by a button, so neither offers any option."""
    if variant and (variant.get("review_screen") == "sentences" or variant.get("picker") == "hidden"):
        return []
    return list(APP_OPTIONS)


def validate_app_template(spec: Dict[str, object], text: str, tool: ToolMeta) -> None:
    pack_id = spec.get("id")
    for marker in ("00-manifest.md", "03-launcher.md", "04-router.md", "02-markdown-output-rules.md"):
        if f"<!-- FILE: {marker} -->" in text:
            raise ValueError(f"App template {pack_id}: must not include the library section {marker}")
    if "ACTIVATION INSTRUCTION" in text:
        raise ValueError(f"App template {pack_id}: must use the app header, not the library activation header")
    for marker in ("01-global-rules.md", "05-help-system.md", "02-paste-back-rules.md", "03-app-session.md"):
        if f"<!-- FILE: {marker} -->" not in text:
            raise ValueError(f"App template {pack_id}: missing required section {marker}")
    if "# READ THIS FIRST — DRAFT DESK TUTOR SESSION" not in text:
        raise ValueError(f"App template {pack_id}: missing the Draft Desk app header")
    if "There is no menu, launcher or router in this session." not in text:
        raise ValueError(f"App template {pack_id}: app header must say there is no menu in this session")
    # Library-only lines (labelled LIBRARY ONLY in the sources) must not reach an app prompt.
    for library_line in ("to return to the menu", "If yes, say `create md`", "run `03-launcher`"):
        if library_line in text:
            raise ValueError(f"App template {pack_id}: contains the library-only text {library_line!r}; label it LIBRARY ONLY in its source")
    for marker in (APP_SUMMARY_START, APP_SUMMARY_END, APP_WRITING_START, APP_WRITING_END):
        if text.count(marker) != 1:
            raise ValueError(f"App template {pack_id}: expected {marker!r} exactly once, found {text.count(marker)}")
    variant = spec.get("app_variant")
    delivery = str(spec.get("app_delivery", "chat"))
    if delivery == "direct":
        found_copy = DIRECT_FORBIDDEN_RE.search(text)
        if found_copy:
            raise ValueError(f"App template {pack_id}: direct prompt tells the student to copy or paste ({found_copy.group(0)!r}); put that text in a chat delivery block")
    for marker in (APP_REVIEW_START, APP_REVIEW_END):
        # The chat sentence review is pasted back between these lines. Direct sentence
        # reviews reply in JSON Lines, and Draft Desk writes the report itself.
        want = 1 if variant and variant.get("review_screen") == "sentences" and delivery == "chat" else 0  # type: ignore[union-attr]
        if text.count(marker) != want:
            raise ValueError(f"App template {pack_id}: expected {marker!r} {want} time(s), found {text.count(marker)}")
    if variant:
        vid = variant["id"]  # type: ignore[index]
        if text.count(f"<!-- FILE: {Path(str(variant['source'])).name} -->") != 1:  # type: ignore[index]
            raise ValueError(f"App template {pack_id}: missing the variant block {variant['source']}")  # type: ignore[index]
        if text.index(f"\nid: {tool.id}\n") > text.index(f"\nid: {vid}\n"):
            raise ValueError(f"App template {pack_id}: the variant block must follow the base tool block")
    if text.index(APP_WRITING_START) < text.index("<!-- FILE: 03-app-session.md -->"):
        raise ValueError(f"App template {pack_id}: the student writing block must sit inside the app-session block")
    blocks = option_blocks(text, str(pack_id))
    names = [name for name, _body in blocks]
    for name in APP_OPTIONS:
        if name not in names:
            raise ValueError(f"App template {pack_id}: no block for option {name!r}")
    for fill, option in APP_OPTION_FILL_INS.items():
        inside = sum(body.count(f"[[{fill}]]") for name, body in blocks if name == option)
        if inside != 1:
            raise ValueError(f"App template {pack_id}: [[{fill}]] must sit inside the {option!r} option block")
    for marker in (APP_SHORT_SUMMARY_START, APP_SHORT_SUMMARY_END):
        inside = sum(body.count(marker) for name, body in blocks if name == "reply_summary")
        if text.count(marker) != 1 or inside != 1:
            raise ValueError(f"App template {pack_id}: expected {marker!r} once, inside the reply_summary option block")
    # With every option off, the prompt must still be a whole, valid app prompt.
    off = apply_options(text)
    if off.count(APP_WRITING_START) != 1 or not off.rstrip().endswith("<!-- END FILE -->"):
        raise ValueError(f"App template {pack_id}: an option block cuts into the writing block or the end of the prompt")
    found = re.findall(r"\[\[([A-Z_]+)\]\]", text)
    expected = [name for name, _label, _kind in APP_FILL_INS]
    for name in expected:
        if found.count(name) != 1:
            raise ValueError(f"App template {pack_id}: fill-in [[{name}]] must appear exactly once, found {found.count(name)}")
    unknown = sorted(set(found) - set(expected))
    if unknown:
        raise ValueError(f"App template {pack_id}: unknown fill-in line(s) {', '.join(unknown)}; add them to APP_FILL_INS and the contract doc")
    if not text.rstrip().endswith("<!-- END FILE -->"):
        raise ValueError(f"App template {pack_id}: must end with the app-session block")
    if len(re.findall(rf"^id:\s*{re.escape(tool.id)}\s*$", text, flags=re.MULTILINE)) != 1:
        raise ValueError(f"App template {pack_id}: expected exactly one tool section with id {tool.id}")
    other_tools = [meta for meta in load_tool_metadata().values() if meta.id != tool.id]
    for meta in other_tools:
        if re.search(rf"^tool_code:\s*{re.escape(meta.code)}\s*$", text, flags=re.MULTILINE):
            raise ValueError(f"App template {pack_id}: includes another tool block ({meta.code})")
    release = read_release_metadata()
    version = release.get("prompt_library_version", "")
    if version and f"**Prompt version:** v{version}" not in text:
        raise ValueError(f"App template {pack_id}: header does not carry prompt version v{version}")
    if "{{" in text or "}}" in text:
        raise ValueError(f"App template {pack_id}: unresolved generator placeholder")


def build_app_outputs(metadata: Dict[str, ToolMeta]) -> List[tuple[Path, str]]:
    """Return (path, text) for every app template, manifest and JS bundle."""
    outputs: List[tuple[Path, str]] = []
    release = read_release_metadata()
    for app, specs in configured_app_specs(metadata):
        tools_data: List[Dict[str, object]] = []
        templates: Dict[str, Dict[str, str]] = {}
        deliveries = app_deliveries(app)
        for spec in specs:
            tool = ordered_tool_meta(spec, metadata)[0]
            variant = spec.get("app_variant")
            code = str(spec.get("app_tool_code") or tool.code)
            built: Dict[str, tuple[Path, str]] = {}
            for delivery in deliveries:
                dspec = app_delivery_spec(spec, delivery)
                latest, _archive, text = build_pack_from_spec(dspec, metadata)
                validate_app_template(dspec, text, tool)
                outputs.append((latest, text))
                built[delivery] = (latest, text)
            templates[code] = {d: t for d, (_p, t) in built.items()}
            latest, text = built["chat"]
            entry: Dict[str, object] = {
                "code": code,
                "id": str(variant["id"]) if variant else tool.id,  # type: ignore[index]
                "title": str(spec.get("app_tool_title") or tool.title),
                "family": tool.family,
                "family_label": tool.family_label,
                "tool_mode": tool.tool_mode,
                "description": str(variant["description"]) if variant else tool.launcher_description,  # type: ignore[index]
                "recommended_scope": app_recommended_scope(tool, app),
            }
            entry["options"] = app_tool_options(variant)
            if variant:
                # Draft Desk numbers the sentences it sends ([S1], [S2] ...) and opens
                # its sentence review screen for replies to this tool.
                entry["base_code"] = tool.code
                entry["picker"] = str(variant["picker"])  # type: ignore[index]
                if variant["review_screen"] == "sentences":  # type: ignore[index]
                    entry["review_screen"] = "sentences"
                    entry["sentence_numbers"] = True
            # Top-level file, characters and sha256 describe the chat prompt (the default).
            # "deliveries" lists every built prompt for this tool, chat included.
            entry.update({
                "file": latest.name,
                "characters": len(text),
                "sha256": hashlib.sha256(text.encode("utf-8")).hexdigest(),
                "deliveries": {
                    d: {"file": p.name, "characters": len(t), "sha256": hashlib.sha256(t.encode("utf-8")).hexdigest()}
                    for d, (p, t) in built.items()
                },
            })
            tools_data.append(entry)
        output_dir = ROOT / str(app["output_dir"])
        manifest = {
            "generator_feature": "app-prompts",
            "app_id": str(app["id"]),
            "title": str(app["title"]),
            "release_version": release.get("release_version", ""),
            "prompt_library_version": release.get("prompt_library_version", ""),
            "release_date": release.get("release_date", ""),
            "deliveries": deliveries,
            "fill_in_format": "[[NAME]]",
            "fill_ins": [
                dict({"name": name, "label": label, "kind": kind},
                     **({"option": APP_OPTION_FILL_INS[name]} if name in APP_OPTION_FILL_INS else {}))
                for name, label, kind in APP_FILL_INS
            ],
            "option_format": "<!-- OPTION: name --> ... <!-- END OPTION -->",
            "options": [{"name": name, "label": label} for name, label in APP_OPTIONS.items()],
            "markers": {
                "summary_start": APP_SUMMARY_START,
                "summary_end": APP_SUMMARY_END,
                "short_summary_start": APP_SHORT_SUMMARY_START,
                "short_summary_end": APP_SHORT_SUMMARY_END,
                "writing_start": APP_WRITING_START,
                "writing_end": APP_WRITING_END,
                "review_start": APP_REVIEW_START,
                "review_end": APP_REVIEW_END,
            },
            "tool_count": len(tools_data),
            "tools": tools_data,
        }
        outputs.append((output_dir / APP_MANIFEST_NAME, json.dumps(manifest, indent=2, ensure_ascii=False) + "\n"))
        bundle = dict(manifest)
        # template is the chat prompt; templates holds one prompt per delivery.
        bundle["tools"] = [
            dict(item, template=templates[str(item["code"])]["chat"],
                 templates={d: t for d, t in templates[str(item["code"])].items() if d != "chat"})
            for item in tools_data
        ]
        bundle_text = (
            "// Generated by scripts/build_prompt_libraries.py from src/prompt-library/. Do not edit.\n"
            "// Draft Desk loads this file so it works without a server, including from a local copy of docs/.\n"
            "window.DRAFT_DESK_PROMPTS = "
            + json.dumps(bundle, indent=1, ensure_ascii=False)
            + ";\n"
        )
        if str(app.get("bundle", "true")).lower() != "false":
            # bundle: false leaves out app_prompts.js, for app packs Draft Desk does not load.
            outputs.append((output_dir / APP_BUNDLE_NAME, bundle_text))
    return outputs


def stale_app_outputs(metadata: Dict[str, ToolMeta]) -> tuple[List[str], List[str], List[tuple[Path, str]]]:
    changes: List[str] = []
    diffs: List[str] = []
    generated: List[tuple[Path, str]] = []
    for path, text in build_app_outputs(metadata):
        current = path.read_text(encoding="utf-8") if path.exists() else ""
        if current != text:
            rel = str(path.relative_to(ROOT))
            changes.append(rel)
            if path.suffix == ".md":
                generated.append((path, text))
                diffs.extend(list(difflib.unified_diff(
                    current.splitlines(), text.splitlines(),
                    fromfile=rel, tofile=f"generated/{rel}", lineterm=""))[:200])
    return changes, diffs, generated


def write_app_outputs(metadata: Dict[str, ToolMeta]) -> List[str]:
    changed: List[str] = []
    for path, text in build_app_outputs(metadata):
        if write_if_changed(path, text):
            changed.append(str(path.relative_to(ROOT)))
    return changed


def configured_pack_files(include_custom: bool = False, custom_pack: Path | None = None) -> List[Path]:
    pack_files = sorted(PACK_DIR.glob("*.yml"))
    if include_custom and CUSTOM_PACK_DIR.exists():
        pack_files.extend(sorted(CUSTOM_PACK_DIR.glob("*.yml")))
    if custom_pack is not None:
        custom_path = custom_pack if custom_pack.is_absolute() else ROOT / custom_pack
        if not custom_path.exists():
            raise FileNotFoundError(f"Custom pack file does not exist: {custom_path}")
        pack_files.append(custom_path)
    # Deduplicate while preserving order.
    seen: set[Path] = set()
    unique: List[Path] = []
    for pack_file in pack_files:
        resolved = pack_file.resolve()
        if resolved not in seen:
            seen.add(resolved)
            unique.append(pack_file)
    return unique


def validate_pack_sources(metadata: Dict[str, ToolMeta], pack_files: List[Path] | None = None, extra_specs: List[Dict[str, object]] | None = None) -> None:
    if not HEADER.exists():
        raise FileNotFoundError(f"Missing header file: {HEADER}")
    if pack_files is None:
        pack_files = configured_pack_files()
    if not pack_files:
        raise FileNotFoundError(f"No pack files found in {PACK_DIR}")

    all_tool_source_ids: set[str] = set()
    for tool_path in sorted((SRC / "tools").glob("*.md")):
        rel = tool_path.relative_to(SRC).as_posix()
        validate_tool_source_metadata(rel, metadata)
        tool_id = source_tool_id(rel)
        if tool_id in all_tool_source_ids:
            raise ValueError(f"Duplicate tool source id found: {tool_id}")
        all_tool_source_ids.add(tool_id)

    metadata_ids = set(metadata)
    if all_tool_source_ids != metadata_ids:
        missing_source = sorted(metadata_ids - all_tool_source_ids)
        missing_metadata = sorted(all_tool_source_ids - metadata_ids)
        details = []
        if missing_source:
            details.append(f"metadata without source: {', '.join(missing_source)}")
        if missing_metadata:
            details.append(f"source without metadata: {', '.join(missing_metadata)}")
        raise ValueError("Tool source/metadata mismatch: " + "; ".join(details))

    seen_pack_ids: set[str] = set()
    specs_to_validate: List[tuple[str, Dict[str, object]]] = []
    for pack_file in pack_files:
        specs_to_validate.append((str(pack_file), read_simple_yaml(pack_file)))
    for spec in extra_specs or []:
        specs_to_validate.append((str(spec.get("id", "single-tool-spec")), spec))

    for source_label, raw_spec in specs_to_validate:
        spec = normalise_pack_spec(raw_spec, metadata)
        pack_id = str(spec.get("id", ""))
        if not pack_id:
            raise ValueError(f"{source_label}: missing pack id")
        if pack_id in seen_pack_ids:
            raise ValueError(f"Duplicate pack id: {pack_id}")
        seen_pack_ids.add(pack_id)

        ids = pack_tool_ids(spec, metadata)
        if not ids:
            raise ValueError(f"{source_label}: pack has no tool files")
        if len(ids) != len(set(ids)):
            raise ValueError(f"{source_label}: duplicate tool IDs in pack")
        missing_meta = [tool_id for tool_id in ids if tool_id not in metadata]
        if missing_meta:
            raise ValueError(f"{source_label}: missing metadata for {', '.join(missing_meta)}")

        ordered = ordered_tool_meta(spec, metadata)
        latest, archive, text = build_pack_from_spec(spec, metadata)
        for marker in SECTION_MARKERS.values():
            if f"<!-- FILE: {marker} -->" not in text:
                raise ValueError(f"{source_label}: generated output has no {marker} block")
        if "{{" in text or "}}" in text:
            raise ValueError(f"{source_label}: generated output contains unresolved template markers")

        validate_rendered_pack_semantics(spec, text, ordered)

        if pack_id != "master":
            for number, tool in enumerate(ordered, start=1):
                if f"menu_number: {number}" not in text:
                    raise ValueError(f"{source_label}: mini-library/single-tool output missing local menu_number {number}")

    required_pack_ids = {"master", "writing-tutor", "structure-tutor", "academic-thinking", "research-proposal", "study-workflow"}
    if not required_pack_ids.issubset(seen_pack_ids):
        missing = sorted(required_pack_ids - seen_pack_ids)
        raise ValueError(f"Missing required pack(s): {', '.join(missing)}")


def list_packs(include_custom: bool = False, include_single_tools: bool = False) -> None:
    metadata = load_tool_metadata()
    for pack_file in configured_pack_files(include_custom=include_custom):
        raw = read_simple_yaml(pack_file)
        spec = normalise_pack_spec(raw, metadata)
        tools = ordered_tool_meta(spec, metadata)
        label = "custom" if ("include_tools" in raw or str(spec.get("kind", "")).lower() == "custom") else "core"
        print(f"{spec.get('id')}: {spec.get('title', '')} [{label}]")
        for number, tool in enumerate(tools, start=1):
            print(f"  {number:>2}. {tool.code} — {tool.title} ({tool.id})")
    for app, specs in configured_app_specs(metadata):
        print(f"{app.get('id')}: {app.get('title', '')} [app]")
        for number, spec in enumerate(specs, start=1):
            tool = ordered_tool_meta(spec, metadata)[0]
            print(f"  {number:>2}. {tool.code} — {tool.title} ({tool.id}) -> {spec['latest_output']}")
    if include_single_tools:
        for spec in configured_single_tool_specs(metadata):
            tools = ordered_tool_meta(spec, metadata)
            print(f"{spec.get('id')}: {spec.get('title', '')} [single-tool]")
            for number, tool in enumerate(tools, start=1):
                print(f"  {number:>2}. {tool.code} — {tool.title} ({tool.id})")


def main() -> int:
    parser = argparse.ArgumentParser(description="Build AI Personal Tutor prompt libraries from source blocks.")
    parser.add_argument("--check", action="store_true", help="Fail if generated files differ from the files currently in the repository.")
    parser.add_argument("--validate", action="store_true", help="Validate source metadata and generated semantics without writing files.")
    parser.add_argument("--list-packs", action="store_true", help="List configured packs and generated menu order, then exit.")
    parser.add_argument("--include-custom", action="store_true", help="Also build/check custom packs from src/prompt-library/custom-packs/. v1.4+ also updates the custom-pack README and ZIP when writing.")
    parser.add_argument("--custom-pack", type=Path, help="Build/check one custom pack YAML file. Path can be relative to the repository root.")
    parser.add_argument("--include-single-tools", action="store_true", help="Also build/check every single-tool pack plus the generated single-tool README, manifest and ZIP.")
    parser.add_argument("--single-tool", help="Build/check one single-tool pack by code such as WT1 or stable tool id such as clarity-clinic.")
    parser.add_argument("--ci", action="store_true", help="Run the no-write checks intended for GitHub Actions: validate all pack sources and check core generated outputs.")
    args = parser.parse_args()

    if args.single_tool and args.include_single_tools:
        parser.error("Use either --single-tool or --include-single-tools, not both.")

    if args.ci:
        if args.single_tool or args.custom_pack or args.include_custom or args.include_single_tools or args.check or args.validate or args.list_packs:
            parser.error("Use --ci on its own; it already performs the intended no-write validation/check sequence.")
        metadata = load_tool_metadata()
        all_pack_files = configured_pack_files(include_custom=True)
        all_single_specs = configured_single_tool_specs(metadata)
        validate_pack_sources(metadata, pack_files=all_pack_files, extra_specs=all_single_specs)
        if MINI_ZIP.exists():
            validate_mini_zip_contents()
        if SINGLE_TOOL_ZIP.exists():
            validate_single_tool_zip_contents(metadata)
        if CUSTOM_PACK_ZIP.exists():
            validate_custom_pack_zip_contents(metadata)

        changes: List[str] = []
        diffs: List[str] = []
        generated_texts: List[tuple[Path, str]] = []
        for pack_file in configured_pack_files():
            latest, archive, text = build_pack(pack_file, metadata)
            for path in [latest, archive] if archive else [latest]:
                current = path.read_text(encoding="utf-8") if path.exists() else ""
                if current != text:
                    changes.append(str(path.relative_to(ROOT)))
                    generated_texts.append((path, text))
                    diff = difflib.unified_diff(
                        current.splitlines(), text.splitlines(),
                        fromfile=str(path.relative_to(ROOT)),
                        tofile=f"generated/{path.relative_to(ROOT)}", lineterm="")
                    diffs.extend(list(diff)[:200])
        if not mini_zip_is_current():
            changes.append(str(MINI_ZIP.relative_to(ROOT)))
        app_changes, app_diffs, app_generated = stale_app_outputs(metadata)
        changes.extend(app_changes)
        diffs.extend(app_diffs)
        generated_texts.extend(app_generated)
        if changes:
            print_stale_output_diagnostics(changes, diffs, generated_texts)
            return 1
        print("CI prompt-library checks passed: source metadata, optional pack specs, core generated outputs and app prompts are current.")
        return 0

    if args.list_packs:
        list_packs(include_custom=args.include_custom, include_single_tools=args.include_single_tools or bool(args.single_tool))
        return 0

    metadata = load_tool_metadata()
    pack_files = configured_pack_files(include_custom=args.include_custom, custom_pack=args.custom_pack)
    single_tool_specs = configured_single_tool_specs(metadata, args.single_tool) if (args.include_single_tools or args.single_tool) else []
    validate_pack_sources(metadata, pack_files=pack_files, extra_specs=single_tool_specs)

    if args.validate:
        if MINI_ZIP.exists():
            validate_mini_zip_contents()
        if args.include_single_tools:
            if SINGLE_TOOL_README.exists() and not single_tool_readme_is_current(metadata):
                raise ValueError(f"Single-tool README is out of date: {SINGLE_TOOL_README}")
            if SINGLE_TOOL_MANIFEST.exists() and not single_tool_manifest_is_current(metadata):
                raise ValueError(f"Single-tool manifest is out of date: {SINGLE_TOOL_MANIFEST}")
            if SINGLE_TOOL_ZIP.exists():
                validate_single_tool_zip_contents(metadata)
        if args.include_custom and CUSTOM_PACK_ZIP.exists():
            validate_custom_pack_zip_contents(metadata)
        build_app_outputs(metadata)
        print("Prompt-library source metadata and generated pack semantics validated.")
        return 0

    changes: List[str] = []
    diffs: List[str] = []
    generated_texts: List[tuple[Path, str]] = []
    build_items: List[tuple[Path | None, Dict[str, object] | None]] = [(pack_file, None) for pack_file in pack_files]
    build_items.extend((None, spec) for spec in single_tool_specs)

    for pack_file, spec in build_items:
        if pack_file is not None:
            latest, archive, text = build_pack(pack_file, metadata)
        else:
            assert spec is not None
            latest, archive, text = build_pack_from_spec(spec, metadata)
        for path in [latest, archive] if archive else [latest]:
            current = path.read_text(encoding="utf-8") if path.exists() else ""
            if current != text:
                changes.append(str(path.relative_to(ROOT)))
                generated_texts.append((path, text))
                if args.check:
                    diff = difflib.unified_diff(
                        current.splitlines(), text.splitlines(),
                        fromfile=str(path.relative_to(ROOT)),
                        tofile=f"generated/{path.relative_to(ROOT)}", lineterm="")
                    diffs.extend(list(diff)[:200])
                else:
                    write_if_changed(path, text)

    built_core_packs = any((PACK_DIR / pack_file.name).resolve() == pack_file.resolve() for pack_file in pack_files)

    if args.check:
        if built_core_packs and not mini_zip_is_current():
            changes.append(str(MINI_ZIP.relative_to(ROOT)))
        if built_core_packs:
            app_changes, app_diffs, app_generated = stale_app_outputs(metadata)
            changes.extend(app_changes)
            diffs.extend(app_diffs)
            generated_texts.extend(app_generated)
        if args.include_single_tools:
            if not single_tool_readme_is_current(metadata):
                changes.append(str(SINGLE_TOOL_README.relative_to(ROOT)))
            if not single_tool_manifest_is_current(metadata):
                changes.append(str(SINGLE_TOOL_MANIFEST.relative_to(ROOT)))
            if not single_tool_zip_is_current(metadata):
                changes.append(str(SINGLE_TOOL_ZIP.relative_to(ROOT)))
        if args.include_custom:
            readme_text = build_custom_pack_readme_text(metadata)
            current_readme = CUSTOM_PACK_README.read_text(encoding="utf-8") if CUSTOM_PACK_README.exists() else ""
            if current_readme != readme_text:
                changes.append(str(CUSTOM_PACK_README.relative_to(ROOT)))
            if not custom_pack_zip_is_current(metadata):
                changes.append(str(CUSTOM_PACK_ZIP.relative_to(ROOT)))
        if changes:
            print_stale_output_diagnostics(changes, diffs, generated_texts)
            return 1
        if MINI_ZIP.exists():
            validate_mini_zip_contents()
        if args.include_single_tools and SINGLE_TOOL_ZIP.exists():
            validate_single_tool_zip_contents(metadata)
        if args.include_custom and CUSTOM_PACK_ZIP.exists():
            validate_custom_pack_zip_contents(metadata)
        print("Prompt-library generated files are up to date and semantic validation passed.")
        return 0

    built_core_packs = any((PACK_DIR / pack_file.name).resolve() == pack_file.resolve() for pack_file in pack_files)
    if built_core_packs and rebuild_mini_zip():
        changes.append(str(MINI_ZIP.relative_to(ROOT)))
    if built_core_packs:
        changes.extend(write_app_outputs(metadata))
    if args.include_single_tools:
        if rebuild_single_tool_readme(metadata):
            changes.append(str(SINGLE_TOOL_README.relative_to(ROOT)))
        if rebuild_single_tool_manifest(metadata):
            changes.append(str(SINGLE_TOOL_MANIFEST.relative_to(ROOT)))
        if rebuild_single_tool_zip(metadata):
            changes.append(str(SINGLE_TOOL_ZIP.relative_to(ROOT)))
    if args.include_custom:
        if rebuild_custom_pack_readme(metadata):
            changes.append(str(CUSTOM_PACK_README.relative_to(ROOT)))
        if rebuild_custom_pack_zip(metadata):
            changes.append(str(CUSTOM_PACK_ZIP.relative_to(ROOT)))

    if changes:
        print("Updated generated prompt-library files:")
        for change in changes:
            print(f"  - {change}")
    else:
        print("No prompt-library changes needed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
