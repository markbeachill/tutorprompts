// Executed only by the local review server, before the app starts.
(() => {
  const report = (result) => {
    if (window.reviewResult) return;
    window.reviewResult = result;
    fetch("/status/" + window.reviewKey, {method:"POST", body:result, keepalive:true})
      .catch(() => navigator.sendBeacon("/status/" + window.reviewKey, result));
  };
  const failure = err => report(err?.stack || String(err));
  window.addEventListener("error", e => failure(e.error || e.message || e.target.src), true);
  window.addEventListener("unhandledrejection", e => failure(e.reason));
  const [, , tab, action] = window.reviewScene;
  const text = "## Access to study spaces\n\nStudents need quiet places to work between classes. The library stays open until eight, but the last bus to the village leaves at six. For students who rely on that bus, the extra hours make little difference.\n\nA second study room near the bus station might help. We would need to ask students when they travel and how long they usually wait.";
  const original = text.replace("quiet places", "places").replace("For students who rely on that bus, the extra hours make little difference.", "This is a problem.");
  const time = "2026-12-12T14:00:00Z";
  const feedback = "### What connects\nThe library and bus times give the reader a concrete contrast.\n\n### Your next edit\nWho loses access to those extra hours? Explain the consequence in your own words.";
  const steps = [
    {type:"snapshot", id:"v0", v:0, text:original, time, note:"First draft"},
    {type:"sent", id:"s1", toolCode:"WT3-P", toolTitle:"Map my paragraph", scope:"selection", text:original.split("\n\n")[1], time, version:0,
      words:original.split("\n\n")[1].split(/\s+/).length, settings:{englishVariety:"UK English"}, promptVersion:window.DRAFT_DESK_PROMPTS.prompt_library_version},
    {type:"feedback", id:"f1", forSentId:"s1", time, kind:"feedback", text:feedback, toolCode:"WT3-P", toolTitle:"Map my paragraph", version:0},
    {type:"snapshot", id:"v1", v:1, text, time, note:"Clarified the link"}
  ];
  const piece = { id:"example", title:"Access to study spaces", created:time, updated:time, text, steps, options:{subject:"Education", level:"First-year undergraduate"} };
  const ui = { tab, scope:"whole", tool:"ST2", askStep:typeof action === "number" ? action : 1, cmpA:"0", cmpB:"1" };
  localStorage.setItem("draftDesk.v1", JSON.stringify({version:1, pieces:[piece], currentPieceId:piece.id, ui}));

  async function prepare() {
    const get = id => document.getElementById(id);
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const progress = stage => fetch("/progress/" + window.reviewKey + "/" + stage).catch(() => {});
    progress("waiting-for-editor");
    const limit = window.reviewKey.endsWith("-2") ? 35000 : 14000;
    const deadline = performance.now() + limit;
    while (!get("dd-main").dataset.view && performance.now() < deadline) await wait(50);
    progress("checking-editor");
    if (!get("dd-main").dataset.view) throw Error("Draft Desk did not initialise its main view");
    if (!document.querySelector(".cm-editor") || !get("dd-tool-WT9")) throw Error("Editor or app prompts failed to load");
    if (typeof action === "string") {
      const target = action === "showHistory" ? document.querySelector('[data-act="showHistory"]') : get(action);
      if (!target?.getClientRects().length) throw Error("Missing control " + action);
      target.click();
      if (action === "dd-tool-WT9") target.scrollIntoView({block:"center"});
    }
    if (tab === "paste") get("dd-paste-text").value = feedback;
    progress("waiting-for-layout");
    await Promise.race([document.fonts.ready, wait(1500)]);
    // Wait for autosave to settle, then allow the browser to paint the final layout.
    await wait(700);
    await Promise.race([new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))), wait(500)]);
    if (tab === "history") {
      const onlyHistory = action === "showHistory";
      if (get("dd-draft-pane").offsetWidth || get("dd-compare").hidden !== onlyHistory) throw Error("Wrong history view");
      if (onlyHistory && !get("dd-history-heading").offsetWidth) throw Error("Missing history");
      if (!onlyHistory && !get("dd-diff").querySelector("ins")) throw Error("Missing comparison");
    }
    if (tab === "options" && get("dd-level").value !== piece.options.level) throw Error("Sample level missing");
    if (tab === "ask" && get("dd-wiz-content").getBoundingClientRect().bottom > document.querySelector(".dd-wiz-nav").getBoundingClientRect().top + 1) throw Error("Tutor navigation overlaps content");
    if (action === "dd-fold" && Math.abs(get("dd-unfold").offsetTop - get("dd-save").offsetTop) > 5) throw Error("Focus header wrapped");
    if (get("dd-main").dataset.tab !== (action === "dd-rewrite-beside" ? "review" : tab)) throw Error("Wrong tab");
    const tabs = document.querySelector(".dd-tabs");
    if (tabs.scrollHeight > tabs.clientHeight || tabs.scrollWidth > tabs.clientWidth) throw Error("Tab strip overflow");
  }
  // Begin once the app script has executed, independently of the page load event.
  window.startReview = () => prepare().then(() => report("ready"), failure);
})();
