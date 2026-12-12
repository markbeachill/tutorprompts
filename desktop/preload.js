// Tells the page it is running in the desktop app. Exposes no Node or file access.
"use strict";
const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("draftDeskDesktop", {
  isDesktop: true,
  platform: process.platform,
});
