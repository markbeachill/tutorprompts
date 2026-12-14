// Tells the page it is running in the desktop app, and gives it the few AI-connection calls
// that need the main process (desktop/ai-bridge.js). Exposes no Node or file access.
"use strict";
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("draftDeskDesktop", {
  isDesktop: true,
  platform: process.platform,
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
