// No production profile, external server or user files. Run with Node, see README.
import {createServer} from "node:http";
import {createRequire} from "node:module";
import {spawnSync} from "node:child_process";
import {mkdtempSync,readFileSync,writeFileSync,rmSync,readdirSync} from "node:fs";
import {join,dirname,extname} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
import {fixture} from "./model.mjs";
const require=createRequire(import.meta.url),{chromium}=require("playwright");
const root=dirname(fileURLToPath(import.meta.url));
const dist=dirname(require.resolve("@sqlite.org/sqlite-wasm"));
const dir=mkdtempSync(join(tmpdir(),"dd-study-"));
const base="/tutorprompts/draft-desk/";
const files=new Map();
for(const f of readdirSync(dist))if(/\.(mjs|wasm|js)$/.test(f))files.set("dist/"+f,join(dist,f));
for(const f of ["worker.mjs","model.mjs"])files.set(f,join(root,f));
for(const f of ["store.js","zip.js"])files.set(f,join(root,"../../docs/draft-desk/js",f));
for(const f of ["native.db","seed.zip"])files.set(f,join(dir,f));
const server=createServer(async(req,res)=>{
  if(!req.url.startsWith(base))return res.writeHead(404).end();
  const path=req.url.slice(base.length);
  if(!path)return res.writeHead(200,{"Content-Type":"text/html"}).end('<script src="./store.js"></script><script src="./zip.js"></script>');
  if(path==="web.db"&&req.method==="POST"&&req.headers.origin==="http://127.0.0.1:"+server.address().port){
    const parts=[];
    for await(const part of req)parts.push(part);
    writeFileSync(join(dir,path),Buffer.concat(parts));
    return res.writeHead(200).end();
  }
  if(!files.has(path))return res.writeHead(404).end();
  const type={".js":"text/javascript",".mjs":"text/javascript",".wasm":"application/wasm"}[extname(path)]||"application/octet-stream";
  res.writeHead(200,{"Content-Type":type}).end(readFileSync(files.get(path)));
});
function native(action){
  const r=spawnSync(require("../../desktop/node_modules/electron"),[join(root,"native.mjs"),dir,action],
    {encoding:"utf8",env:{...process.env,ELECTRON_RUN_AS_NODE:"1"},timeout:240000});
  if(r.stdout)console.log(r.stdout.trim());
  assert.equal(r.status,action==="crash"?77:0,String(r.error||r.stderr));
}
let browser;
try {
  native("create");
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const url="http://127.0.0.1:"+server.address().port+base;
  browser=await chromium.launch({channel:process.env.DD_CHANNEL||"chrome"});
  console.log("Browser",browser.version());
  const context=await browser.newContext();
  const page=await context.newPage();
  await page.goto(url);
  async function start(p){
    await p.evaluate(()=>{
      window.worker=new Worker("./worker.mjs",{type:"module"});
      window.call=(cmd,arg)=>new Promise((resolve,reject)=>{
        worker.onerror=e=>reject(Error(e.message||"worker failed"));
        worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data.ok);
        worker.postMessage({cmd,arg});
      });
    });
    return p.evaluate(()=>call("init"));
  }
  // After abrupt shutdown Chromium can briefly retain the old access handles.
  async function restart(){
    for(let i=0;;i++){
      try {return await start(page);}
      catch(e){
        if(i>=20 || !/NoModificationAllowedError/.test(e.message))throw e;
        await page.evaluate(()=>worker.terminate());
        await new Promise(r=>setTimeout(r,250));
      }
    }
  }
  console.log("Worker",await start(page));
  const expected=fixture(30);
  const migrated=await page.evaluate(async()=>{
    const state=await DraftDeskZip.readBackup(await (await fetch("./seed.zip")).arrayBuffer(),"seed.zip");
    const first=await DraftDeskStore.open();
    if(first.store.kind!=="indexeddb")throw Error("Need IndexedDB");
    await DraftDeskStore.save(first.store,state).done;
    first.store.db.close();
    const reloaded=await DraftDeskStore.open();
    reloaded.store.db.close();
    return call("migrate",reloaded.state);
  });
  assert.deepEqual(migrated,expected);
  native("verify");
  assert.deepEqual(await page.evaluate(()=>call("native")),expected);
  console.log("Native -> web verified");
  const second=await context.newPage();
  await second.goto(url);
  let blocked=false;
  try{await start(second);}catch(e){blocked=/NoModificationAllowedError|createSyncAccessHandle/.test(e.message);console.log("Second tab",e.message.slice(0,180));}
  assert.ok(blocked);
  await second.close();
  await page.evaluate(async()=>{await call("interrupt");worker.terminate();});
  await page.reload();
  await restart();
  assert.deepEqual(await page.evaluate(()=>call("read")),expected);
  console.log("Worker interruption and reload verified");
  for(const n of [1000,10000]){
    console.log("Browser SQL",JSON.stringify(await page.evaluate(n=>call("bench",n),n)));
    console.log("Browser reopen",await page.evaluate(()=>call("reopen")));
  }
  await page.evaluate(async()=>{await call("release");worker.terminate();});
  await page.reload();
  await restart();
  assert.equal(await page.evaluate(()=>call("count")),10000);
  await page.evaluate(()=>worker.terminate());
  console.log("10,000 drafts after reload verified");
  native("crash");
  native("bench");
  console.log("IndexedDB comparison",await page.evaluate(async()=>{
    const {fixture}=await import("./model.mjs");
    const state=fixture(1000);
    const {store}=await DraftDeskStore.open();
    if(store.kind!=="indexeddb")throw Error("IndexedDB unavailable");
    await DraftDeskStore.save(store,state).done;
    const med=async fn=>{
      const times=[];
      for(let i=0;i<11;i++){
        const start=performance.now();
        await fn(i);
        times.push(performance.now()-start);
      }
      return times.sort((a,b)=>a-b)[5];
    };
    const current=await med(async i=>{
      state.pieces[0].text="Study ".repeat(999)+i;
      await DraftDeskStore.save(store,state).done;
    });
    const one=await med(i=>new Promise((resolve,reject)=>{
      const p=state.pieces[0];
      p.text="Study ".repeat(999)+(i+11);
      const tx=store.db.transaction("records","readwrite");
      tx.objectStore("records").put(JSON.stringify(p),"p:"+p.id);
      tx.oncomplete=resolve;
      tx.onabort=()=>reject(tx.error);
    }));
    store.db.close();
    const reloaded=await DraftDeskStore.open();
    if(reloaded.state.pieces[0].text!==state.pieces[0].text)throw Error("wrong draft");
    return {n:1000,current,one};
  }));
} finally {
  await browser?.close();
  server.close();
  rmSync(dir,{recursive:true,force:true});
}
