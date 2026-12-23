// Sample office story (neutral topic: a planner + two helpers). 69 s timeline timed to the voice words (words.json).
// For a new topic, Claude rewrites SCRIPT.md, regenerates words.json, then changes the PHRASES in T below (and panel text in panels.ts).
// Same engine as the bridge short (world, ink, lens, grade, cards); only the story layer is new:
// shots, panels (the article's real images + toon signs), camera grammar and lens table.
import words from "./words.json";

export const FPS = 30;
export const D0 = 6.0; // bank top + deck height (m)
export const HALF = 27; // towers at z = +-27, span 54 m
export const FILES = [-1.65, -0.55, 0.55, 1.65];
export const ROW_GAP = 1.3;
export const COUNT = 74;
export const PARK: V3 = [70, D0, -75]; // swing pivot base (unused here, kept for the engine)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
export const backOut = (u: number) => { const x = clamp01(u) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };

// ---------------- voice words ----------------
type W = { w: string; s: number; e: number };
const WORDS = words as W[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
/** start (s) of the nth occurrence of a phrase */
export const wt = (phrase: string, nth = 0): number => {
  const p = phrase.split(/\s+/).map(norm);
  let seen = 0;
  for (let i = 0; i + p.length <= WORDS.length; i++) {
    if (p.every((x, k) => norm(WORDS[i + k].w) === x)) { if (seen++ === nth) return WORDS[i].s; }
  }
  throw new Error("phrase not found: " + phrase);
};
export const fr = (s: number) => Math.round(s * FPS);
export const TOTAL = fr(WORDS[WORDS.length - 1].e + 0.9);

// ---------------- bridge physics (kept for the engine; this story never breaks the bridge) ----------------
export const front = (tau: number) => 26 - 1.6 * (tau - 4.4);
export const marchPhase = (tau: number) => ((tau % 1) + 1) % 1;
export const SNAP = 1e9, DROP0 = 1e9, DROP1 = 1e9;
export const amp = (_tau: number) => 0;
export const stomp = (_tau: number) => 1;
export const shapeZ = (z: number) => (Math.abs(z) < HALF ? Math.cos((Math.PI * z) / (2 * HALF)) : 0);
export const dropW = (z: number) => smooth((20 - z) / 26);
export const dropU = (_tau: number) => 0;
export const DROP_H = 6.6;
export type BridgeState = { bounce: number; drop: number; snap: number; collapsed: boolean };
export const deckY = (z: number, b: BridgeState) => D0 + b.bounce * shapeZ(z) - b.drop * DROP_H * dropW(z);
export const bridgeState = (_id: number, _t: number): BridgeState => ({ bounce: 0, drop: 0, snap: 0, collapsed: false });
export const ANCHOR: V3 = [-2.7, D0 + 0.62, -37];
export const snapEnd = (_snap: number): V3 => [ANCHOR[0], ANCHOR[1], ANCHOR[2]];

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd = "cowork" | "none";
export type ShotDef = { id: number; a: number; b: number; light: Light; crowd: Crowd; tau: (t: number) => number; towns?: boolean };
const T = {
  apex: wt("travel"), flow: wt("catering"), prompt: wt("reserve rooms"), sohow: wt("So how"), build: wt("You build"), hand: wt("hand it"),
  here: wt("Here's"), says: wt("says"), prep: wt("prep me"), loads: wt("The planner loads"), twoAg: wt("two helpers"), renewal: wt("Budget Desk"),
  esc: wt("Schedule Desk"), both: wt("Both answers"), brief: wt("one brief"), ninety5: wt("ninety five"), noOwner: wt("no executive owner"),
  onlyOrch: wt("The planner only orchestrates"), rules: wt("The rules live"), support: wt("when Finance changes"), nochange: wt("doesn't change"),
  three: wt("Three rules"), give: wt("Give each"), descr: wt("describe it"), alone: wt("by the description alone"), ask: wt("Ask before you write"),
  keep: wt("And keep handoffs"), timesOut: wt("times out"), ninetyS: wt("ninety seconds"), publish: wt("Then publish"), browse: wt("from the catalog"),
  toggle: wt("one toggle"), skillsOrch: wt("Planners orchestrate"), doWork: wt("do the work"), which: wt("So which step"),
};
export { T };
const cut = [0, T.sohow, T.here, T.loads, T.renewal, T.both, T.onlyOrch, T.three, T.ask, T.keep, T.publish, T.skillsOrch].map((s) => (s === 0 ? 0 : fr(s - 0.15)));
const SC: Light[] = ["day", "day", "day", "day", "day", "day", "day", "day", "day", "day", "day", "golden"];
export const SHOTS: ShotDef[] = cut.map((a, i) => ({
  id: i + 1, a, b: i + 1 < cut.length ? cut[i + 1] : TOTAL, light: SC[i], crowd: "cowork" as Crowd, tau: (t: number) => t,
  towns: i === 10 || i === 11,
  ...(i === 11 ? { sunAz: 150, sunEl: 17 } : {}), // finale: low sun in front of the cast, so the golden light is on their faces
})) as ShotDef[];
/** crossfades (frames) at each scene change */
export const XFADE: Record<number, number> = Object.fromEntries(SHOTS.slice(1).map((s) => [s.id, 8]));
export const FLASH_AT = -100;
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

// ---------------- panels + beams ----------------
export type Panel = { shot: number; art: string; pos: V3; yaw: number; w: number; a: number; b: number; from?: V3; dynU?: (f: number) => number };
export type Beam = { shot: number; a: number; b: number; from: V3; to: V3; col: string; rev?: boolean };
const S = (id: number) => SHOTS[id - 1];
const PSI = Math.PI; // faces -z (toward the usual camera)
const WALL = 4.72; // z of the wall display
/** screen-space helper: sx is the x seen from the camera (screen-right = world -x) */
export const P = (sx: number, y: number, z: number): V3 => [-sx, D0 + y, z];
const C0: V3 = [0, D0 + 3.3, WALL]; // centre of the wall display
// where the cast stands (see cast.ts): home pads at z = -6.7, the wall group at z = 3.3
const HOME = { skill: P(0, 1.45, -6.7), renew: P(-1.5, 1.45, -6.7), esc: P(1.5, 1.45, -6.7) };
const bd = (art: string, sx: number, t: number): Panel => ({ shot: 1, art, pos: P(sx, 3.45, WALL - 0.1), yaw: PSI, w: 1.5, a: fr(t), b: fr(T.build) + 2 });
export const PANELS: Panel[] = [
  bd("gApex", -1.7, T.apex - 0.05), bd("gFlow", 0, T.flow - 0.05), bd("gPrompt", 1.7, T.prompt - 0.1),
  { shot: 2, art: "tool", pos: P(0.2, 3.3, -6.4), from: P(-1.3, 1.6, -5.4), yaw: PSI, w: 1.9, a: fr(T.hand), b: S(2).b + 6 },
  { shot: 3, art: "bubble", pos: P(0.1, 3.4, -7.6), from: P(-0.8, 1.5, -7.8), yaw: PSI, w: 2.5, a: fr(T.prep - 0.35), b: S(3).b + 6 },
  { shot: 4, art: "img4", pos: C0, yaw: PSI, w: 4.4, a: S(4).a, b: S(4).b + 6 },
  { shot: 5, art: "img2", pos: C0, yaw: PSI, w: 4.6, a: S(5).a, b: S(5).b + 6 },
  { shot: 6, art: "brief", pos: P(0, 4.35, -6.5), from: HOME.skill, yaw: PSI, w: 2.0, a: fr(T.brief - 0.1), b: S(6).b + 6 },
  { shot: 6, art: "risk", pos: P(-1.5, 3.4, -6.6), from: P(-3.4, 1.6, 0.4), yaw: PSI, w: 1.5, a: fr(T.ninety5 - 0.3), b: S(6).b + 6 },
  { shot: 6, art: "owner", pos: P(1.5, 3.4, -6.6), from: P(3.4, 1.6, 0.4), yaw: PSI, w: 1.5, a: fr(T.noOwner - 0.25), b: S(6).b + 6 },
  { shot: 7, art: "lSkill", pos: P(0, 3.2, -6.5), from: HOME.skill, yaw: PSI, w: 1.35, a: fr(T.onlyOrch - 0.05), b: S(7).b + 6 },
  { shot: 7, art: "lRenew", pos: P(-1.5, 3.2, -6.8), from: HOME.renew, yaw: PSI, w: 1.35, a: fr(T.rules - 0.05), b: S(7).b + 6 },
  { shot: 7, art: "lEsc", pos: P(1.5, 3.2, -6.8), from: HOME.esc, yaw: PSI, w: 1.35, a: fr(T.rules + 0.25), b: fr(T.support) },
  { shot: 7, art: "changed", pos: P(1.5, 3.2, -6.8), from: HOME.esc, yaw: PSI, w: 1.35, a: fr(T.support), b: S(7).b + 6 },
  { shot: 7, art: "same", pos: P(0, 4.5, -6.5), from: HOME.skill, yaw: PSI, w: 2.1, a: fr(T.nochange - 0.1), b: S(7).b + 6 },
  { shot: 8, art: "r1", pos: P(0, 6.0, WALL - 0.1), from: P(0, 2.0, 3.3), yaw: PSI, w: 2.4, a: fr(T.three + 0.9), b: fr(T.descr - 0.1) },
  { shot: 8, art: "img3", pos: C0, yaw: PSI, w: 4.6, a: fr(T.descr - 0.1), b: S(8).b + 6 },
  { shot: 9, art: "r2", pos: P(0, 3.6, -4.8), from: P(-0.7, 1.5, -5.6), yaw: PSI, w: 2.8, a: fr(T.ask - 0.05), b: S(9).b + 6 },
  { shot: 10, art: "clock", pos: P(0, 3.7, -4.8), from: HOME.skill, yaw: PSI, w: 3.3, a: fr(T.keep - 0.05), b: S(10).b + 6, dynU: (f) => clamp01((f / FPS - T.timesOut) / (T.ninetyS + 0.9 - T.timesOut)) },
  { shot: 11, art: "img1", pos: C0, yaw: PSI, w: 4.6, a: S(11).a, b: S(11).b + 6 },
  { shot: 12, art: "end", pos: P(0, 4.9, -5), from: HOME.skill, yaw: PSI, w: 2.8, a: fr(T.which - 0.1), b: TOTAL },
];
const L1 = (sx: number, z: number) => P(sx, 1.4, z);
export const BEAMS: Beam[] = [
  { shot: 2, a: fr(T.hand - 0.2), b: S(2).b + 4, from: L1(-1.0, -6.4), to: L1(0.9, -6.4), col: "#46d68a" },
  { shot: 6, a: fr(T.both), b: S(6).b + 4, from: L1(-1.5, -6.7), to: L1(0, -6.7), col: "#ff7a6b", rev: true },
  { shot: 6, a: fr(T.both), b: S(6).b + 4, from: L1(1.5, -6.7), to: L1(0, -6.7), col: "#ffb347", rev: true },
  { shot: 7, a: fr(T.onlyOrch), b: fr(T.support), from: L1(0, -6.7), to: L1(-1.5, -6.7), col: "#4fb3ff" },
  { shot: 7, a: fr(T.onlyOrch), b: fr(T.support), from: L1(0, -6.7), to: L1(1.5, -6.7), col: "#4fb3ff" },
  { shot: 9, a: fr(T.ask + 1.2), b: S(9).b + 4, from: L1(-0.7, -5.6), to: L1(0.8, -5.6), col: "#ffd23f" },
  { shot: 10, a: fr(T.timesOut - 0.2), b: S(10).b + 4, from: L1(0, -5.4), to: L1(-1.15, -5.4), col: "#4fb3ff" },
  { shot: 10, a: fr(T.timesOut - 0.2), b: S(10).b + 4, from: L1(0, -5.4), to: L1(1.15, -5.4), col: "#4fb3ff" },
];

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3, look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number) => Math.exp(-rate * Math.max(0, f - f0));
const dolly = (pos: V3, look0: V3, k: number, rest: Partial<Cam> = {}): Shot => {
  const look: V3 = [-look0[0], look0[1] - 0.6, look0[2]]; // mirrored in x (see PANELS), aimed a little low so the cast clears the captions
  const p0: V3 = [-pos[0], pos[1], pos[2]];
  return { pos: [look[0] + (p0[0] - look[0]) * k, look[1] + (p0[1] - look[1]) * k, look[2] + (p0[2] - look[2]) * k], look, ...rest, roll: -(rest.roll ?? 0) };
};
/** face a panel: camera on its normal, panel width = `fill` of the frame width; (ox, oy) pans in the panel plane (m); k < 1 pushes in */
const view = (C: V3, psi: number, W: number, fill: number, ox = 0, oy = 0, k = 1, fov = 40, roll = 0): Shot => {
  const d = (W / (fill * 2 * Math.tan((fov * Math.PI) / 360) * (9 / 16))) * k;
  const n = [Math.sin(psi), 0, Math.cos(psi)], r = [Math.cos(psi), 0, -Math.sin(psi)];
  const look: V3 = [C[0] + r[0] * ox, C[1] + oy, C[2] + r[2] * ox];
  return { pos: [look[0] + n[0] * d, look[1] + n[1] * d, look[2] + n[2] * d], look, fov, roll };
};
/** metres in the panel plane for a point of an image (px in a 1000-wide image of aspect asp) */
const imgXY = (px: number, py: number, W: number, asp: number): [number, number] => [(px / 1000 - 0.5) * W, (0.5 - py / (1000 / asp)) * (W / asp)];

