// Shared lab schema. Only generated fixtures are accepted by the runner.
const time = "2026-12-19T10:00:00Z";
export function piece(i) {
  const text = "Study ".repeat(999) + i;
  const via = {mode:"signin",provider:"chatgpt",model:"example"};
  const turns = Array.from({length:19},(_,j)=>j%2 ?
    {role:"user",content:"Input ".repeat(30)} : {role:"assistant",content:"Reply ".repeat(250)});
  const toolCode = i%2 ? "AT10" : "WT2", id="s"+i;
  const sent = {type:"sent",id,toolCode,time,text,settings:{level:"University"},scope:"whole",words:1000,
    chatInput:"Unsent \u00a3 \ud83d\udcdd", ...(i%3===0 ? {via,turns} : {})};
  const feedback = {type:"feedback",id:"f"+i,toolCode,time,forSentId:id,text:turns[0].content,kind:"feedback"};
  const steps = Array.from({length:3},(_,v)=>({id:"v"+v,type:"snapshot",time,v,text:text+v}));
  steps.push(sent);
  if (sent.via) {
    for(let j=0;j<turns.length;j+=2) steps.push({...feedback,id:feedback.id+"-"+j,via,studentTurn:j?turns[j-1].content:""});
  } else if (i%3===1) steps.push({...feedback,turns,imported:{opening:text,meta:{request:id},test:{code:"DD33"}}});
  else for(let j=0;j<turns.length;j+=2) steps.push({...feedback,id:feedback.id+"-"+j,studentTurn:j?turns[j-1].content:""});
  return {id:"p"+i,title:"Test "+i,project:"Course "+i%10,text,created:time,updated:time,steps};
}
export function fixture(n) {
  return {version:1,currentPieceId:"p0",pieces:Array.from({length:n},(_,i)=>piece(i)),
    settings:{englishVariety:"UK English"},trash:[{piece:piece(-1),time}],ui:{tab:"feedback"}};
}
export const schema = 'CREATE TABLE meta(json TEXT NOT NULL);'+
  'CREATE TABLE drafts(seq INTEGER PRIMARY KEY,id TEXT UNIQUE NOT NULL,title TEXT,body TEXT,extra TEXT);'+
  'CREATE TABLE steps(draft INTEGER REFERENCES drafts(seq),pos INTEGER,tool TEXT,kind TEXT,json TEXT,PRIMARY KEY(draft,pos));'+
  'CREATE INDEX tutor ON steps(tool,kind,draft);PRAGMA user_version=1;';
export function insert(db,p,seq) {
  const {id,title,text,steps,...extra}=p;
  db.run("INSERT INTO drafts VALUES(?,?,?,?,?)",[seq,id,title,text,JSON.stringify(extra)]);
  steps.forEach((s,j)=>db.run("INSERT INTO steps VALUES(?,?,?,?,?)",[seq,j,s.toolCode||"",s.type,JSON.stringify(s)]));
}
export function migrate(db,state) {
  const {pieces,...rest}=state;
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(schema);
    db.run("INSERT INTO meta VALUES(?)",[JSON.stringify(rest)]);
    pieces.forEach((p,i)=>insert(db,p,i));
    db.exec("COMMIT");
  } catch(e) {db.exec("ROLLBACK");throw e;}
}
export function read(db) {
  const state=JSON.parse(db.rows("SELECT json FROM meta")[0].json);
  state.pieces=db.rows("SELECT * FROM drafts ORDER BY seq").map(({id,title,body,extra,seq})=>
    ({...JSON.parse(extra),id,title,text:body,steps:db.rows("SELECT json FROM steps WHERE draft=? ORDER BY pos",[seq]).map(s=>JSON.parse(s.json))}));
  return state;
}
export function measure(fn,n=11) {
  const times=[];
  for(let i=0;i<n;i++){const start=performance.now();fn(i);times.push(performance.now()-start);}
  return +times.sort((a,b)=>a-b)[Math.floor(n/2)].toFixed(3);
}
export function benchmark(db,target) {
  const from=db.rows("SELECT count(*) n FROM drafts")[0].n;
  const grow=measure(()=>{
    for(let i=from;i<target;i++){
      if((i-from)%100===0)db.exec("BEGIN IMMEDIATE");
      insert(db,piece(i),i);
      if((i-from)%100===99||i===target-1)db.exec("COMMIT");
    }
  },1);
  const list=measure(()=>db.rows("SELECT id,title FROM drafts ORDER BY seq DESC LIMIT 50"));
  const query=measure(()=>{
    if(db.rows("SELECT count(*) n FROM steps WHERE tool='AT10' AND kind='sent'")[0].n!==target/2)throw Error("wrong count");
  });
  const edit=measure(i=>db.run("UPDATE drafts SET body=? WHERE id=?",["Study ".repeat(999)+i,"p0"]));
  const size=db.rows("pragma page_count")[0].page_count*db.rows("pragma page_size")[0].page_size;
  return {from,target,grow,list,query,edit,MiB:+(size/1048576).toFixed(2)};
}
