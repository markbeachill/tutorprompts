// Draft Desk releases are independent of the toolkit and tutor prompt versions.
// Add new entries at the top. The same notes appear on the website and in Settings.
window.DraftDeskReleases = [
  {
    version: "0.7.0", tag: "desktop-v0.7.0", date: "14 December 2026",
    changes: [
      "Open Word documents and preview a formatted or plain paste. Repair missing paragraph gaps from File.",
      "Preview numbered sentences, leave out a question, headings or references, and keep citations with their sentences.",
      "Run direct WT4-S reviews in sections. See the checked count, resume interrupted work in History and browse mistakes by type.",
      "Monitor direct requests, stop waiting and save a local diagnostic log. ChatGPT replies stream into Draft Desk without the old five-minute cutoff."
    ]
  },
  {
    version: "0.6.0", date: "13 December 2026",
    changes: [
      "Use Map my paragraph (WT3-P) to see each sentence’s job and choose a link to improve. The original WT3 review is still available.",
      "Try Style and Clarity Review (WT6) or follow the subject from sentence to sentence with Flow and Coherence (WT9).",
      "Compare versions across the whole workspace. Follow a comparison link in Feedback to see what has changed.",
      "Find formatting and screen preferences in separate groups on the Draft ribbon. Tabs now wrap when space is tight.",
      "Download the installer for your computer directly from the Draft Desk website."
    ]
  }
];

for (const label of document.querySelectorAll("[data-dd-version]")) {
  label.textContent = "v" + window.DraftDeskReleases[0].version;
}
for (const host of document.querySelectorAll("[data-dd-changes]")) {
  for (const release of window.DraftDeskReleases) {
    const heading = document.createElement("h3");
    heading.textContent = "Draft Desk " + release.version + " · " + release.date;
    const list = document.createElement("ul");
    for (const change of release.changes) {
      const item = document.createElement("li");
      item.textContent = change;
      list.append(item);
    }
    host.append(heading, list);
  }
}
