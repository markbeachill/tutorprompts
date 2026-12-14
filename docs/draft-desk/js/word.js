/* Local, text-only conversion. No source markup is mounted in the editor. */
(function (root) {
  "use strict";
  const wrap = (text, mark) => text.replace(/^(\s*)([\s\S]*?\S)(\s*)$/, (_, a, b, c) => a + mark + b + mark + c);
  const link = (s, url) => /^https?:\/\/[^\s<>]+$/i.test(url)
    ? "[" + s + "](" + url.replace(/\)/g, "%29") + ")" : s;
  const clean = s => s.replace(/\r\n?/g, "\n");
  const repair = s => clean(s).replace(/([^\n])\n(?=[^\n])/g, "$1\n\n");
  function htmlText(html, opts = {}) {
    const template = document.createElement("template");
    template.innerHTML = html;
    function visit(node) {
      if (node.nodeType === 3) return node.data.replace(/[\r\n\t]+/g, " ");
      const tag = node.localName;
      if (node.nodeType !== 1 || /^(script|style|head|title|meta|noscript|iframe|object|svg|xml|del)$/.test(tag)) return "";
      if (tag === "br") return "\n";
      const style = node.getAttribute("style") || "";
      if (/mso-list:\s*ignore|display:\s*none/i.test(style)) return "";
      let s = Array.from(node.childNodes, visit).join("");
      if (opts.format !== false) {
        if (tag === "a") s = link(s, node.getAttribute("href") || "");
        if (/^(b|strong)$/.test(tag) || /font-weight:\s*(bold|[6-9]00)/i.test(style)) s = wrap(s,"**");
        if (/^(i|em)$/.test(tag) || /font-style:\s*italic/i.test(style)) s = wrap(s,"*");
      }
      const heading = /^h([1-6])$/.exec(tag) || /MsoHeading([1-6])/i.exec(node.className);
      const list = tag === "li" || /mso-list:\s*l\d/i.test(style);
      if (list || heading || /^(p|div|tr|blockquote|section)$/.test(tag)) {
        const prefix = opts.structure === false ? "" : heading ? "#".repeat(+heading[1])+" " :
          list ? (node.parentElement?.localName === "ol" ? (Array.from(node.parentElement.children).indexOf(node)+1)+". " : "- ") : "";
        return prefix + s.trim() + (list ? "\n" : "\n\n");
      }
      return tag === "td" ? s + "\t" : s;
    }
    return Array.from(template.content.childNodes, visit).join("").replace(/\n[ \t]+(?=\n)/g,"\n").replace(/\n{3,}/g,"\n\n").trim();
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
      if (!/^word\/(document\.xml|numbering\.xml|styles\.xml|_rels\/document\.xml\.rels)$/.test(name)) continue;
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
    const attr = (node,name="val") => node?.getAttribute("w:"+name) || "";
    const val = (node,tag) => attr(first(node,tag));
    const on = (node,tag) => !!first(node,tag) && !/^(0|false|off)$/.test(val(node,tag));
    const urls = new Map(all(files.get("word/_rels/document.xml.rels"),"Relationship").map(r=>[r.getAttribute("Id"),r.getAttribute("Target")]));
    const styles = new Map(all(files.get("word/styles.xml"),"style").map(r=>[attr(r,"styleId"),r]));
    const numbering = files.get("word/numbering.xml");
    const counters = new Map();
    function render(node) {
      const tag=node.localName;
      if (tag==="t") return node.textContent;
      if (tag==="br" || tag==="cr") return "\n";
      if (tag==="tab") return "\t";
      if (["del","moveFrom","instrText","drawing","object","pPr","rPr"].includes(tag)) return "";
      let s=Array.from(node.children,render).join("");
      if (tag==="hyperlink") return link(s,urls.get(node.getAttribute("r:id")) || "");
      if (tag==="r") {
        const props=first(node,"rPr"), style=styles.get(val(props,"rStyle"));
        if (on(props,"i") || on(style,"i")) s=wrap(s,"*");
        if (on(props,"b") || on(style,"b")) s=wrap(s,"**");
      }
      return s;
    }
    const blocks=[];
    for (const p of all(files.get("word/document.xml"),"p")) {
      const s=render(p);
      if (!s.trim()) continue;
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
      blocks.push(prefix+s);
    }
    if (!blocks.length) throw Error("No readable paragraphs found.");
    return blocks.join("\n\n");
  }
  root.DraftDeskWord = {htmlText,docx,repair,clean};
})(typeof window==="undefined"?module.exports:window);
