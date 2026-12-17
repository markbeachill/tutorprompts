// Draft Desk: checks the Word-like editor (vendor/milkdown-editor.js) in a real browser.
//
//   node src/draft-desk/milkdown/test-browser.mjs
//
// Needs Playwright and a Chromium it can launch (not run in CI). For every practice draft it
// checks that: the Markdown comes back unchanged when the editor opens it; every sentence
// Draft Desk finds can be selected and reads back with the same offsets; replacing a
// sentence, adding bold and undoing give the expected Markdown. It also checks a draft with a
// table and footnotes, that changing one table cell changes only that line, and (js/word.js)
// that a Word download opens again with its tables and footnotes, and Word paste. Word files
// are read by mammoth (vendor/mammoth.browser.min.js); the sample file is
// src/draft-desk/fixtures/word-sample.docx (made with pandoc from word-sample.md).
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join, extname } from "node:path";
import assert from "node:assert/strict";

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const P = require(join(root, "docs/draft-desk/js/practice.js"));
const S = require(join(root, "docs/draft-desk/js/sentences.js"));
const X = require(join(root, "docs/draft-desk/js/docx.js"));
const { chromium } = require("playwright");

const page = '<!doctype html><html><body><div id="h"></div><script type="module">' +
  'import { createMilkdownEditor } from "/docs/draft-desk/vendor/milkdown-editor.js";' +
  'window.make = async (doc) => { const h = document.getElementById("h"); if (window.ed) ed.destroy(); h.innerHTML = ""; window.ed = await createMilkdownEditor(h, { doc }); return ed.getText(); };' +
  'window.ready = true;</script><script src="/docs/draft-desk/js/word.js"></script></body></html>';
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(req.url.split("?")[0]);
  if (path === "/test.html") return res.writeHead(200, { "content-type": "text/html" }).end(page);
  if (!path.startsWith("/docs/draft-desk/vendor/") && path !== "/docs/draft-desk/js/word.js") return res.writeHead(404).end();
  try {
    res.writeHead(200, { "content-type": extname(path) === ".js" ? "text/javascript" : "text/plain" }).end(await readFile(join(root, path)));
  } catch {
    res.writeHead(404).end();
  }
}).listen(0, "127.0.0.1");
await new Promise((r) => server.once("listening", r));

let passed = 0;
const test = async (name, fn) => {
  try {
    await fn();
    passed++;
  } catch (err) {
    console.error("not ok - " + name);
    throw err;
  }
};

