// Exercise the real catalogue, filesystem, backup writer and main-process
// handlers. Only Electron windows and the OS picker are simulated.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {EventEmitter}=require("node:events");
const base=path.resolve(__dirname,"../../desktop");
const req=require("node:module").createRequire(path.join(base,"main.js"));
const {catalogue}=req("./libraries");
const archive=require("../../docs/draft-desk/js/archive.js");
const home=fs.mkdtempSync(path.join(require("node:os").tmpdir(),"dd-library-"));
const dest=name=>path.join(home,name);
const draft={id:"1",text:"Keep me",title:"Testing",steps:[]};
async function run(){
  const cat=catalogue(home);
  assert.equal(cat.latest().id,"default");
  for(const name of ["..","a/b","CON","My Writing",""])assert.throws(()=>cat.create(home,name));
  const a=cat.create(home,"Tests");
  cat.remember(a,true);
  assert.deepEqual(catalogue(home).latest(),a);
  assert.throws(()=>cat.create(home,"tests"));
  assert.throws(()=>cat.create(a.folder,"Inner"));
  assert.notEqual(cat.config(a),cat.config(cat.original));
  fs.renameSync(a.folder,dest("Moved"));
  assert.equal(cat.list()[1].missing,true);
  assert.throws(()=>cat.latest(),/unavailable/);
  const moved=cat.open(dest("Moved"));
  assert.equal(moved.id,a.id);
  cat.remember(moved);
  cat.remember(cat.original);
  for(const name of ["Tests","Other"])for(let i=10;i<28;i++)
    fs.writeFileSync(dest(name+"-backup-2001-01-"+i+".zip"),"old");
  const job=await req("./backup-writer").begin(home,archive,"Tests");
  const snap=archive.snapshot({pieces:[draft],settings:{},trash:[]},JSON.stringify);
  await archive.write(snap,p=>p.title,new WritableStream({write:chunk=>job.append(chunk)}));
  await job.commit(1);
  const count=name=>fs.readdirSync(home).filter(f=>f.startsWith(name+"-backup-")).length;
  assert.equal(count("Tests"),14);
  assert.equal(count("Other"),18);

  const handlers={},ipcMain=new EventEmitter(),choices=[],windows=[];
  ipcMain.handle=(k,h)=>handlers[k]=h;
  const session=folder=>({folder,protocol:{handle(){}},setPermissionRequestHandler(){},
    setPermissionCheckHandler(){},setSpellCheckerLanguages(){},availableSpellCheckerLanguages:[]});
  let failure="";
  class BrowserWindow extends EventEmitter {
    constructor(opts){
      super();
      this.webContents=new EventEmitter();
      this.webContents.session=opts.webPreferences.session;
      this.webContents.setWindowOpenHandler=()=>{};
      this.webContents.send=(channel,copy)=>{
        assert.equal(channel,"dd-lib:prepare");
        if(copy)this.call("receive",[JSON.stringify(draft)]);
        ipcMain.emit("dd-lib:copied",{sender:this.webContents},"");
      };
      windows.push(this);
    }
    call(action,arg){return handlers["dd-lib:"+action]({sender:this.webContents},arg);}
    async loadURL(){
      this.info=this.call("info");
      if(this.info.importing)this.drafts=this.call("batch").map(s=>JSON.parse(s));
      this.call("ready",failure);
    }
    show(){this.visible=true;}
    isDestroyed(){return !!this.closed;}
    destroy(){this.closed=true;this.emit("closed");}
  }
  const electron={BrowserWindow,ipcMain,session:{fromPath:session,defaultSession:session("")},
    nativeTheme:{},protocol:{registerSchemesAsPrivileged(){}},Menu:{buildFromTemplate(){},setApplicationMenu(){}},
    dialog:{showOpenDialog:async()=>({filePaths:[choices.shift()]}),showErrorBox:assert.fail},
    app:{getPath:()=>home,whenReady:()=>Promise.resolve(),requestSingleInstanceLock:()=>true,on(){}}};
  new Function("require","__dirname",fs.readFileSync(path.join(base,"main.js"),"utf8"))(s=>
    s==="electron"?electron:s==="./ai-bridge"?{register(){}}:s.endsWith("updates.js")?{}:
    s.endsWith("archive.js")?archive:req(s),base);
  await new Promise(resolve=>setImmediate(resolve));
  const first=windows[0];
  assert.equal(first.info.id,"default");
  failure="Failed first save";
  await assert.rejects(first.call("open",{action:"recent",id:a.id}),/Failed first save/);
  assert.ok(first.visible&&!first.closed&&windows[1].closed);
  assert.equal(catalogue(home).latest().id,"default");
  failure="";
  await first.call("open",{action:"recent",id:a.id});
  assert.ok(first.closed);
  assert.equal(windows[2].webContents.session.folder,path.join(moved.folder,"Storage"));
  choices.push(home,dest("Tests-backup.zip"),home);
  await windows[2].call("open",{action:"copy",name:"Copy"});
  assert.deepEqual(windows[3].drafts,[draft]);
  await windows[3].call("open",{action:"backup",name:"Recovered"});
  assert.deepEqual(windows[4].drafts,[draft]);
  assert.equal(catalogue(home).latest().name,"Recovered");
  assert.equal(windows[4].info.backup,dest(path.join("Recovered","Backups")));
  console.log("Desktop library switching, recovery and backup isolation passed.");
}
run().catch(e=>{console.error(e.stack);process.exitCode=1;}).finally(()=>fs.rmSync(home,{recursive:true,force:true}));
