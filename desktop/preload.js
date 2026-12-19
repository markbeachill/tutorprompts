// Tells the page it is running in the desktop app, and gives it the few AI-connection calls
// that need the main process (desktop/ai-bridge.js). Exposes no Node or file access.
"use strict";
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("draftDeskDesktop", {
  isDesktop: true,
  platform: process.platform,
  // About Draft Desk: the app's version, and Check for new versions (desktop/main.js).
  appInfo: () => ipcRenderer.invoke("dd-app:info"),
  checkVersion: () => ipcRenderer.invoke("dd-app:check-version"),
  // Help in the menu bar: "guide", "about" or "check".
  onMenu: (callback) => {
    for (const what of ["guide", "about", "check", "libraries"]) ipcRenderer.on("dd-menu:" + what, () => callback(what));
  },
  // Light or dark (js/theme.js): "auto", "light" or "dark", so the window frame matches.
  setTheme: (choice) => ipcRenderer.send("dd-theme:set", String(choice)),
  // Only the main process selects or resolves library folders.
  libraries: {
    info: () => ipcRenderer.invoke("dd-lib:info"),
    list: () => ipcRenderer.invoke("dd-lib:list"),
    open: request => ipcRenderer.invoke("dd-lib:open",request),
    batch: () => ipcRenderer.invoke("dd-lib:batch"),
    ready: error => ipcRenderer.invoke("dd-lib:ready",error),
    onPrepare: callback => { ipcRenderer.on("dd-lib:prepare",async(_event,copy)=>{
      try {
        await callback(copy,batch=>ipcRenderer.invoke("dd-lib:receive",batch));
        ipcRenderer.send("dd-lib:copied","");
      } catch(e){ipcRenderer.send("dd-lib:copied",String(e.message||e));}
    }); },
  },
  backup: {
    choose: () => ipcRenderer.invoke("dd-backup:choose"),
    begin: () => ipcRenderer.invoke("dd-backup:begin"),
    append: bytes => ipcRenderer.invoke("dd-backup:append",bytes),
    commit: count => ipcRenderer.invoke("dd-backup:commit",count),
    abort: () => ipcRenderer.invoke("dd-backup:abort"),
    onClose: callback => {
      ipcRenderer.on("dd-backup:closing",async ()=>{
        try { await callback(); ipcRenderer.send("dd-backup:closed",""); }
        catch(e){ipcRenderer.send("dd-backup:closed",String(e.message || e));}
      });
      ipcRenderer.send("dd-backup:ready");
    },
    stop: () => ipcRenderer.invoke("dd-backup:stop"),
  },
  ai: {
    // Calls an AI service listed in ai.js. auth "chatgpt" adds the signed-in ChatGPT token.
    fetch: async (req, auth, id, progress) => {
      const listener=(_e,key,data)=>{if(key===id && progress) progress(data);};
      if(id) ipcRenderer.on("dd-ai:progress",listener);
      try {return await ipcRenderer.invoke("dd-ai:fetch", req, auth || "", id);}
      finally {if(id) ipcRenderer.removeListener("dd-ai:progress",listener);}
    },
    cancel: id=>ipcRenderer.send("dd-ai:cancel",id),
    logs: (action,entry)=>ipcRenderer.invoke("dd-ai:logs",action,entry),
    getSecret: (name) => ipcRenderer.invoke("dd-secret:get", name),
    setSecret: (name, value) => ipcRenderer.invoke("dd-secret:set", name, value),
    secretsEncrypted: () => ipcRenderer.invoke("dd-secret:encrypted"),
    openRouterSignIn: () => ipcRenderer.invoke("dd-openrouter:signin"),
    chatgptStatus: () => ipcRenderer.invoke("dd-chatgpt:status"),
    chatgptSignIn: () => ipcRenderer.invoke("dd-chatgpt:signin"),
    chatgptSignOut: () => ipcRenderer.invoke("dd-chatgpt:signout"),
  },
});
