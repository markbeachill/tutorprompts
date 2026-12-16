// Copies kokoro-js's own browser build (it already bundles Transformers.js, ONNX Runtime Web
// and the phonemizer) into docs/draft-desk/vendor/, with a note of where it came from.
// The model (about 90 MB) and the ONNX Runtime WebAssembly file are not in the repository:
// js/voice-worker.js downloads them once, when the student asks for the built-in voice.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const from = fileURLToPath(new URL("node_modules/kokoro-js/dist/kokoro.web.js", import.meta.url));
const to = fileURLToPath(new URL("../../../docs/draft-desk/vendor/kokoro.web.js", import.meta.url));
const pkg = JSON.parse(readFileSync(fileURLToPath(new URL("node_modules/kokoro-js/package.json", import.meta.url)), "utf8"));
const head =
  `/* kokoro-js ${pkg.version} (Apache-2.0, https://github.com/hexgrad/kokoro), browser build, copied unchanged by\n` +
  `   src/draft-desk/kokoro/copy.mjs. It bundles Transformers.js (Apache-2.0), ONNX Runtime Web (MIT) and the\n` +
  `   phonemizer package (Apache-2.0, built from eSpeak NG, GPL-3.0). Never edit by hand: run npm run build there. */\n`;
writeFileSync(to, head + readFileSync(from, "utf8"));
console.log("Wrote", to);
