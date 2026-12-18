// Draft Desk "Word-like" editor bundle entry (Milkdown, MIT).
//
// Builds docs/draft-desk/vendor/milkdown-editor.js with `npm run build`.
// It exposes createMilkdownEditor(), which docs/draft-desk/js/editor.js calls when the
// student chooses the Word-like editor in Settings. It offers the same small interface as
// the simple (CodeMirror) editor: the draft is still Markdown text, and every position
// (getSelection, applyChange) is an offset in that Markdown text. So the rest of Draft
// Desk (sentences, versions, reviews, prompts, read aloud) works unchanged.
//
// How positions are kept: the editor holds a ProseMirror document. Its Markdown is the
// serialised document (cached per document). A map from each character of text in the
// document to its offset in the Markdown is built when it is needed (charMap). Changes
// from Draft Desk (formatting, Update the draft, Go back) are made on the Markdown and the
// document is parsed again in one undoable step.

import { Editor, rootCtx, defaultValueCtx, editorViewCtx, parserCtx, serializerCtx, remarkStringifyOptionsCtx } from "@milkdown/kit/core";
import { commonmark } from "@milkdown/kit/preset/commonmark";
import { gfm, remarkGFMPlugin } from "@milkdown/kit/preset/gfm";
import { history, undoCommand, redoCommand } from "@milkdown/kit/plugin/history";
import { clipboard } from "@milkdown/kit/plugin/clipboard";
import { trailing } from "@milkdown/kit/plugin/trailing";
import { $prose, $remark, $markSchema, callCommand } from "@milkdown/kit/utils";
import { Plugin, TextSelection, AllSelection } from "@milkdown/kit/prose/state";

/* Superscript and subscript. The draft keeps them as HTML tags, <sup>2</sup> and <sub>2</sub>
   (Markdown has no syntax of its own for them). Remark reads each tag as raw HTML; foldTags
   turns a pair of them, and what is between, into one "superscript" or "subscript" node,
   which the marks below show as raised or lowered text, and which is written back as tags. */
const VERTICAL = { sup: "superscript", sub: "subscript" };
export function foldTags(node) {
  if (!node || !Array.isArray(node.children)) return node;
  const kids = node.children;
  for (let i = 0; i < kids.length; i++) {
    const open = kids[i].type === "html" && /^<(sup|sub)>$/i.exec(kids[i].value);
    if (!open) continue;
    const tag = open[1].toLowerCase();
    let depth = 0;
    for (let j = i + 1; j < kids.length; j++) {
      if (kids[j].type !== "html") continue;
      if (kids[j].value.toLowerCase() === "<" + tag + ">") depth++;
      else if (kids[j].value.toLowerCase() === "</" + tag + ">") {
        if (depth--) continue;
        kids.splice(i, j - i + 1, { type: VERTICAL[tag], children: kids.slice(i + 1, j) });
        break;
      }
    }
  }
  for (const k of kids) foldTags(k);
  return node;
}
function remarkVertical() {
  const data = this.data();
  const extensions = data.toMarkdownExtensions || (data.toMarkdownExtensions = []);
  const handler = (tag) => (node, _, state, info) =>
    "<" + tag + ">" + state.containerPhrasing(node, { ...info, before: ">", after: "<" }) + "</" + tag + ">";
  extensions.push({ handlers: { superscript: handler("sup"), subscript: handler("sub") } });
  return (tree) => { foldTags(tree); };
}
const verticalRemark = $remark("draftDeskVertical", () => remarkVertical);
const verticalMark = (name, tag) => $markSchema(name, () => ({
  excludes: name === "superscript" ? "subscript" : "superscript",
  parseDOM: [{ tag }, { style: "vertical-align", getAttrs: (v) => (v === (tag === "sup" ? "super" : "sub") ? null : false) }],
  toDOM: () => [tag, 0],
  parseMarkdown: {
    match: (node) => node.type === name,
    runner: (state, node, markType) => { state.openMark(markType); state.next(node.children); state.closeMark(markType); },
  },
  toMarkdown: {
    match: (mark) => mark.type.name === name,
    runner: (state, mark) => { state.withMark(mark, name); },
  },
}));
const superscript = verticalMark("superscript", "sup");
const subscript = verticalMark("subscript", "sub");

