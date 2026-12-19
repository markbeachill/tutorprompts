// Each checkpoint replays the journey from the same ZIP in a new profile.
window.workingReview = async function (step) {
  const q = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function until(test, message) {
    const end = performance.now() + 4500;
    while (!test()) {
      if (performance.now() > end) throw Error(message);
      await pause(35);
    }
  }
  const click = selector => {
    const node = q(selector);
    if (!node?.getClientRects().length || node.disabled) throw Error("Unavailable: "+selector);
    node.click();
  };
  const button = (scope, label) => {
    const b = all(scope+" button").find(b=>b.textContent.trim() === label && b.offsetWidth);
    if (!b || b.disabled) throw Error("Missing "+label);
    b.click();
  };
  const fill = (selector, value) => {
    const box = q(selector);
    box.value = value;
    box.dispatchEvent(new Event("input",{bubbles:true}));
  };
  async function finish(tab) {
    await Promise.race([document.fonts.ready, pause(1000)]);
    await pause(750);
    if (q("#dd-main").dataset.tab !== tab) throw Error("Expected "+tab);
    if (document.documentElement.scrollWidth > innerWidth+1) throw Error("Page overflow");
  }
  await until(()=>q(".cm-editor"),"Waiting for editor");
  click("#dd-drafts-btn");
  const response = await fetch("/student.zip");
  if (!response.ok) throw Error("Missing student ZIP");
  const file = new File([await response.blob()],"student.zip",{type:"application/zip"});
  const transfer = new DataTransfer();
  transfer.items.add(file);
  const input = q("#dd-restore");
  input.files = transfer.files;
  input.dispatchEvent(new Event("change",{bubbles:true}));
  await until(()=>q('dialog.dd-pop[open]:not([aria-label="Checking backup"])'),"Restore did not finish");
  const result = q("dialog.dd-pop[open]").textContent;
  if (!result.includes("Restored 6 drafts")) throw Error(result);
  button("dialog.dd-pop[open]","Close");
  const data = await DraftDeskZip.readBackup(await file.arrayBuffer(),file.name);
  const tiles = all(".dd-piece-name");
  const tile = p => tiles.find(t=>t.textContent === p.title);
  if (!data.pieces.every(tile)) throw Error("Missing restored draft");
  if (step === 1) return finish("drafts");

  const id = ({2:"new",3:"short",11:"grammar",12:"grammar",13:"revised",15:"finished"})[step] || "long";
  const p = data.pieces.find(d=>d.id === id);
  tile(p).click();
  await until(()=>q("#dd-main").dataset.tab === "draft" && q(".cm-content")?.textContent.includes(p.text.slice(0,15)), "Opening "+id);
  if (step === 2) return finish("draft");
  if (step === 15) {
    click("#dd-tab-history");
    click("#dd-view-record");
    await until(()=>q("#dd-record-body").offsetWidth && q("#dd-record-heading").textContent.includes(p.title),"Missing record");
    return finish("history");
  }
  click("#dd-tab-feedback");
  const card = key => '[data-reply="'+key+'"]';
  if (id === "long" && all("#dd-feedback-list > details").length !== 8) throw Error("Expected eight replies");
  if (step === 3) {
    await until(()=>q(card("rail")+"[open]"),"First feedback closed");
    return finish("feedback");
  }
  if (id === "long") click("#dd-collapse-feedback");
  if (step === 4) return finish("feedback");
  if (step === 5) {
    click("#dd-read-feedback");
    click("#dd-expand-feedback");
    click('[data-match="custom"]');
    for (let i=0;i<4;i++) click('#dd-display [data-lay-size="1"]');
    button("#dd-display","Done");
    await until(()=>q('[data-match="custom"][aria-pressed="true"]') && !q("#dd-draft-pane").offsetWidth,"Expected enlarged feedback");
    return finish("feedback");
  }
  const target = card(({11:"uniform",12:"uniform",13:"wordy",14:"count"})[step] || "verbs");
  if (!q(target).open) click(target+" summary");
  q(target).scrollIntoView({block:"start"});
  if (id === "grammar") {
    button(target,"Continue corrections");
    await until(()=>q(".dd-ed-box")?.value === "Uniform also saves time in the morning.","Lost saved edit");
    if (step === 12) {
      click("[data-apply-next]");
      await until(()=>q(".dd-correction-done"),"Missing completion summary");
    }
    return finish("review");
  }
  const find = all(target+" button").find(b=>b.textContent === "Find passage");
  find.scrollIntoView({block:"center"});
  find.click();
  if (step === 13) {
    const source = q(target+" .dd-fb-source");
    if (!source.offsetWidth || !source.textContent.includes("no longer")) throw Error("Missing changed passage");
    source.scrollIntoView({block:"center"});
    return finish("feedback");
  }
  if (step === 14) {
    await until(()=>getSelection().toString().startsWith("At first I counted"),"Wrong paragraph");
    click("#dd-feedback-edit");
    const copy = q("#dd-focus-copy");
    if (!copy.value.startsWith("At first I counted")) throw Error("Wrong copy");
    fill("#dd-focus-copy","I counted plates, giving a scrap of skin the same weight as half a potato. I also missed shared meals and plates returned in groups. My precise total told me little about waste.");
    return finish("feedback");
  }
  function atTop(words) {
    const line = all(".cm-line").find(l=>l.textContent.startsWith(words));
    if (!line) return false;
    const distance = line.getBoundingClientRect().top - q(".cm-scroller").getBoundingClientRect().top;
    return distance >= -2 && distance < 35;
  }
  const first = "The kitchen offer a smaller potato on request.";
  const edit = first.replace("offer ","offers ");
  await until(()=>atTop(first) && getSelection().toString().startsWith(first),"Passage not selected at top");
  q(target).scrollIntoView({block:"start"});
  if (step === 6) return finish("feedback");
  const opener = target+" [data-open-review]";
  const top = q(opener).getBoundingClientRect().top;
  click(opener);
  await until(()=>q(".dd-ed-box")?.value === first,"Wrong correction");
  fill(".dd-ed-box",edit);
  if (step === 7) return finish("review");
  click("[data-apply-next]");
  await until(()=>q(".dd-ed-box")?.value.startsWith("Most students waits"),"Did not advance");
  if (step === 8) return finish("review");
  click("#dd-review-finish");
  await until(()=>q(target).open && Math.abs(q(opener).getBoundingClientRect().top-top)<4 && atTop(edit),"Lost feedback or draft position");
  if (step === 9) return finish("feedback");
  click("#dd-tab-draft");
  await until(()=>atTop(edit),"Write lost the updated paragraph");
  return finish("draft");
};
