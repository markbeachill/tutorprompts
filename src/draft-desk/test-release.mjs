import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { createRequire } from "node:module";
import { setImmediate as tick } from "node:timers/promises";
const read = path => readFileSync(new URL("../../"+path, import.meta.url),"utf8");
const version = JSON.parse(read("desktop/package.json")).version;
const lock = JSON.parse(read("desktop/package-lock.json"));
assert.equal(version,lock.version);
assert.equal(version,lock.packages[""].version);
const intro = read("docs/draft-desk/index.html");
const js = name => read("docs/draft-desk/js/"+name+".js");
const window = {};
vm.runInNewContext(js("releases"), {window,document:{querySelectorAll:()=>[]}});
assert.equal(window.DraftDeskReleases[0].version,version);
// The changelog rules at the top of releases.js.
const MONTHS="January February March April May June July August September October November December".split(" ");
const seen=new Set();
for (const r of window.DraftDeskReleases) {
  assert.match(r.version,/^\d+\.\d+\.\d+$/,"version "+r.version);
  assert.ok(!seen.has(r.version),"one entry per version: "+r.version);
  seen.add(r.version);
  const [day,month,year]=String(r.date).split(" ");
  assert.ok(/^\d{1,2}$/.test(day) && MONTHS.includes(month) && /^20\d\d$/.test(year),"date like 14 December 2026: "+r.version);
  assert.ok(typeof r.headline==="string" && r.headline.length>=10 && r.headline.length<80,"a headline under 80 characters: "+r.version);
  assert.equal(r.headline.startsWith("Minor updates:"),!!r.minor,"minor releases, and only they, start Minor updates: "+r.version);
  assert.ok(Array.isArray(r.changes) && r.changes.length,"changes: "+r.version);
}
// js/updates.js: versions from either tag style, the newest complete release, the version check.
const U = createRequire(import.meta.url)("../../docs/draft-desk/js/updates.js");
assert.deepEqual(U.parseVersion("desktop-v0.7.0"),[0,7,0]);
assert.deepEqual(U.parseVersion("v0.8.0"),[0,8,0]);
assert.equal(U.parseVersion("nightly"),null);
assert.equal(U.compareVersions("0.9.0","v0.10.0"),-1);
assert.equal(U.compareVersions("desktop-v1.0.0","0.9.9"),1);
const suffixes = {windows:"win-x64.exe",silicon:"mac-arm64.dmg",intel:"mac-x64.dmg",linux:"linux-x86_64.AppImage"};
const assetsFor = v => Object.values(suffixes).map(suffix=>({name:"Draft-Desk-"+v+"-"+suffix}));
const rel = (tag,v,extra={}) => ({tag_name:tag,draft:false,prerelease:false,assets:assetsFor(v),...extra});
const releases = [
  rel("v9.9.0","9.9.0",{draft:true}),
  rel("v9.8.0","9.8.0",{assets:assetsFor("9.8.0").slice(1)}),
  rel("desktop-v9.7.0","9.7.0"),
  rel("v9.6.0","9.6.0"),
];
assert.deepEqual(U.newestDownload(releases),{version:"9.7.0",tag:"desktop-v9.7.0"},"skips drafts and releases missing an installer, either tag style");
assert.equal(U.newestDownload(null),null);
assert.equal(U.versionCheck("0.8.0",{tag_name:"v0.9.0"}).newer,true);
assert.match(U.versionCheck("0.8.0",{tag_name:"v0.9.0"}).message,/0\.9\.0 is out/);
assert.equal(U.versionCheck("0.9.0",{tag_name:"desktop-v0.9.0"}).newer,false);
assert.equal(U.versionCheck("0.9.0",{tag_name:"latest"}).ok,false);

// The intro page's download links (js/downloads.js).
const fallback = js("downloads").match(/FALLBACK = \{ version: "([^"]+)", tag: "([^"]+)" \}/);
assert.ok(fallback,"downloads.js names its fallback release");
const owner = "https://github.com/markbeachill/tutorprompts/releases/download/";
const url = (found,key) => owner+found.tag+"/Draft-Desk-"+found.version+"-"+suffixes[key];
const FB = {version:fallback[1],tag:fallback[2]};
for (const key of Object.keys(suffixes)) assert.ok(intro.includes('href="'+url(FB,key)+'"'),"index.html links the fallback release: "+key);
async function simulate(navigator,list=[rel("desktop-v"+version,version),rel(FB.tag,FB.version)]) {
  const links = ["",...Object.keys(suffixes)].map(installer=>({dataset:{installer},href:"#desktop"}));
  const document = {querySelectorAll:()=>links,querySelector:()=>links[3]};
  const fetch = async endpoint => {
    assert.ok(endpoint.startsWith(U.RELEASES_API+"?"));
    if (!list) throw Error("offline");
    return {ok:true,json:()=>list};
  };
  vm.runInNewContext(js("downloads"), {window:{DraftDeskUpdates:U},document,navigator,fetch});
  await tick(); await tick();
  return links;
}
const NEW = {version,tag:"desktop-v"+version};
for (const [platform,key] of [["Win32","windows"],["MacIntel","silicon"],["Linux x86_64","linux"]]) {
  const [main,...links]=await simulate({platform});
  assert.equal(main.href,url(NEW,key));
  assert.equal(links[2].hidden,key!=="silicon");
  for (const link of links) assert.equal(link.href,url(NEW,link.dataset.installer));
}
for (const nav of [{platform:"MacIntel",maxTouchPoints:5},{platform:"Linux armv8l"},{platform:""},{userAgent:"Android",platform:"Linux"}]) {
  assert.equal((await simulate(nav))[0].href,"#desktop");
}
for (const list of [null,[rel("v"+version,version,{assets:assetsFor(version).slice(1)})]]) {
  const [main,...links]=await simulate({platform:"Win32"},list);
  assert.equal(main.href,url(FB,"windows"),"the fallback when offline or incomplete");
  for (const link of links) assert.ok(intro.includes('href="'+link.href+'"'));
}
console.log("Draft Desk "+version+" release, installers and fallback checks passed");
