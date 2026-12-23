// usage: node scripts/events.mjs <story.ts> <out events.json>   (writes cut + panel times for pipeline/make_audio.py)
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
const [story, outJson] = process.argv.slice(2);
const tmp = path.resolve(process.env.REMOTION_TMP || "remotion-tmp"); fs.mkdirSync(tmp, { recursive: true });
const out = path.join(tmp, "story_bundle.mjs");
await build({ entryPoints: [story], bundle: true, format: "esm", platform: "node", outfile: out, loader: { ".json": "json" }, logLevel: "error" });
const m = await import("file:///" + out.replace(/\\/g, "/"));
const ev = { total: m.TOTAL, fps: 30, cuts: m.SHOTS.slice(1).map((s) => s.a / 30), panels: (m.PANELS ?? []).map((p) => ({ art: p.art, t: p.a / 30, end: p.b / 30 })) };
fs.writeFileSync(outJson, JSON.stringify(ev, null, 1));
console.log(ev.total, ev.cuts.length, ev.panels.length);
