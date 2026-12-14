(function(root) {
  "use strict";
  function scope(source, opts) {
    let text = source;
    if (opts.refs) text = text.split(/^[ \t#*]*(?:bibliography|references|works cited)[*: \t]*$/im)[0];
    if (opts.first) {
      const first=text.search(/\S/);
      if(first>=0) {
        const body=text.slice(first);
        const gap=body.search(/\n[ \t]*\n/);
        const end=gap>=0?gap:body.indexOf("\n");
        text=end<0?"":" ".repeat(first+end)+body.slice(end);
      }
    }
    if (opts.headings) text = text.replace(/^[ \t]*#{1,6}[ \t]+.*$/gm,m=>" ".repeat(m.length));
    const offset = text.length-text.trimStart().length;
    return {text:text.trim(),offset};
  }

  function sections(sentences,text,limit=600) {
    const groups=[];
    let count=0, prev;
    for(const s of sentences) {
      const words=s.text.split(/\s+/).length;
      if(!prev || count+words>limit || (count>=limit*.7 && text.slice(prev.end,s.start).includes("\n"))) {
        groups.push([]);
        count=0;
      }
      groups.at(-1).push(s.n);
      count+=words;
      prev=s;
    }
    return groups;
  }

  function input(sentences,ids) {
    const context = n=>sentences[n-1] ? "Context only (do not review): "+sentences[n-1].text : "";
    return [context(ids[0]-1),...ids.map(n=>"[S"+n+"] "+sentences[n-1].text),context(ids.at(-1)+1)].filter(Boolean).join("\n");
  }
  const schema = [
    "WT4-S direct delivery. Retain WT4 teaching and accuracy rules. This format overrides every other output, layout and summary instruction.",
    'Return ONLY JSON Lines. One object per numbered sentence, in order. Use the original number. No fences, headers or prose.',
    'For a clean sentence use {"n":1,"mistakes":[]}. For errors use {"n":2,"mistakes":[{"words":"exact substring","type":"error category","correction":"minimal local cue","explanation":"why","note":"short grammar note"}]}.',
    "Quote the shortest relevant exact original words, including an adjacent word for omissions. Never rewrite a sentence. No line breaks in fields. Do not assess unnumbered context."
  ].join("\n");
  function structured(template) {
    return template.replace(/<!-- FILE: wt4-sentence-review\.md -->[\s\S]*?<!-- END FILE -->/,schema)+"\n"+schema;
  }
  function record(line,sentences,allowed) {
    let r;
    try {r=JSON.parse(line);} catch {return null;}
    if(!Number.isInteger(r?.n)||!allowed.has(r.n)||!Array.isArray(r.mistakes)) return null;
    const mistakes=[];
    for(const m of r.mistakes) {
      const obj={};
      for(const k of ["words","type","correction","explanation","note"]) {
        const v=m?.[k] ?? "";
        if(typeof v!=="string" || /[\r\n]/.test(v) || (k!=="note"&&!v.trim())) return null;
        obj[k]=v.trim();
      }
      if(!sentences[r.n-1].text.includes(obj.words)) return null;
      mistakes.push(obj);
    }
    return {n:r.n,mistakes};
  }
  function report(step,markers) {
    const rows=Object.values(step.job.records), counts=new Map();
    const lines=[markers.review_start,"Tool: WT4-S","First focus: "+(rows.length===step.sentences.length?"":"PARTIAL review. ")+rows.length+" of "+step.sentences.length+" sentences checked."];
    for(const r of rows) {
      if(!r.mistakes.length) continue;
      lines.push("S"+r.n,"Sentence: "+step.sentences[r.n-1].text);
      for(const m of r.mistakes) {
        lines.push("Words: "+m.words,"Type: "+m.type,"Correction: "+m.correction,"Explanation: "+m.explanation,"Grammar note: "+m.note);
        counts.set(m.type,(counts.get(m.type)||0)+1);
      }
    }
    if(!counts.size) lines.push("No mistakes found.");
    else lines.push("Patterns:",...Array.from(counts,([type,n])=>"- "+type+": "+n));
    return lines.concat(markers.review_end).join("\n");
  }
  root.DraftDeskReview={scope,sections,input,structured,record,report};
})(typeof window==="undefined"?module.exports:window);
