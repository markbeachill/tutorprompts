/* Local, text-only conversion. No source markup is mounted in the editor. */
(function (root) {
  "use strict";
  const wrap = (text, mark) => text.replace(/^(\s*)([\s\S]*?\S)(\s*)$/, (_, a, b, c) => a + mark + b + mark + c);
  const link = (s, url) => /^https?:\/\/[^\s<>]+$/i.test(url)
    ? "[" + s + "](" + url.replace(/\)/g, "%29") + ")" : s;
  const clean = s => s.replace(/\r\n?/g, "\n");
  const repair = s => clean(s).replace(/([^\n])\n(?=[^\n])/g, "$1\n\n");
  // A cell of a Markdown table: one line, pipes escaped.
  const cell = s => s.replace(/\s*\n\s*/g, " ").replace(/\|/g, "\\|").trim();
  /* Rows of cells to a Markdown (GFM) table: the first row is the header. Rows are padded
     to the same number of cells. Returns "" when there is nothing in it. */
  function pipeTable(rows) {
    rows = rows.filter(r => r.some(c => c.trim()));
    if (!rows.length) return "";
    const width = Math.max(...rows.map(r => r.length));
    const line = r => "| " + Array.from({length:width}, (_, i) => cell(r[i] || "")).join(" | ") + " |";
    // A header row is shown bold anyway: drop bold marks around a whole header cell.
    const head = rows[0].map(c => c.trim().replace(/^\*\*([^*]+)\*\*$/, "$1"));
    return [line(head), "|" + " - |".repeat(width), ...rows.slice(1).map(line)].join("\n");
  }
  // Footnote and endnote links as Word and Google Docs put them on the clipboard:
  // a reference (#_ftn1, #_edn1, #ftnt1) and the note's own back link (#_ftnref1, #ftnt_ref1).
  const NOTE_REF = /^#_?(ftn|edn|ftnt)(\d+)$/i;
  const NOTE_BACK = /^#_?(ftn|edn|ftnt_?)ref(\d+)$/i;
  const noteLabel = (kind, n) => (/^edn/i.test(kind) ? "e" : "") + n;
  const NOTE_MARK = "\u0000note:";

  function htmlText(html, opts = {}) {
    const template = document.createElement("template");
    template.innerHTML = html;
    const structure = opts.structure !== false;
    function visit(node) {
      if (node.nodeType === 3) return node.data.replace(/[\r\n\t]+/g, " ");
      const tag = node.localName;
      if (node.nodeType !== 1 || /^(script|style|head|title|meta|noscript|iframe|object|svg|xml|del)$/.test(tag)) return "";
      if (tag === "br") return "\n";
      const style = node.getAttribute("style") || "";
      if (/mso-list:\s*ignore|display:\s*none/i.test(style)) return "";
      if (tag === "a") {
        const href = node.getAttribute("href") || "";
        let m = NOTE_BACK.exec(href);
        if (m) return NOTE_MARK + noteLabel(m[1], m[2]) + "\u0000";
        m = NOTE_REF.exec(href);
        if (m) return "[^" + noteLabel(m[1], m[2]) + "]";
      }
      if (tag === "table" && structure && !node.parentElement?.closest("table")) {
        const rows = Array.from(node.rows || [], tr => {
          const cells = [];
          for (const td of tr.cells) {
            cells.push(Array.from(td.childNodes, visit).join("").replace(/\n+/g, " "));
            for (let k = 1; k < (td.colSpan || 1); k++) cells.push("");
          }
          return cells;
        });
        const table = pipeTable(rows);
        return table ? "\n\n" + table + "\n\n" : "";
      }
      let s = Array.from(node.childNodes, visit).join("");
      if (opts.format !== false) {
        if (tag === "a") s = link(s, node.getAttribute("href") || "");
        if (/^(b|strong)$/.test(tag) || /font-weight:\s*(bold|[6-9]00)/i.test(style)) s = wrap(s,"**");
        if (/^(i|em)$/.test(tag) || /font-style:\s*italic/i.test(style)) s = wrap(s,"*");
      }
      const heading = /^h([1-6])$/.exec(tag) || /MsoHeading([1-6])/i.exec(node.className);
      const list = tag === "li" || /mso-list:\s*l\d/i.test(style);
      if (list || heading || /^(p|div|tr|blockquote|section)$/.test(tag)) {
        const prefix = !structure ? "" : heading ? "#".repeat(+heading[1])+" " :
          list ? (node.parentElement?.localName === "ol" ? (Array.from(node.parentElement.children).indexOf(node)+1)+". " : "- ") : "";
        return prefix + s.trim() + (list ? "\n" : "\n\n");
      }
      return tag === "td" || tag === "th" ? s + "\t" : s;
    }
    let out = Array.from(template.content.childNodes, visit).join("");
    // A note's text starts with its back link: write it as "[^1]: the note".
    out = out.replace(new RegExp("(^|\\n)[ \\t]*" + NOTE_MARK + "([^\\u0000]+)\\u0000[\\s.:)\\]]*", "g"), (_, a, label) => a + "[^" + label + "]: ");
    out = out.replace(new RegExp(NOTE_MARK + "[^\\u0000]*\\u0000", "g"), "");
    return out.replace(/\n[ \t]+(?=\n)/g,"\n").replace(/(^|\n) +(?=\S)/g,"$1").replace(/\n{3,}/g,"\n\n").trim();
  }

  /* Footnote labels in pasted or opened text that are already used in the draft get the next
     free numbers, so [^1] in the new text does not join the draft's own note 1. */
  function relabelNotes(text, draft) {
    const label = /\[\^([^\]\s]+)\]/g;
    const taken = new Set(Array.from(String(draft || "").matchAll(label), m => m[1]));
    if (!taken.size) return text;
    const map = new Map();
    let n = 0;
    for (const m of String(text).matchAll(label)) {
      if (map.has(m[1])) continue;
      if (!taken.has(m[1])) { map.set(m[1], m[1]); taken.add(m[1]); continue; }
      do n++; while (taken.has(String(n)));
      map.set(m[1], String(n));
      taken.add(String(n));
    }
    return String(text).replace(label, (_, l) => "[^" + (map.get(l) || l) + "]");
  }

  // Read only the required OOXML parts, with bounded decompression. No external relationships are fetched.
  async function parts(bytes) {
    if (bytes.byteLength > 32*1024*1024) throw Error("Word file too large. Use a file under 32 MB.");
    const v = new DataView(bytes), u16 = i=>v.getUint16(i,true), u32 = i=>v.getUint32(i,true);
    const decoder = new TextDecoder();
    let end = bytes.byteLength - 22;
    while (end >= Math.max(0, bytes.byteLength - 65557) && u32(end) !== 0x06054b50) end--;
    if (end < 0 || u32(end)!==0x06054b50) throw Error("Choose an unencrypted .docx file.");
    let pos = u32(end+16), budget = 16*1024*1024;
    const result = new Map();
    for (let i=0;i<u16(end+10);i++) {
      if (u32(pos)!==0x02014b50) throw Error("Damaged Word archive.");
      const len = u16(pos+28), name = decoder.decode(bytes.slice(pos+46,pos+46+len));
      const offset = u32(pos+42), compressed = u32(pos+20), size = u32(pos+24), method = u16(pos+10);
      pos += 46+len+u16(pos+30)+u16(pos+32);
      if (!/^word\/(document\.xml|numbering\.xml|styles\.xml|footnotes\.xml|endnotes\.xml|_rels\/document\.xml\.rels)$/.test(name)) continue;
      if (size > budget || ![0,8].includes(method) || u32(offset)!==0x04034b50) throw Error("Unsupported or oversized Word document.");
      budget -= size;
      const start = offset+30+u16(offset+26)+u16(offset+28);
      let stream = new Blob([bytes.slice(start,start+compressed)]).stream();
      if (method===8) stream = stream.pipeThrough(new DecompressionStream("deflate-raw"));
      const reader = stream.getReader(), data = new Uint8Array(size);
      let n=0;
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        if (n+value.length>size) { await reader.cancel(); throw Error("Invalid Word part size."); }
        data.set(value,n); n+=value.length;
      }
      const xml = decoder.decode(data);
      if (n!==size || /<!DOCTYPE/i.test(xml)) throw Error("Invalid Word document.");
      const doc = new DOMParser().parseFromString(xml,"application/xml");
      if (doc.getElementsByTagName("parsererror").length) throw Error("Cannot read Word XML.");
      result.set(name,doc);
    }
    if (!result.has("word/document.xml")) throw Error("This file does not contain a Word document.");
    return result;
  }

  async function docx(bytes) {
    const files = await parts(bytes);
    const all = (node,tag) => Array.from(node?.getElementsByTagNameNS("*",tag) || []);
    const first = (node,tag) => all(node,tag)[0];
    const kids = (node,tag) => Array.from(node?.children || []).filter(e=>e.localName===tag);
    const attr = (node,name="val") => node?.getAttribute("w:"+name) || "";
    const val = (node,tag) => attr(first(node,tag));
    const on = (node,tag) => !!first(node,tag) && !/^(0|false|off)$/.test(val(node,tag));
    const urls = new Map(all(files.get("word/_rels/document.xml.rels"),"Relationship").map(r=>[r.getAttribute("Id"),r.getAttribute("Target")]));
    const styles = new Map(all(files.get("word/styles.xml"),"style").map(r=>[attr(r,"styleId"),r]));
    const numbering = files.get("word/numbering.xml");
    const counters = new Map();
    // Footnotes and endnotes, numbered in the order they are first referred to: [^1], [^2] …
    // (endnotes [^e1] …), with their text added at the end of the draft.
    const notes = { footnote: new Map(), endnote: new Map() };
    const noteText = { footnote: new Map(all(files.get("word/footnotes.xml"),"footnote").map(n=>[attr(n,"id"),n])),
                       endnote: new Map(all(files.get("word/endnotes.xml"),"endnote").map(n=>[attr(n,"id"),n])) };
    function note(kind, id) {
      const map = notes[kind];
      if (!map.has(id)) map.set(id, (kind==="endnote" ? "e" : "") + (map.size+1));
      return "[^" + map.get(id) + "]";
    }
    function render(node) {
      const tag=node.localName;
      if (tag==="t") return node.textContent;
      if (tag==="br" || tag==="cr") return "\n";
      if (tag==="tab") return "\t";
      if (tag==="footnoteReference") return note("footnote", attr(node,"id"));
      if (tag==="endnoteReference") return note("endnote", attr(node,"id"));
      if (["del","moveFrom","instrText","drawing","object","pPr","rPr","footnoteRef","endnoteRef"].includes(tag)) return "";
      let s=Array.from(node.children,render).join("");
      if (tag==="hyperlink") return link(s,urls.get(node.getAttribute("r:id")) || "");
      if (tag==="r") {
        const props=first(node,"rPr"), style=styles.get(val(props,"rStyle"));
        if (on(props,"i") || on(style,"i")) s=wrap(s,"*");
        if (on(props,"b") || on(style,"b")) s=wrap(s,"**");
      }
      return s;
    }
    function paragraph(p) {
      const s=render(p);
      if (!s.trim()) return "";
      const style=val(p,"pStyle"), heading=/^heading\s*([1-6])/i.exec(val(styles.get(style),"name") || style);
      const num=val(p,"numId"), level=val(p,"ilvl")||"0";
      let prefix=heading ? "#".repeat(+heading[1])+" " : "";
      if (num && num!=="0") {
        const id=val(all(numbering,"num").find(e=>attr(e,"numId")===num),"abstractNumId");
        const def=all(numbering,"abstractNum").find(e=>attr(e,"abstractNumId")===id);
        const lvl=all(def,"lvl").find(e=>attr(e,"ilvl")===level);
        const key=num+"-"+level, n=counters.get(key) || Number(val(lvl,"start")) || 1;
        counters.set(key,n+1);
        prefix=val(lvl,"numFmt")==="bullet" ? "- " : n+". ";
      }
      return prefix+s;
    }
    // A cell's text on one line (a table inside a cell is read as text).
    const cellText = tc => all(tc,"p").map(render).map(s=>s.trim()).filter(Boolean).join(" ");
    function table(tbl) {
      const rows = kids(tbl,"tr").map(tr => {
        const cells = [];
        for (const tc of kids(tr,"tc")) {
          const merged = first(first(tc,"tcPr"),"vMerge");
          cells.push(merged && attr(merged) !== "restart" ? "" : cellText(tc));
          for (let k=1; k<(Number(val(first(tc,"tcPr"),"gridSpan"))||1); k++) cells.push("");
        }
        return cells;
      });
      return pipeTable(rows);
    }
    const blocks=[];
    (function walk(parent) {
      for (const el of parent?.children || []) {
        if (el.localName==="p") { const b=paragraph(el); if (b) blocks.push(b); }
        else if (el.localName==="tbl") { const t=table(el); if (t) blocks.push(t); }
        else if (["sdt","sdtContent","customXml","ins","moveTo"].includes(el.localName)) walk(el);
      }
    })(first(files.get("word/document.xml"),"body"));
    for (const kind of ["footnote","endnote"]) {
      for (const [id,label] of notes[kind]) {
        const text = all(noteText[kind].get(id),"p").map(render).map(s=>s.replace(/\s+/g," ").trim()).filter(Boolean).join(" ");
        if (text) blocks.push("[^"+label+"]: "+text);
      }
    }
    if (!blocks.length) throw Error("No readable paragraphs found.");
    return blocks.join("\n\n");
  }
  root.DraftDeskWord = {htmlText,docx,repair,clean,pipeTable,relabelNotes};
})(typeof window==="undefined"?module.exports:window);
