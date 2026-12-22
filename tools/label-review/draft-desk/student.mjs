// Only fictional material. Use the same ZIP and AI record writers as Back up all drafts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import practice from "../../../docs/draft-desk/js/practice.js";
import core from "../../../docs/draft-desk/js/core.js";
import zip from "../../../docs/draft-desk/js/zip.js";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8").replaceAll("\r\n","\n").trim();
const promptVersion = JSON.parse(read("../../../docs/prompt-libraries/app/app_prompts.js")
  .match(/"prompt_library_version":\s*("[^"]+")/)[1]);

export async function studentBackup() {
  let tick = Date.UTC(2026, 9, 5);
  const time = () => new Date(tick += 12 * 3600000).toISOString();
  const pieces = [];
  function draft(id, title, text = "", project = "Fieldwork") {
    const created = time();
    const p = {id, title, text, project, options:{level:"university"}, created, updated:created, steps:[]};
    pieces.push(p);
    return p;
  }
  function snapshot(p, note) {
    const v = p.steps.filter(s => s.type === "snapshot").length;
    p.steps.push({type:"snapshot", v, id:p.id+"-v"+v, text:p.text, time:p.updated=time(), note});
  }
  function reply(p, id, text, comment, fixes = []) {
    const version = p.steps.findLast(s => s.type === "snapshot").v;
    const offset = p.text.indexOf(text);
    assert.ok(offset >= 0, id);
    const meta = {version, toolCode:fixes.length ? "WT4-S" : "WT3-P",
      toolTitle:fixes.length ? "Find My Mistakes, sentence by sentence" : "Map my paragraph"};
    const sent = {type:"sent", id:id+"-sent", time:time(), ...meta, scope:"selection", offset,
      text, words:text.split(/\s+/).length, settings:{englishVariety:"UK English"}, promptVersion};
    const f = {type:"feedback", id, time:p.updated=time(), forSentId:sent.id, ...meta, kind:"feedback", text:comment};
    if (fixes.length) {
      f.kind = "sentence_review";
      f.review = {};
      sent.sentences = fixes.map(([sentence], i) => {
        const start = text.indexOf(sentence);
        assert.ok(start >= 0, sentence);
        return {n:i+1, text:sentence, start, end:start+sentence.length};
      });
      f.text = ["=== DRAFT DESK SENTENCE REVIEW ===", "Tool: WT4-S - "+meta.toolTitle, "First focus: "+comment, "",
        ...fixes.flatMap(([s,word,change,why],i) => ["S"+(i+1),"Sentence: "+s,"Words: "+word,"Type: grammar",
          "Correction: "+change,"Explanation: "+why,"Grammar note: Check the subject and its verb together.",""]),
        "Patterns:","- grammar: "+fixes.length,"=== END DRAFT DESK SENTENCE REVIEW ==="].join("\n");
    }
    p.steps.push(sent,f);
    return f;
  }
  function fix(p, f, original, revised) {
    assert.ok(p.text.includes(original));
    f.review[1] = {status:"fixed", original, revised, applied:true, time:p.updated=time()};
    p.text = p.text.replace(original,revised);
  }
  draft("new","Interview plan");
  const short = Object.assign(draft("short"), practice.draftFields("gcse-railways"));
  snapshot(short,"First draft");
  reply(short,"rail",short.text.split("\n\n")[2],"### What changed?\nYou give several examples of goods travelling by train. Choose one. What difference would fresh milk arriving each morning make to a family living in a town?");

  const grammar = Object.assign(draft("grammar"),practice.draftFields("gcse-uniform"));
  snapshot(grammar,"Before checking agreement");
  const wear = "When everyone wear the same clothes, nobody is judged for what they can afford.";
  const partial = reply(grammar,"uniform",grammar.text.split("\n\n").slice(1,3).join("\n\n"),"Check who is doing each action.",[
    [wear,"wear","wears","Everyone takes a singular verb."],
    ["Uniform also save time.","save","saves","Uniform is singular here."]]);
  fix(grammar,partial,wear,wear.replace("wear ","wears "));
  partial.correctionN = 2;
  partial.review[2] = {draft:"Uniform also saves time in the morning."};

  const revised = Object.assign(draft("revised"), practice.draftFields("uni-canteen"));
  const original = revised.text.split("\n\n")[1];
  snapshot(revised,"Initial recommendations");
  reply(revised,"wordy",original,"### Lead with the decision\nWhat exactly should the canteen try? Underline the action and see how much of the opening you can remove.");
  revised.text = revised.text.replace(original,"Offer two portion sizes and measure what students leave on their plates.");
  snapshot(revised,"Shorter recommendation");

  const finished = draft("finished","A quieter reading room","The door slam every few minutes. A soft closer would allow people to enter without disturbing readers. We could try one for a week and ask the readers nearest the entrance whether it helped.","Campus life");
  snapshot(finished,"First proposal");
  const done = reply(finished,"door","The door slam every few minutes.","Check the opening verb.",[
    ["The door slam every few minutes.","slam","slams","The door is singular."]]);
  fix(finished,done,"The door slam every few minutes.","The door slams every few minutes.");
  snapshot(finished,"Final proposal");

  const text = read("canteen.md");
  const parts = text.split("\n\n");
  const paragraph = start => parts.find(p => p.startsWith(start));
  const long = draft("long","Where does lunch go?",text.replace(paragraph("My proposal"),"We should buy smaller potatoes."));
  snapshot(long,"Field notes and first proposal");
  reply(long,"opening",parts[1],"What did the second visit change about your method? Bring that question forward.");
  reply(long,"proposal","We should buy smaller potatoes.","Explain who might lose out if every portion were smaller.");
  long.text = text.replace("The price matters too.","Price matters.");
  snapshot(long,"Added a trial and alternatives");
  reply(long,"count",paragraph("At first"),"### Your measure\nA plate is a useful unit for counting customers. Is it a useful unit for measuring food left behind?");
  reply(long,"weather",paragraph("There is a similar"),"You have given two explanations. How could you distinguish them on your next visit?");
  reply(long,"price","Price matters.","Link price to the choice a student makes in the queue.");
  long.text = text;
  snapshot(long,"Revised the section on price");
  const first = "The kitchen offer a smaller potato on request.";
  const second = "Most students waits until the server has already put the potato on the plate.";
  reply(long,"verbs",first+" "+second,"Read the first two sentences aloud. Who offers the choice and who waits?",[
    [first,"offer","offers","Here the kitchen acts as a single unit."],
    [second,"waits","wait","Students is plural."]]);
  reply(long,"trial",paragraph("For the first week"),"### Check the comparison\nHow will you separate a change in the number of meals from a change in the waste per meal?");
  reply(long,"end",paragraph("I would take"),"### Returning to the tray\nYour closing image recalls the opening. What decision do you want the catering manager to make now?");
  assert.equal(long.steps.filter(s=>s.type==="feedback").length,8);
  assert.ok(core.countWords(text) >= 1950);
  const state = {version:1, pieces, currentPieceId:long.id, settings:{englishVariety:"UK English"}, ui:{tab:"draft"}, trash:[]};
  const exported = new Date(tick);
  const record = p => core.buildRecordMarkdown(p,{promptVersion, now:exported.toISOString()});
  const bytes = zip.backupZip(state,record,exported);
  const entries = await zip.readZip(bytes);
  assert.equal([...entries.keys()].filter(key=>key.endsWith("/ai-use-record.md")).length,pieces.length);
  assert.deepEqual((await zip.readBackup(bytes,"student.zip")).pieces,pieces);
  return bytes;
}
