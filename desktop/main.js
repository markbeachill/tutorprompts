// Draft Desk desktop app (Electron).
// Loads the same web files as the website (copied into ./web by scripts/copy-web.mjs)
// from a private app:// origin. By default the app never calls an AI: the student copies a
// prompt into their own chat. If the student chooses "Sign in" or "API key" in Settings,
// ai-bridge.js sends the prompt to that AI service only, and only to the hosts ai.js lists.
"use strict";

const { app, BrowserWindow, Menu, protocol, net, shell, session, nativeTheme, ipcMain, dialog } = require("electron");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const aiBridge = require("./ai-bridge");

const SITE = "https://markbeachill.github.io/tutorprompts/";
const WEB_ROOT = path.join(__dirname, "web");
const START_URL = "app://local/draft-desk/app.html";

// Smoke test (npm run smoke, and CI): a temporary profile, open the window, check the app
// started, then quit with exit code 0 or 1. Never touches the student's own drafts.
const SMOKE = process.env.DRAFT_DESK_SMOKE === "1";
if (SMOKE) app.setPath("userData", fs.mkdtempSync(path.join(os.tmpdir(), "draft-desk-smoke-")));

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

// Only one copy runs at a time, so two windows never fight over the saved drafts.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function serveWebFiles(handler) {
  handler.handle("app", (request) => {
    const url = new URL(request.url);
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
    const file = path.normalize(path.join(WEB_ROOT, rel));
    if (!file.startsWith(WEB_ROOT + path.sep)) {
      return new Response("Not found", { status: 404 });
    }
    return net.fetch(pathToFileURL(file).toString());
  });
}

// A link inside the app that leaves app.html (the About link, the download page)
// opens the matching page of the website in the student's own browser.
function toExternal(target) {
  try {
    const url = new URL(target);
    if (url.protocol === "app:") return SITE + url.pathname.replace(/^\/+/, "") + url.hash;
    if (url.protocol === "https:" || url.protocol === "http:" || url.protocol === "mailto:") return url.toString();
  } catch (e) {
    /* ignore bad links */
  }
  return null;
}

function isAppPage(target) {
  try {
    const url = new URL(target);
    return url.protocol === "app:" && url.pathname === "/draft-desk/app.html";
  } catch (e) {
    return false;
  }
}

function buildContextMenu(win, params) {
  // Only reached on Shift + right-click: the app's own right-click menu handles the rest.
  const items = [];
  for (const word of params.dictionarySuggestions || []) {
    items.push({ label: word, click: () => win.webContents.replaceMisspelling(word) });
  }
  if (params.misspelledWord) {
    if (!items.length) items.push({ label: "No spelling suggestions", enabled: false });
    items.push({
      label: "Add to dictionary",
      click: () => win.webContents.session.addWordToSpellCheckerDictionary(params.misspelledWord),
    });
    items.push({ type: "separator" });
  }
  const f = params.editFlags || {};
  items.push(
    { role: "undo", enabled: f.canUndo },
    { role: "redo", enabled: f.canRedo },
    { type: "separator" },
    { role: "cut", enabled: f.canCut },
    { role: "copy", enabled: f.canCopy },
    { role: "paste", enabled: f.canPaste },
    { role: "selectAll", enabled: f.canSelectAll }
  );
  return Menu.buildFromTemplate(items);
}

function createWindow(ses) {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: "Draft Desk",
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#15191e" : "#ffffff",
    show: false,
    webPreferences: {
      session: ses,
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    const ext = toExternal(url);
    if (ext) shell.openExternal(ext);
    return { action: "deny" };
  });

  win.webContents.on("will-navigate", (event, url) => {
    if (isAppPage(url)) return;
    event.preventDefault();
    const ext = toExternal(url);
    if (ext) shell.openExternal(ext);
  });

  win.webContents.on("context-menu", (_event, params) => {
    buildContextMenu(win, params).popup({ window: win });
  });

  closeAfterBackup(win);
  return win;
}

