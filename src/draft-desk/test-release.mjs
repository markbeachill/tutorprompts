import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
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
const tag=window.DraftDeskReleases[0].tag || "v"+version;
assert.ok(["desktop-v"+version,"v"+version].includes(tag));
const suffixes = {windows:"win-x64.exe",silicon:"mac-arm64.dmg",intel:"mac-x64.dmg",linux:"linux-x86_64.AppImage"};
const assets = Object.values(suffixes).map(suffix=>({name:"Draft-Desk-"+version+"-"+suffix}));
const owner = "https://github.com/markbeachill/tutorprompts/releases/download/";
const url = (v,key) => owner+tag+"/Draft-Desk-"+v+"-"+suffixes[key];
async function simulate(navigator,files=assets) {
  const links = ["",...Object.keys(suffixes)].map(installer=>({dataset:{installer},href:"#desktop"}));
  const document = {querySelectorAll:()=>links,querySelector:()=>links[3]};
  const fetch = async endpoint => {
    assert.ok(endpoint.endsWith("/releases/tags/"+tag));
    if (!files) throw Error("offline");
    return {ok:true,json:()=>({assets:files})};
  };
  vm.runInNewContext(js("downloads"), {window,document,navigator,fetch});
  await tick();
  return links;
}
for (const [platform,key] of [["Win32","windows"],["MacIntel","silicon"],["Linux x86_64","linux"]]) {
  const [main,...links]=await simulate({platform});
  assert.equal(main.href,url(version,key));
  assert.equal(links[2].hidden,key!=="silicon");
  for (const link of links) assert.equal(link.href,url(version,link.dataset.installer));
}
for (const nav of [{platform:"MacIntel",maxTouchPoints:5},{platform:"Linux armv8l"},{platform:""},{userAgent:"Android",platform:"Linux"}]) {
  assert.equal((await simulate(nav))[0].href,"#desktop");
}
for (const files of [null,assets.slice(1)]) {
  const [main,...links]=await simulate({platform:"Win32"},files);
  assert.notEqual(main.href,url(version,"windows"));
  assert.equal(main.href,links[0].href);
  for (const link of links) assert.ok(intro.includes('href="'+link.href+'"'));
}
console.log("Draft Desk "+version+" release, installers and fallback checks passed");
