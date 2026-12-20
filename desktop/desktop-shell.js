"use strict";
const path = require("node:path");
const { pathToFileURL } = require("node:url");

function serveWebFiles(handler, WEB_ROOT, net) {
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

function createWindow({ BrowserWindow, nativeTheme, ses, title, preload,
                        minWidth = 900, minHeight = 600, spellcheck = true }) {
  return new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth,
    minHeight,
    title,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#15191e" : "#ffffff",
    show: false,
    webPreferences: {
      session: ses,
      preload: preload,
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck,
    },
  });

}
module.exports = { createWindow, serveWebFiles };
