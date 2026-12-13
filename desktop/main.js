// Draft Desk desktop app (Electron).
// Loads the same web files as the website (copied into ./web by scripts/copy-web.mjs)
// from a private app:// origin. By default the app never calls an AI: the student copies a
// prompt into their own chat. If the student chooses "Sign in" or "API key" in Settings,
// ai-bridge.js sends the prompt to that AI service only, and only to the hosts ai.js lists.
"use strict";

const { app, BrowserWindow, Menu, protocol, net, shell, session } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const aiBridge = require("./ai-bridge");

const SITE = "https://markbeachill.github.io/tutorprompts/";
const WEB_ROOT = path.join(__dirname, "web");
const START_URL = "app://local/draft-desk/app.html";

protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

// Only one copy runs at a time, so two windows never fight over the saved drafts.
if (!app.requestSingleInstanceLock()) {
  app.quit();
}

function serveWebFiles() {
  protocol.handle("app", (request) => {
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

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: "Draft Desk",
    backgroundColor: "#ffffff",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: true,
    },
  });

  win.once("ready-to-show", () => win.show());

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

  win.loadURL(START_URL);
  return win;
}

function buildAppMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac ? [{ role: "appMenu" }] : []),
    { role: "fileMenu" },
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
        { label: "About Draft Desk", click: () => shell.openExternal(SITE + "draft-desk/") },
        { label: "AI Personal Tutor Toolkit website", click: () => shell.openExternal(SITE) },
        { label: "Desktop app downloads", click: () => shell.openExternal(SITE + "draft-desk/#desktop") },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.on("second-instance", () => {
  const win = BrowserWindow.getAllWindows()[0];
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(() => {
  // Allow clipboard use for the app's own Copy and Paste buttons; refuse everything else
  // (camera, microphone, location, notifications and so on).
  const allowed = new Set(["clipboard-read", "clipboard-sanitized-write"]);
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => callback(allowed.has(permission)));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => allowed.has(permission));
  if (process.platform !== "darwin") {
    session.defaultSession.setSpellCheckerLanguages(["en-GB", "en-US"].filter((l) =>
      session.defaultSession.availableSpellCheckerLanguages.includes(l)));
  }

  serveWebFiles();
  aiBridge.register(WEB_ROOT);
  buildAppMenu();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