async function smokeCheck(win) {
  const deadline = Date.now() + 30000;
  let result = "";
  while (Date.now() < deadline) {
    try {
      result = await win.webContents.executeJavaScript(
        `(() => { const m = document.getElementById("dd-main"); return m && m.dataset.view && document.querySelector(".cm-editor") && document.getElementById("dd-tool-WT9") && document.documentElement.dataset.storage ? "ok " + m.dataset.view + " " + document.documentElement.dataset.theme + " " + document.documentElement.dataset.storage : ""; })()`
      );
    } catch (e) {
      result = "";
    }
    if (result) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  if(!result)throw Error("The editor did not start.");
  const item=libraries.create(app.getPath("userData"),"Smoke library");
  const init={fresh:true};
  await prepareSwitch(win.webContents,init,true);
  await openWindow(item,init);
  win.destroy();
  const named=activeWindow;
  if(named.webContents.session===session.defaultSession)throw Error("Library session was shared.");
  await prepareSwitch(named.webContents,{},false);
  if(!fs.existsSync(path.join(item.folder,"Backups","Smoke library-backup.zip")))throw Error("Missing library backup.");
  await openWindow(libraries.original);
  named.destroy();
  const original=activeWindow;
  await openWindow(libraries.recent(item.id));
  original.destroy();
  console.log("Draft Desk smoke test passed: "+result+" and reopened a named library");
  app.exit(0);
}

// ---------------------------------------------------------------- light or dark (js/theme.js)
// The page tells the main process the student's choice, so the window frame matches; it is
// kept in theme.txt so the next window opens in the right colours.
const themeFile = () => path.join(app.getPath("userData"), "theme.txt");
function setThemeSource(choice) {
  nativeTheme.themeSource = choice === "light" || choice === "dark" ? choice : "system";
}
ipcMain.on("dd-theme:set", (_e, choice) => {
  setThemeSource(choice);
  try { fs.writeFileSync(themeFile(), String(choice)); } catch (e) { /* not kept */ }
});

// Each BrowserWindow stays bound to one session. Do not retire the old
// window until the target has mounted its editor and confirmed its first save.
const {catalogue}=require("./libraries");
const {writeFileSafe}=require("./safe-write");
const contexts=new Map();
const configured=new WeakSet();
let libraries,activeWindow,launching=false;
function configureSession(ses){
  if(configured.has(ses))return;
  serveWebFiles(ses.protocol);
  const allowed=new Set(["clipboard-read","clipboard-sanitized-write"]);
  ses.setPermissionRequestHandler((_wc,permission,callback)=>callback(allowed.has(permission)));
  ses.setPermissionCheckHandler((_wc,permission)=>allowed.has(permission));
  if(process.platform!=="darwin")ses.setSpellCheckerLanguages(["en-GB","en-US"].filter(l=>ses.availableSpellCheckerLanguages.includes(l)));
  configured.add(ses);
}
function context(sender){
  const c=contexts.get(sender);
  if(!c)throw Error("Library window is no longer active.");
  return c;
}
function openWindow(item,init={}){
  const ses=item.folder?session.fromPath(path.join(item.folder,"Storage")):session.defaultSession;
  configureSession(ses);
  const win=createWindow(ses);
  const sender=win.webContents;
  const c={item,init,win,loading:true,offset:0};
  contexts.set(sender,c);
  win.once("closed",()=>{contexts.delete(sender);if(activeWindow===win)activeWindow=null;});
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>c.finish("Opening the library timed out."),180000);
    c.finish=error=>{
      if(!c.loading)return;
      clearTimeout(timer);
      if(!error)try {
        if(init.fresh)writeFileSafe(libraries.config(item),JSON.stringify({insideLibrary:true}));
        libraries.remember(item,init.fresh);
      } catch(e){error=e.message;}
      c.loading=false;
      c.init={};
      delete init.drafts;
      delete init.settings;
      if(error){
        reject(Error(error));
        if(!win.isDestroyed())win.destroy();
      }else{
        activeWindow=win;
        win.show();
        resolve(true);
      }
    };
    win.once("closed",()=>c.finish("The library window closed before opening."));
    sender.on("render-process-gone",()=>c.finish("The library stopped while opening."));
    win.loadURL(START_URL).catch(e=>c.finish(e.message));
  });
}
async function launch(){
  if(launching)return;
  launching=true;
  try {
    if(!libraries)libraries=catalogue(app.getPath("userData"));
    let item;
    try {
      item=libraries.latest();
      await openWindow(item);
    } catch(e){
      if(item===libraries.original)throw e;
      dialog.showErrorBox("Could not open the last library",e.message+"\nOpening My Writing instead.");
      await openWindow(libraries.original);
    }
  }finally{launching=false;}
}
ipcMain.handle("dd-lib:info",e=>{
  const {item,init}=context(e.sender);
  return {...item,fresh:!!init.fresh,importing:!!init.drafts,settings:init.settings,theme:init.theme,
    folder:item.folder || app.getPath("userData"),backup:init.fresh?path.join(item.folder,"Backups"):backupFolder(e.sender)};
});
ipcMain.handle("dd-lib:list",()=>libraries.list().map(item=>({...item,folder:item.folder || app.getPath("userData")})));
ipcMain.handle("dd-lib:ready",(e,error)=>context(e.sender).finish(error));
ipcMain.handle("dd-lib:batch",e=>{
  const c=context(e.sender),source=c.init.drafts;
  if(!source)throw Error("No import in progress.");
  const batch=[];
  let chars=0;
  while(c.offset<source.length && chars<2000000){
    const json=source[c.offset++];
    chars+=json.length;
    batch.push(json);
  }
  return batch;
});
ipcMain.handle("dd-lib:receive",(e,batch)=>{
  const c=context(e.sender);
  if(!c.copying || !Array.isArray(batch) || batch.some(x=>typeof x!=="string"))throw Error("No copy in progress.");
  for(const json of batch)c.copying.push(json);
});
function prepareSwitch(sender,init,copy){
  const c=context(sender);
  if(copy)c.copying=init.drafts=[];
  return new Promise((resolve,reject)=>{
    function done(e,error){
      if(e.sender!==sender)return;
      ipcMain.off("dd-lib:copied",done);
      sender.off("destroyed",gone);
      sender.off("render-process-gone",gone);
      sender.off("did-start-loading",gone);
      c.copying=null;
      if(error)reject(Error(error));else resolve();
    }
    function gone(){done({sender},"The source library closed.");}
    sender.once("destroyed",gone);
    sender.once("render-process-gone",gone);
    sender.once("did-start-loading",gone);
    ipcMain.on("dd-lib:copied",done);
    sender.send("dd-lib:prepare",copy);
  });
}
ipcMain.handle("dd-lib:open",async(e,{action,id,name,settings,theme})=>{
  const sender=e.sender,c=context(sender);
  if(c.win!==activeWindow || c.busy || c.loading)throw Error("A library is already opening.");
  c.busy=true;
  try {
    const pick=async options=>{
      const r=await dialog.showOpenDialog(c.win,options);
      return !r.canceled && r.filePaths[0];
    };
    const init={settings,theme};
    let next;
    if(action==="recent")next=libraries.recent(id);
    else if(action==="open"){
      const chosen=await pick({title:"Open a Draft Desk library folder",properties:["openDirectory"]});
      if(!chosen)return false;
      next=libraries.open(chosen);
    } else if(["create","backup","copy"].includes(action)){
      if(action==="backup"){
        const file=await pick({title:"Open backup as a new library",properties:["openFile"],
          filters:[{name:"Draft Desk backups",extensions:["zip","json"]}]});
        if(!file)return false;
        init.drafts=[];
        const archive=require("./web/draft-desk/js/archive.js");
        await archive.read(await fs.openAsBlob(file),p=>init.drafts.push(JSON.stringify(p)));
      }
      const parent=await pick({title:"Choose where to create "+name,properties:["openDirectory","createDirectory"]});
      if(!parent)return false;
      await prepareSwitch(sender,init,action==="copy");
      next=libraries.create(parent,name);
      init.fresh=true;
    }else throw Error("Unknown library action.");
    if(next.id===c.item.id)return false;
    if(!init.fresh)await prepareSwitch(sender,init,false);
    await openWindow(next,init);
    c.win.destroy();
    return true;
  }finally{c.busy=false;}
});

