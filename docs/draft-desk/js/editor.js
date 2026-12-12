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
    return {
      kind: "textarea",
      getText: () => ta.value,
      setText: (t) => {
        ta.value = t;
      },
      getSelection: () => ({ from: ta.selectionStart, to: ta.selectionEnd, text: ta.value.slice(ta.selectionStart, ta.selectionEnd) }),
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
