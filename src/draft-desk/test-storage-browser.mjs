// Draft Desk: checks saving (js/store.js) in a real browser.
//
//   node src/draft-desk/test-storage-browser.mjs
//
// Needs Playwright and a Chromium it can launch. It opens app.html with work
// saved the old way (localStorage draftDesk.v1) and checks that: the work is copied into
// IndexedDB once, with the old copy kept; typing is saved and comes back after a reload; a
// safety copy is kept and shown under Versions; Settings shows the room used; work a closing
// window could not confirm (draftDesk.pending) is added at the next start; saved work that
// cannot be read is kept to one side, not saved over.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join, extname } from "node:path";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const { chromium } = require("playwright");
const Z = require(join(root, "docs/draft-desk/js/zip.js"));
import { readFile as readBytes } from "node:fs/promises";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };

const server = createServer(async (req, res) => {
  const path = decodeURIComponent(req.url.split("?")[0]);
  if (!path.startsWith("/docs/") || path.includes("..")) return res.writeHead(404).end();
  try {
    res.writeHead(200, { "content-type": TYPES[extname(path)] || "application/octet-stream" }).end(await readFile(join(root, path)));
  } catch {
    res.writeHead(404).end();
  }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));
const url = `http://127.0.0.1:${server.address().port}/docs/draft-desk/app.html`;

let passed = 0;
const test = async (name, fn) => {
  try {
    await fn();
    passed++;
    console.log("ok - " + name);
  } catch (err) {
    console.error("not ok - " + name);
    throw err;
  }
};

const old = {
  version: 1,
  currentPieceId: "pold1",
  pieces: [
    { id: "pold1", title: "Food waste essay", created: "2026-12-01T10:00:00Z", updated: "2026-12-01T10:00:00Z", text: "Food waste is a problem.\n\nIt costs money.", steps: [{ type: "snapshot", v: 0, id: "v1", time: "2026-12-01T10:00:00Z", text: "Food waste is a problem.", note: "" }] },
    { id: "pold2", title: "Second draft", created: "2026-12-02T10:00:00Z", updated: "2026-12-02T10:00:00Z", text: "Another draft.", steps: [] },
  ],
  settings: {},
  trash: [],
  ui: { tab: "draft" },
};

const readIdb = (pg) => pg.evaluate(() => new Promise((resolve) => {
  const req = indexedDB.open("draft-desk", 1);
  req.onsuccess = () => {
    const out = {};
    const tx = req.result.transaction("records", "readonly");
    const c = tx.objectStore("records").openCursor();
    c.onsuccess = () => { if (c.result) { out[c.result.key] = c.result.value; c.result.continue(); } };
    tx.oncomplete = () => { req.result.close(); resolve(out); };
  };
}));

