// Node 22+, installed Chrome, Edge or Firefox. No npm install or public server needed.
import { studentBackup } from "./student.mjs";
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
// "dark" is the desktop size with Settings > Screen set to Dark.
const sizes = {desktop:[1440,900], laptop:[1280,720], ipad:[1024,768], dark:[1440,900]};
// The pictures the student guide (docs/draft-desk/guide.html) uses, copied by --guide.
const GUIDE = {"laptop-D1":"draft","laptop-D4":"drafts","laptop-R2":"review","laptop-T1":"ask-tool","laptop-T3":"ask-send-what","laptop-T5":"ask-send","laptop-T6":"paste","laptop-T7":"feedback","laptop-V1":"versions","laptop-S1":"options","dark-D1":"dark"};
// The steadiness check: scene "steady" measures each screen instead of taking a picture.
const STEADY = ["Steadiness","Steadiness","draft","steady"];
const args = process.argv.slice(2);
const at = args.indexOf("--out");
if (at >= 0 && !args[at+1]) throw Error("Specify a directory after --out");
const out = at < 0 ? join(root,"UI review") : resolve(args.splice(at,2)[1]);
const check = args.includes("--check");
const pageOnly = args.includes("--page");
const guideOnly = args.includes("--guide");
const steadyOnly = args.includes("steady");
const devices = [...new Set(args.filter(a => Object.hasOwn(sizes,a)))];
const filters = args.filter(a => /^[A-Z][0-9]*$/.test(a));
for (const arg of args) {
  if (arg !== "--page" && arg !== "--check" && arg !== "--guide" && arg !== "steady" && !devices.includes(arg) && !filters.some(f => f === arg && Object.keys(catalog).some(id => id === f || id[0] === f))) throw Error("Unknown option: " + arg);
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
const steadyPath = join(out, "steadiness.json");
const steadiness = !check && existsSync(steadyPath) ? JSON.parse(readFileSync(steadyPath, "utf8")) : {};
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
  const hasBackup = !check && existsSync(join(out,"fictional-student.zip"));
  const data = JSON.stringify({catalog, sizes, images, version, failures, steadiness, guide: Object.keys(GUIDE), hasBackup}).replaceAll("<","\\u003c");
  const html = read("page.html").replace("/*DATA*/", () => data);
  new Script(html.split("<script>")[1].split("</script>")[0]);
  if (check) return;
  writeFileSync(join(out,"index.html"),html);
  console.log(join(out,"index.html"));
}