const f0 = (id: number) => S(id).a;
const CAMS: Record<number, Key[]> = {
  1: [
    { f: 0, s: (f) => dolly([2.6, D0 + 1.9, -16.5], [0, D0 + 2.1, -4], pushK(f, 0, 0.0028), { fov: 42 }) },
    { f: fr(T.flow - 0.5), dur: 34, s: (f) => dolly([-1.5, D0 + 2.1, -16], [0, D0 + 2.2, -4], pushK(f, fr(T.flow), 0.0026), { fov: 42, roll: -0.03 }) },
  ],
  2: [
    { f: f0(2), s: (f) => dolly([-2.4, D0 + 1.8, -16], [0, D0 + 2.0, -5.6], pushK(f, f0(2), 0.0028), { fov: 42 }) },
    { f: fr(T.hand - 0.4), dur: 28, s: (f) => dolly([1.8, D0 + 2.3, -14.5], [0.2, D0 + 2.4, -5.6], pushK(f, fr(T.hand), 0.0028), { fov: 42, roll: 0.03 }) },
  ],
  3: [
    { f: f0(3), s: (f) => dolly([1.6, D0 + 1.9, -17], [0.2, D0 + 2.2, -7.6], pushK(f, f0(3), 0.0028), { fov: 42 }) },
    { f: fr(T.says), dur: 26, s: (f) => dolly([-0.6, D0 + 2.4, -18.5], [0.2, D0 + 2.6, -7.6], pushK(f, fr(T.says), 0.0022), { fov: 42, roll: -0.03 }) },
  ],
  4: [
    { f: f0(4), s: (f) => view(C0, PSI, 4.4, 0.8, 0.2, -1.2, pushK(f, f0(4), 0.0015)) },
    { f: fr(T.loads + 0.8), dur: 44, s: (f) => view(C0, PSI, 4.4, 1.3, 0.35, -0.8, pushK(f, fr(T.loads + 0.8), 0.0015)) },
  ],
  5: (() => {
    const W = 4.6, a = 1000 / 563, [rx, ry] = imgXY(260, 330, W, a), [ex, ey] = imgXY(740, 330, W, a);
    return [
      { f: f0(5), s: (f: number) => view(C0, PSI, W, 0.8, 0, -1.2, pushK(f, f0(5), 0.002)) },
      { f: fr(T.renewal - 0.2), dur: 34, s: (f: number) => view(C0, PSI, W, 1.65, rx, ry, pushK(f, fr(T.renewal), 0.002), 36) },
      { f: fr(T.esc - 0.35), dur: 34, s: (f: number) => view(C0, PSI, W, 1.65, ex, ey, pushK(f, fr(T.esc), 0.002), 36) },
      { f: fr(T.both - 1.4), dur: 30, s: (f: number) => view(C0, PSI, W, 0.8, 0, -1.2, pushK(f, fr(T.both - 1.4), 0.002)) },
    ] as Key[];
  })(),
  6: [
    { f: f0(6), s: (f) => dolly([0.2, D0 + 2.3, -19.5], [0, D0 + 2.7, -6.5], pushK(f, f0(6), 0.0028), { fov: 44 }) },
    { f: fr(T.ninety5 - 0.5), dur: 30, s: (f) => dolly([-0.3, D0 + 2.5, -19.5], [-0.25, D0 + 2.9, -6.6], pushK(f, fr(T.ninety5), 0.0028), { fov: 42, roll: 0.03 }) },
    { f: fr(T.noOwner - 0.5), dur: 30, s: (f) => dolly([0.3, D0 + 2.5, -19.5], [0.25, D0 + 2.9, -6.6], pushK(f, fr(T.noOwner), 0.0028), { fov: 42, roll: -0.03 }) },
  ],
  7: [
    { f: f0(7), s: (f) => dolly([0, D0 + 2.4, -19], [0, D0 + 2.8, -6.6], pushK(f, f0(7), 0.0012), { fov: 44 }) },
    { f: fr(T.support - 0.4), dur: 32, s: (f) => dolly([0.8, D0 + 2.4, -17.5], [0.7, D0 + 2.8, -6.8], pushK(f, fr(T.support), 0.0014), { fov: 42, roll: -0.035 }) },
    { f: fr(T.nochange - 0.5), dur: 30, s: (f) => dolly([0, D0 + 2.7, -17], [0, D0 + 3.0, -6.5], pushK(f, fr(T.nochange), 0.0028), { fov: 44, roll: 0.03 }) },
  ],
  8: [
    { f: f0(8), s: (f) => dolly([0, D0 + 3.4, -20], [0, D0 + 3.6, 2.5], pushK(f, f0(8), 0.0016), { fov: 44 }) },
    { f: fr(T.descr - 0.55), dur: 34, s: (f) => view([0, D0 + 3.3, -2], PSI, 4.6, 0.95, 0, 0, pushK(f, fr(T.descr), 0.002)) },
    { f: fr(T.alone - 0.7), dur: 34, s: (f) => { const [x, y] = imgXY(300, 330, 4.6, 1000 / 629); return view([0, D0 + 3.3, -2], PSI, 4.6, 1.7, x, y, pushK(f, fr(T.alone), 0.002), 36); } },
  ],
  9: [
    { f: f0(9), s: (f) => dolly([0.6, D0 + 2.5, -16], [0, D0 + 2.8, -5], pushK(f, f0(9), 0.0028), { fov: 44 }) },
    { f: fr(T.ask + 1.3), dur: 28, s: (f) => dolly([-1.2, D0 + 2.5, -15.5], [0, D0 + 2.7, -5], pushK(f, fr(T.ask + 1.5), 0.0028), { fov: 42, roll: 0.03 }) },
  ],
  10: [
    { f: f0(10), s: (f) => dolly([-0.5, D0 + 2.5, -16], [0, D0 + 2.8, -5], pushK(f, f0(10), 0.0028), { fov: 44 }) },
    { f: fr(T.timesOut), dur: 28, s: (f) => dolly([1.2, D0 + 2.5, -15.5], [0, D0 + 2.7, -5], pushK(f, fr(T.timesOut), 0.0028), { fov: 42, roll: -0.03 }) },
  ],
  11: [
    { f: f0(11), s: (f) => view(C0, PSI, 4.6, 0.8, 0, -1.2, pushK(f, f0(11), 0.002)) },
    { f: fr(T.toggle - 1.5), dur: 36, s: (f) => { const [x, y] = imgXY(790, 215, 4.6, 1000 / 409); return view(C0, PSI, 4.6, 2.0, x, y, pushK(f, fr(T.toggle), 0.002), 34); } },
  ],
  12: [
    { f: f0(12), s: (f) => dolly([0.5, D0 + 2.3, -19], [0, D0 + 2.6, -7], pushK(f, f0(12), 0.0025), { fov: 44 }) },
    { f: fr(T.which - 0.5), dur: 40, s: (f) => dolly([-1.2, D0 + 2.8, -19.5], [0, D0 + 3.1, -6.5], pushK(f, fr(T.which), 0.0016), { fov: 44, roll: 0.025 }) },
  ],
};
export const camAt = (id: number, f: number): Cam => run(CAMS[id], f);
export const kickAt = (_t: number) => 0;
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- lens: depth of field ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
const chars = (_f: number): V3 => [0, D0 + 1.6, -6];
export const DOF: Dof[] = [
  { f: 0, cInf: 9, focus: chars },
  { f: S(4).a, cInf: 0 }, // article screens stay razor sharp
  { f: S(6).a, cInf: 9, focus: chars },
  { f: S(8).a - 40, cInf: 0 },
  { f: S(9).a, cInf: 9, focus: chars },
  { f: S(11).a, cInf: 0 },
  { f: S(12).a, cInf: 7, focus: chars },
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
export const focusAt = (id: number, f: number): V3 => {
  const d = dofAt(f);
  return d.focus ? d.focus(f) : camAt(id, f).look;
};
export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [];
