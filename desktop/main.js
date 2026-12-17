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
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#15191e" : "#ffffff",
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

  if (SMOKE) win.webContents.once("did-finish-load", () => smokeCheck(win));
  win.loadURL(START_URL);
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
  console.log(result ? "Draft Desk smoke test passed: " + result : "Draft Desk smoke test FAILED: the app did not start in 30 seconds");
  app.exit(result ? 0 : 1);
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

// ---------------------------------------------------------------- automatic backup to a folder
// Only to the folder the student chose in the system's own folder box (kept in
// backup-folder.json here, never taken from the page): draft-desk-backup.json (or .zip, when
// the page sends bytes), plus one copy a day, the last 14 days kept. Written with ChordMusic's
// safe write (safe-write.js): a temporary file swapped in, retried while OneDrive or
// antivirus holds the file.
const { writeFileSafe, explain } = require("./safe-write");
const BACKUP_NAME = "draft-desk-backup";
const KEEP_DAYS = 14;
const folderFile = () => path.join(app.getPath("userData"), "backup-folder.json");
function backupFolder() {
  try { return JSON.parse(fs.readFileSync(folderFile(), "utf8")).folder || ""; } catch (e) { return ""; }
}
function writeBackup(data) {
  const folder = backupFolder();
  if (!folder) throw new Error("Choose a folder in Settings first.");
  const text = typeof data === "string";
  if (!text && !(data instanceof Uint8Array)) throw new Error("The backup could not be written.");
  if (data.length > 500 * 1024 * 1024) throw new Error("The backup is too large.");
  const ext = text ? ".json" : ".zip";
  const day = new Date().toISOString().slice(0, 10);
  try {
    writeFileSafe(path.join(folder, BACKUP_NAME + ext), data);
    writeFileSafe(path.join(folder, `${BACKUP_NAME}-${day}${ext}`), data);
  } catch (err) {
    throw new Error(explain(err, "The backup file"));
  }
  // Daily copies of either kind, oldest first by date; the newest KEEP_DAYS days are kept.
  const daily = fs.readdirSync(folder).filter((n) => /^draft-desk-backup-\d{4}-\d{2}-\d{2}\.(json|zip)$/.test(n));
  const days = [...new Set(daily.map((n) => n.slice(BACKUP_NAME.length + 1, BACKUP_NAME.length + 11)))].sort();
  const keep = new Set(days.slice(-KEEP_DAYS));
  for (const n of daily) if (!keep.has(n.slice(BACKUP_NAME.length + 1, BACKUP_NAME.length + 11))) fs.rmSync(path.join(folder, n), { force: true });
  // Today's copy of the other kind is out of date once this one is written.
  const other = text ? ".zip" : ".json";
  fs.rmSync(path.join(folder, `${BACKUP_NAME}-${day}${other}`), { force: true });
  fs.rmSync(path.join(folder, BACKUP_NAME + other), { force: true });
  return { folder, time: new Date().toISOString() };
}
ipcMain.handle("dd-backup:choose", async (e) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const r = await dialog.showOpenDialog(win, { title: "Choose a folder for Draft Desk backups", properties: ["openDirectory", "createDirectory"] });
  if (r.canceled || !r.filePaths[0]) return "";
  fs.writeFileSync(folderFile(), JSON.stringify({ folder: r.filePaths[0] }));
  return r.filePaths[0];
});
ipcMain.handle("dd-backup:write", (_e, data) => writeBackup(data));
ipcMain.on("dd-backup:write-sync", (e, data) => {
  try { writeBackup(data); e.returnValue = true; } catch (err) { e.returnValue = false; }
});
ipcMain.handle("dd-backup:stop", () => {
  fs.rmSync(folderFile(), { force: true });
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

  try { setThemeSource(fs.readFileSync(themeFile(), "utf8").trim()); } catch (e) { /* follow the computer */ }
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
