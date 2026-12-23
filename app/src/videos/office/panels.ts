// Flat panels that stand in the 3D world: the article's real images and the toon sign boards.
// Each panel is one canvas (rounded card with a thick plum ink border, alpha outside) shown on an unlit quad.
import * as THREE from "three";
import { staticFile } from "remotion";

export const INKC = "#241726";
import brand from "../../../../brand.config.json";
// Palette: defaults below, overridden by brand.config.json -> palette (navy/blue/sky/ice/orange/green/pink/purple/red/yellow)
export const PAL = { navy: "#0b2a55", blue: "#1b6ef3", sky: "#4aa3ff", ice: "#e8f2ff", orange: "#ff9d2e", green: "#2e9e5b", pink: "#ff538a", purple: "#7f5aff", red: "#d6372f", yellow: "#ffd23f", white: "#ffffff", ...((brand as any).palette ?? {}) } as Record<string, string>;
const FONT = '"Arial Rounded MT Bold","Arial Black","Segoe UI",Arial,sans-serif';

export type Art = { aspect: number; px: number; dyn?: boolean; draw: (g: CanvasRenderingContext2D, w: number, h: number, u?: number) => void };

const IMGS: Record<string, HTMLImageElement> = {};
export const loadPanelImages = () => Promise.all([1, 2, 3, 4].map((n) => new Promise<void>((res) => {
  const im = new Image();
  im.onload = () => { IMGS["img" + n] = im; res(); };
  im.onerror = () => res();
  im.src = staticFile(`office/image${n}.png`);
})));

