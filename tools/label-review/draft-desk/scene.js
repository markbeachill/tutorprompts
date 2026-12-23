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
  // tools/family-check opens the other products' apps with these scenes, so their tool codes,
  // level and storage name can be given in window.reviewProduct.
  const app = {store:"draftDesk.v1", level:"university", first:"WT3-P", later:"WT9", whole:"ST2", ...window.reviewProduct};
  if (tab === "working") {
    window.DraftDeskTheme?.set(window.reviewKey.startsWith("dark-") ? "dark" : "light");
    window.startReview = () => window.workingReview(action).then(() => report("ready"), failure);
    return;
  }
  const text = "## Access to study spaces\n\nStudents need quiet places to work between classes. The library stays open until eight, but the last bus to the village leaves at six. For students who rely on that bus, the extra hours make little difference.\n\nA second study room near the bus station might help. We would need to ask students when they travel and how long they usually wait.";
  const original = text.replace("quiet places", "places").replace("For students who rely on that bus, the extra hours make little difference.", "This is a problem.");
  const time = "2026-12-12T14:00:00Z";
  const feedback = "### What connects\nThe library and bus times give the reader a concrete contrast.\n\n### Your next edit\nWho loses access to those extra hours? Explain the consequence in your own words.";
  const first = window.DRAFT_DESK_PROMPTS.tools?.find(t => t.code === app.first) || {code:"WT3-P", title:"Map my paragraph"};
  const steps = [
    {type:"snapshot", id:"v0", v:0, text:original, time, note:"First draft"},
    {type:"sent", id:"s1", toolCode:first.code, toolTitle:first.title, scope:"selection", text:original.split("\n\n")[1], time, version:0,
      words:original.split("\n\n")[1].split(/\s+/).length, settings:{englishVariety:"UK English"}, promptVersion:window.DRAFT_DESK_PROMPTS.prompt_library_version},
    {type:"feedback", id:"f1", forSentId:"s1", time, kind:"feedback", text:feedback, toolCode:first.code, toolTitle:first.title, version:0},
    {type:"snapshot", id:"v1", v:1, text, time, note:"Clarified the link"}
  ];
  const piece = { id:"example", title:"Access to study spaces", project:"Education module 1", created:time, updated:time, text, steps, options:{subject:"Education", level:app.level} };
  const ui = { tab, scope:"whole", tool:app.whole, askStep:typeof action === "number" ? action : 1, cmpA:"0", cmpB:"1" };
  // R: Feedback and Corrections on a version with mistakes.
  const importing = ["review-import","review-preview"].includes(action);
  const chatScene = importing || ["review-topic","review-chat","review-chat-side"].includes(action);
  const reviewMode = !chatScene && typeof action === "string" && action.startsWith("review-") ? action.slice(7) : "";
  // V4: the analysis report, with the same sample sentence review.
  if (reviewMode || action === "dd-view-report") {
    piece.text = text.replace("The library stays", "The library stay").replace("bus to the village leaves", "bus to the village leave").replace("hours make little", "hours makes little").replace("usually wait.", "usually waits.");
    const units = ["Access to study spaces", ...piece.text.split("\n\n").slice(1).flatMap(p => p.match(/[^.]+\./g).map(s => s.trim()))];
    const sentences = units.map((s, i) => ({n:i + 1, text:s, start:piece.text.indexOf(s), end:piece.text.indexOf(s) + s.length}));
    const mistake = (words, correction, explanation, note) => `Words: ${words}\nType: grammar\nCorrection: ${correction}\nExplanation: ${explanation}\nGrammar note: ${note}\n`;
    const reply = "=== DRAFT DESK SENTENCE REVIEW ===\nTool: WT4-S — Find My Mistakes, sentence by sentence\n" +
      "First focus: Most of the mistakes are verbs that do not agree with their subjects.\n\n" +
      `S3\nSentence: ${sentences[2].text}\n` + mistake("stay", "stays", "\"The library\" is one thing, so the verb takes -s.", "One person or thing: \"it stays\".") + "\n" +
      mistake("leave", "leaves", "\"The last bus\" is one thing.", "Made-up example: the train leaves at noon.") + "\n" +
      `S4\nSentence: ${sentences[3].text}\n` + mistake("makes", "make", "\"Hours\" is plural, so the verb has no -s.", "More than one thing: \"they make\".") + "\n" +
      `S6\nSentence: ${sentences[5].text}\n` + mistake("waits", "wait", "\"They\" is plural.", "More than one person: \"they wait\".") + "\n" +
      "Patterns:\n- grammar: 4\n=== END DRAFT DESK SENTENCE REVIEW ===";
    steps.push(
      {type:"sent", id:"s2", toolCode:"WT4-S", toolTitle:"Find My Mistakes, sentence by sentence", scope:"whole", text:piece.text, sentences, offset:0, time, version:1,
        words:piece.text.split(/\s+/).length, settings:{englishVariety:"UK English"}, promptVersion:window.DRAFT_DESK_PROMPTS.prompt_library_version},
      {type:"feedback", id:"f2", forSentId:"s2", time, kind:"sentence_review", toolCode:"WT4-S", toolTitle:"Find My Mistakes, sentence by sentence", text:reply, version:1,
        review:{3:{status:"fixed", original:sentences[2].text, revised:sentences[2].text.replace("stay", "stays").replace("leave at", "leaves at"), applied:true, time}, 4:{draft:sentences[3].text.replace("makes", "make")}}}
    );
    piece.text = piece.text.replace("The library stay", "The library stays").replace("leave at six", "leaves at six");
    if (reviewMode) {
      ui.tab = "feedback";
      ui.reviewContext = reviewMode === "context";
      piece.steps.find(s => s.id === "f2").correctionN = 4;
    }
  }
  if (chatScene) {
    const topic = "Would keeping the library open later make access fairer?";
    piece.discussionTopic = topic;
    Object.assign(ui,{tab:"ask",askStep:2,scope:"topic",tool:"AT10",chatDraft:action==="review-chat-side"});
    if (importing) {
      ui.tab = "paste";
      steps.push({type:"sent",id:"s4",toolCode:"AT10",toolTitle:"Socratic Tutor",scope:"topic",text:topic,time,words:10,settings:{}});
    }
    if (tab === "conversation") {
      const t = window.DRAFT_DESK_PROMPTS.tools.find(t=>t.code==="AT10");
      const via = {mode:"apikey",provider:"ollama",model:"practice"};
      const turns = [
        {role:"assistant",content:"Which students would be able to use the extra hours?"},
        {role:"user",content:"Students who live nearby. The last bus leaves before the library closes."},
        {role:"assistant",content:"How could you find out whether transport is the main barrier?"}
      ];
      steps.push({type:"sent",id:"s3",toolCode:t.code,toolTitle:t.title,scope:"topic",text:topic,time,via,turns,
        settings:{},directSha256:t.deliveries.direct.sha256,delivery:"direct"},
        {type:"feedback",id:"f3",forSentId:"s3",time,via,toolCode:t.code,toolTitle:t.title,kind:"feedback",text:turns[2].content});
      ui.tab="feedback";
    }
  }
  // Start the focused edit in prose rather than the document heading.
  if (action === "dd-edit-focus") piece.text = text.slice(text.indexOf("Students"));
  // D9: the Word-like writing area (Milkdown), with a table and a footnote.
  const word = action === "word-editor";
  if (word) piece.text = text.replace("leaves at six.", "leaves at six.[^1]") + "\n\n| Place | Open until |\n| - | - |\n| Library | 8 pm |\n| Bus station room | 6 pm |\n\n[^1]: Made-up timetable, for this example.";
  // D6: a draft in Recently deleted, deleted yesterday.
  const trash = action === "trash" ? [{deleted:new Date(Date.now()-864e5).toISOString(), piece:{id:"old", title:"Essay plan (old)", created:time, updated:time, text:"An earlier plan.", steps:[]}}] : [];
  localStorage.setItem(app.store, JSON.stringify({version:1, pieces:[piece], currentPieceId:piece.id, ui, trash, settings:word ? {editor:"word"} : chatScene ? {ai:{mode:"apikey",apiProvider:"ollama",models:{ollama:"practice"}}} : {}}));
  // The "dark" size is the desktop size in the dark theme; every other size is light.
  window.DraftDeskTheme?.set(window.reviewKey.startsWith("dark-") ? "dark" : "light");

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
    if (word) while (!document.querySelector(".dd-milkdown table") && performance.now() < deadline) await wait(50);
    if (!document.querySelector(word ? ".dd-milkdown table" : ".cm-editor") || !get("dd-tool-" + app.later)) throw Error("Editor or app prompts failed to load");
    if (chatScene && tab === "conversation") document.querySelector("[data-open-chat]").click();
    if (importing) {
      get("dd-import").click();
      if (action === "review-preview") {
        const block = text => "~~~~\n"+text+"\n~~~~";
        get("dd-import-text").value = ["# Test record: AT10","## Metadata","| Request | s4 |","| Number of turns reproduced | 2 |",
          "| Reproduction complete? | Yes |","## Transcript","### Turn 1 - Student",block(piece.discussionTopic),
          "### Turn 1 - Toolkit",block("Who would be able to use the extra hours?"),
          "### Turn 2 - Student",block("Students who live nearby. The last bus leaves early."),
          "### Turn 2 - Toolkit",block("What else could improve access?")].join("\n");
        get("dd-preview").click();
        if (get("dd-accept").disabled || get("dd-import-log").children.length !== 4) throw Error("Incomplete preview");
      }
    }
    if (action === "steady") return steady();
    if (reviewMode && tab === "review") document.querySelector("[data-open-review]").click();
    if (action === "voices" || action === "voices-first") {
      // Choose a voice, with the voices Edge on Windows has: "voices" with the downloaded voice
      // there, "voices-first" in Chrome before the download.
      const all = action === "voices";
      const v = (name, lang, localService) => ({ name, lang, localService });
      Object.defineProperty(navigator, "userAgent", { value: "Windows" });
      window.DraftDeskBuiltinVoice.isDownloaded = async () => all;
      speechSynthesis.getVoices = () => [
        ...["Hazel", "George", "Susan"].map(n => v(`Microsoft ${n} - English (United Kingdom)`, "en-GB", true)),
        ...(all ? ["Sonia", "Ryan", "Libby", "Maisie", "Thomas"].map(n => v(`Microsoft ${n} Online (Natural) - English (United Kingdom)`, "en-GB", false))
          .concat(["Aria", "Guy", "Jenny"].map(n => v(`Microsoft ${n} Online (Natural) - English (United States)`, "en-US", false)))
          : ["Female", "Male"].map(n => v("Google UK English " + n, "en-GB", false))),
      ];
      window.SpeechSynthesisUtterance = function () {};
      speechSynthesis.speak = () => {};
      get("dd-read-aloud").click();
      get("dd-read-voice").click();
      const box = document.querySelector("dialog.dd-pop[open]");
      if (!box) throw Error("Choose a voice did not open");
      while (all && !box.querySelector('[data-voice="builtin:bf_emma"]') && performance.now() < deadline) await wait(50);
      if (box.querySelectorAll("[data-voice]").length < 5) throw Error("Missing voices");
      if (all) {
        // Previewing the downloaded voice's George, which is still starting.
        window.DraftDeskBuiltinVoice.speak = (text, { onStage }) => { onStage("loading"); return { done: new Promise(() => {}), cancel() {} }; };
        box.querySelector('[data-voice="builtin:bm_george"] button').click();
      }
    }
    if (action === "voice-starting") {
      // The built-in voice, downloaded but still starting. The bar is held still for the picture.
      Object.assign(window.DraftDeskBuiltinVoice, {
        isDownloaded: async () => true, expect: () => 1, prefetch() {},
        speak(text, { onStage }) { onStage("loading"); return { done: new Promise(() => {}), cancel() {} }; },
      });
      window.DraftDeskSpeech.waitShare = () => 0.4;
      get("dd-settings-btn").click();
      while (!get("dd-set-voice").dataset.voice.startsWith("builtin:") && performance.now() < deadline) await wait(50);
      document.querySelector("#dd-settings [data-close]").click();
      get("dd-read-aloud").click();
      if (get("dd-read-wait").hidden) throw Error("No progress while the voice starts");
    }
    if (typeof action === "string" && !["trash", "voices", "voices-first", "voice-starting"].includes(action) && !word && !reviewMode && !chatScene) {
      // "button#part": press the button, then show that part (for example a Settings section).
      const [button, part] = action.replace("dd-tool-WT9", "dd-tool-" + app.later).split("#");
      const target = button === "showHistory" ? document.querySelector('[data-act="showHistory"]') : get(button);
      if (target?.closest("#dd-help-menu")) get("dd-help-btn").click(); // a Help menu item: open the menu first
      if (!target?.getClientRects().length) throw Error("Missing control " + button);
      target.click();
      if (action === "dd-tool-WT9") target.scrollIntoView({block:"center"});
      if (part) {
        if (!get(part)) throw Error("Missing " + part);
        get(part).scrollIntoView({block:"start"});
        if(part==="dd-manage-storage"){
          get(part).click();
          if(!document.querySelector(".dd-space-list tbody tr"))throw Error("Missing storage rows");
        }
      }
    }
    if (action === "trash" && get("dd-trash").hidden) throw Error("Recently deleted is not shown");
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
    if (action === "dd-view-report" && !get("dd-report-frame").contentDocument?.getElementById("mistakes")) throw Error("Missing the analysis report");
    if (tab === "options" && get("dd-level").value !== piece.options.level) throw Error("Sample level missing");
    if (tab === "ask" && get("dd-wiz-content").getBoundingClientRect().bottom > document.querySelector(".dd-wiz-nav").getBoundingClientRect().top + 1) throw Error("Tutor navigation overlaps content");
    if (action === "dd-fold" && Math.abs(get("dd-unfold").offsetTop - get("dd-save").offsetTop) > 5) throw Error("Focus header wrapped");
    if (action === "dd-edit-focus" && !get("dd-focus-copy")?.offsetWidth) throw Error("Missing focused copy");
    if (chatScene && tab==="ask" && !get("dd-topic").offsetWidth) throw Error("Missing topic field");
    if (tab==="conversation" && (document.querySelectorAll(".dd-chat-message").length!==4 ||
      !get("dd-chat-send").offsetWidth || !!get("dd-draft-pane").offsetWidth!==ui.chatDraft)) throw Error("Incomplete conversation");
    if (get("dd-main").dataset.tab !== tab) throw Error("Wrong tab");
    if (reviewMode && tab === "review" && !document.querySelector(".dd-ed-info .dd-mi")) throw Error("Missing corrections");
    if (tab === "drafts" && document.body.dataset.home !== "yes") throw Error("The Drafts page shows a draft's top bar");
    const tabs = document.querySelector(".dd-tabs");
    if (tabs.scrollHeight > tabs.clientHeight || tabs.scrollWidth > tabs.clientWidth) throw Error("Tab strip overflow");
  }
  /* Steadiness (after ChordMusic's practice-steady): go through every tab, the Ask steps and
     Settings at this size, and note anything that moves or spills over. The report goes to
     the review page's Steadiness view (steadiness.json). */
  async function steady() {
    const get = id => document.getElementById(id);
    const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const items = [];
    const top = el => Math.round(el.getBoundingClientRect().top);
    const overflow = () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    const visible = el => el && el.getClientRects().length > 0;
    const tabsTop = top(document.querySelector(".dd-tabs-bar"));
    let mainTop = null;
    for (const name of ["file","draft","ask","paste","feedback","history","options"]) {
      get("dd-tab-"+name).click();
      await frame();
      const notes = [];
      if (top(document.querySelector(".dd-tabs-bar")) !== tabsTop) notes.push("the tabs moved");
      if (overflow()) notes.push("the page is wider than the window");
      const tabs = document.querySelector(".dd-tabs");
      if (tabs.scrollHeight > tabs.clientHeight + 1) notes.push("the tabs wrap onto a second row");
      const groups = [...document.querySelectorAll(".dd-rb:not([hidden]) .dd-rb-group")].filter(visible);
      // Rows: groups whose tops are within 12px of each other share a row.
      const rows = groups.map(top).sort((a,b)=>a-b).filter((t,i,all)=>i===0 || t-all[i-1]>12).length;
      if (rows > (innerWidth >= 1180 ? 1 : 2)) notes.push("the ribbon takes "+rows+" rows");
      // Every group's tools fit the standard 64px (large buttons, or two rows of small controls).
      for (const g of groups) {
        const cap = g.querySelector(".dd-rb-cap");
        const height = g.querySelector(".dd-rb-btns").getBoundingClientRect().height;
        if (height > 70) notes.push("the "+(cap ? cap.textContent : "word count")+" group wraps inside itself ("+Math.round(height)+"px)");
      }
      const start = top(get("dd-main"));
      // The draft starts at the same place on File and Draft (same ribbon height).
      if (name === "file") mainTop = start;
      if (name === "draft" && mainTop !== null && Math.abs(start - mainTop) > 2) notes.push("the draft starts "+Math.abs(start-mainTop)+"px lower than on File (the ribbons differ in height)");
      items.push({id:"tab-"+name, title:get("dd-tab-"+name).textContent.trim()+" tab", ok:!notes.length, notes});
    }
    // Ask tutor: the Back and Next row stays in place through the four steps.
    get("dd-tab-ask").click();
    await frame();
    let navTop = null;
    const askNotes = [];
    const steps = [...document.querySelectorAll(".dd-stepper button")];
    for (const [i, b] of steps.entries()) {
      b.click();
      await frame();
      const nav = document.querySelector(".dd-wiz-nav");
      if (!visible(nav)) { askNotes.push("step "+(i+1)+": no Back and Next row"); continue; }
      if (navTop === null) navTop = top(nav);
      else if (Math.abs(top(nav) - navTop) > 2) askNotes.push("step "+(i+1)+": Back and Next moved "+(top(nav)-navTop)+"px");
      if (overflow()) askNotes.push("step "+(i+1)+": the page is wider than the window");
    }
    items.push({id:"ask-steps", title:"Ask tutor, steps 1 to "+steps.length, ok:!askNotes.length, notes:askNotes});
    // The Drafts page and Settings.
    get("dd-drafts-btn").click();
    await frame();
    const homeNotes = [];
    if (visible(document.querySelector(".dd-tabs-bar"))) homeNotes.push("the draft's tabs show on the Drafts page");
    if (overflow()) homeNotes.push("the page is wider than the window");
    items.push({id:"drafts", title:"Drafts page", ok:!homeNotes.length, notes:homeNotes});
    get("dd-tab-draft") && document.querySelector(".dd-piece-tile")?.click();
    await frame();
    get("dd-settings-btn").click();
    await frame();
    const sheet = document.querySelector("#dd-settings .dd-set-content");
    const setNotes = [];
    if (sheet.scrollWidth > sheet.clientWidth + 1) setNotes.push("Settings is wider than its column");
    if (!document.querySelector("#dd-set-nav .dd-set-nav-item")) setNotes.push("Settings has no list of sections");
    if (overflow()) setNotes.push("the page is wider than the window");
    items.push({id:"settings", title:"Settings", ok:!setNotes.length, notes:setNotes});
    report(JSON.stringify({when:new Date().toISOString(), size:[innerWidth, innerHeight], items}));
  }
  // Begin once the app script has executed, independently of the page load event.
  window.startReview = () => prepare().then(() => report("ready"), failure);
})();
