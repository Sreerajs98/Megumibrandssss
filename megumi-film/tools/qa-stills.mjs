// Render a set of QA stills with one bundle.
// Usage: node tools/qa-stills.mjs <compositionId> <outDir> <seconds...>
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
import fs from "node:fs";

const [compId, outDir, ...secs] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const browserExecutable =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const envVariables = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith("REMOTION_")));
const composition = await selectComposition({ serveUrl, id: compId, browserExecutable, chromiumOptions, envVariables });
for (const s of secs) {
  const frame = Math.min(Math.round(parseFloat(s) * composition.fps), composition.durationInFrames - 1);
  const output = path.join(outDir, `${compId}-${String(s).padStart(5, "0")}s.png`);
  await renderStill({ serveUrl, composition, frame, output, browserExecutable, chromiumOptions, envVariables, timeoutInMilliseconds: 120000 });
  console.log("wrote", output);
}