const browser = await chromium.launch();
try {
  await test("desktop libraries preserve imported histories and reject a missing database",async()=>{
    for(const mode of ["backup","blank","missing"]){
      const ctx=await browser.newContext();
      const pg=await ctx.newPage();
      pg.setDefaultTimeout(5000);
      pg.on("pageerror",err=>console.error(err.message));
      await pg.addInitScript(({mode,pieces})=>{
        const first=mode!=="missing" && !localStorage.done;
        window.draftDeskDesktop={isDesktop:true,libraries:{
          info:async()=>({id:"test",name:"Testing",folder:"Testing",fresh:first,importing:first && mode==="backup",backup:"Testing/Backups"}),
          ready:async error=>{window.started=error||"ok";if(!error)localStorage.done="yes";},
          batch:async()=>pieces.splice(0).map(p=>JSON.stringify(p)),
          list:async()=>[{name:"My Writing",id:"default",folder:""}],
          onPrepare:cb=>window.copyLibrary=cb,
          open:async request=>{window.change=request;return false;}
        }};
      },{mode,pieces:old.pieces});
      await pg.goto(url);
      const started=async()=> (await pg.waitForFunction(()=>window.started)).jsonValue();
      if(mode==="missing"){
        assert.match(await started(),/expected library data/);
        assert.deepEqual(await readIdb(pg),{});
      }else{
        assert.equal(await started(),"ok");
        await pg.reload();
        assert.equal(await started(),"ok");
        if(await pg.isVisible("#dd-drafts-page"))await pg.locator(".dd-piece-tile,.dd-row-open").first().click();
        await pg.waitForSelector("#dd-library",{state:"hidden"});
        await pg.click("#dd-drafts-btn");
        assert.equal(await pg.innerText("#dd-drafts-heading"),"Testing");
        assert.equal(await pg.innerText("#dd-library"),"Library");
        const drafts=await pg.evaluate(async()=>{
          const rows=[];
          await window.copyLibrary(true,batch=>rows.push(...batch));
          return rows.map(s=>JSON.parse(s));
        });
        if(mode==="backup"){
          assert.equal(drafts.length,2);
          assert.equal(drafts[0].steps[0].text,old.pieces[0].steps[0].text);
        }else{
          assert.equal(drafts.length,1);
          assert.equal(drafts[0].text,"");
        }
        await pg.setViewportSize({width:900,height:600});
        assert.equal(await pg.evaluate(()=>document.documentElement.scrollWidth),900);
        await pg.click("#dd-library");
        await pg.locator(".dd-lib-actions").getByText("New library",{exact:true}).click();
        await pg.fill("dialog input","Examples");
        await pg.click("dialog button[type=submit]");
        await pg.waitForFunction(()=>window.change||document.querySelector("dialog .dd-bad"));
        const change=await pg.evaluate(()=>window.change);
        assert.equal(change?.name,"Examples",await pg.innerText("dialog[open]"));
        assert.equal(change.action,"create");
        assert.ok(!("autoBackup" in change.settings));
      }
      await ctx.close();
    }
  });
  await test("desktop bridge streams a compressed archive and refreshes it on close", async()=>{
    const context=await browser.newContext();
    const page=await context.newPage();
    page.setDefaultTimeout(8000);
    await page.addInitScript(data=>{
      localStorage.setItem("draftDesk.v1",JSON.stringify(data));
      window.files=[];
      let chunks;
      window.draftDeskDesktop={isDesktop:true,backup:{
        choose:async()=>"Simulated folder",
        begin:async()=>{chunks=[];},
        append:async b=>chunks.push(b),
        commit:async()=>{window.files.push(new Blob(chunks));return {time:new Date().toISOString()};},
        abort:async()=>{},onClose:cb=>window.backupClose=cb
      }};
    },old);
    await page.goto(url);
    await page.click("#dd-settings-btn");
    await page.click("#dd-autobackup-choose");
    await page.waitForFunction(()=>window.files.length===1);
    await page.evaluate(()=>window.backupClose());
    const result=await page.evaluate(async()=>{
      const drafts=[];
      await window.DraftDeskArchive.read(window.files[1],p=>drafts.push(p.id),{verify:true});
      return drafts;
    });
    assert.deepEqual(result,["pold1","pold2"]);
    await context.close();
  });

  await test("catalogue reload, project-only export, storage manager and corrupt restore",async()=>{
    const context=await browser.newContext();
    const page=await context.newPage();
    page.setDefaultTimeout(8000);
    const seed=structuredClone(old);
    seed.pieces[0].project="Alpha";
    seed.pieces[1].project="Beta";
    for(let i=0;i<135;i++)seed.pieces.push({...seed.pieces[1],id:"other"+i,title:"More "+i});
    await page.addInitScript(data=>localStorage.setItem("draftDesk.v1",JSON.stringify(data)),seed);
    await page.goto(url);
    await page.waitForFunction(()=>document.getElementById("dd-saved").textContent==="Saved in this browser");
    await page.reload();
    await page.click("#dd-settings-btn");
    await page.click("#dd-manage-storage");
    await page.waitForSelector(".dd-space-list tbody tr");
    assert.equal(await page.locator(".dd-space-list tbody tr").count(),50);
    await page.selectOption(".dd-space select","Alpha");
    assert.equal(await page.locator(".dd-space-list tbody tr").count(),1);
    const download=page.waitForEvent("download");
    await page.locator(".dd-space").getByRole("button",{name:"Back up this project",exact:true}).click();
    const bytes=await readBytes(await (await download).path());
    const data=await Z.readBackup(bytes,"alpha.zip");
    assert.equal(data.pieces.length,1);
    assert.equal(data.pieces[0].project,"Alpha");
    assert.equal(data.trash,undefined);
    assert.equal(data.settings,undefined);
    await page.setInputFiles("#dd-restore",{name:"cut.zip",mimeType:"application/zip",buffer:bytes.subarray(0,bytes.length-40)});
    await page.getByText("Could not restore",{exact:true}).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(Object.keys(await readIdb(page)).filter(k=>k.startsWith("p:")).length,137);
    assert.equal(await page.locator(".dd-piece-tile").count(),100);
    await page.click("#dd-more-drafts");
    assert.equal(await page.locator(".dd-piece-tile").count(),137);
    await page.getByText("Second draft",{exact:true}).first().click();
    await page.waitForFunction(()=>document.querySelector(".cm-content")?.textContent.includes("Another draft."));
    await context.close();
  });

  await test("import a collector file, reopen it and append only new exchanges", async () => {
    const context = await browser.newContext({permissions:["clipboard-read","clipboard-write"]});
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const fixture = structuredClone(old);
    fixture.ui.tab = "paste";
    fixture.pieces[0].steps.push({type:"sent", id:"s42", toolCode:"AT10", toolTitle:"Socratic Tutor",
      time:fixture.pieces[0].created, scope:"topic", text:"Food waste", settings:{}, words:2});
    await page.addInitScript(data => localStorage.setItem("draftDesk.v1", JSON.stringify(data)), fixture);
    await page.goto(url);
    await page.click("#dd-import");
    await page.click("#dd-collect");
    await page.waitForFunction(()=>document.getElementById("dd-paste-status").textContent.includes("Copied"));
    const prompt = await page.evaluate(()=>navigator.clipboard.readText());
    assert.match(prompt,/Request \| s42/);
    assert.doesNotMatch(prompt,/It costs money/);
    const C = require(join(root,"docs/draft-desk/js/core.js"));
    const record = prompt.slice(prompt.indexOf("# Test record:")).replace("[number of pairs]","1")
      .replace("Yes or No","Yes").replace("[original student writing]","Food waste").replace("[original reply]","Who pays?");
    await page.setInputFiles("#dd-record-file",{name:"record.md",mimeType:"text/markdown",buffer:Buffer.from(record)});
    await page.click("#dd-accept");
    await page.waitForSelector("#dd-chat-log");
    await page.waitForFunction(()=>document.getElementById("dd-saved").textContent === "Saved in this browser");
    await page.reload();
    await page.waitForSelector("#dd-chat-log");
    assert.match(await page.innerText("#dd-chat-meta"),/Imported conversation/);
    await page.click("#dd-tab-paste");
    await page.click("#dd-import");
    const longer = record.replace("reproduced | 1","reproduced | 2")+"\n### Turn 2 - Student\n"+
      C.collectorBlock("Customers.")+"\n### Turn 2 - Toolkit\n"+C.collectorBlock("How much?");
    await page.fill("#dd-import-text",longer);
    await page.click("#dd-preview");
    await page.click("#dd-accept");
    assert.equal(await page.locator("#dd-chat-log article").count(),4);
    assert.match(await page.innerText("#dd-chat-log"),/Customers/);
    await context.close();
  });

  await test("one conversation per send keeps every turn and separates repeat uses of the same tutor",async()=>{
    const ctx=await browser.newContext();
    const pg=await ctx.newPage();
    pg.setDefaultTimeout(6000);
    const fixture=structuredClone(old);
    const p=fixture.pieces[0];
    fixture.ui.tab="feedback";
    for(const [id,count] of [["one",1],["two",1],["three",10]]){
      const meta={time:p.created,toolTitle:"Socratic Tutor",toolCode:"AT10",via:{model:"test",provider:"test"}};
      const turns=[];
      p.steps.push({...meta,id,type:"sent",scope:"topic",text:id,settings:{},words:1,turns});
      for(let n=0;n<count;n++){
        const text=id+" reply "+n;
        const studentTurn=n?"Answer "+n:"";
        if(n)turns.push({role:"user",content:studentTurn});
        turns.push({role:"assistant",content:text});
        p.steps.push({...meta,type:"feedback",kind:"feedback",id:id+n,forSentId:id,text,studentTurn});
      }
    }
    p.feedbackOpen=["three9"];
    await pg.addInitScript(data=>localStorage.setItem("draftDesk.v1",JSON.stringify(data)),fixture);
    await pg.goto(url);
    await pg.waitForSelector("#dd-feedback-list > details[open]");
    assert.equal(await pg.innerText("#dd-feedback-count"),"3");
    assert.equal(await pg.locator("[data-open-chat]").count(),3);
    await pg.click("#dd-collapse-feedback");
    await pg.locator("[data-open-chat]").first().click();
    await pg.waitForSelector("#dd-chat-log .dd-chat-message");
    assert.equal(await pg.locator("#dd-chat-log .dd-chat-message").count(),20);
    assert.match(await pg.innerText("#dd-chat-log"),/three reply 9/);
    await pg.click("#dd-chat-back");
    await pg.click("#dd-drafts-btn");
    assert.ok(await pg.isHidden("#dd-library"));
    const saved=await readIdb(pg);
    assert.equal(JSON.parse(saved["i:"+p.id]).replies,3);
    assert.equal(JSON.parse(saved["p:"+p.id]).steps.filter(s=>s.type==="feedback").length,12);
    await ctx.close();
  });

  await test("a pasted conversation keeps its thread and unfinished reply across reloads", async () => {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const fixture = structuredClone(old);
    fixture.ui.tab = "feedback";
    const meta = {toolCode:"AT10", toolTitle:"Socratic Tutor", time:fixture.pieces[0].created, version:0};
    fixture.pieces[0].steps.push(
      {...meta, type:"sent", id:"s1", scope:"topic", text:"Food waste", settings:{}, words:2},
      {...meta, type:"feedback", kind:"feedback", id:"f1", forSentId:"s1", text:"Who pays?"}
    );
    await page.addInitScript(data => localStorage.setItem("draftDesk.v1", JSON.stringify(data)), fixture);
    await page.goto(url);
    await page.click("[data-open-chat]");
    await page.fill("#dd-chat-input", "The household");
    await page.fill("#dd-chat-paste", "Who else?");
    await page.click("#dd-chat-send");
    await page.locator("#dd-chat-log").getByText("Who else?", {exact:true}).waitFor();
    await page.fill("#dd-chat-input", "Maybe retailers");
    await page.click("#dd-chat-draft");
    await page.waitForFunction(() => document.getElementById("dd-saved").textContent === "Saved in this browser");
    await page.reload();
    await page.waitForSelector("#dd-chat-input");
    assert.equal(await page.inputValue("#dd-chat-input"), "Maybe retailers");
    assert.equal(await page.getAttribute("#dd-chat-draft", "aria-expanded"), "true");
    assert.match(await page.innerText("#dd-chat-log"), /Who pays\?[\s\S]*The household[\s\S]*Who else\?/);
    const pending = page.waitForEvent("download");
    await page.click("#dd-chat-export");
    const result = await readFile(await (await pending).path(), "utf8");
    assert.match(result, /Request: s1/);
    assert.match(result, /Who else\?/);
    assert.doesNotMatch(result, /Maybe retailers/);
    await page.click("#dd-chat-back");
    await page.waitForSelector("[data-open-chat]");
    assert.equal(await page.locator("[data-open-chat]").count(),1);
    assert.equal(await page.innerText("#dd-feedback-count"),"1");
    await context.close();
  });

  const ctx = await browser.newContext();
  const pg = await ctx.newPage();
  const errors = [];
  pg.on("pageerror", (e) => errors.push(e.message));
  await pg.addInitScript(data => {
    if (!sessionStorage.getItem("seeded")) {
      localStorage.setItem("draftDesk.v1", JSON.stringify(data));
      sessionStorage.setItem("seeded", "yes");
    }
  }, old);
  await pg.goto(url);
  await pg.waitForSelector("#dd-editor .cm-content", { state: "attached" });
  await pg.waitForFunction(() => localStorage.getItem("draftDesk.moved"));

  await test("old work is copied into IndexedDB, the old copy kept", async () => {
    const recs = await readIdb(pg);
    assert.ok(recs.meta && recs["p:pold1"] && recs["p:pold2"], Object.keys(recs).join(","));
    assert.equal(JSON.parse(recs["p:pold1"]).text, old.pieces[0].text);
    assert.equal(JSON.parse(recs["p:pold1"]).steps.length, 1);
    assert.ok(await pg.evaluate(() => localStorage.getItem("draftDesk.v1")));
    assert.ok(await pg.evaluate(() => localStorage.getItem("draftDesk.moved")));
  });

  await test("an aborted write reports failure until the next edit commits", async () => {
    await pg.click("#dd-editor .cm-content");
    await pg.keyboard.press("Control+End");
    await pg.evaluate(() => {
      const original = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value, key) {
        const request = original.call(this, value, key);
        if (this.name === "records" && key === "p:pold1" && value.includes("Retry me")) {
          IDBObjectStore.prototype.put = original;
          request.onsuccess = () => this.transaction.abort();
        }
        return request;
      };
    });
    await pg.keyboard.type(" Retry me");
    await pg.waitForFunction(() => document.querySelector("#dd-saved").textContent.includes("Could not save"));
    assert.equal(JSON.parse((await readIdb(pg))["p:pold1"]).text, old.pieces[0].text);
    await pg.keyboard.type(".");
    await pg.waitForFunction(() => document.querySelector("#dd-saved").textContent === "Saved in this browser");
    assert.ok(JSON.parse((await readIdb(pg))["p:pold1"]).text.endsWith("Retry me."));
  });

  await test("typing is saved and comes back after a reload", async () => {
    await pg.click("#dd-editor .cm-content");
    await pg.keyboard.press("Control+End");
    await pg.keyboard.type(" Added today.");
    await pg.waitForTimeout(1200);
    await pg.reload();
    await pg.waitForSelector("#dd-editor .cm-content", { state: "attached" });
    const text = await pg.evaluate(() => document.querySelector("#dd-editor .cm-content").innerText);
    assert.match(text, /Added today\./);
    const recs = await readIdb(pg);
    assert.match(JSON.parse(recs["p:pold1"]).text, /Added today\./);
    assert.equal(JSON.parse(recs["p:pold2"]).text, "Another draft.");
  });

  await test("a safety copy is kept and shown under Versions", async () => {
    await pg.click("#dd-tab-history");
    await pg.waitForTimeout(300);
    assert.equal(await pg.isHidden("#dd-copies"), false);
    const copies = await pg.evaluate(() => new Promise((resolve) => {
      const req = indexedDB.open("draft-desk", 1);
      req.onsuccess = () => {
        const g = req.result.transaction("copies").objectStore("copies").get("pold1");
        g.onsuccess = () => { req.result.close(); resolve(g.result || []); };
      };
    }));
    assert.ok(copies.length >= 1);
  });

  await test("Settings shows the room used", async () => {
    await pg.click("#dd-settings-btn");
    await pg.waitForTimeout(300);
    assert.match(await pg.textContent("#dd-storage-use"), /take up \d+(\.\d)? [KM]B in this browser/);
    await pg.keyboard.press("Escape");
  });

  await test("work a closing window could not confirm is added at the next start", async () => {
    const recs = await readIdb(pg);
    const p2 = JSON.parse(recs["p:pold2"]);
    p2.text = "Written just before closing.";
    await pg.evaluate((t) => localStorage.setItem("draftDesk.pending", JSON.stringify({ put: [["p:pold2", t]], del: [] })), JSON.stringify(p2));
    await pg.reload();
    await pg.waitForSelector("#dd-editor .cm-content", { state: "attached" });
    await pg.waitForTimeout(300);
    const after = await readIdb(pg);
    assert.equal(JSON.parse(after["p:pold2"]).text, "Written just before closing.");
    assert.equal(await pg.evaluate(() => localStorage.getItem("draftDesk.pending")), null);
  });

  await test("saved work that cannot be read is kept to one side", async () => {
    const pg2 = await (await browser.newContext()).newPage();
    // Seed the clean context before startup so the first page cannot autosave over the fixture.
    await pg2.addInitScript(() => localStorage.setItem("draftDesk.v1", "{not json"));
    await pg2.goto(url);
    await pg2.waitForSelector("#dd-editor .cm-content", { state: "attached" });
    await pg2.waitForFunction(() => document.getElementById("dd-saved").textContent.includes("could not be read"));
    const kept = JSON.parse(await pg2.evaluate(() => localStorage.getItem("draftDesk.unreadable")));
    assert.equal(kept.text, "{not json");
    assert.match(await pg2.textContent("#dd-saved"), /could not be read/);
  });

  await test("Back up all drafts gives a zip that Restore reads", async () => {
    await pg.click("#dd-drafts-btn");
    const [dl] = await Promise.all([pg.waitForEvent("download"), pg.click('#dd-drafts-page [data-act="backup"]')]);
    assert.match(dl.suggestedFilename(), /^draft-desk-backup-\d{4}-\d{2}-\d{2}\.zip$/);
    const path = await dl.path();
    const data = await Z.readBackup(await readBytes(path), "backup.zip");
    assert.equal(data.pieces.length, 2);
    const files = await Z.readZip(await readBytes(path));
    assert.ok([...files.keys()].some((n) => /^drafts\/01 Food waste essay\/ai-use-record\.md$/.test(n)));
    await pg.setInputFiles("#dd-restore", path);
    await pg.waitForSelector("text=Restored 2 drafts");
    const recs = await readIdb(pg);
    assert.equal(Object.keys(recs).filter((k) => k.startsWith("p:")).length, 4);
    await pg.keyboard.press("Escape");
  });

  await test("Draft file saves the text only, and Open a file reads it", async () => {
    await pg.click('[data-dview="tiles"]');
    await pg.click('.dd-piece-tile:has-text("Food waste essay") >> nth=0');
    await pg.click("#dd-tab-file");
    const [dl] = await Promise.all([pg.waitForEvent("download"), pg.click('#dd-rb-file [data-act="draftFile"]')]);
    assert.equal(dl.suggestedFilename(), "Food waste essay.draftdesk");
    const bytes = await readBytes(await dl.path());
    const d = await Z.readDraftFile(bytes);
    assert.match(d.text, /^Food waste is a problem\./);
    assert.ok(!Buffer.from(bytes).toString("utf8").includes("snapshot"), "no versions in a draft file");
    await pg.click("#dd-drafts-btn");
    const named = join(tmpdir(), "Food waste essay.draftdesk");
    await dl.saveAs(named);
    await pg.setInputFiles("#dd-drafts-page .dd-open-file", named);
    await pg.waitForTimeout(300);
    assert.equal(await pg.inputValue("#dd-new-title"), "Food waste essay");
    assert.match(await pg.inputValue("#dd-new-text"), /^Food waste is a problem\./);
  });

  await test("Feedback keeps older replies visible and remembers the reading layout", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    try {
      const page = await context.newPage();
      page.on("pageerror", e => errors.push(e.message));
      const fixture = structuredClone(old);
      fixture.ui.tab = "feedback";
      for (const id of ["earlier", "recent"]) {
        fixture.pieces[0].steps.push({type:"feedback", id, kind:"feedback", toolTitle:id,
          time:"2026-12-02T10:00:00Z", text:"A useful comment about your writing."});
      }
      await page.addInitScript(data => localStorage.setItem("draftDesk.v1", JSON.stringify(data)), fixture);
      await page.goto(url);
      const cards = page.locator("#dd-feedback-list > details");
      await cards.first().waitFor();
      assert.equal(await cards.count(), 2);
      assert.equal(await cards.first().getAttribute("data-reply"), "recent");
      assert.ok(await cards.last().locator(".dd-fb-preview").isVisible());
      const panel = page.locator("#dd-panel-feedback");
      const draft = page.locator("#dd-draft-pane");
      assert.ok((await panel.boundingBox()).width > (await draft.boundingBox()).width);
      const toolbar = page.locator(".dd-feedback-top");
      const row = await toolbar.locator("button").evaluateAll(buttons => buttons.map(b => b.getBoundingClientRect().top));
      assert.ok(Math.max(...row) - Math.min(...row) < 3, "Feedback controls fit one row at laptop width");
      await toolbar.getByRole("button", {name:"Customise"}).click();
      assert.equal(await page.locator("#dd-display [data-layout-host]").count(), 1);
      await page.locator("#dd-display [data-lay-size='1']").click();
      await page.locator("#dd-display").getByText("Done").click();
      assert.equal(await toolbar.locator('[data-match="custom"]').getAttribute("aria-pressed"), "true");
      await cards.last().locator("summary.dd-fb-head").click();
      await page.click("#dd-read-feedback");
      assert.ok(await draft.isHidden());
      await page.click("#dd-read-feedback");
      assert.ok(await draft.isVisible());
      await page.locator("#dd-splitter").press("ArrowLeft");
      await page.waitForFunction(() => document.getElementById("dd-saved").textContent === "Saved in this browser");
      await page.reload();
      await cards.first().waitFor();
      assert.equal(await page.locator("#dd-feedback-list > details[open]").count(), 2);
      assert.equal(await page.locator("#dd-splitter").getAttribute("aria-valuenow"), "43");
    } finally { await context.close(); }
  });

  for (const kind of ["plain", "word"]) {
    await test(kind + " finds the exact passage and scrolls its paragraph to the top", async () => {
      const context = await browser.newContext();
      try {
        const page = await context.newPage();
        page.on("pageerror", e => errors.push(e.message));
        const fixture = structuredClone(old);
        fixture.settings.editor = kind;
        fixture.ui.tab = "feedback";
        const p = fixture.pieces[0];
        const target = "A distinct passage.";
        const paragraphs = Array.from({length: 100}, (_, i) => "Paragraph " + i + " has some context." + " This line wraps on a narrow display.".repeat(2));
        paragraphs[55] += " " + target;
        p.text = p.steps[0].text = paragraphs.join("\n\n");
        p.steps.push({type:"sent", id:"s", scope:"selection", version:0, time:p.created, text:target},
          {type:"feedback", id:"f", kind:"feedback", forSentId:"s", time:p.created, text:"Explain this point."});
        await page.addInitScript(data => localStorage.setItem("draftDesk.v1", JSON.stringify(data)), fixture);
        await page.goto(url);
        await page.getByRole("button", {name:"Feedback only"}).click();
        await page.getByRole("button", {name:"Find passage"}).click();
        await page.waitForFunction(expected => {
          const selection = window.getSelection();
          const line = selection.anchorNode?.parentElement?.closest(".cm-line, .ProseMirror p");
          const pane = line?.closest(".cm-scroller, .dd-milkdown");
          if (!pane || selection.toString() !== expected) return false;
          const distance = line.getBoundingClientRect().top - pane.getBoundingClientRect().top;
          return distance >= -1 && distance < 30;
        }, target, {timeout: 4000});
        for (const tab of ["draft", "feedback"]) {
          await page.click("#dd-tab-" + tab);
          await page.waitForFunction(() => {
            const line = [...document.querySelectorAll(".cm-line, .ProseMirror p")].find(n => n.textContent.startsWith("Paragraph 55 "));
            const pane = line?.closest(".cm-scroller, .dd-milkdown");
            if (!pane) return false;
            const y = line.getBoundingClientRect().top - pane.getBoundingClientRect().top;
            return y >= -2 && y < 35;
          }, null, {timeout:4000});
        }
        await page.click("#dd-feedback-edit");
        assert.equal(await page.inputValue("#dd-focus-copy"),target);
      } finally { await context.close(); }
    });

    await test(kind + " editor applies and undoes a paragraph without touching its twin", async () => {
      const context = await browser.newContext();
      try {
        const page = await context.newPage();
        page.on("pageerror", e => errors.push(e.message));
        const fixture = structuredClone(old);
        fixture.settings.editor = kind;
        fixture.pieces[0].text = "First paragraph.\n\nFirst paragraph.";
        fixture.pieces[0].steps[0].text = fixture.pieces[0].text;
        const p = fixture.pieces[0];
        p.steps.push({type:"sent",id:"s",scope:"whole",time:p.created,version:0,text:p.text,
          sentences:[{n:1,start:0,end:16,text:"First paragraph."},{n:2,start:18,end:34,text:"First paragraph."}]},
          {type:"feedback",id:"r",forSentId:"s",time:p.created,kind:"sentence_review",review:{},
            text:"=== DRAFT DESK SENTENCE REVIEW ===\nS1\nSentence: First paragraph.\nWords: First\nType: grammar\nCorrection: First\nExplanation: Check this.\nS2\nSentence: First paragraph.\nWords: paragraph\nType: grammar\nCorrection: paragraph\nExplanation: Check this too.\n=== END DRAFT DESK SENTENCE REVIEW ==="});
        await page.addInitScript(data => localStorage.setItem("draftDesk.v1", JSON.stringify(data)), fixture);
        await page.goto(url);
        const writing = page.locator(kind === "word" ? "#dd-editor .ProseMirror" : "#dd-editor .cm-content");
        await writing.waitFor();
        await page.click("#dd-tab-feedback");
        await page.click("[data-open-review]");
        await page.fill(".dd-ed-box", "New wording.");
        await page.getByRole("button",{name:"Next",exact:true}).click();
        await page.click("#dd-review-finish");
        await page.getByRole("button",{name:"Continue corrections"}).click();
        assert.equal(await page.locator(".dd-ed-box").getAttribute("id"), "dd-ed-box-2");
        await page.getByRole("button",{name:"Mark as complete"}).click();
        assert.equal(await page.inputValue(".dd-ed-box"), "New wording.");
        await page.click("[data-apply-next]");
        await page.waitForFunction(() => document.querySelector("#dd-saved").textContent === "Saved in this browser");
        assert.equal(JSON.parse((await readIdb(page))["p:pold1"]).text.trim(), "New wording.\n\nFirst paragraph.");
        assert.ok(await page.locator(".dd-correction-done").isVisible());
        await page.click("#dd-undo-edit");
        await page.click("#dd-review-finish");
        assert.equal(await page.locator("#dd-main").getAttribute("data-tab"),"feedback");
        await page.click("#dd-tab-draft");
        assert.doesNotMatch(await writing.innerText(), /New wording/);

        // Write should edit only the selected word, even when the paragraph is repeated.
        // Ctrl+Home can leave the caret in the second block in the Word-like editor.
        const firstLine = writing.locator(kind === "word" ? "p" : ".cm-line").first();
        await firstLine.click({position: {x: 3, y: 10}});
        await page.keyboard.press("Home");
        await page.waitForFunction(line => {
          const selection = window.getSelection();
          return line.contains(selection.anchorNode) && selection.anchorOffset === 0 && selection.isCollapsed;
        }, await firstLine.elementHandle());
        for (let i = 0; i < 5; i++) await page.keyboard.press("Shift+ArrowRight");
        assert.ok(await firstLine.evaluate(line => {
          const selection = window.getSelection();
          return line.contains(selection.anchorNode) && line.contains(selection.focusNode) && selection.toString() === "First";
        }), "Select the first occurrence before testing Edit in focus");
        const edit = page.locator("#dd-edit-focus");
        assert.equal((await edit.boundingBox()).height, (await page.locator("#dd-focus-write").boundingBox()).height);
        await edit.click();
        const top = page.locator("#dd-focus-original"), copy = page.locator("#dd-focus-copy");
        assert.equal(await top.inputValue(), "First");
        assert.equal(await copy.inputValue(), "First");
        const rect = await top.boundingBox();
        assert.ok((await copy.boundingBox()).y >= rect.y + rect.height);
        await copy.fill("Opening");
        await page.getByRole("button", { name: "Replace in draft" }).click();
        await copy.waitFor({ state: "detached" });
        assert.match(await writing.innerText(), /Opening paragraph\.\s+First paragraph\./);
      } finally { await context.close(); }
    });
  }

  await test("no page errors", async () => assert.deepEqual(errors, []));
} finally {
  await browser.close();
  server.close();
}
console.log(`\n${passed} Draft Desk storage tests passed.`);
