// Tells the page it is running in the desktop app, and gives it the few AI-connection calls
// that need the main process (desktop/ai-bridge.js). Exposes no Node or file access.
"use strict";
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("draftDeskDesktop", {
  isDesktop: true,
  platform: process.platform,
  ai: {
    // Calls an AI service listed in ai.js. auth "chatgpt" adds the signed-in ChatGPT token.
    fetch: (req, auth) => ipcRenderer.invoke("dd-ai:fetch", req, auth || ""),
    getSecret: (name) => ipcRenderer.invoke("dd-secret:get", name),
    setSecret: (name, value) => ipcRenderer.invoke("dd-secret:set", name, value),
    secretsEncrypted: () => ipcRenderer.invoke("dd-secret:encrypted"),
    openRouterSignIn: () => ipcRenderer.invoke("dd-openrouter:signin"),
    chatgptStatus: () => ipcRenderer.invoke("dd-chatgpt:status"),
    chatgptSignIn: () => ipcRenderer.invoke("dd-chatgpt:signin"),
    chatgptSignOut: () => ipcRenderer.invoke("dd-chatgpt:signout"),
  },
});