// Draft Desk's superscript and subscript tags: skipped when characters are matched.
const TAGS = /^<\/?(sup|sub)>/i;

/* Character map between a ProseMirror document and a Markdown string.
   For every text character in the document, its document position and the offset of the
   same character in the Markdown. Characters are matched in order, skipping Markdown
   syntax (marks, list bullets, escapes). Leaf nodes such as hard breaks map too. */
export function charMap(doc, md) {
  const pm = [];
  const mdAt = [];
  const len = []; // how many Markdown characters each entry stands for (a footnote mark: its whole [^label])
  let i = 0;
  doc.descendants((node, pos) => {
    if (node.isText) {
      const t = node.text;
      for (let k = 0; k < t.length; k++) {
        const ch = t[k];
        let j = i;
        while (j < md.length && md[j] !== ch) {
          const tag = md[j] === "<" && TAGS.exec(md.slice(j, j + 6));
          j += tag ? tag[0].length : 1;
        }
        if (j >= md.length) j = i; // not found: keep the last place (should not happen)
        pm.push(pos + k);
        mdAt.push(j);
        len.push(1);
        i = j < md.length ? j + 1 : i;
      }
      return false;
    }
    const name = node.type.name;
    if (name === "footnote_reference" || name === "footnote_definition") {
      // [^label] in the text, or [^label]: before a note: map the node to its start and
      // step over the label, so a note that starts with a number is not matched inside it.
      const tag = "[^" + node.attrs.label + "]";
      const j = md.indexOf(tag, i);
      if (j >= 0) {
        if (name === "footnote_reference") { pm.push(pos); mdAt.push(j); len.push(tag.length); }
        i = j + tag.length + (name === "footnote_definition" && md[j + tag.length] === ":" ? 1 : 0);
      }
      return name === "footnote_definition";
    }
    if (name === "hard_break") {
      // Markdown writes it as a backslash or two spaces and a line break.
      let j = md.indexOf("\n", i);
      if (j < 0) j = i;
      pm.push(pos);
      mdAt.push(j);
      len.push(1);
      i = j + 1;
    }
    return true;
  });
  return { pm, md: mdAt, len, mdLength: md.length };
}

function lastAtOrBefore(arr, value) {
  let lo = 0;
  let hi = arr.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] <= value) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

/* Document position -> Markdown offset. */
export function pmToMd(map, pos) {
  const k = lastAtOrBefore(map.pm, pos);
  if (k < 0) return 0;
  if (map.pm[k] === pos) return map.md[k];
  // After the last character of a text run (or between blocks): just after it.
  return Math.min(map.md[k] + map.len[k], map.mdLength);
}

/* Document position -> Markdown offset, for the end of a range: just after the character
   before it, so a selection that ends on a bold word does not take the closing marks. */
export function pmToMdEnd(map, pos) {
  const k = lastAtOrBefore(map.pm, pos - 1);
  if (k >= 0 && map.pm[k] === pos - 1) return map.md[k] + map.len[k];
  return pmToMd(map, pos);
}

/* Markdown offset -> document position. */
export function mdToPm(map, offset, docSize) {
  if (!map.md.length) return Math.min(1, docSize);
  const k = lastAtOrBefore(map.md, offset);
  if (k < 0) return map.pm[0];
  if (map.md[k] === offset) return map.pm[k];
  // Inside Markdown syntax, or just after a character: the place after that character.
  return Math.min(map.pm[k] + 1, docSize);
}