// ---------------------------------------------------------------- automatic backup to a folder
const writer = require("./backup-writer");
const streams = new Map();
const ready = new Set();
const folderFile = sender => libraries.config(context(sender).item);
function backupFolder(sender) {
  try {
    const config=JSON.parse(fs.readFileSync(folderFile(sender),"utf8"));
    if(config.insideLibrary)return path.join(context(sender).item.folder,"Backups");
    return config.folder || "";
  } catch {return "";}
}
// How long closing waits for the automatic backup before offering to close without it.
const CLOSE_BACKUP_WAIT = 60000;
function closeAfterBackup(win) {
  const sender=win.webContents;
  let waiting=false,finished=false;
  win.on("close",e=>{
    if(finished || !ready.has(sender) || !backupFolder(sender) || sender.isCrashed())return;
    e.preventDefault();
    if(waiting)return;
    waiting=true;
    win.setEnabled(false);
    sender.send("dd-backup:closing");
    wait();
  });
  // A page that stops answering without crashing must not leave a window that cannot close.
  let timer=null;
  function wait(){
    clearTimeout(timer);
    timer=setTimeout(async()=>{
      if(!waiting || finished || win.isDestroyed())return;
      win.setEnabled(true);
      const result=await dialog.showMessageBox(win,{type:"warning",message:"The automatic backup is taking a long time",
        detail:"Draft Desk is still writing the backup. You can keep waiting, or close now and keep the last backup.",
        buttons:["Keep waiting","Close without a backup"],cancelId:0});
      if(!waiting || finished || win.isDestroyed())return;
      if(!result.response){win.setEnabled(false);wait();return;}
      finished=true;
      streams.get(sender)?.abort().catch(()=>{});
      streams.delete(sender);
      win.close();
    },CLOSE_BACKUP_WAIT);
  }
  async function complete(e,error){
    if(e.sender!==sender || !waiting || win.isDestroyed())return;
    clearTimeout(timer);
    win.setEnabled(true);
    if(error){
      const result=await dialog.showMessageBox(win,{type:"warning",message:"Automatic backup failed",
        detail:String(error),buttons:["Keep Draft Desk open","Close without a backup"],cancelId:0});
      if(!result.response){waiting=false;return;}
    }
    finished=true;
    win.close();
  }
  ipcMain.on("dd-backup:closed",complete);
  function cleanup(){
    ready.delete(sender);
    streams.get(sender)?.abort().catch(()=>{});
    streams.delete(sender);
    if(waiting && !finished && !win.isDestroyed()){waiting=false;win.setEnabled(true);}
  }
  sender.on("render-process-gone",cleanup);
  sender.on("did-start-navigation",(_e,_url,inPlace,main)=>{if(main&&!inPlace)cleanup();});
  win.once("closed",()=>{clearTimeout(timer);ipcMain.off("dd-backup:closed",complete);cleanup();});
}
ipcMain.on("dd-backup:ready",e=>ready.add(e.sender));
ipcMain.handle("dd-backup:begin",async e=>{
  if(streams.has(e.sender))throw Error("A backup is already in progress.");
  const archive=require("./web/draft-desk/js/archive.js");
  streams.set(e.sender,await writer.begin(backupFolder(e.sender),archive,context(e.sender).item.name));
});
ipcMain.handle("dd-backup:append",(e,bytes)=>streams.get(e.sender).append(bytes));
ipcMain.handle("dd-backup:commit",async(e,count)=>{
  try {return await streams.get(e.sender).commit(count);}
  finally {streams.delete(e.sender);}
});
ipcMain.handle("dd-backup:abort",async e=>{
  const job=streams.get(e.sender);
  streams.delete(e.sender);
  await job?.abort();
});
ipcMain.handle("dd-backup:choose", async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await dialog.showOpenDialog(win, { title: "Choose a folder for Draft Desk backups", properties: ["openDirectory", "createDirectory"] });
  if (r.canceled || !r.filePaths[0]) return "";
  writeFileSafe(folderFile(e.sender), JSON.stringify({ folder: r.filePaths[0] }));
  return r.filePaths[0];
});
ipcMain.handle("dd-backup:stop", e => {
  fs.rmSync(folderFile(e.sender), { force: true });
  return true;
});

