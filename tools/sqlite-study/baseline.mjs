// CPU work only. No browser transactions or GUI. Run separately from timing trials.
import {createRequire} from "node:module";
import {fixture,measure} from "./model.mjs";
const require=createRequire(import.meta.url);
const ST=require("../../docs/draft-desk/js/store.js");
const Z=require("../../docs/draft-desk/js/zip.js");
const C=require("../../docs/draft-desk/js/core.js");
const sample=fixture(300);
const bytes=Z.backupZip(sample,p=>C.buildRecordMarkdown(p,{})).length;
console.log({zipSample:sample.pieces.length,bytes});
for(const n of [1000,10000]){
  const state=fixture(n);
  const before=ST.records(state);
  const current=measure(i=>{
    state.pieces[0].text="Study ".repeat(999)+(i+1);
    if(ST.diff(before,ST.records(state)).put.length!==1)throw Error("Expected one changed record");
  },5);
  const one=measure(i=>{
    state.pieces[0].text="Study ".repeat(999)+(i+1);
    const json=JSON.stringify(state.pieces[0]);
    if(json===before.get("p:p0"))throw Error("No change");
  },5);
  console.log({n,current,one});
}
