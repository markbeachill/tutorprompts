// Draft Desk's detailed screens for the shared screen review (tools/label-review), also used by
// tools/family-check. The screens are listed in catalog.json and set up by scene.js and working.js.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { Script } from "node:vm";
import { studentBackup } from "./student.mjs";

const here = import.meta.dirname, root = resolve(here, "../../..");
const read = (name) => readFileSync(join(here, name), "utf8");
export const catalog = JSON.parse(read("catalog.json"));
// The pictures in the student guide (docs/draft-desk/guide.html): screen, then guide-<name>.png.
export const guide = {"laptop-d1":"draft","laptop-d4":"drafts","laptop-r2":"review","laptop-t1":"ask-tool","laptop-t3":"ask-send-what","laptop-t5":"ask-send","laptop-t6":"paste","laptop-t7":"feedback","laptop-v1":"versions","laptop-s1":"options","dark-d1":"dark"};
// "steady" goes through every screen and measures it, instead of setting up one for a picture.
const STEADY = ["Steadiness", "Steadiness", "draft", "steady"];

let backup;
const zip = async () => (backup ??= Buffer.from(await studentBackup()));
/** Files to keep beside the pictures. */
export const extras = async () => ({ "fictional-student.zip": await zip() });

const setup = (id, size, product) => [
  `window.reviewKey=${JSON.stringify(`${size}-${id}-2`)};window.reviewScene=${JSON.stringify(id === "steady" ? STEADY : catalog[id])};window.reviewProduct=${JSON.stringify(product)};`,
  id[0] === "W" ? read("working.js") : "", read("scene.js"),
].join("");

/**
 * Open one screen in a Playwright page whose other files are already served.
 * `html` is the app's own page, `url` its address, and `product` another product's tool codes,
 * level and storage name. Returns what the screen reported: "ready", or the steadiness figures.
 */
export async function openScene(page, { id, size = "laptop", url, html, product = {} }) {
  id = id === "steady" ? id : id.toUpperCase();
  const { origin, pathname } = new URL(url);
  let status;
  const reported = new Promise((ok) => { status = ok; });
  const student = await zip();
  await page.route((u) => u.origin === origin && (u.pathname === pathname || /^\/(status|progress)\/|^\/student\.zip$/.test(u.pathname)), (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/student.zip") return route.fulfill({ body: student, contentType: "application/zip" });
    if (path === pathname) {
      const body = html
        .replace('<script src="js/app.js">', (tag) => `<script>${setup(id, size, product)}</script>${tag}`)
        .replace("</body>", () => "<script>window.startReview()</script></body>");
      return route.fulfill({ body, contentType: "text/html" });
    }
    if (path.startsWith("/status/")) status(route.request().postData());
    return route.fulfill({ status: 204 });
  });
  await page.goto(url, { waitUntil: "load" });
  let timer;
  const late = new Promise((ok) => { timer = setTimeout(ok, 45000, "Timed out waiting for the screen"); });
  const result = await Promise.race([reported, late]);
  clearTimeout(timer);
  if (result !== "ready" && !(id === "steady" && result.startsWith("{"))) throw Error(result);
  return result;
}

/** Copy the guide's pictures from a finished review. */
export function copyGuide(from) {
  const to = join(root, "docs/draft-desk/img");
  mkdirSync(to, { recursive: true });
  for (const [picture, name] of Object.entries(guide)) {
    writeFileSync(join(to, `guide-${name}.png`), readFileSync(join(from, picture + ".png")));
  }
  return `Copied ${Object.keys(guide).length} pictures to docs/draft-desk/img/`;
}

/** Quick checks without a browser. Taking the pictures is the full test. */
export async function check() {
  const app = readFileSync(join(root, "docs/draft-desk/app.html"), "utf8");
  assert.ok(app.includes('<script src="js/app.js">') && app.includes("</body>"), "app.html has changed shape");
  // Actions scene.js handles by name, rather than by pressing the button with that id.
  const named = /^(dd-tool-|review-|trash$|better-voices$|word-editor$)/;
  for (const [id, [group, name, tab, action, question]] of Object.entries(catalog)) {
    assert.ok(group && name && tab, id);
    new Script(setup(id, "laptop", {}));
    if (id[0] === "W") {
      assert.ok(tab === "working" && id === "W" + action, id);
      assert.ok(question?.includes("?"), "Missing review question for " + id);
    } else if (typeof action === "string" && !named.test(action)) {
      for (const part of action.split("#")) assert.ok(app.includes(`="${part}"`), `${id}: no ${part} in app.html`);
    }
  }
  for (const [picture, name] of Object.entries(guide)) {
    assert.ok(catalog[picture.split("-")[1].toUpperCase()], picture);
    assert.ok(existsSync(join(root, "docs/draft-desk/img", `guide-${name}.png`)), name);
  }
  // Building the backup reads it back and compares every draft.
  await zip();
  return `${Object.keys(catalog).length} Draft Desk screens and the made-up student's backup are ready`;
}
