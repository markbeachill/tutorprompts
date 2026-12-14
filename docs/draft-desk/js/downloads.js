// Only the public intro page checks GitHub. The editor never calls this endpoint.
(function () {
  const repo = "markbeachill/tutorprompts";
  const files = {
    windows: ["Windows", "win-x64.exe"],
    silicon: ["Mac (Apple silicon)", "mac-arm64.dmg"],
    intel: ["Mac (Intel)", "mac-x64.dmg"],
    linux: ["Linux", "linux-x86_64.AppImage"]
  };
  function platform(nav) {
    const os = nav.userAgentData?.platform || nav.platform || "";
    const ua = nav.userAgent || "";
    if (/Android|iPhone|iPad|iPod/i.test(ua) || (/Mac/i.test(os) && nav.maxTouchPoints > 1)) return "";
    if (/^Win/i.test(os) || /Windows NT/i.test(ua)) return "windows";
    if (/Mac/i.test(os) || /Macintosh/i.test(ua)) return "silicon";
    if (/Linux/i.test(os + ua) && !/arm|aarch|CrOS/i.test(os + ua)) return "linux";
    return "";
  }

  function render(version, selected, tag = "v"+version) {
    const base = "https://github.com/" + repo + "/releases/download/" + tag + "/Draft-Desk-" + version + "-";
    for (const link of document.querySelectorAll("[data-installer]")) {
      const key = link.dataset.installer || selected;
      if (!files[key]) continue;
      const [name, suffix] = files[key];
      link.href = base + suffix;
      link.textContent = "Download for " + name + " · " + version;
    }
    document.querySelector("#dd-intel").hidden = selected !== "silicon";
  }

  const selected = platform(navigator);
  // The last complete release stays available while the new installers are building.
  render("0.6.0", selected);
  const {version, tag = "v"+version} = window.DraftDeskReleases[0];
  fetch("https://api.github.com/repos/" + repo + "/releases/tags/" + tag, {
    credentials: "omit", referrerPolicy: "no-referrer"
  }).then(response => response.ok ? response.json() : null).then(release => {
    if (!release || release.draft || release.prerelease) return;
    const names = new Set(release.assets.map(asset => asset.name));
    if (Object.values(files).every(([, suffix]) => names.has("Draft-Desk-" + version + "-" + suffix))) {
      render(version, selected, tag);
    }
  }).catch(() => { /* Use the last complete release offline or when rate limited. */ });
})();
