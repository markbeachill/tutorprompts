// Draft Desk: checks Read aloud with the built-in voice in a real browser.
//
//   node src/draft-desk/test-read-aloud-browser.mjs [folder for pictures]
//
// Needs Playwright and a Chromium it can launch. A stand-in for js/voice-worker.js takes the
// time the real voice takes, without downloading it. Checks the progress shown while a voice
// starts, Play and Pause on feedback, and Settings, Read aloud.
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, extname } from "node:path";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const web = join(dirname(fileURLToPath(import.meta.url)), "../../docs");
const pictures = process.argv[2];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
const ORIGIN = "http://localhost";
const MODEL = "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/onnx/model_quantized.onnx";

const WORKER = `
let ready = false, queue = Promise.resolve();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
self.onmessage = (e) => { queue = queue.then(async () => {
  const m = e.data;
  if (!ready) {
    if (m.type === "load") { postMessage({type:"progress", file:"model", loaded:6e7, total:9e7}); await wait(400); await (await caches.open("transformers-cache")).put("${MODEL}", new Response("x")); }
    postMessage({type:"starting"}); await wait(1200); ready = true; postMessage({type:"ready"});
  }
  if (m.type !== "say") return;
  if (m.text.includes("BROKEN")) return postMessage({type:"error", id:m.id, message:"stand-in fault"});
  const ms = m.text.includes("Slow") ? 700 : 300;
  await wait(ms);
  postMessage({type:"audio", id:m.id, audio:new Float32Array(24000 * 0.4), rate:24000, ms});
}); };`;

const piece = {
  id: "p1", title: "Study spaces", created: "2026-12-01T10:00:00Z", updated: "2026-12-01T10:00:00Z",
  text: "The library closes at eight. The last bus leaves at six.\n\nA second room might help.",
  steps: [
    { type: "feedback", id: "f1", time: "2026-12-01T11:00:00Z", kind: "feedback", toolTitle: "Older reply", toolCode: "WT2", text: "One line only." },
    { type: "feedback", id: "f2", time: "2026-12-01T12:00:00Z", kind: "feedback", toolTitle: "Newer reply", toolCode: "WT3", text: "### What works\nThe **bus** times help. They are concrete.\n\n- Name the group.\n\n| Point | Next |\n| --- | --- |\n| Access | Say who |" },
  ],
};

const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
async function open({ downloaded = true, tab = "draft", text } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: "block" });
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) return route.abort();
    if (url.pathname.endsWith("/voice-worker.js")) return route.fulfill({ contentType: "text/javascript", body: WORKER });
    const file = join(web, url.pathname);
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] || "application/octet-stream" }) : route.fulfill({ status: 404 });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => { throw e; });
  await page.addInitScript(({ state }) => {
    if (!localStorage.getItem("draftDesk.v1")) localStorage.setItem("draftDesk.v1", JSON.stringify(state));
    // What is said, in order.
    window.said = [];
    window.heard = [];
    window.saidBy = []; // how many sentences had been sent to the voice as each one was heard
    const play = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () { window.saidBy.push(window.said.length); window.heard.push(document.querySelector('[aria-label="Stop the sample"]')?.closest("[data-voice]").dataset.voice || ""); return play.apply(this, arguments); };
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (m) { if (m.type === "say") window.said.push(m.text); return post.apply(this, arguments); };
  }, { state: { version: 1, pieces: [{ ...piece, text: text || piece.text }], currentPieceId: "p1", trash: [], ui: { tab }, settings: {} } });
  await page.goto(ORIGIN + "/draft-desk/app.html");
  if (downloaded) await page.evaluate(async (url) => (await caches.open("transformers-cache")).put(url, new Response("x")), MODEL);
  await page.reload();
  await page.waitForSelector(".cm-editor", { state: "attached" });
  return page;
}
const shot = (page, name) => pictures && page.screenshot({ path: join(pictures, name + ".png") });
let passed = 0;
async function test(name, fn) {
  try { await fn(); passed++; console.log("ok - " + name); }
  catch (e) { console.error("not ok - " + name); throw e; }
}

