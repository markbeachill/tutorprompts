// Desktop-only catalogue. Paths come from native pickers or our own catalogue.
// A library is a directory containing a marker and a Chromium session directory.
"use strict";
const fs=require("node:fs");
const path=require("node:path");
const {randomUUID}=require("node:crypto");
const {writeFileSafe}=require("./safe-write");
const marker="Draft Desk.library.json";
const original={id:"default",name:"My Writing",folder:""};
const uid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
function clean(value){
  const name=String(value||"").trim();
  if(!name || name.length>70 || /[<>:"/\\|?*\x00-\x1f]|[. ]$/.test(name) ||
    /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(name))
    throw Error("Choose a valid folder name of up to 70 characters.");
  return name;
}
function read(folder){
  const resolved=fs.realpathSync(folder);
  const meta=JSON.parse(fs.readFileSync(path.join(resolved,marker),"utf8"));
  if(meta.format!=="draft-desk-library" || meta.version!==1 || !uid.test(meta.id) ||
    !fs.lstatSync(path.join(resolved,"Storage")).isDirectory())throw Error("Invalid library");
  return {id:meta.id,name:clean(meta.name),folder:resolved};
}
function catalogue(home){
  const file=path.join(home,"libraries.json");
  const data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):{last:original.id,recent:[]};
  if(!Array.isArray(data.recent))throw Error("Could not read the library list.");
  function available(item){
    if(item.id===original.id)return original;
    try {
      const info=read(item.folder);
      if(info.id===item.id && info.name===item.name)return info;
    } catch {}
    throw Error("Library unavailable. Check the drive or open the original folder again.");
  }
  function recent(id){
    const item=[original,...data.recent].find(x=>x.id===id);
    if(!item)throw Error("Unknown library.");
    return available(item);
  }
  function check(item){
    const clash=[original,...data.recent].find(x=>x.id!==item.id && x.name.toLowerCase()===item.name.toLowerCase());
    if(clash)throw Error("That library name is already in use. Choose a different name.");
    const known=data.recent.find(x=>x.id===item.id);
    if(known && known.folder!==item.folder && fs.existsSync(known.folder))
      throw Error("A copy of this library is already registered. Open its backup as a new library instead.");
    return item;
  }
  function create(parent,value){
    const item=check({id:randomUUID(),name:clean(value)});
    const root=fs.realpathSync(parent);
    for(const other of data.recent){
      const rel=path.relative(other.folder,root);
      if(!rel || (!rel.startsWith(".."+path.sep) && rel!==".." && !path.isAbsolute(rel)))
        throw Error("Choose a location outside another library.");
    }
    item.folder=path.join(root,item.name);
    fs.mkdirSync(item.folder); // Never adopt or overwrite an existing directory.
    fs.mkdirSync(path.join(item.folder,"Storage"));
    fs.mkdirSync(path.join(item.folder,"Backups"));
    return item;
  }
  function remember(item,fresh=false){
    if(fresh){
      const {name,id}=item;
      fs.writeFileSync(path.join(item.folder,marker),JSON.stringify({format:"draft-desk-library",version:1,id,name}),{flag:"wx"});
    }
    const recent=item.id===original.id ? data.recent : [item,...data.recent.filter(x=>x.id!==item.id)];
    writeFileSafe(file,JSON.stringify({last:item.id,recent}));
    data.last=item.id;data.recent=recent;
  }
  return {
    original,create,remember,recent,
    latest:()=>recent(data.last),
    open(folder){
      try {return check(read(folder));}
      catch(e){if(e.message.includes("already"))throw e;
        throw Error("Choose a Draft Desk library folder containing "+marker+".");}
    },
    list:()=>[original,...data.recent].map(item=>{
      try{return available(item);}catch{return {...item,missing:true};}
    }),
    config:item=>path.join(home,item.id==="default"?"backup-folder.json":"backup-folder-"+item.id+".json")
  };
}
module.exports={catalogue,clean};