/** a monitor screen: dark UI with a coloured title bar */
const ui = (title: string, col: string, body: (g: CanvasRenderingContext2D, w: number, h: number) => void): Art => ({
  aspect: 1.6, px: 800,
  draw: (g, w, h) => {
    rr(g, 0, 0, w, h, 24); g.fillStyle = "#14203a"; g.fill();
    rr(g, 0, 0, w, h * 0.17, 24); g.fillStyle = col; g.fill(); g.fillRect(0, h * 0.1, w, h * 0.07);
    text(g, title, w * 0.05, h * 0.085, h * 0.095, "#fff", "left");
    body(g, w, h);
  },
});
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const card = (g: CanvasRenderingContext2D, w: number, h: number, fill: string, bw = 14, r = 38) => {
  rr(g, bw / 2, bw / 2, w - bw, h - bw, r); g.fillStyle = fill; g.fill();
  g.lineWidth = bw; g.strokeStyle = INKC; g.lineJoin = "round"; g.stroke();
};
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, align: CanvasTextAlign = "center", stroke?: string) => {
  g.font = `${size}px ${FONT}`; g.textAlign = align; g.textBaseline = "middle";
  if (stroke) { g.lineWidth = size * 0.1; g.strokeStyle = stroke; g.lineJoin = "round"; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
};
const nope = (g: CanvasRenderingContext2D, cx: number, cy: number, r: number) => {
  // small "not allowed" badge in the top-right corner
  cx += r * 1.75; cy -= r * 1.5; r *= 0.55; g.lineCap = "round";
  g.beginPath(); g.arc(cx, cy, r + 8, 0, Math.PI * 2); g.fillStyle = "#fff"; g.fill();
  for (const [c, w] of [[INKC, 30], [PAL.red, 18]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.moveTo(cx - r * 0.7, cy - r * 0.7); g.lineTo(cx + r * 0.7, cy + r * 0.7); g.stroke(); }
};
const img = (id: string, aspect: number): Art => ({
  aspect, px: 1000,
  draw: (g, w, h) => {
    const b = 14, im = IMGS[id];
    rr(g, b / 2, b / 2, w - b, h - b, 26); g.save(); g.clip();
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, h);
    if (im) g.drawImage(im, b, b, w - 2 * b, h - 2 * b);
    g.restore();
    rr(g, b / 2, b / 2, w - b, h - b, 26); g.lineWidth = b; g.strokeStyle = INKC; g.stroke();
  },
});
/** a sign: big title, optional small line, optional left badge */
const sign = (aspect: number, fill: string, title: string[], sub = "", tc = "#fff", badge?: (g: CanvasRenderingContext2D, w: number, h: number) => void): Art => ({
  aspect, px: 900,
  draw: (g, w, h) => {
    card(g, w, h, fill);
    const lines = title.length, size = Math.min(h * (sub ? 0.34 : 0.4), (w * 0.86) / Math.max(...title.map((t) => t.length)) * 1.6) * (lines > 1 ? 0.86 : 1);
    const cy = sub ? h * 0.44 : h * 0.5;
    title.forEach((t, i) => text(g, t, w / 2, cy + (i - (lines - 1) / 2) * size * 1.05, size, tc, "center", tc === "#fff" ? INKC : undefined));
    if (sub) text(g, sub, w / 2, h * 0.82, Math.min(h * 0.13, w / sub.length * 1.5), tc === "#fff" ? "#ffffffdd" : INKC);
    badge?.(g, w, h);
  },
});

export const ART: Record<string, Art> = {
  img1: img("img1", 1000 / 409), img2: img("img2", 1000 / 563), img3: img("img3", 1000 / 629), img4: img("img4", 1000 / 490),
  gApex: sign(1.35, PAL.navy, ["TRAVEL"], "", "#fff", (g, w, h) => nope(g, w * 0.5, h * 0.5, h * 0.36)),
  gFlow: sign(1.35, PAL.blue, ["FOOD"], "", "#fff", (g, w, h) => nope(g, w * 0.5, h * 0.5, h * 0.36)),
  gPrompt: sign(1.35, PAL.purple, ["ROOM", "BOOKING"], "", "#fff", (g, w, h) => nope(g, w * 0.5, h * 0.5, h * 0.38)),
  tool: sign(2.6, PAL.green, ["+ TOOL"], "Budget_Desk"),
  bubble: sign(2.1, "#ffffff", ["Prep me for", "the Lisbon", "offsite."], "", PAL.navy),
  risk: sign(1.9, PAL.red, ["RISK 95"], "HIGH · with the factors"),
  owner: sign(1.9, PAL.orange, ["NO OWNER"], "open task needs an executive"),
  brief: sign(2.8, PAL.sky, ["ONE BRIEF"], "both answers, combined"),
  lSkill: sign(2.6, PAL.navy, ["PLANNER"], "orchestrates"),
  lRenew: sign(2.6, PAL.green, ["BUDGET DESK"], "scores the cost risk"),
  lEsc: sign(2.6, PAL.orange, ["SCHEDULE DESK"], "tasks + owners", INKC),
  changed: sign(2.3, PAL.pink, ["NEW RULE"], "Finance changes approvals"),
  same: sign(2.3, PAL.ice, ["PLANNER: NO CHANGE"], "rules live in the helpers", PAL.navy),
  r1: sign(2.2, PAL.blue, ["1 · ONE JOB"], "described precisely"),
  r2: sign(2.2, PAL.orange, ["2 · ASK FIRST"], "confirm every data change", INKC),
  r3: sign(2.2, PAL.purple, ["3 · UNDER 90 s"], "the planner times out after that"),
  desc: sign(2.6, PAL.yellow, ["ROUTED BY THE", "DESCRIPTION ALONE"], "", INKC),
  uiRenew: ui("Budget Desk", PAL.green, (g, w, h) => {
    const cx = w * 0.27, cy = h * 0.55, r = h * 0.27;
    g.lineWidth = r * 0.3; g.lineCap = "round"; g.strokeStyle = "#2a3a5e"; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = PAL.red; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.95); g.stroke();
    text(g, "95", cx, cy, r * 0.8, "#fff"); text(g, "RISK", cx, cy + r * 1.5, h * 0.07, "#9fb3d9");
    for (let i = 0; i < 4; i++) { const y = h * (0.36 + i * 0.14); rr(g, w * 0.5, y, w * 0.42, h * 0.07, 8); g.fillStyle = "#26365a"; g.fill(); rr(g, w * 0.5, y, w * (0.42 - i * 0.07), h * 0.07, 8); g.fillStyle = [PAL.red, PAL.orange, PAL.yellow, PAL.green][i]; g.fill(); }
  }),
  uiEsc: ui("Schedule Desk", PAL.orange, (g, w, h) => {
    for (let i = 0; i < 4; i++) {
      const y = h * (0.3 + i * 0.16); rr(g, w * 0.06, y, w * 0.88, h * 0.12, 10); g.fillStyle = "#1d2b4a"; g.fill();
      text(g, "Task 00" + (41 + i), w * 0.1, y + h * 0.06, h * 0.06, "#cfe0ff", "left");
      rr(g, w * 0.62, y + h * 0.025, w * 0.28, h * 0.07, 14); g.fillStyle = i === 1 ? PAL.red : PAL.green; g.fill();
      text(g, i === 1 ? "NO OWNER" : "Owner set", w * 0.76, y + h * 0.06, h * 0.05, "#fff");
    }
  }),
  skyline: { aspect: 0.62, px: 700, draw: (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5aa7f0"); gr.addColorStop(0.7, "#cfe8ff"); gr.addColorStop(1, "#eef6ff");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffffcc"; for (const [x, y, r] of [[0.25, 0.2, 0.09], [0.7, 0.32, 0.12], [0.45, 0.12, 0.06]]) { g.beginPath(); g.ellipse(w * x, h * y, w * r * 1.6, w * r * 0.7, 0, 0, 7); g.fill(); }
    let x = 0, k = 0;
    while (x < w) { const bw = w * (0.07 + ((k * 37) % 7) * 0.012), bh = h * (0.22 + ((k * 53) % 9) * 0.05); g.fillStyle = k % 2 ? "#8fa9cf" : "#a7bddf"; g.fillRect(x, h - bh, bw, bh);
      g.fillStyle = "#e9f3ff"; for (let wy = h - bh + 14; wy < h - 14; wy += 26) for (let wx = x + 8; wx < x + bw - 10; wx += 18) g.fillRect(wx, wy, 8, 12); x += bw + 4; k++; }
    g.lineWidth = 16; g.strokeStyle = INKC; g.strokeRect(8, 8, w - 16, h - 16); } },
  clock: { aspect: 2.1, px: 900, dyn: true, draw: (g, w, h, u = 0) => {
    card(g, w, h, "#ffffff");
    const cx = h * 0.5, cy = h * 0.5, r = h * 0.3, lim = (90 / 90) * Math.PI * 2;
    g.lineWidth = r * 0.28; g.lineCap = "round"; g.strokeStyle = "#dbe6f5"; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + lim); g.stroke();
    const done = u >= 1, a = Math.min(1, u) * (60 / 90) * Math.PI * 2;
    g.strokeStyle = done ? PAL.green : PAL.blue; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + a); g.stroke();
    g.strokeStyle = PAL.red; g.lineWidth = 12; g.beginPath(); g.moveTo(cx, cy - r - r * 0.22); g.lineTo(cx, cy - r + r * 0.22); g.stroke();
    text(g, Math.round(Math.min(1, u) * 60) + "s", cx, cy, r * 0.62, PAL.navy);
    text(g, "UNDER 90 s", w * 0.64, h * 0.34, h * 0.17, PAL.navy); text(g, done ? "done in about a minute" : "handoff in progress", w * 0.64, h * 0.64, h * 0.09, done ? PAL.green : "#5c6b8a");
  } },
  end: sign(1.5, PAL.navy, ["WHICH STEP", "BECOMES A", "HELPER FIRST?"]),
};

