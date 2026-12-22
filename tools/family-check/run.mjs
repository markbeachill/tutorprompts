// Builds this commit of Draft Desk into every product's app, runs their tests, and makes one
// page of the screens that change, side by side. See README.md.
//   node tools/family-check/run.mjs [--base <commit>] [--branch <name>] [--products <folder>] [--only D,S2] [--out <file.html>]
import { execFile } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { cpus, tmpdir } from "node:os";
import { delimiter, dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";
import { studentBackup } from "../ui-review/student.mjs";
import { pages, products } from "./products.mjs";

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, "../..");
const { values: opt } = parseArgs({ options: { base: { type: "string" }, branch: { type: "string" }, products: { type: "string" }, only: { type: "string" }, out: { type: "string", default: join(root, "Family check", "index.html") } } });
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
// The products' own browser tests use the same Playwright.
const NODE_PATH = [resolve(dirname(require.resolve("playwright/package.json")), ".."), process.env.NODE_PATH].filter(Boolean).join(delimiter);
const OWNER = "markbeachill";
const SIZE = { width: 1280, height: 720 };
const only = opt.only?.split(",");
const wanted = (id) => !only || only.some((o) => o === id || o === id[0]);

async function run(cwd, [exe, ...args]) {
  // npm is a .cmd file on Windows, which needs a shell.
  const shell = exe === "npm" && process.platform === "win32";
  const child = promisify(execFile)(exe, args, { cwd, shell, encoding: "utf8", env: { ...process.env, NODE_PATH, PYTHONUTF8: "1" }, maxBuffer: 1e8 });
  child.child.stdin.end();
  return (await child).stdout.trim();
}
const git = (cwd, ...args) => run(cwd, ["git", ...args]);
const reason = (e) => (String(e.stderr || "").trim() || String(e.stdout || "").trim() || e.message).split("\n").slice(-12).join("\n");

const temp = mkdtempSync(join(tmpdir(), "family-check-"));
const problems = [];
function problem(product, what, error) {
  const text = typeof error === "string" ? error : reason(error);
  problems.push({ product, what, text });
  console.error(`!! ${product}: ${what}\n${text}`);
}

/** A product's repository: its open pull request from the same branch name, or its main. */
async function branchFor(repo) {
  if (!opt.branch) return "main";
  const headers = process.env.GITHUB_TOKEN ? { Authorization: "Bearer " + process.env.GITHUB_TOKEN } : {};
  const url = `https://api.github.com/repos/${OWNER}/${repo}/pulls?state=open&head=${OWNER}:${encodeURIComponent(opt.branch)}`;
  const reply = await fetch(url, { headers });
  if (!reply.ok) throw Error(`GitHub answered ${reply.status} when asked for ${repo}'s pull requests`);
  return (await reply.json()).length ? opt.branch : "main";
}

async function clone(from, to, ref) {
  await git(temp, "clone", "-q", from, to);
  if (ref) await git(to, "checkout", "-q", ref);
}

