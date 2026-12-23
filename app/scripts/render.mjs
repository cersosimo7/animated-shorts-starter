// usage: node scripts/render.mjs <CompId> <out.mp4> [startFrame endFrame] ; env CONC (default 2), CRF (default 18), SCALE (default 1)
import fs from "node:fs";
if (process.env.REMOTION_TMP) { fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP; }
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [id, out, a, b] = process.argv.slice(2);
const browserExecutable = process.env.CHROME_PATH || undefined;
const chromiumOptions = { gl: "angle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions });
const t0 = Date.now();
await renderMedia({
  composition, serveUrl, outputLocation: out, codec: "h264", crf: Number(process.env.CRF ?? 18), pixelFormat: "yuv420p",
  concurrency: Number(process.env.CONC ?? 2), browserExecutable, chromiumOptions, scale: Number(process.env.SCALE ?? 1),
  frameRange: a !== undefined ? [Number(a), Number(b)] : undefined, timeoutInMilliseconds: 240000, muted: true,
  onProgress: ({ renderedFrames, encodedFrames }) => { if (renderedFrames % 20 === 0) console.log("progress", renderedFrames, encodedFrames, ((Date.now() - t0) / 1000).toFixed(0) + "s"); },
  onBrowserLog: () => {},
});
console.log("done", ((Date.now() - t0) / 1000).toFixed(0) + "s", out);
