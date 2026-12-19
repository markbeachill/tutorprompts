// The renderer supplies ZIP chunks only. The folder and filenames stay in
// the main process. A failed or interrupted stream never replaces a good copy.
"use strict";
const fs=require("node:fs");
const path=require("node:path");
const {randomUUID}=require("node:crypto");
const {retryBusy}=require("./safe-write");
const {clean}=require("./libraries");

async function begin(folder,archive,libraryName) {
  const base=libraryName ? clean(libraryName)+"-backup" : "draft-desk-backup";
  if(!folder)throw Error("Choose a backup folder first.");
  const name=path.join(folder,base);
  const day=new Date().toISOString().slice(0,10);
  const temp=name+"."+randomUUID()+".tmp", copy=temp+".daily";
  let handle=await fs.promises.open(temp,"wx"), length=0, available=0;
  async function space(required){
    const info=await fs.promises.statfs(folder);
    available=info.bavail*info.bsize;
    if(available<required)throw Error("Free space in your backup folder for the latest and daily copies.");
  }
  async function abort(){
    if(handle){await handle.close();handle=null;}
    await Promise.all([temp,copy].map(f=>fs.promises.rm(f,{force:true})));
  }
  async function append(chunk){
    if(!(chunk instanceof Uint8Array) || !handle)throw Error("Invalid backup chunk.");
    if(available<length+2*chunk.length)await space(length+2*chunk.length);
    await handle.writeFile(chunk);
    length+=chunk.length;
    available-=chunk.length;
  }
  async function commit(expected){
    try {
      await handle.sync();
      await handle.close();
      handle=null;
      const verified=await archive.read(await fs.openAsBlob(temp),undefined,{verify:true});
      if(verified.count!==expected)throw Error("Backup verification failed.");
      await space(length);
      await fs.promises.copyFile(temp,copy,fs.constants.COPYFILE_EXCL);
      retryBusy(()=>fs.renameSync(copy,name+"-"+day+".zip"));
      retryBusy(()=>fs.renameSync(temp,name+".zip"));
      const daily=fs.readdirSync(folder).filter(n=>n.startsWith(base+"-") && /^\d{4}-\d{2}-\d{2}\.(zip|json)$/.test(n.slice(base.length+1)) && (!libraryName || n.endsWith(".zip")));
      const days=[...new Set(daily.map(n=>n.slice(base.length+1,base.length+11)))].sort();
      const keep=new Set(days.slice(-14));
      for(const file of daily)if(!keep.has(file.slice(base.length+1,base.length+11)))
        fs.rmSync(path.join(folder,file),{force:true});
      // Retire the old JSON copies only after successful replacement.
      if(!libraryName)for(const f of [name+".json",name+"-"+day+".json"])fs.rmSync(f,{force:true});
      return {folder,time:new Date().toISOString(),bytes:length};
    } finally {await abort();}
  }
  return {append,commit,abort};
}
module.exports={begin};