const browser = await chromium.launch();
try {
  const pg = await browser.newPage();
  pg.on("pageerror", (e) => console.error("page error:", e.message));
  await pg.goto(`http://127.0.0.1:${server.address().port}/test.html`);
  await pg.waitForFunction("window.ready");

  for (const d of P.DRAFTS) {
    await test(`${d.id}: opens unchanged`, async () => assert.equal(await pg.evaluate((t) => make(t), d.text), d.text));
    await test(`${d.id}: every sentence selects and reads back`, async () => {
      for (const s of S.splitDraftSentences(d.text)) {
        const got = await pg.evaluate(([a, b]) => { ed.select(a, b); return ed.getSelection(); }, [s.start, s.end]);
        assert.deepEqual([got.from, got.to, got.text], [s.start, s.end, d.text.slice(s.start, s.end)], s.text);
      }
    });
    await test(`${d.id}: replace, bold and undo`, async () => {
      const s = S.splitDraftSentences(d.text)[1];
      const ins = "This is a sentence the student rewrote.";
      const [after, sel] = await pg.evaluate(([a, b, ins]) => { ed.applyChange({ from: a, to: b, insert: ins, selFrom: a, selTo: a + ins.length }); return [ed.getText(), ed.getSelection().text]; }, [s.start, s.end, ins]);
      assert.equal(after, d.text.slice(0, s.start) + ins + d.text.slice(s.end));
      assert.equal(sel, ins);
      const bold = await pg.evaluate(() => { const t = ed.getText(); const i = t.indexOf("student"); ed.applyChange({ from: i, to: i + 7, insert: "**student**", selFrom: i + 2, selTo: i + 9 }); return [ed.getText().includes("**student**"), ed.getSelection().text]; });
      assert.deepEqual(bold, [true, "student"]);
      assert.equal(await pg.evaluate(() => { ed.undo(); return ed.getText().includes("**student**"); }), false);
    });
  }

  const tableDoc = "## Results\n\nCases rose after 2019.[^1]\n\n| Year | Cases |\n| - | - |\n| 2019 | 120 |\n| 2020 | 180 |\n\nThis suggests an effect.[^2]\n\n[^1]: 1999 figures were lower (made-up note).\n\n[^2]: See section 4.";
  await test("table and footnotes: open unchanged and show as a table", async () => {
    assert.equal(await pg.evaluate((t) => make(t), tableDoc), tableDoc);
    assert.equal(await pg.evaluate(() => document.querySelectorAll(".dd-milkdown td").length), 4);
    assert.equal(await pg.evaluate(() => document.querySelectorAll(".dd-milkdown sup").length), 2);
  });
  await test("table and footnotes: sentences and the note text map exactly", async () => {
    for (const piece of ["Cases rose after 2019.", "This suggests an effect.", "1999 figures were lower", "See section 4."]) {
      const a = tableDoc.indexOf(piece);
      const got = await pg.evaluate(([a, b]) => { ed.select(a, b); return ed.getSelection(); }, [a, a + piece.length]);
      assert.equal(got.text, piece);
    }
  });
  await test("footnote mark: the place just after it is just after [^1]", async () => {
    await pg.evaluate((t) => make(t), "My intro.[^1]\n\n[^1]: A note.");
    const sel = await pg.evaluate(() => { const sup = document.querySelector(".dd-milkdown sup"); const r = document.createRange(); r.setStartAfter(sup); r.collapse(true); getSelection().removeAllRanges(); getSelection().addRange(r); return new Promise((ok) => setTimeout(() => ok(ed.getSelection()), 50)); });
    assert.deepEqual([sel.from, sel.to], [13, 13]);
  });
  await test("table: changing one cell changes only that line", async () => {
    await pg.evaluate((t) => make(t), tableDoc);
    const a = tableDoc.indexOf("180");
    const after = await pg.evaluate(([a]) => { ed.applyChange({ from: a, to: a + 3, insert: "190", selFrom: a, selTo: a }); return ed.getText(); }, [a]);
    assert.equal(after, tableDoc.replace("180", "190"));
  });

  const vertDoc = "Water is H<sub>2</sub>O. Energy is E=mc<sup>2</sup>, so it grows.[^1]\n\n[^1]: A note.";
  await test("superscript and subscript: open unchanged, shown raised and lowered", async () => {
    assert.equal(await pg.evaluate((t) => make(t), vertDoc), vertDoc);
    assert.deepEqual(await pg.evaluate(() => [document.querySelectorAll(".dd-milkdown sup:not([data-type])").length, document.querySelectorAll(".dd-milkdown sub").length]), [1, 1]);
  });
  await test("superscript and subscript: sentences select and read back", async () => {
    for (const s of S.splitDraftSentences(vertDoc)) {
      const got = await pg.evaluate(([a, b]) => { ed.select(a, b); return ed.getSelection(); }, [s.start, s.end]);
      assert.deepEqual([got.from, got.to, got.text], [s.start, s.end, s.text], s.text);
    }
    const a = vertDoc.indexOf("so it");
    const got = await pg.evaluate(([a]) => { ed.select(a, a + 5); return ed.getSelection().text; }, [a]);
    assert.equal(got, "so it");
  });
  await test("superscript: an edit beside it keeps the tags", async () => {
    await pg.evaluate((t) => make(t), vertDoc);
    const a = vertDoc.indexOf("grows");
    const after = await pg.evaluate(([a]) => { ed.applyChange({ from: a, to: a + 5, insert: "rises", selFrom: a, selTo: a }); return ed.getText(); }, [a]);
    assert.equal(after, vertDoc.replace("grows", "rises"));
  });

  // Word files and pasting (js/word.js needs a browser: DOMParser, DecompressionStream).
  await test("Word download, then open it again: tables and footnotes come back", async () => {
    const md = "# Results\n\nCases rose.[^1] It fell.[^2]\n\n| Year | Cases |\n| - | - |\n| 2019 | 120 |\n\n[^1]: First note.\n\n[^2]: Second note.";
    const back = await pg.evaluate((a) => DraftDeskWord.docx(new Uint8Array(a).buffer), [...X.markdownToDocx(md, "T")]);
    assert.equal(back, "# Results\n\nCases rose.[^1] It fell.[^2]\n\n| Year | Cases |\n| - | - |\n| 2019 | 120 |\n\n[^1]: First note.\n\n[^2]: Second note.");
  });
  await test("pasting from Word: a table and a footnote", async () => {
    const html = '<p class=MsoNormal>Rose.<a style="mso-footnote-id:ftn1" href="#_ftn1" name="_ftnref1"><span class=MsoFootnoteReference>[1]</span></a> Next.</p>' +
      '<table><tr><td><p>Year</p></td><td><p>Cases | all</p></td></tr><tr><td colspan=2><p>Merged</p></td></tr></table>' +
      '<div style="mso-element:footnote" id=ftn1><p class=MsoFootnoteText><a href="#_ftnref1" name="_ftn1"><span class=MsoFootnoteReference>[1]</span></a> A note.</p></div>';
    assert.equal(await pg.evaluate((h) => DraftDeskWord.htmlText(h, { format: true }), html),
      "Rose.[^1] Next.\n\n| Year | Cases \\| all |\n| - | - |\n| Merged |  |\n\n[^1]: A note.");
  });
  await test("Word download with superscript and subscript opens again with them", async () => {
    const md = "Water is H<sub>2</sub>O and E=mc<sup>2</sup>, **bold <sup>x</sup>**.[^1]\n\n[^1]: Note with x<sup>2</sup>.";
    const back = await pg.evaluate((a) => DraftDeskWord.docx(new Uint8Array(a).buffer), [...X.markdownToDocx(md, "T")]);
    assert.equal(back, "Water is H<sub>2</sub>O and E=mc<sup>2</sup>, **bold <sup>x</sup>**.[^1]\n\n[^1]: Note with x<sup>2</sup>.");
    assert.equal(await pg.evaluate(() => typeof window.mammoth), "object", "mammoth read the file");
  });
  const sample = [...readFileSync(join(root, "src/draft-desk/fixtures/word-sample.docx"))];
  const sampleMd = "# Practice sample\n\nA made-up sentence about H<sub>2</sub>O and E=mc<sup>2</sup> with a note.[^1] Some *italic* and **bold** words.\n\n" +
    "[picture: A red square used as a test picture]\n\nA red square used as a test picture\n\n- First point\n   - A point inside it\n- Second point\n\n" +
    "| Year | Cases |\n| - | - |\n| 2019 | 120 |\n\nCommented words stay in the text.\n\n[^1]: A made-up note with x<sup>2</sup>.";
  await test("a Word file (mammoth): pictures, superscript, nested lists, table, comment, note", async () => {
    assert.equal(await pg.evaluate((a) => DraftDeskWord.docx(new Uint8Array(a).buffer), sample), sampleMd);
  });
  await test("a Word file (Draft Desk's own reader, used if mammoth fails)", async () => {
    const own = await pg.evaluate((a) => DraftDeskWord.docxOwn(new Uint8Array(a).buffer), sample);
    for (const bit of ["H<sub>2</sub>O", "E=mc<sup>2</sup>", "[picture: A red square used as a test picture]", "| 2019 | 120 |", "[^1]: A made-up note with x<sup>2</sup>."]) assert.ok(own.includes(bit), bit);
  });
  await test("pasting from Word: superscript, subscript and a picture", async () => {
    const html = '<p class=MsoNormal>CO<sub>2</sub> and x<sup>2</sup> and <span style="vertical-align:super">3</span>.</p><p><img src="file:///C:/x.png" alt="Graph of cases"></p><p><img src="x.png"></p>';
    assert.equal(await pg.evaluate((h) => DraftDeskWord.htmlText(h, { format: true }), html),
      "CO<sub>2</sub> and x<sup>2</sup> and <sup>3</sup>.\n\n[picture: Graph of cases]\n\n[picture]");
  });
} finally {
  await browser.close();
  server.close();
}
console.log(`${passed} Word-like editor tests passed.`);
