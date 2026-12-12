/* Draft Desk editor wrapper.
   Tries the vendored CodeMirror 6 bundle (vendor/codemirror-editor.js, built from
   src/draft-desk/editor/). If it cannot load, for example on a very old browser or a
   blocked file, it falls back to a plain textarea with the same small interface:
   getText, setText, getSelection, focus. */
(function () {
  "use strict";

  function textareaEditor(parent, options) {
    const ta = document.createElement("textarea");
    ta.className = "dd-textarea";
    ta.value = options.doc || "";
    ta.placeholder = options.placeholder || "";
    ta.setAttribute("aria-label", options.label || "Your draft");
    ta.spellcheck = true;
    parent.appendChild(ta);
    ta.addEventListener("input", () => options.onChange && options.onChange(ta.value));
    const sel = () => options.onSelectionChange && options.onSelectionChange();
    ["select", "keyup", "mouseup", "input"].forEach((ev) => ta.addEventListener(ev, sel));
    const keys = { b: "bold", i: "italic", s: "snapshot" };
    ta.addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      let name = !e.altKey && !e.shiftKey ? keys[e.key.toLowerCase()] : null;
      if (e.altKey && ["1", "2", "3"].includes(e.key)) name = "h" + e.key;
      if (e.shiftKey && e.key === "*") name = "bullet";
      if (e.shiftKey && e.key === "&") name = "number";
      if (name && options.onCommand && options.onCommand(name) !== false) e.preventDefault();
    });
    // execCommand("insertText") keeps the browser's own undo history; setRangeText is the fallback.
    const replace = (from, to, text) => {
      ta.focus();
      ta.setSelectionRange(from, to);
      let ok = false;
      try {
        ok = document.execCommand("insertText", false, text);
      } catch (e) {
        ok = false;
      }
      if (!ok) ta.setRangeText(text, from, to, "end");
      if (options.onChange) options.onChange(ta.value);
    };
    return {
      kind: "textarea",
      getText: () => ta.value,
      setText: (t) => {
        ta.value = t;
      },
      getSelection: () => ({ from: ta.selectionStart, to: ta.selectionEnd, text: ta.value.slice(ta.selectionStart, ta.selectionEnd) }),
      applyChange: (c) => {
        replace(c.from, c.to, c.insert);
        ta.setSelectionRange(c.selFrom, c.selTo);
        sel();
      },
      insertText: (text) => replace(ta.selectionStart, ta.selectionEnd, text),
      undo: () => { ta.focus(); document.execCommand("undo"); },
      redo: () => { ta.focus(); document.execCommand("redo"); },
      selectAll: () => { ta.focus(); ta.select(); sel(); },
      hasFocus: () => document.activeElement === ta,
      contentDOM: ta,
      focus: () => ta.focus(),
      destroy: () => ta.remove(),
    };
  }

  async function createEditor(parent, options) {
    try {
      const url = new URL("vendor/codemirror-editor.js", document.baseURI).href;
      const mod = await import(url);
      return mod.createCodeMirrorEditor(parent, options);
    } catch (err) {
      console.warn("Draft Desk: CodeMirror did not load, using a plain text box instead.", err);
      return textareaEditor(parent, options);
    }
  }

  window.DraftDeskEditor = { createEditor, textareaEditor };
})();