/** Build one side ("before" or "after") of every product. Returns {id: website folder}. */
async function buildSide(side, commit) {
  const upstream = join(temp, side, "tutorprompts");
  mkdirSync(dirname(upstream), { recursive: true });
  await clone(root, upstream, commit);
  await run(upstream, ["npm", "ci", "--prefix", "tools/product-app", "--no-audit", "--no-fund"]);
  const built = {};
  await Promise.all(products.map(async (p) => {
    if (!p.repo) { built[p.id] = join(upstream, p.web); return; }
    const dir = join(temp, side, p.repo);
    const ref = side === "after" ? await branchFor(p.repo) : "main";
    if (opt.products) await clone(resolve(opt.products, p.repo), dir);
    else await clone(`https://github.com/${OWNER}/${p.repo}.git`, dir, ref);
    if (ref !== "main") p.ref = ref;
    try {
      if (p.pin) {
        const file = join(dir, p.pin.file);
        writeFileSync(file, JSON.stringify(p.pin.set(JSON.parse(readFileSync(file, "utf8")), await git(upstream, "rev-parse", "HEAD")), null, 2) + "\n");
      }
      await run(dir, p.build(upstream));
      built[p.id] = join(dir, p.web);
    } catch (e) {
      if (side === "after") { problem(p.name, "could not be built from this version of Draft Desk", e); return; }
      // Main no longer builds together: compare with the app this product publishes now.
      await git(dir, "checkout", "-q", "--", ".");
      built[p.id] = join(dir, p.web);
    }
    if (side === "before") return;
    for (const step of [...(p.setup || []), ...p.tests]) {
      try { await run(dir, step); console.log(`${p.name}: ${step.slice(1).join(" ")} passed`); }
      catch (e) { problem(p.name, `test failed: ${step.join(" ")}`, e); }
    }
  }));
  return built;
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp" };
const review = (name) => readFileSync(join(here, "../ui-review", name), "utf8");
const ORIGIN = "https://review.invalid";

/** Take one screen in a fresh browser profile, with the clock stopped so pictures repeat. */
async function take(browser, web, product, id, scene, backup) {
  const context = await browser.newContext({ viewport: SIZE, reducedMotion: "reduce", serviceWorkers: "block" });
  try {
    let status;
    const ready = new Promise((ok) => { status = ok; });
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== ORIGIN) return route.abort();
      if (url.pathname.startsWith("/status/")) { status(route.request().postData()); return route.fulfill({ status: 204 }); }
      if (url.pathname.startsWith("/progress/")) return route.fulfill({ status: 204 });
      if (url.pathname === "/student.zip") return route.fulfill({ body: backup, contentType: "application/zip" });
      let file = normalize(join(web, decodeURIComponent(url.pathname)));
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
      if (!file.startsWith(web + sep) || !existsSync(file)) return route.fulfill({ status: 404 });
      const contentType = TYPES[extname(file)] || "application/octet-stream";
      if (!pages[id] && url.pathname === "/draft-desk/app.html") {
        const setup = `window.reviewKey="laptop-${id}-2";window.reviewScene=${JSON.stringify(scene)};window.reviewProduct=${JSON.stringify(product.scene || {})};`;
        const html = readFileSync(file, "utf8")
          .replace('<script src="js/app.js">', (tag) => `<script>${setup}${id[0] === "W" ? review("working.js") : ""}${review("scene.js")}</script>${tag}`)
          .replace("</body>", () => "<script>window.startReview()</script></body>");
        return route.fulfill({ body: html, contentType });
      }
      return route.fulfill({ path: file, contentType });
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date("2026-12-14T10:00:00Z"));
    // Settings shows the free space on this computer, which varies.
    await page.addInitScript(() => { StorageManager.prototype.estimate = async () => ({ usage: 5e6, quota: 1e10 }); });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (pages[id]) {
      await page.goto(`${ORIGIN}/${scene[1]}`, { waitUntil: "load" });
    } else {
      await page.goto(ORIGIN + "/draft-desk/app.html", { waitUntil: "load" });
      const result = await Promise.race([ready, page.waitForTimeout(45000).then(() => "Timed out waiting for the screen")]);
      if (result !== "ready") throw Error(result);
    }
    // Pictures further down a page load late unless they are asked for.
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].map((image) => { image.loading = "eager"; return image.decode().catch(() => {}); }));
    });
    if (errors.length) throw Error(errors.join("\n"));
    return await page.screenshot({ animations: "disabled", caret: "hide", fullPage: !!pages[id] });
  } finally { await context.close(); }
}

/** Where two pictures differ, as a box in percent, or null when they look the same. */
async function difference(page, a, b) {
  if (a.equals(b)) return null;
  return page.evaluate(async (urls) => {
    const [x, y] = await Promise.all(urls.map(async (u) => createImageBitmap(await (await fetch(u)).blob())));
    const width = Math.max(x.width, y.width), height = Math.max(x.height, y.height);
    const data = [x, y].map((image) => {
      const c = new OffscreenCanvas(width, height).getContext("2d");
      c.fillStyle = "#fff"; c.fillRect(0, 0, width, height); c.drawImage(image, 0, 0);
      return c.getImageData(0, 0, width, height).data;
    });
    let count = 0, left = width, top = height, right = 0, bottom = 0;
    for (let i = 0; i < data[0].length; i += 4) {
      // Ignore the small differences in how text edges are smoothed.
      if (Math.max(...[0, 1, 2].map((c) => Math.abs(data[0][i + c] - data[1][i + c]))) < 24) continue;
      const px = (i / 4) % width, py = Math.floor(i / 4 / width);
      count++;
      left = Math.min(left, px); right = Math.max(right, px); top = Math.min(top, py); bottom = Math.max(bottom, py);
    }
    if (count < 12 && x.height === y.height) return null;
    // As a share of the "after" picture, which is the one the box is drawn on.
    return { left: 100 * left / y.width, top: 100 * top / y.height, width: 100 * (right - left + 1) / y.width, height: 100 * (Math.min(bottom + 1, y.height) - Math.min(top, y.height)) / y.height };
  }, [a, b].map((png) => "data:image/png;base64," + png.toString("base64")));
}

