/* Draft Desk: Read aloud (after ChordMusic's karaoke).

   The computer reads the student's own draft back to them, one sentence at a time, and the
   reading view highlights the sentence being read. It uses the browser's own speech
   (speechSynthesis): no AI, and Draft Desk sends nothing. Voices marked as online by the
   system (localService false, such as some of Chrome's "Google" voices) may send the text
   to the browser maker's speech service, so Draft Desk prefers voices on this computer and
   labels the others "online".

   This file is the pure part: the sentences to read and their places in the draft, the
   words to say, which voice to use and the speeds. The screen part is in app.js
   ("read aloud"). No DOM: tested by src/draft-desk/test-core.mjs. */
(function (root, factory) {
  const api = factory(root.DraftDeskSentences || (typeof require === "function" ? require("./sentences.js") : null));
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.DraftDeskSpeech = api;
})(typeof self !== "undefined" ? self : this, function (S) {
  "use strict";

  const RATES = [
    { value: 0.6, label: "Very slow" },
    { value: 0.8, label: "Slow" },
    { value: 1, label: "Normal" },
    { value: 1.2, label: "Quick" },
    { value: 1.45, label: "Very quick" },
  ];
  const cleanRate = (r) => (RATES.some((x) => x.value === Number(r)) ? Number(r) : 1);

  // The language tag for each English the student can choose (Options, English).
  const LANGS = { "UK English": "en-GB", "US English": "en-US", "Canadian English": "en-CA", "Australian English": "en-AU" };

  /* What to say for a piece of draft text: the words without Markdown marks. */
  function sayable(text) {
    return String(text || "")
      .replace(/^\s*(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+[.)]\s+|\[\^[^\]\s]+\]:\s*)+/gm, "")
      .replace(/\[\^[^\]\s]+\]/g, "")
      .replace(/\\([\\`*_{}[\]()#+\-.!|<>~^])/g, "$1")
      .replace(/(\*\*|__)(?=\S)(.+?\S)\1/g, "$2")
      .replace(/(^|[^*_\w])([*_])(?=\S)([^*_\n]+?\S)\2(?![*_\w])/g, "$1$3")
      .replace(/\s+/g, " ")
      .trim();
  }

  /* The sentences to read, in order, with their places in the draft:
     [{i, start, end, text, say, para}]. Headings and list items are sentences of their own.
     para counts blocks separated by blank lines, from 1. */
  function units(text) {
    const src = String(text || "");
    const out = [];
    for (const s of S.splitDraftSentences(src)) {
      const say = sayable(s.text);
      if (!/[\p{L}\d]/u.test(say)) continue;
      const before = src.slice(0, s.start);
      const para = (before.match(/\n[ \t]*(?:\n[ \t]*)+/g) || []).length + 1;
      out.push({ i: out.length, start: s.start, end: s.end, text: s.text, say, para });
    }
    // Number paragraphs 1, 2, 3 … in the order they appear, whatever blank lines there are.
    let last = null;
    let n = 0;
    for (const u of out) {
      if (u.para !== last) {
        n++;
        last = u.para;
      }
      u.para = n;
    }
    return out;
  }

  /* The sentence to start from for a cursor at offset: the one it is in, or the next one. */
  function startAt(list, offset) {
    if (!list.length) return -1;
    const pos = Math.max(0, Number(offset) || 0);
    const inside = list.findIndex((u) => pos >= u.start && pos <= u.end);
    if (inside !== -1) return inside;
    const next = list.findIndex((u) => u.start >= pos);
    return next === -1 ? list.length - 1 : next;
  }

  /* The sentences of the paragraph at offset: [first, last] indexes. */
  function paragraphRange(list, offset) {
    const i = startAt(list, offset);
    if (i === -1) return null;
    const p = list[i].para;
    let a = i;
    let b = i;
    while (a > 0 && list[a - 1].para === p) a--;
    while (b < list.length - 1 && list[b + 1].para === p) b++;
    return [a, b];
  }

  /* The voices worth offering for an English: English voices, this English first, voices on
     this computer before online ones, then by name. Each is {name, lang, online, voice}. */
  function voiceChoices(voices, english) {
    const want = (LANGS[english] || "en-GB").toLowerCase();
    const list = (voices || [])
      .filter((v) => v && /^en([-_]|$)/i.test(v.lang || ""))
      .map((v) => ({ name: v.name, lang: v.lang, online: v.localService === false, voice: v }));
    const score = (c) => (c.lang.replace("_", "-").toLowerCase() === want ? 0 : 2) + (c.online ? 1 : 0);
    return list.sort((a, b) => score(a) - score(b) || a.name.localeCompare(b.name));
  }

  /* The voice to use: the one the student chose if it is still there, otherwise the best
     choice (on this computer, in their English). null when there is no English voice. */
  function pickVoice(voices, english, chosen) {
    const list = voiceChoices(voices, english);
    return (chosen && list.find((c) => c.name === chosen)) || list[0] || null;
  }

  /* "Sentence 3 of 12 (paragraph 2)". */
  function where(list, i) {
    const u = list[i];
    if (!u) return "";
    return `Sentence ${i + 1} of ${list.length} (paragraph ${u.para})`;
  }

  return { RATES, LANGS, cleanRate, sayable, units, startAt, paragraphRange, voiceChoices, pickVoice, where };
});