const cache = new Map<string, { tex: THREE.CanvasTexture; aspect: number }>();
export const panelTex = (id: string) => {
  let e = cache.get(id);
  if (e) return e;
  const a = ART[id], w = a.px * (a.aspect >= 1 ? 1 : a.aspect), h = Math.round(w / a.aspect);
  const cv = document.createElement("canvas"); cv.width = Math.round(w); cv.height = h;
  const g = cv.getContext("2d")!; a.draw(g, cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true;
  e = { tex, aspect: a.aspect }; cache.set(id, e);
  return e;
};
/** redraw a dynamic panel (clock) for progress u */
export const panelDyn = (id: string, u: number) => {
  const e = panelTex(id), a = ART[id], cv = e.tex.image as HTMLCanvasElement, g = cv.getContext("2d")!;
  g.clearRect(0, 0, cv.width, cv.height); a.draw(g, cv.width, cv.height, u); e.tex.needsUpdate = true;
};
/** floating label drawn above a character's head */
export const nameTag = (p: { g: CanvasRenderingContext2D }, s: string, fill: string, tc = "#fff") => {
  const g = p.g; g.clearRect(0, 0, 400, 100);
  rr(g, 6, 6, 388, 88, 40); g.fillStyle = fill; g.fill(); g.lineWidth = 10; g.strokeStyle = INKC; g.stroke();
  let size = 46; g.font = `${size}px ${FONT}`;
  while (g.measureText(s).width > 330 && size > 20) { size -= 2; g.font = `${size}px ${FONT}`; }
  text(g, s, 200, 52, size, tc);
};