/** Smaller pictures, so that the whole page is one file that opens quickly. */
const shrink = (page, png) => page.evaluate(async (url) => {
  const image = await createImageBitmap(await (await fetch(url)).blob());
  const c = document.createElement("canvas");
  c.width = image.width; c.height = image.height;
  c.getContext("2d").drawImage(image, 0, 0);
  return c.toDataURL("image/webp", 0.85);
}, "data:image/png;base64," + png.toString("base64"));

try {
  const base = await git(root, ...(opt.base ? ["rev-parse", opt.base] : ["merge-base", "HEAD", "origin/main"]));
  const head = await git(root, "rev-parse", "HEAD");
  if (await git(root, "status", "--porcelain")) console.warn("Changes that are not committed are left out.");
  const [before, after] = await Promise.all([buildSide("before", base), buildSide("after", head)]);

  const catalog = { ...JSON.parse(review("catalog.json")), ...pages };
  const backup = Buffer.from(await studentBackup());
  const browser = await chromium.launch();
  const screens = {};
  try {
    const jobs = products.filter((p) => after[p.id]).flatMap((p) => Object.entries(catalog)
      .filter(([id, scene]) => wanted(id) && !p.without.includes(id) && !p.without.includes(id[0]) && (!pages[id] || existsSync(join(after[p.id], scene[1]))))
      .map(([id, scene]) => ({ p, id, scene })));
    console.log(`Taking ${jobs.length} screens before and after`);
    const worker = async () => {
      const compare = await browser.newPage();
      for (let job; (job = jobs.shift());) {
        const { p, id, scene } = job;
        const shot = async (web) => {
          try { return await take(browser, web, p, id, scene, backup); }
          catch { return take(browser, web, p, id, scene, backup); }
        };
        const result = (screens[id] ??= { id, name: pages[id] ? scene[0] : `${scene[0]}: ${scene[1]}`, apps: {} });
        let now;
        try { now = await shot(after[p.id]); }
        catch (e) { problem(p.name, `the screen "${result.name}" (${id}) did not open`, e); continue; }
        // A screen that could not be opened before is a new one.
        const isNew = pages[id] && !existsSync(join(before[p.id], scene[1]));
        const earlier = () => (isNew ? null : shot(before[p.id]).catch(() => null));
        let old = await earlier(), box = old && await difference(compare, old, now);
        if (box) {
          // Look twice, so that a picture taken a moment too soon is not reported as a change.
          [old, now] = [await earlier() || old, await shot(after[p.id]).catch(() => now)];
          box = await difference(compare, old, now);
        }
        if (old && !box) { result.apps[p.id] = { same: true }; continue; }
        result.apps[p.id] = { after: await shrink(compare, now), before: old && await shrink(compare, old), box };
        console.log(`${old ? "Changed" : "New"}: ${p.name}, ${result.name}`);
      }
    };
    await Promise.all(Array.from({ length: Math.min(4, cpus().length) }, worker));
  } finally { await browser.close(); }

  const order = Object.keys(catalog);
  const list = Object.values(screens).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const changed = list.filter((s) => Object.values(s.apps).some((a) => a.after));
  const data = {
    products: products.map(({ id, name, ref, repo }) => ({ id, name, ref, repo })), problems,
    changed, same: list.filter((s) => !changed.includes(s)).map((s) => s.name),
    title: await git(root, "log", "-1", "--format=%s", opt.branch ? "HEAD^2" : "HEAD"), commit: head.slice(0, 7), base: base.slice(0, 7),
  };
  const out = resolve(opt.out);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, readFileSync(join(here, "page.html"), "utf8").replace("/*DATA*/", () => JSON.stringify(data).replaceAll("<", "\\u003c")));
  const lines = [
    problems.length ? `**${problems.length} problem${problems.length > 1 ? "s" : ""} to fix**` : "All three apps built and passed their tests.",
    changed.length ? `${changed.length} of ${list.length} screens changed:` : `None of the ${list.length} screens changed.`,
    ...changed.map((s) => `- ${s.name} (${products.filter((p) => s.apps[p.id]?.after).map((p) => p.name).join(", ")})`),
    ...problems.map((p) => `- ${p.product}: ${p.what}`),
  ];
  console.log("\n" + lines.join("\n") + "\n" + out);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, "## Draft Desk, Writing Doctor and Sports Reporter\n\n" + lines.join("\n") + "\n\n");
  if (problems.length) process.exitCode = 1;
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 4 });
}
