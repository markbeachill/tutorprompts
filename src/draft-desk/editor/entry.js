// Draft Desk editor bundle entry.
//
// Builds docs/draft-desk/vendor/codemirror-editor.js with `npm run build`.
// It exposes one function, createCodeMirrorEditor(), that docs/draft-desk/js/editor.js
// calls. If this bundle fails to load, editor.js falls back to a plain textarea.
//
// Markdown is styled with a small plugin of our own (headings larger, bold looks bold,
// marks dimmed) instead of @codemirror/lang-markdown, which roughly doubles the size.
// The student's text is kept exactly as typed.

import { EditorState, RangeSetBuilder } from "@codemirror/state";
import {
  EditorView,
  Decoration,
  ViewPlugin,
  keymap,
  placeholder as placeholderExt,
  drawSelection,
  highlightSpecialChars,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab, undo, redo, selectAll } from "@codemirror/commands";

const heading = (level) => Decoration.line({ class: `cm-md-h cm-md-h${level}` });
const markDim = Decoration.mark({ class: "cm-md-mark" });
const strong = Decoration.mark({ class: "cm-md-strong" });
const em = Decoration.mark({ class: "cm-md-em" });
const quoteLine = Decoration.line({ class: "cm-md-quote" });
const listMark = Decoration.mark({ class: "cm-md-list" });

function buildDecorations(view) {
  const builder = new RangeSetBuilder();
  for (const { from, to } of view.visibleRanges) {
    let pos = from;
    while (pos <= to) {
      const line = view.state.doc.lineAt(pos);
      const text = line.text;
      const ranges = [];
      const h = /^(#{1,6})\s/.exec(text);
      if (h) {
        builder.add(line.from, line.from, heading(Math.min(h[1].length, 3)));
        ranges.push([line.from, line.from + h[1].length + 1, markDim]);
      } else if (/^>\s?/.test(text)) {
        builder.add(line.from, line.from, quoteLine);
        ranges.push([line.from, line.from + 1, markDim]);
      }
      const list = /^(\s*)([-*+]|\d+[.)])\s/.exec(text);
      if (list) {
        const start = line.from + list[1].length;
        ranges.push([start, start + list[2].length, listMark]);
      }
      const boldRe = /(\*\*|__)(?=\S)(.+?\S)\1/g;
      let m;
      while ((m = boldRe.exec(text))) {
        const s = line.from + m.index;
        const e = s + m[0].length;
        ranges.push([s, s + 2, markDim], [s + 2, e - 2, strong], [e - 2, e, markDim]);
      }
      const emRe = /(^|[^*_\w])([*_])(?=\S)([^*_\n]+?\S)\2(?![*_\w])/g;
      while ((m = emRe.exec(text))) {
        const s = line.from + m.index + m[1].length;
        const e = s + m[0].length - m[1].length;
        ranges.push([s, s + 1, markDim], [s + 1, e - 1, em], [e - 1, e, markDim]);
      }
      ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      for (const [s, e, deco] of ranges) {
        if (e > s) builder.add(s, e, deco);
      }
      pos = line.to + 1;
    }
  }
  return builder.finish();
}

const markdownLook = ViewPlugin.fromClass(
  class {
    constructor(view) {
      this.decorations = buildDecorations(view);
    }
    update(update) {
      if (update.docChanged || update.viewportChanged) {
        this.decorations = buildDecorations(update.view);
      }
    }
  },
  { decorations: (v) => v.decorations }
);

export function createCodeMirrorEditor(parent, options = {}) {
  const { doc = "", onChange = () => {}, onSelectionChange = () => {}, onCommand = () => false, placeholder = "", label = "Your draft" } = options;
  // Formatting shortcuts are handled by the app (docs/draft-desk/js/format.js), so they work the same in the textarea fallback.
  const shortcut = (name) => () => onCommand(name) !== false;
  const view = new EditorView({
    parent,
    state: EditorState.create({
      doc,
      extensions: [
        history(),
        drawSelection(),
        highlightSpecialChars(),
        EditorView.lineWrapping,
        markdownLook,
        placeholderExt(placeholder),
        keymap.of([
          { key: "Mod-b", run: shortcut("bold") },
          { key: "Mod-i", run: shortcut("italic") },
          { key: "Mod-Alt-1", run: shortcut("h1") },
          { key: "Mod-Alt-2", run: shortcut("h2") },
          { key: "Mod-Alt-3", run: shortcut("h3") },
          { key: "Mod-Shift-8", run: shortcut("bullet") },
          { key: "Mod-Shift-7", run: shortcut("number") },
          { key: "Mod-s", run: shortcut("snapshot") },
          ...defaultKeymap,
          ...historyKeymap,
          indentWithTab,
        ]),
        EditorView.contentAttributes.of({ "aria-label": label, spellcheck: "true", autocorrect: "on", autocapitalize: "sentences" }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChange(update.state.doc.toString());
          if (update.selectionSet || update.docChanged) onSelectionChange();
        }),
      ],
    }),
  });
  return {
    kind: "codemirror",
    getText: () => view.state.doc.toString(),
    setText: (text) => {
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text } });
    },
    getSelection: () => {
      const { from, to } = view.state.selection.main;
      return { from, to, text: view.state.sliceDoc(from, to) };
    },
    readingPosition: () => {
      if (!view.scrollDOM.clientHeight) return null;
      const y = view.scrollDOM.scrollTop;
      const block = view.lineBlockAtHeight(y);
      const pos = block.to === block.from ? Math.min(block.to + 1, view.state.doc.length) : block.from;
      return {pos, gap: Math.max(12, view.lineBlockAt(pos).top - y)};
    },
    restorePosition: ({pos, gap}) => {
      view.dispatch({effects: EditorView.scrollIntoView(Math.min(pos, view.state.doc.length), {y:"start", yMargin:gap})});
    },
    select: (from, to, paragraphStart) => {
      view.dispatch({
        selection: { anchor: from, head: to },
        scrollIntoView: paragraphStart === undefined,
        effects: paragraphStart === undefined ? [] :
          EditorView.scrollIntoView(paragraphStart, { y: "start", yMargin: 12 }),
      });
      view.focus();
    },
    applyChange: (c) => {
      view.dispatch({ changes: { from: c.from, to: c.to, insert: c.insert }, selection: { anchor: c.selFrom, head: c.selTo }, scrollIntoView: true, userEvent: "input.format" });
      view.focus();
    },
    insertText: (text) => {
      view.dispatch(view.state.replaceSelection(text), { scrollIntoView: true, userEvent: "input.paste" });
      view.focus();
    },
    undo: () => { undo(view); view.focus(); },
    redo: () => { redo(view); view.focus(); },
    selectAll: () => { selectAll(view); view.focus(); },
    hasFocus: () => view.hasFocus,
    contentDOM: view.contentDOM,
    focus: () => view.focus(),
    destroy: () => view.destroy(),
  };
}