// Extra browser flags, for example DD_BROWSER_ARGS=--no-sandbox when running as root on Linux.
const extraArgs = (process.env.DD_BROWSER_ARGS || "").split(/\s+/).filter(Boolean);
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
  const backupPath = "/student.zip";
  if (check || (!steadyOnly && (!filters.length || filters.some(f => f.startsWith("W"))))) {
    const backup = await studentBackup();
    assets.set(backupPath, Buffer.from(backup));
    if (!check) writeFileSync(join(out,"fictional-student.zip"),backup);
  }
  const app = read("../../docs/draft-desk/app.html");
  for (const match of app.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) {
    const path = new URL(match[1],"http://localhost/draft-desk/app.html").pathname;
    assets.set(path,read("../../docs"+path));
  }
  assets.set("/draft-desk/vendor/codemirror-editor.js",read("../../docs/draft-desk/vendor/codemirror-editor.js"));
  assets.set("/draft-desk/vendor/milkdown-editor.js",read("../../docs/draft-desk/vendor/milkdown-editor.js"));
  // The bundled easy-to-read font, which the stylesheet asks for.
  for (const css of app.matchAll(/href="([^"]+\.css)"/g)) {
    for (const font of read("../../docs/draft-desk/"+css[1]).matchAll(/url\("\.\.\/(fonts\/[^"]+)"\)/g)) {
      assets.set("/draft-desk/"+font[1],readFileSync(join(root,"docs/draft-desk",font[1])));
    }
  }
  const server = createServer((req,res) => {
    const path = req.url;
    if (req.headers.host !== "127.0.0.1:" + server.address().port) return res.writeHead(403).end();
    log(active+" "+req.method+" "+path.slice(0,200));
    if (path.startsWith("/progress/")) return res.writeHead(204).end();
    if (req.method === "POST" && path.startsWith("/status/")) {
      const key = path.slice(8);
      let data = "";
      req.on("data", chunk=>{ if (data.length<262144) data+=chunk; });
      req.on("end",()=>{
        log(key+" page: "+data.slice(0,300));
        results.set(key,data);
        res.end("ok");
        gates.get(key)?.();
      });
      return;
    }
    if (assets.has(path)) {
      res.setHeader("Content-Type",path === backupPath ? "application/zip" : path.endsWith(".css") ? "text/css" : path.endsWith(".woff2") ? "font/woff2" : "text/javascript");
      return res.end(assets.get(path));
    }
    // Headless Chrome can subtract the browser frame before the screenshot.
    // Give the measurements a viewport of exactly the requested size.
    const frame = path.match(/^\/measure\/(([a-z]+)-steady-[12])$/);
    if (frame && Object.hasOwn(sizes,frame[2])) {
      const [w,h] = sizes[frame[2]];
      res.setHeader("Content-Type","text/html; charset=utf-8");
      return res.end(`<!doctype html><iframe width="${w}" height="${h}" src="/draft-desk/${frame[1]}"></iframe>`);
    }
    const match = path.match(/^\/draft-desk\/([a-z]+-([A-Z]\d+|steady)-([12]))$/);
    const sceneOf = id => id === "steady" ? STEADY : catalog[id];
    if (!match || !sceneOf(match[2])) return res.writeHead(404).end();
    const [,key,id,attempt] = match;
    visited.add(key);
    const setup = "<script>window.reviewKey="+JSON.stringify(key)+";window.reviewScene="+JSON.stringify(sceneOf(id))+";"+(id.startsWith("W") ? read("working.js") : "")+read("scene.js")+"</script>";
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
        if (id.startsWith("W")) {
          assert.equal(scene[2],"working");
          assert.equal(id,"W"+action);
          assert.ok(scene[4]?.includes("?"), "Missing review question for "+id);
        }
        if (typeof action === "string" && !action.startsWith("dd-tool-") && action !== "trash" && action !== "better-voices" && action !== "word-editor" && !action.startsWith("review-")) {
          for (const part of action.split("#")) assert.ok(html.includes('="'+part+'"'),part);
        }
      }
      for (const [path,text] of assets) {
        const body = Buffer.from(await (await fetch(base+path)).arrayBuffer());
        assert.ok(body.equals(Buffer.from(text)),path);
      }
      for (const name of Object.keys(GUIDE)) assert.ok(Object.hasOwn(sizes,name.split("-")[0]) && catalog[name.split("-")[1]],name);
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
      const url = "http://127.0.0.1:"+server.address().port+(id==="steady" ? "/measure/" : "/draft-desk/")+key;
      const profile = join(temp,key);
      mkdirSync(profile);
      const flags = /firefox/i.test(exe)
        ? ["-headless","-no-remote","-profile",profile,"--window-size",size.join(","),"--screenshot",pending,url]
        : ["--headless","--no-first-run","--no-default-browser-check","--disable-background-networking",
          "--user-data-dir="+profile,"--window-size="+size.join(","),"--force-device-scale-factor=1",
          "--screenshot="+pending,...extraArgs,url];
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
      if (id === "steady") {
        const report = results.get(key) || "";
        if (!report.startsWith("{")) throw Error(report || "No steadiness report");
        steadiness[device] = JSON.parse(report);
        assert.deepEqual(steadiness[device].size,size,"Unexpected measurement viewport");
        writeFileSync(steadyPath, JSON.stringify(steadiness,null,2)+"\n");
        log(key+" steadiness: "+steadiness[device].items.filter(i=>!i.ok).length+" screens move or spill over");
        return;
      }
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
      // Steadiness: with a whole run (or "steady"), at each size; the dark run looks the same.
      const ids = steadyOnly ? ["steady"] : [...Object.keys(catalog), ...(filters.length || device === "dark" ? [] : ["steady"])];
      for (const id of ids) {
        if (id !== "steady" && filters.length && !filters.includes(id) && !filters.includes(id[0])) continue;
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
if (!pageOnly && !check && !guideOnly) {
  writeFileSync(logPath,"Draft Desk "+version+" | "+process.version+" | "+process.platform+" "+process.arch+" | "+args.join(" ")+"\n");
  console.log("Log:",logPath);
}
// --guide: copy the guide's pictures from this review into docs/draft-desk/img/.
function guide() {
  const dir = join(root,"docs/draft-desk/img");
  mkdirSync(dir,{recursive:true});
  for (const picture of Object.keys(GUIDE)) {
    const from = join(out,picture+".png");
    if (failures[picture]) throw Error("Retake failed guide picture "+picture+" first");
    if (!existsSync(from)) throw Error("Take "+picture+" first: node tools/ui-review/run.mjs "+picture.replace("-"," "));
  }
  for (const [picture,name] of Object.entries(GUIDE)) {
    writeFileSync(join(dir,"guide-"+name+".png"),readFileSync(join(out,picture+".png")));
  }
  console.log("Copied",Object.keys(GUIDE).length,"pictures to docs/draft-desk/img/");
}
try {
  if (guideOnly) { guide(); process.exit(0); }
  if (!pageOnly) await capture();
} catch (err) {
  failed(err.stack);
  process.exitCode=1;
} finally {
  try { viewer(); }
  catch (err) { failed(err.stack); process.exitCode=1; }
}