try {
  await test("the reading view shows progress until the voice is heard, then a filling bar next time", async () => {
    const page = await open();
    const read = async () => {
      // The voice is chosen first: the stand-in "download" is found when reading starts.
      await page.evaluate(() => { document.getElementById("dd-settings-btn").click(); });
      await page.waitForFunction(() => document.getElementById("dd-set-voice").dataset.voice.startsWith("builtin:"));
      await page.click("#dd-settings [data-close]");
      await page.click("#dd-read-aloud");
      await page.waitForSelector("#dd-read-wait");
    };
    await read();
    assert.match(await page.innerText("#dd-read-wait-text"), /ready/);
    assert.equal(await page.getAttribute("#dd-read-wait-bar", "value"), null, "no estimate the first time");
    await shot(page, "voice-starting-first-time");
    await page.waitForSelector("#dd-read-wait", { state: "hidden" });
    assert.match(await page.innerText("#dd-read-pause"), /Pause/, "hidden because it is reading, not because it stopped");
    await page.waitForFunction(() => /Finished/.test(document.getElementById("dd-read-where").textContent));
    const pace = await page.evaluate(() => JSON.parse(localStorage.getItem("dd-voice-pace")));
    assert.ok(pace.load > 1000 && pace.perChar > 0, JSON.stringify(pace));
    await page.reload();
    await page.waitForSelector(".cm-editor");
    await read();
    await page.waitForFunction(() => document.getElementById("dd-read-wait-bar").value > 0.3);
    await shot(page, "voice-starting");
    await page.click("#dd-read-pause");
    assert.ok(await page.isHidden("#dd-read-wait"), "Pause ends the wait");
    await page.context().close();
  });

  await test("moving on drops the sentences not started, so the new one is next", async () => {
    const page = await open({ text: "One is here. Two is here. Three is here. Four is here. Five is here." });
    await page.click("#dd-settings-btn");
    await page.waitForFunction(() => document.getElementById("dd-set-voice").dataset.voice.startsWith("builtin:"));
    await page.click("#dd-settings [data-close]");
    await page.click("#dd-read-aloud");
    for (let i = 0; i < 3; i++) await page.click("#dd-read-next");
    await page.waitForFunction(() => window.said.length === 2);
    assert.deepEqual(await page.evaluate(() => window.said), ["One is here.", "Four is here."]);
    await page.waitForFunction(() => /Finished/.test(document.getElementById("dd-read-where").textContent));
    await page.context().close();
  });

  await test("a computer slower than speech gets three sentences ready at each stop", async () => {
    const page = await open({ text: "Slow one is here. Slow two is here. Slow three is here. Slow four is here. Slow five is here." });
    await page.click("#dd-settings-btn");
    await page.waitForFunction(() => document.getElementById("dd-set-voice").dataset.voice.startsWith("builtin:"));
    await page.click("#dd-settings [data-close]");
    await page.click("#dd-read-aloud");
    await page.waitForFunction(() => /Finished/.test(document.getElementById("dd-read-where").textContent), null, { timeout: 15000 });
    const saidBy = await page.evaluate(() => window.saidBy);
    // The second is heard only once the third and fourth are made and the fifth is under way.
    assert.equal(saidBy.length, 5);
    assert.ok(saidBy[0] <= 2 && saidBy[1] === 5, JSON.stringify(saidBy));
    await page.context().close();
  });

  await test("a voice that fails says so and stops the progress", async () => {
    const page = await open({ text: "BROKEN sentence here." });
    await page.click("#dd-settings-btn");
    await page.waitForFunction(() => document.getElementById("dd-set-voice").dataset.voice.startsWith("builtin:"));
    await page.click("#dd-settings [data-close]");
    await page.click("#dd-read-aloud");
    await page.waitForFunction(() => /stand-in fault/.test(document.getElementById("dd-read-note").textContent));
    assert.ok(await page.isHidden("#dd-read-wait"));
    await page.context().close();
  });

  await test("a browser that refuses to speak at once leaves Read and Play ready to press", async () => {
    const page = await open({ downloaded: false, tab: "feedback" });
    await page.evaluate(() => { speechSynthesis.speak = (u) => u.onerror({ error: "not-allowed" }); });
    const play = page.locator('[data-reply="f2"] [data-hear]');
    await play.click();
    assert.equal(await play.innerText(), "Play");
    await page.click("#dd-tab-draft");
    await page.click("#dd-read-aloud");
    assert.match(await page.innerText("#dd-read-pause"), /Read/);
    assert.match(await page.innerText("#dd-read-note"), /Press Read/);
    await page.context().close();
  });

  await test("feedback: one Play or Pause button, which carries on where it stopped", async () => {
    const page = await open({ tab: "feedback" });
    await page.click("#dd-settings-btn");
    await page.waitForFunction(() => document.getElementById("dd-set-voice").dataset.voice.startsWith("builtin:"));
    await page.click("#dd-settings [data-close]");
    const play = (id) => page.locator(`[data-reply="${id}"] [data-hear]`);
    const wasOpen = await page.getAttribute('[data-reply="f2"]', "open");
    await play("f2").click();
    assert.match(await play("f2").innerText(), /Starting/);
    await shot(page, "feedback-starting");
    await page.waitForFunction(() => document.querySelector('[data-reply="f2"] [data-hear]').textContent === "Pause");
    assert.equal(await page.getAttribute('[data-reply="f2"]', "open"), wasOpen, "Play does not fold the card");
    await shot(page, "feedback-playing");
    await page.waitForFunction(() => window.said.length >= 3);
    await play("f2").click();
    assert.equal(await play("f2").innerText(), "Play");
    // Another card stops the first; a folded card can be played.
    await play("f1").click();
    await page.waitForFunction(() => window.said.includes("One line only."));
    await page.waitForFunction(() => document.querySelector('[data-reply="f1"] [data-hear]').textContent === "Play");
    await play("f2").click();
    await page.waitForFunction(() => window.said.includes("Say who"));
    const said = await page.evaluate(() => [...new Set(window.said)]);
    assert.deepEqual(said.filter((s) => s !== "One line only."), ["What works", "The bus times help.", "They are concrete.", "Name the group.", "Point", "Next", "Access", "Say who"]);
    // Leaving Feedback stops it.
    await page.click("#dd-tab-draft");
    assert.equal(await page.evaluate(() => document.querySelector('[data-reply="f2"] [data-hear]').textContent), "Play");
    await page.context().close();
  });

  await test("Settings: download with progress, voice and speed shared with the reading view, remove", async () => {
    const page = await open({ downloaded: false });
    await page.click("#dd-settings-btn");
    const box = page.locator("#dd-set-builtin");
    await shot(page, "settings");
    await box.locator('[data-v="get"]').click();
    await box.getByText(/MB of about 115 MB/).waitFor();
    await box.getByText("Getting the voice ready").waitFor();
    assert.equal(await box.locator("progress").getAttribute("value"), null);
    await box.locator('[data-v="remove"]').waitFor();
    const voice = (id = "dd-set-voice") => page.getAttribute("#" + id, "data-voice");
    assert.equal(await voice(), "builtin:bf_emma");
    await shot(page, "settings-downloaded");
    await page.selectOption("#dd-set-rate", "1.2");
    assert.equal(await page.inputValue("#dd-read-rate"), "1.2");
    await page.click("#dd-set-voice");
    // Preview Emma's neighbour without choosing it, then choose George without hearing him.
    const pick = page.locator("dialog.dd-pop[open]");
    await pick.getByLabel("Hear a sample of Isabella").click();
    await pick.getByText("Getting Isabella ready… This can take a while.").waitFor();
    await shot(page, "preview-waiting");
    await pick.getByLabel("Stop the sample").click();
    assert.ok(await pick.getByText("Getting Isabella ready").isHidden());
    assert.equal(await voice(), "builtin:bf_emma", "a preview does not choose");
    // One preview at a time: a slow one that arrives late is never heard.
    await pick.getByLabel("Hear a sample of Isabella").click();
    await pick.getByLabel("Hear a sample of Fable").click();
    assert.equal(await pick.getByLabel("Stop the sample").count(), 1);
    await page.waitForFunction(() => window.heard.length > 0);
    await pick.getByLabel("Hear a sample of Fable").waitFor();
    assert.deepEqual(await page.evaluate(() => window.heard), ["builtin:bm_fable"]);
    const before = await page.evaluate(() => window.said.length);
    await pick.getByLabel("George", { exact: true }).check();
    assert.equal(await page.evaluate(() => window.said.length), before, "choosing does not play");
    await page.locator("dialog.dd-pop[open]").getByText("Close", { exact: true }).click();
    assert.equal(await voice(), "builtin:bm_george");
    assert.equal(await voice("dd-read-voice"), "builtin:bm_george");
    await box.locator('[data-v="remove"]').click();
    await box.locator('[data-v="get"]').waitFor();
    assert.ok(!(await voice()).startsWith("builtin:"));
    await page.context().close();
  });
  await test("Choose a voice: only the types there are, facts, more voices, a sample, then reading goes on", async () => {
    const page = await open({ downloaded: false });
    await page.evaluate(() => {
      const v = (name, lang, localService) => ({ name, lang, localService });
      speechSynthesis.getVoices = () => [
        v("Microsoft Hazel - English (United Kingdom)", "en-GB", true), v("Microsoft Zira - English (United States)", "en-US", true), v("Hortense", "fr-FR", true),
        ...["Sonia", "Ryan", "Libby", "Maisie", "Thomas", "Oliver", "Mia"].map((n) => v(`Microsoft ${n} Online (Natural) - English (United Kingdom)`, "en-GB", false)),
      ];
      window.SpeechSynthesisUtterance = function (text) { this.text = text; };
      speechSynthesis.speak = (u) => { window.said.push([u.voice.name.split(" ")[1], u.text]); window.last = u; };
    });
    await page.click("#dd-read-aloud");
    assert.match(await page.innerText("#dd-read-voice"), /^Hazel/);
    await page.click("#dd-read-voice");
    const box = page.locator("dialog.dd-pop[open]");
    const shown = await box.locator("[data-kind]:visible h3").allInnerTexts();
    assert.deepEqual(shown, ["Downloaded voice", "Computer voice", "Natural online voices"]);
    assert.deepEqual(await box.locator('[data-kind="local"] [data-voice]').allInnerTexts().then((all) => all.map((t) => t.trim())), ["Hazel", "Zira (US)"], "English only");
    assert.match(await box.locator('[data-kind="local"]').innerText(), /Private: stays on this computer/);
    assert.match(await box.locator('[data-kind="natural"]').innerText(), /Not private: your text goes to Microsoft/);
    await box.getByText("More voices (1)").click();
    assert.equal(await box.locator('[data-kind="natural"] [data-voice]').count(), 7);
    await box.getByLabel("Hear a sample of Ryan").click();
    assert.equal(await box.locator('[data-voice]:has(input:checked)').innerText().then((t) => t.trim()), "Hazel");
    await box.getByLabel("Ryan", { exact: true }).check();
    await page.setViewportSize({ width: 1280, height: 420 });
    await box.evaluate((d) => { d.scrollTop = d.scrollHeight; });
    assert.ok(await box.evaluate((d) => d.scrollTop > 0 && d.querySelector(".dd-voice-top button").getBoundingClientRect().bottom < d.getBoundingClientRect().top + 80), "Close stays in view");
    await shot(page, "choose-a-voice");
    await box.getByText("Close", { exact: true }).click();
    assert.match(await page.innerText("#dd-read-voice"), /^Ryan/);
    // The browser reports that the box has closed a moment later.
    await page.waitForFunction(() => window.said.length === 3);
    const said = await page.evaluate(() => window.said);
    assert.deepEqual(said[0], ["Hazel", "The library closes at eight."]);
    assert.equal(said[1][0], "Ryan");
    assert.match(said[1][1], /^Hello/);
    assert.deepEqual(said[2], ["Ryan", "The library closes at eight."], "the draft carries on from the same sentence");
    await page.context().close();
  });
} finally {
  await browser.close();
}
console.log(`${passed} Read aloud browser tests passed`);
