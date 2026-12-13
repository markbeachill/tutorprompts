// Node 22+, installed Chrome, Edge or Firefox. No npm install or public server needed.
import { Script } from "node:vm";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync, renameSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../..");
const read = name => readFileSync(join(here, name), "utf8");
const catalog = JSON.parse(read("catalog.json"));
const sizes = {desktop:[1440,900], laptop:[1280,720], ipad:[1024,768]};
const args = process.argv.slice(2);
const at = args.indexOf("--out");
if (at >= 0 && !args[at+1]) throw Error("Specify a directory after --out");
const out = at < 0 ? join(root,"UI review") : resolve(args.splice(at,2)[1]);
const check = args.includes("--check");
const pageOnly = args.includes("--page");
const devices = [...new Set(args.filter(a => Object.hasOwn(sizes,a)))];
const filters = args.filter(a => /^[A-Z][0-9]*$/.test(a));
for (const arg of args) {
  if (arg !== "--page" && arg !== "--check" && !devices.includes(arg) && !filters.some(f => f === arg && Object.keys(catalog).some(id => id === f || id[0] === f))) throw Error("Unknown option: " + arg);
}
const version = JSON.parse(read("../../desktop/package.json")).version;
if (!check) {
  mkdirSync(out,{recursive:true});
  const index = join(out,"index.html");
  if (existsSync(index) && !readFileSync(index,"utf8").includes("<title>Draft Desk \u00b7 UI review</title>")) {
    throw Error("Choose a separate --out folder. This one already contains a different index.html.");
  }
}
const imageName = (device,id) => device + "-" + id + ".png";
function viewer() {
  const images = {};
  for (const device of Object.keys(sizes)) {
    images[device] = {};
    for (const id of Object.keys(catalog)) {
      const file = imageName(device,id);
      if (existsSync(join(out,file))) images[device][id] = file;
    }
  }
  const data = JSON.stringify({catalog, sizes, images, version}).replaceAll("<","\\u003c");
  const html = read("page.html").replace("/*DATA*/", () => data);
  new Script(html.split("<script>")[1].split("</script>")[0]);
  if (check) return;
  writeFileSync(join(out,"index.html"),html);
  console.log(join(out,"index.html"));
}

