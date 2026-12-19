// All folders and fixtures are temporary. Optional --large exercises >500 MiB.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const os=require("node:os");
const B=require("../../desktop/backup-writer.js");
const A=require("../../docs/draft-desk/js/archive.js");
const Z=require("../../docs/draft-desk/js/zip.js");
const lib=require("../../docs/draft-desk/vendor/zip.min.js");
const ST=require("../../docs/draft-desk/js/store.js");
const p={id:"1",text:"A draft \ud83d\udcdd".repeat(1000),project:"Unit A",title:"First",steps:[
  {type:"snapshot",v:0,text:"Early text"},{type:"sent",id:"s",text:"First request"},
  {type:"feedback",forSentId:"s",text:"Response",turns:[{role:"assistant",content:"Checked"}]}]};
const state={pieces:[p,{...p,id:"2",project:"Unit B",text:"Excluded",title:"Second"}],
  version:1,settings:{subject:"Private"},trash:[{piece:p}]};
const capture=project=>A.snapshot(state,ST.encoded,project);
const folder=fs.mkdtempSync(path.join(os.tmpdir(),"dd-zip-"));
const active=path.join(folder,"draft-desk-backup.zip");
async function verify(file,expected){
  const pieces=[];
  const result=await A.read(file,p=>pieces.push(p),{verify:true});
  assert.deepEqual(pieces,expected);
  return result;
}
async function run(){
  const snap=capture();
  const blob=await A.write(snap,p=>p.title);
  assert.ok(blob.size<Z.backupZip(state,p=>p.title).length);
  assert.deepEqual((await verify(blob,state.pieces)).meta.settings,state.settings);
  const project=await A.write(capture("Unit A"),p=>p.title);
  const {meta}=await verify(project,[p]);
  assert.equal(meta.settings,undefined);
  assert.equal(meta.trash,undefined);
  assert.equal(meta.project,"Unit A");
  await assert.rejects(A.read(blob,()=>{},{budget:100}),/storage/);
  await assert.rejects(A.read(blob.slice(0,-22)));
  const damaged=new Uint8Array(await blob.arrayBuffer());
  const start=30+damaged[26]+256*damaged[27]+damaged[28]+256*damaged[29];
  damaged[start+8]^=1;
  await assert.rejects(A.read(new Blob([damaged])));
  const old=await verify(new Blob([Z.backupZip(state)]),state.pieces);
  assert.deepEqual(old.meta.settings,state.settings);
  const legacy=[];
  await A.read(new Blob([JSON.stringify(state)]),p=>legacy.push(p));
  assert.deepEqual(legacy,state.pieces);
  const job=await B.begin(folder,A);
  await A.write(snap,p=>p.title,new WritableStream({write:chunk=>job.append(chunk)}));
  await job.commit(2);
  const good=fs.readFileSync(active);
  await verify(new Blob([good]),state.pieces);
  assert.equal(fs.readdirSync(folder).length,2);
  const failed=await B.begin(folder,A);
  await failed.append(damaged);
  await assert.rejects(failed.commit(2));
  assert.deepEqual(fs.readFileSync(active),good);
  const halted=await B.begin(folder,A);
  await halted.append(good.subarray(0,400));
  await halted.abort();
  assert.equal(fs.readdirSync(folder).length,2);
  console.log("Compressed ZIP64, legacy ZIP/JSON, project isolation, CRC, space check and desktop rotation passed.");
  if(process.argv.includes("--large")){
    const drafts=Array(510).fill(JSON.stringify({...p,text:"x".repeat(1024*1024)}));
    const data=await A.write({drafts,tail:"}"},()=>"");
    const result=await A.read(data,record=>assert.equal(record.text.length,1024*1024),{verify:true});
    assert.equal(result.count,510);
    console.log("510 MiB of draft text restored from",data.size,"compressed bytes");
    // Exercise both the actual desktop file writer and reader with a valid
    // archive whose physical size exceeds the former limit.
    const big=await B.begin(folder,A);
    try {
      const w=new lib.ZipWriter(new WritableStream({write:b=>big.append(b)}),{zip64:true,useWebWorkers:false});
      await w.add(Z.BACKUP_JSON,new lib.TextReader(JSON.stringify(state)));
      const mb=new Uint8Array(1024*1024);
      let left=501;
      await w.add("readable-copy.txt",new ReadableStream({pull(c){if(left--)c.enqueue(mb);else c.close();}}),{level:0});
      await w.close();
      const saved=await big.commit(2);
      assert.ok(saved.bytes>500*1024*1024);
      const reopened=await A.read(await fs.openAsBlob(active));
      assert.equal(reopened.count,2);
      console.log("Desktop wrote, checked and reopened",saved.bytes,"bytes.");
    } finally {await big.abort();}
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>fs.rmSync(folder,{recursive:true,force:true}));
