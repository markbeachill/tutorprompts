import {DatabaseSync} from "node:sqlite";
import {createRequire} from "node:module";
import {writeFileSync} from "node:fs";
import {join} from "node:path";
import assert from "node:assert/strict";
import {fixture,migrate,read,benchmark,measure} from "./model.mjs";
const require=createRequire(import.meta.url);
const Z=require("../../docs/draft-desk/js/zip.js");
const C=require("../../docs/draft-desk/js/core.js");
const [dir,action]=process.argv.slice(2);
const file=join(dir,action==="verify"?"web.db":"native.db");
const con=new DatabaseSync(file);
const stmts=new Map();
function stmt(sql) {
  if(!stmts.has(sql))stmts.set(sql,con.prepare(sql));
  return stmts.get(sql);
}
const db={exec:s=>con.exec(s),run:(s,b)=>stmt(s).run(...b),rows:(s,b=[])=>stmt(s).all(...b)};
db.exec("PRAGMA foreign_keys=ON;PRAGMA synchronous=FULL");
const check=()=>{
  assert.equal(db.rows("PRAGMA integrity_check")[0].integrity_check,"ok");
  assert.deepEqual(db.rows("PRAGMA foreign_key_check"),[]);
};
if(action==="create"){
  const original=fixture(30);
  const zip=Z.backupZip(original,p=>C.buildRecordMarkdown(p,{}));
  const legacy=await Z.readBackup(Buffer.from(JSON.stringify(original)),"old.json");
  const restored=await Z.readBackup(zip,"backup.zip");
  assert.deepEqual(legacy,original);
  assert.deepEqual(restored,original);
  assert.throws(()=>migrate(db,{...legacy,pieces:[legacy.pieces[0],legacy.pieces[0]]}),/UNIQUE/);
  assert.equal(db.rows("SELECT count(*) n FROM sqlite_master WHERE type='table'")[0].n,0);
  migrate(db,restored);
  assert.deepEqual(read(db),original);
  check();
  writeFileSync(join(dir,"seed.zip"),zip);
  console.log(JSON.stringify({node:process.version,electron:process.versions.electron,sqlite:db.rows("select sqlite_version() v")[0].v,zipBytes:zip.length,rollback:true}));
} else if(action==="verify"){
  check();
  assert.deepEqual(read(db),fixture(30));
  const zip=Z.backupZip(read(db),p=>C.buildRecordMarkdown(p,{}));
  assert.deepEqual(await Z.readBackup(zip,"restored.zip"),fixture(30));
  console.log("Web database -> native -> Draft Desk ZIP verified");
} else if(action==="crash"){
  db.exec("PRAGMA cache_size=5;BEGIN IMMEDIATE;UPDATE drafts SET body='interrupted';DELETE FROM steps");
  process.exit(77);
} else if(action==="bench"){
  check();
  assert.deepEqual(read(db),fixture(30));
  console.log("Native crash recovery verified");
  for(const n of [1000,10000]){
    console.log(JSON.stringify(benchmark(db,n)));
    const reopen=measure(()=>{
      const other=new DatabaseSync(file,{readOnly:true});
      other.prepare("SELECT id,title FROM drafts ORDER BY seq DESC LIMIT 50").all();
      other.close();
    },5);
    console.log(JSON.stringify({n,reopen}));
  }
  check();
  const copy=join(dir,"snapshot.db");
  const ms=measure(()=>db.run("vacuum into ?",[copy]),1);
  const restored=new DatabaseSync(copy,{readOnly:true});
  assert.equal(restored.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
  assert.equal(restored.prepare("SELECT count(*) AS n FROM drafts").get().n,10000);
  assert.equal(restored.prepare("SELECT count(*) AS n FROM steps").get().n,db.rows("SELECT count(*) AS n FROM steps")[0].n);
  restored.close();
  console.log(JSON.stringify({snapshotMs:ms}));
}
con.close();