// ---------------------------------------------------------------- About and new versions
// Check for new versions (About Draft Desk, and Help in the menu): asks GitHub for the latest
// release, only when the student asks. The words come from js/updates.js (shared with the website).
const updates = require(path.join(WEB_ROOT, "draft-desk", "js", "updates.js"));
ipcMain.handle("dd-app:info", () => ({ version: app.getVersion(), platform: process.platform, electron: process.versions.electron }));
ipcMain.handle("dd-app:check-version", async () => {
  const response = await net.fetch(updates.LATEST_API, { headers: { Accept: "application/vnd.github+json", "User-Agent": "Draft-Desk" } });
  if (!response.ok) throw new Error("GitHub answered " + response.status);
  return updates.versionCheck(app.getVersion(), await response.json());
});
function sendToPage(channel) {
  const win = BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
  if (win) win.webContents.send(channel);
}

function buildAppMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac ? [{ role: "appMenu" }] : []),
    { label:"File", submenu:[
      {label:"Libraries...",click:()=>sendToPage("dd-menu:libraries")},
      {type:"separator"}, {role:isMac?"close":"quit"}
    ] },
    { role: "editMenu" },
    {
      label: "View",
      submenu: [
        { role: "reload" },
        { type: "separator" },
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
      ],
    },
    { role: "windowMenu" },
    {
      role: "help",
      submenu: [
        { label: "How to use Draft Desk (F1)", click: () => sendToPage("dd-menu:guide") },
        { label: "Check for new versions…", click: () => sendToPage("dd-menu:check") },
        { type: "separator" },
        { label: "Draft Desk website", click: () => shell.openExternal(SITE + "draft-desk/") },
        { label: "AI Personal Tutor Toolkit website", click: () => shell.openExternal(SITE) },
        { type: "separator" },
        { label: "About Draft Desk", click: () => sendToPage("dd-menu:about") },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.on("second-instance", () => {
  const win = activeWindow;
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  try { setThemeSource(fs.readFileSync(themeFile(), "utf8").trim()); } catch (e) { /* follow the computer */ }
  aiBridge.register(WEB_ROOT);
  buildAppMenu();
  launch().then(()=>SMOKE && smokeCheck(activeWindow)).catch(e=>{
    if(SMOKE){console.error("Draft Desk smoke test FAILED: "+e.message);app.exit(1);return;}
    dialog.showErrorBox("Could not open Draft Desk",e.message);
    app.quit();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) launch().catch(e=>{dialog.showErrorBox("Could not open Draft Desk",e.message);app.quit();});
  });
});

app.on("window-all-closed", () => {
  if (!launching && process.platform !== "darwin") app.quit();
});
