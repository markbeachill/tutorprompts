// Node 22+, installed Chrome, Edge or Firefox. No npm install or public server needed.
import { Script } from "node:vm";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync, renameSync } from "node:fs";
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
const logPath = join(out, "run-log.txt");
const failedPath = join(out, "failed-screens.json");
const failures = !check && existsSync(failedPath) ? JSON.parse(readFileSync(failedPath, "utf8")) : {};
function log(message) {
  if (!check && !pageOnly) appendFileSync(logPath, new Date().toISOString()+" "+message+"\n");
}
function failed(message) {
  console.error("!! "+message);
  if (!check && !pageOnly) appendFileSync(logPath, "!! "+message+"\n");
}
function saveFailures() {
  writeFileSync(failedPath,JSON.stringify(failures,null,2)+"\n");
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
  const data = JSON.stringify({catalog, sizes, images, version, failures}).replaceAll("<","\\u003c");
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
  const exe = check ? null : browser();
  log("Browser: "+exe);
  const results = new Map(), gates = new Map();
  let active = "";
  const visited = new Set();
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
    log(active+" "+req.method+" "+path);
    if (path.startsWith("/progress/")) return res.writeHead(204).end();
    if (req.method === "POST" && path.startsWith("/status/")) {
      const key = path.slice(8);
      let data = "";
      req.on("data", chunk=>{ if (data.length<4096) data+=chunk; });
      req.on("end",()=>{
        log(key+" page: "+data);
        results.set(key,data);
        res.end("ok");
        gates.get(key)?.();
      });
      return;
    }
    if (assets.has(path)) {
      res.setHeader("Content-Type",path.endsWith(".css") ? "text/css" : "text/javascript");
      return res.end(assets.get(path));
    }
    const match = path.match(/^\/draft-desk\/([a-z]+-([A-Z]\d+)-([12]))$/);
    if (!match || !catalog[match[2]]) return res.writeHead(404).end();
    const [,key,id,attempt] = match;
    visited.add(key);
    const setup = "<script>window.reviewKey="+JSON.stringify(key)+";window.reviewScene="+JSON.stringify(catalog[id])+";"+read("scene.js")+"</script>";
    res.setHeader("Content-Type","text/html; charset=utf-8");
    // Stream the real app first. Hold the end of the document until the scene
    // has rendered. CLI screenshots run on load, so a hidden image is unreliable.
    const html = app.replace('<script src="js/app.js">',tag=>setup+tag).split("</body>")[0];
    const finish = () => {
      if (!res.writableEnded) res.end("</body></html>");
    };
    gates.set(key,finish);
    const timer = setTimeout(()=>{
      log(key+" timed out waiting for scene readiness");
      results.set(key,"Timed out waiting for the app to finish rendering");
      finish();
    },attempt==="1" ? 20000 : 45000);
    res.on("close",()=>{clearTimeout(timer);gates.delete(key);});
    res.write(html+"<script>window.startReview()</script>\n");
  });
  await new Promise((ok,fail)=>server.once("error",fail).listen(0,"127.0.0.1",ok));
  const temp = mkdtempSync(join(tmpdir(),"draft-desk-review-"));
  const pendingFiles = [];
  try {
    if (check) {
      const base = "http://127.0.0.1:" + server.address().port;
      for (const [id,scene] of Object.entries(catalog)) {
        const key = "desktop-" + id + "-1";
        const response = await fetch(base+"/draft-desk/"+key);
        assert.ok(response.ok && gates.has(key));
        const reader = response.body.getReader();
        let html = "";
        while (!html.includes("window.startReview()")) {
          const chunk = await reader.read();
          assert.ok(!chunk.done, "Scene must arrive before document completion");
          html += Buffer.from(chunk.value).toString("utf8");
        }
        if (id === "D1") {
          // Exercise the actual injected setup against a deliberately slow editor.
          const main = {dataset:{tab:"draft"}};
          let time = 0;
          const context = {
            DRAFT_DESK_PROMPTS:{prompt_library_version:"test"}, addEventListener(){},
            localStorage:{setItem(){}}, performance:{now:()=>time},
            document:{getElementById:id=>id==="dd-main"?main:{}, querySelector:()=>({}), fonts:{ready:Promise.resolve()}},
            requestAnimationFrame:cb=>cb(),
            setTimeout(cb,ms){time+=ms; if(time>=5000)main.dataset.view="alone";cb();},
            fetch:(path,opts)=>fetch(base+path,opts)
          };
          context.window=context;
          new Script(html.split("<script>")[1].split("</script>")[0]).runInNewContext(context);
          await context.startReview();
          assert.ok(time>=5000 && context.reviewResult==="ready");
        } else {
          await fetch(base+"/status/"+key, {method:"POST",body:"ready"});
        }
        for (;;) {
          const chunk=await reader.read();
          if (chunk.done) break;
          html+=Buffer.from(chunk.value).toString("utf8");
        }
        assert.ok(html.includes("window.reviewScene="+JSON.stringify(scene)));
        assert.ok(html.includes("window.startReview()"));
        assert.ok(html.endsWith("</body></html>"));
        new Script(html.split("<script>")[1].split("</script>")[0]);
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
    async function take(device,id,attempt) {
      const key = device+"-"+id+"-"+attempt;
      active = key;
      const pending = join(out,key+"."+process.pid+".pending.png");
      pendingFiles.push(pending);
      const size = sizes[device];
      const url = "http://127.0.0.1:"+server.address().port+"/draft-desk/"+key;
      const profile = join(temp,key);
      mkdirSync(profile);
      const flags = /firefox/i.test(exe)
        ? ["-headless","-no-remote","-profile",profile,"--window-size",size.join(","),"--screenshot",pending,url]
        : ["--headless","--no-first-run","--no-default-browser-check","--disable-background-networking",
          "--user-data-dir="+profile,"--window-size="+size.join(","),"--force-device-scale-factor=1",
          "--screenshot="+pending,url];
      log(key+" launching "+size.join("x")+" "+url);
      await new Promise((ok,fail)=>{
        const child = spawn(exe,flags,{windowsHide:true,timeout:attempt===1 ? 40000 : 70000,stdio:["ignore","pipe","pipe"]});
        for (const stream of [child.stdout,child.stderr]) {
          stream.on("data",chunk=>log(key+" browser: "+String(chunk).trim()));
        }
        child.on("error",fail);
        child.on("close",(code,signal)=>{
          log(key+" exit="+code+" signal="+signal);
          if (code===0) ok();
          else fail(Error("Browser exited with "+(signal || code)));
        });
      });
      if (!visited.has(key)) throw Error("Browser exited without requesting the local page");
      if (results.get(key)!=="ready") {
        throw Error(results.get(key) || "No scene-ready signal. See browser and request details in run-log.txt");
      }
      if (!existsSync(pending)) throw Error("Browser did not write a PNG");
      const png=readFileSync(pending);
      const actual=[png.readUInt32BE(16),png.readUInt32BE(20)];
      if (actual.join()!==size.join()) throw Error("Expected "+size.join("x")+", got "+actual.join("x"));
      renameSync(pending,join(out,imageName(device,id)));
      log(key+" saved "+png.length+" bytes");
    }
    let errors = 0;
    for (const device of devices.length ? devices : Object.keys(sizes)) {
      for (const id of Object.keys(catalog)) {
        if (filters.length && !filters.includes(id) && !filters.includes(id[0])) continue;
        const name = device+"-"+id;
        for (const attempt of [1,2]) {
          console.log(attempt===1 ? "Capturing" : "Retrying",name);
          try {
            await take(device,id,attempt);
            delete failures[name];
            break;
          } catch (error) {
            log(active+" "+error.stack);
            if (attempt===2) {
              failures[name]=error.message.split("\n")[0];
              failed(name+" "+failures[name]);
              errors++;
            }
          } finally {
            gates.get(active)?.();
          }
        }
        saveFailures();
      }
    }
    log("Finished with "+errors+" failed screens");
    if (errors) process.exitCode=1;
  } finally {
    server.close();
    for (const pending of pendingFiles) rmSync(pending,{force:true});
    try { rmSync(temp,{recursive:true,force:true,maxRetries:4}); }
    catch { console.warn("Temporary browser files remain in",temp); }
  }
}
if (!pageOnly && !check) {
  writeFileSync(logPath,"Draft Desk "+version+" | "+process.version+" | "+process.platform+" "+process.arch+" | "+args.join(" ")+"\n");
  console.log("Log:",logPath);
}
try {
  if (!pageOnly) await capture();
} catch (err) {
  failed(err.stack);
  process.exitCode=1;
} finally {
  try { viewer(); }
  catch (err) { failed(err.stack); process.exitCode=1; }
}