export async function createMilkdownEditor(parent, options = {}) {
  const { doc = "", onChange = () => {}, onSelectionChange = () => {}, onCommand = () => false, placeholder = "", label = "Your draft" } = options;

  const host = document.createElement("div");
  host.className = "dd-milkdown";
  parent.appendChild(host);

  let quiet = 0; // > 0 while Draft Desk itself changes the document
  const watcher = $prose(() => new Plugin({
    view: () => ({
      update(view, prev) {
        const changed = !view.state.doc.eq(prev.doc);
        if (changed && !quiet) changedSoon();
        if (changed || !view.state.selection.eq(prev.selection)) onSelectionChange();
        empty();
      },
    }),
  }));

  const editor = await Editor.make()
    .config((ctx) => {
      ctx.set(rootCtx, host);
      ctx.set(defaultValueCtx, doc);
      // Write Markdown the way Draft Desk's own formatting buttons do.
      ctx.update(remarkStringifyOptionsCtx, (o) => ({ ...o, bullet: "-", emphasis: "*", strong: "*", rule: "-" }));
      // Keep tables as written (no padding to line up the pipes), so changing one cell
      // changes one line of the draft, not the whole table.
      ctx.set(remarkGFMPlugin.options.key, { tablePipeAlign: false });
    })
    .use(commonmark)
    .use(gfm)
    .use(history)
    .use(clipboard)
    .use(trailing)
    .use(verticalRemark)
    .use(superscript)
    .use(subscript)
    .use(watcher)
    .create();

  const view = editor.ctx.get(editorViewCtx);
  const parse = editor.ctx.get(parserCtx);
  const serialize = editor.ctx.get(serializerCtx);

  // Telling Draft Desk about a change means writing the Markdown. On a very long draft that
  // takes a while, so after a slow write the news waits for a pause in typing (flushed on
  // blur, on leaving the page and before the editor closes). getText() is always current.
  let slow = false;
  let timer = 0;
  function flush() {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    onChange(getText());
  }
  function changedSoon() {
    if (!slow) {
      const t0 = performance.now();
      onChange(getText());
      slow = performance.now() - t0 > 12;
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(() => { timer = 0; onChange(getText()); }, 300);
  }
  window.addEventListener("pagehide", flush);

  let cacheDoc = null;
  let cacheText = "";
  let cacheMap = null;
  function getText() {
    const d = view.state.doc;
    if (d !== cacheDoc) {
      cacheDoc = d;
      cacheText = serialize(d).replace(/\n+$/, "");
      cacheMap = null;
    }
    return cacheText;
  }
  function map() {
    getText();
    if (!cacheMap) cacheMap = charMap(cacheDoc, cacheText);
    return cacheMap;
  }

  const dom = view.dom;
  dom.addEventListener("blur", flush);
  dom.setAttribute("aria-label", label);
  dom.setAttribute("spellcheck", "true");
  dom.setAttribute("autocapitalize", "sentences");
  function empty() {
    const d = view.state.doc;
    const isEmpty = d.childCount <= 1 && d.textContent === "";
    host.classList.toggle("dd-md-empty", isEmpty);
  }
  host.dataset.placeholder = placeholder;
  empty();

  // Shortcuts go to the app first (as in the plain text editor), so Ctrl+S saves a version
  // and Ctrl+B means the same thing in both editors.
  const keys = { b: "bold", i: "italic", s: "snapshot" };
  dom.addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    let name = !e.altKey && !e.shiftKey ? keys[e.key.toLowerCase()] : null;
    if (e.altKey && ["1", "2", "3"].includes(e.key)) name = "h" + e.key;
    if (e.shiftKey && (e.key === "*" || e.code === "Digit8")) name = "bullet";
    if (e.shiftKey && (e.key === "&" || e.code === "Digit7")) name = "number";
    if (name && onCommand(name) !== false) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  function select(from, to, scroll) {
    const m = map();
    const size = view.state.doc.content.size;
    const a = mdToPm(m, from, size);
    const b = mdToPm(m, to, size);
    let tr = view.state.tr;
    try {
      tr = tr.setSelection(TextSelection.create(tr.doc, Math.max(0, Math.min(a, size)), Math.max(0, Math.min(b, size))));
    } catch (err) {
      tr = tr.setSelection(TextSelection.atEnd(tr.doc));
    }
    if (scroll) tr = tr.scrollIntoView();
    view.dispatch(tr);
  }

  /* Replace the whole document with the parsed Markdown, as one undoable step. */
  function replaceAll(text, silent) {
    const next = parse(text);
    if (!next) return;
    quiet += silent ? 1 : 0;
    try {
      const tr = view.state.tr.replaceWith(0, view.state.doc.content.size, next.content);
      tr.setMeta("addToHistory", true);
      view.dispatch(tr);
    } finally {
      quiet -= silent ? 1 : 0;
    }
  }

  function applyChange(c) {
    const text = getText();
    const next = text.slice(0, c.from) + c.insert + text.slice(c.to);
    replaceAll(next, true);
    // Positions after the change are offsets in `next`. Map them through its own text, which
    // keeps them right even if the editor writes the Markdown a little differently.
    const m = charMap(view.state.doc, next);
    const size = view.state.doc.content.size;
    const selFrom = c.selFrom ?? c.from + c.insert.length;
    const selTo = c.selTo ?? selFrom;
    let tr = view.state.tr;
    try {
      tr = tr.setSelection(TextSelection.create(tr.doc, mdToPm(m, selFrom, size), mdToPm(m, selTo, size)));
    } catch (err) { /* keep the selection the change left */ }
    view.dispatch(tr.scrollIntoView());
    onChange(getText());
    onSelectionChange();
    view.focus();
  }

  return {
    kind: "milkdown",
    getText: () => { flush(); return getText(); },
    setText: (text) => replaceAll(text, true),
    getSelection: () => {
      const { from, to } = view.state.selection;
      const m = map();
      const a = pmToMd(m, from);
      const b = from === to ? a : Math.max(a, pmToMdEnd(m, to));
      return { from: a, to: b, text: getText().slice(a, b) };
    },
    applyChange,
    insertText: (text) => {
      const sel = view.state.selection;
      const m = map();
      const a = pmToMd(m, sel.from);
      const b = sel.empty ? a : Math.max(a, pmToMdEnd(m, sel.to));
      applyChange({ from: a, to: b, insert: text, selFrom: a + text.length, selTo: a + text.length });
    },
    readingPosition: () => {
      if (!host.clientHeight) return null;
      const top = host.getBoundingClientRect().top;
      const block = [...view.dom.children].find(node => node.getBoundingClientRect().bottom > top + 2);
      if (!block) return null;
      return {pos:view.posAtDOM(block, 0), gap:block.getBoundingClientRect().top - top};
    },
    restorePosition: ({pos, gap}) => {
      const node = view.domAtPos(Math.min(pos, view.state.doc.content.size)).node;
      const block = node.nodeType === 1 ? node : node.parentElement;
      host.scrollTop += block.getBoundingClientRect().top - host.getBoundingClientRect().top - gap;
    },
    select: (from, to, paragraphStart) => {
      select(from, to, paragraphStart === undefined);
      if (paragraphStart === undefined) return;
      view.focus();
      const pos = mdToPm(map(), paragraphStart, view.state.doc.content.size);
      const top = view.coordsAtPos(pos).top;
      const match = view.coordsAtPos(view.state.selection.from).bottom;
      // Keep the selection visible even in a paragraph taller than the viewport.
      host.scrollTop += Math.max(top - 12, match - host.clientHeight + 12) - host.getBoundingClientRect().top;
    },
    undo: () => { editor.action(callCommand(undoCommand.key)); view.focus(); },
    redo: () => { editor.action(callCommand(redoCommand.key)); view.focus(); },
    selectAll: () => { view.dispatch(view.state.tr.setSelection(new AllSelection(view.state.doc))); view.focus(); },
    hasFocus: () => view.hasFocus(),
    contentDOM: dom,
    focus: () => view.focus(),
    destroy: () => { flush(); window.removeEventListener("pagehide", flush); editor.destroy(); host.remove(); },
  };
}