function browser() {
  const paths = [process.env.DD_BROWSER,
    ...[process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA].filter(Boolean)
      .flatMap(base => ["Google/Chrome/Application/chrome.exe","Microsoft/Edge/Application/msedge.exe","Mozilla Firefox/firefox.exe"].map(file=>join(base,file))),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser","/usr/bin/firefox"];
  const exe = paths.find(path=>path && existsSync(path));
  if (!exe) throw Error("Set DD_BROWSER to your Chrome, Edge or Firefox executable");
  return exe;
}

async function capture() {
  const exe = check ? null : browser(), results = new Map(), gates = new Map();
  const assets = new Map();
  const app = read("../../docs/draft-desk/app.html");
  for (const match of app.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) {
    const path = new URL(match[1],"http://localhost/draft-desk/app.html").pathname;
    assets.set(path,read("../../docs"+path));
  }
  assets.set("/draft-desk/vendor/codemirror-editor.js",read("../../docs/draft-desk/vendor/codemirror-editor.js"));
  const server = createServer((req,res) => {
    const path = req.url;
    if (req.headers.host !== "127.0.0.1:" + server.address().port) return res.writeHead(403).end();
    // Hold the page load event until the asynchronous editor and scene are ready.
    if (path.startsWith("/wait/")) {
      const key = path.slice(6);
      if (results.has(key)) return res.end();
      gates.set(key,res);
      const timeout = setTimeout(()=>res.end(),10000);
      res.on("close",()=>{clearTimeout(timeout); gates.delete(key);});
      return;
    }
    if (req.method === "POST" && path.startsWith("/status/")) {
      let data = "";
      req.on("data", chunk=>{ if (data.length<1024) data+=chunk; });
      req.on("end",()=>{results.set(path.slice(8),data);gates.get(path.slice(8))?.end();res.end("ok");});
      return;
    }
    if (assets.has(path)) {
      res.setHeader("Content-Type",path.endsWith(".css") ? "text/css" : "text/javascript");
      return res.end(assets.get(path));
    }
    const key = path.match(/^\/draft-desk\/([a-z]+-([A-Z]\d+))$/);
    if (!key || !catalog[key[2]]) return res.writeHead(404).end();
    const setup = "<script>window.reviewKey="+JSON.stringify(key[1])+";window.reviewScene="+JSON.stringify(catalog[key[2]])+";"+read("scene.js")+"</script>";
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.end(app.replace('<script src="js/app.js">',match=>setup+match).replace("<body class=\"dd-body\">", match=>match+'<img hidden src="/wait/'+key[1]+'">'));
  });
  await new Promise((ok,fail)=>server.once("error",fail).listen(0,"127.0.0.1",ok));
  const temp = mkdtempSync(join(tmpdir(),"draft-desk-review-"));
  const pendingFiles = [];
  try {
    if (check) {
      const base = "http://127.0.0.1:" + server.address().port;
      for (const [id,scene] of Object.entries(catalog)) {
        const key = "desktop-" + id;
        const html = await (await fetch(base+"/draft-desk/"+key)).text();
        assert.ok(html.includes("window.reviewScene="+JSON.stringify(scene)));
        assert.ok(html.includes('src="/wait/'+key+'"'));
        new Script(html.split("<script>")[1].split("</script>")[0]);
        const wait = fetch(base+"/wait/"+key);
        await fetch(base+"/status/"+key, {method:"POST",body:"ready"});
        assert.ok((await wait).ok);
        assert.equal(results.get(key),"ready");
        const action = scene[3];
        if (typeof action === "string" && !action.startsWith("dd-tool-")) {
          assert.ok(html.includes('="'+action+'"'),action);
        }
      }
      for (const [path,text] of assets) assert.equal(await (await fetch(base+path)).text(),text);
      assert.equal((await fetch(base+"/package.json")).status,404);
      console.log("Checked",Object.keys(catalog).length,"scenes and",assets.size,"local assets");
      return;
    }
    for (const device of devices.length ? devices : Object.keys(sizes)) {
      for (const id of Object.keys(catalog)) {
        if (filters.length && !filters.includes(id) && !filters.includes(id[0])) continue;
        const key = device+"-"+id, file = join(out,imageName(device,id)), pending = join(out,key+"."+process.pid+".pending.png");
        pendingFiles.push(pending);
        const size = sizes[device];
        console.log("Capturing",key);
        const url = "http://127.0.0.1:"+server.address().port+"/draft-desk/"+key;
        const profile = join(temp,key);
        mkdirSync(profile);
        const flags = /firefox/i.test(exe)
          ? ["-headless","-no-remote","-profile",profile,"--window-size",size.join(","),"--screenshot",pending,url]
          : ["--headless","--no-first-run","--no-default-browser-check","--disable-background-networking",
          "--user-data-dir="+profile,"--window-size="+size.join(","),"--force-device-scale-factor=1",
          "--screenshot="+pending,url];
        await new Promise((ok,fail)=>{
          const child=spawn(exe,flags,{windowsHide:true,timeout:35000,stdio:["ignore","pipe","pipe"]});
          let log="";
          child.stdout.on("data",chunk=>{log=(log+chunk).slice(-1200);});
          child.stderr.on("data",chunk=>{log=(log+chunk).slice(-1200);});
          child.on("error",fail);
          child.on("close",code=>code===0 ? ok() : fail(Error(key+" failed: "+code+" "+log)));
        });
        if (results.get(key)!=="ready") throw Error(key+": "+(results.get(key)||"page did not finish loading"));
        const png=readFileSync(pending);
        if (png.readUInt32BE(16)!==size[0] || png.readUInt32BE(20)!==size[1]) throw Error("Unexpected image size");
        renameSync(pending,file);
      }
    }
  } finally {
    server.close();
    for (const pending of pendingFiles) rmSync(pending,{force:true});
    try { rmSync(temp,{recursive:true,force:true,maxRetries:4}); }
    catch { console.warn("Temporary browser files remain in",temp); }
  }
}
try { if (!pageOnly) await capture(); } finally { viewer(); }
