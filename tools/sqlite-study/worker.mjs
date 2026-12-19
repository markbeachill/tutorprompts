import init from "./dist/index.mjs";
import {migrate,read,benchmark} from "./model.mjs";
let pool,con,version;
const db={
  exec:sql=>con.exec(sql),
  rows:(sql,bind=[])=>con.exec({sql,bind,rowMode:"object",returnValue:"resultRows"}),
  run:(sql,bind)=>con.exec({sql,bind})
};
const filename="/study.db";
function open(){
  con=new pool.OpfsSAHPoolDb(filename);
  db.exec("PRAGMA foreign_keys=ON;PRAGMA synchronous=FULL");
}
function check(){
  if(db.rows("PRAGMA integrity_check")[0].integrity_check!=="ok"||db.rows("PRAGMA foreign_key_check").length)throw Error("damaged database");
}
async function act({cmd,arg}){
  if(cmd==="init"){
    const sqlite=await init();
    version=sqlite.version.libVersion;
    pool=await sqlite.installOpfsSAHPoolVfs({name:"dd-study",directory:"dd-study",initialCapacity:6});
    open();
    return {version,isolated:crossOriginIsolated};
  }
  if(cmd==="migrate"){
    migrate(db,arg);
    check();
    con.close();
    const bytes=pool.exportFile(filename);
    const r=await fetch("./web.db",{method:"POST",body:bytes});
    if(!r.ok)throw Error("export failed");
    open();
    return read(db);
  }
  if(cmd==="native"){
    con.close();
    await pool.importDb(filename,new Uint8Array(await (await fetch("./native.db")).arrayBuffer()));
    open();
    check();
    return read(db);
  }
  if(cmd==="interrupt"){
    db.exec("PRAGMA cache_size=5;BEGIN IMMEDIATE;UPDATE drafts SET body='interrupted';DELETE FROM steps");
    return "uncommitted";
  }
  if(cmd==="read"){check();return read(db);}
  if(cmd==="release"){con.close();pool.pauseVfs();return true;}
  if(cmd==="count")return db.rows("SELECT count(*) n FROM drafts")[0].n;
  if(cmd==="bench")return benchmark(db,arg);
  if(cmd==="reopen"){
    check();
    con.close();
    const start=performance.now();
    open();
    const count=db.rows("SELECT id,title FROM drafts ORDER BY seq DESC LIMIT 50").length;
    return {count,ms:performance.now()-start};
  }
  throw Error("Unknown operation");
}
onmessage=async e=>{
  try{postMessage({ok:await act(e.data)});}
  catch(e){postMessage({error:String(e)+" "+e.stack});}
};
