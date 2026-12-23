// The office: one three.js scene with a modern open-plan room (glass skyline windows, wall display, monitor
// stations, server rack, plants), the cast as lit flat cards, flying documents, light beams and packets.
// update(id, f, camera) poses everything for shot `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, Kit } from "./build";
import { ctex } from "./paint";
import { LIGHTS } from "./lights";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, stage } from "./cast";
import { FPS, D0, SHOTS, camAt, V3, smooth, PANELS, BEAMS, backOut, T, fr, ShotDef } from "./story";
import { panelTex, panelDyn, ART } from "./panels";

export const loadKit = async (): Promise<Kit> => ({} as Kit);

const WALL_Z = 5, CEIL = D0 + 7.4, XM = 9.2, ZB = -27;
const X = (sx: number) => -sx; // the camera looks toward +z, so screen-right is world -x
const glowTex = () => ctex("glowDot", 128, 128, (g) => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.35, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const dashTex = () => {
  const t = ctex("beamDash", 256, 32, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 12, 256, 8); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(0, 6, 256, 20); g.clearRect(150, 0, 106, 32); });
  t.wrapS = THREE.RepeatWrapping; return t;
};
const floorTex = () => {
  const t = ctex("offFloorTex", 512, 512, (g) => {
    g.fillStyle = "#dfe6f2"; g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#cfd8e8"; g.fillRect(0, 0, 256, 256); g.fillRect(256, 256, 256, 256);
    g.strokeStyle = "#b5c2da"; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.moveTo(0, 256); g.lineTo(512, 256); g.stroke();
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};
const ceilTex = () => ctex("offCeilTex", 512, 512, (g) => {
  g.fillStyle = "#e6edf8"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#ffffff"; g.fillRect(40, 200, 432, 112);
  g.strokeStyle = "#c3cfe3"; g.lineWidth = 6; g.strokeRect(0, 0, 512, 512); g.strokeRect(40, 200, 432, 112);
});

type PanelObj = { g: THREE.Group; plane: THREE.Mesh; mat: THREE.MeshBasicMaterial; p: (typeof PANELS)[number]; h: number; y0: number; i: number };
type BeamObj = { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; dots: THREE.Sprite[]; b: (typeof BEAMS)[number] };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = [];
  private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight; private fill: THREE.DirectionalLight;
  private fog = new THREE.Fog("#cfdcf0", 30, 400);
  private sunCache = new Map<number, THREE.Vector3>();
  private panels: PanelObj[] = [];
  private beams: BeamObj[] = [];
  private frustum = new THREE.Frustum();
  private m4 = new THREE.Matrix4(); private v = new THREE.Vector3(); private sph = new THREE.Sphere();
  private pads: { m: THREE.Mesh; mat: THREE.MeshBasicMaterial; k: number }[] = [];

  constructor(_kit: Kit) {
    const R = this.root;
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    this.fill = new THREE.DirectionalLight("#9fb8ff", 0.35);
    R.add(this.hemi, this.sun, this.sun.target, this.fill, this.fill.target);

    const b = new Batch();
    const M = {
      floor: lam("offFloor", () => ({ map: floorTex() })),
      wall: lam("offWall", () => ({ color: "#eef3fa" })),
      dark: lam("offDark", () => ({ color: "#26334f" })),
      white: lam("offWhite", () => ({ color: "#ffffff" })),
      wood: lam("offWood", () => ({ color: "#e0c08a" })),
      blue: lam("offBlue", () => ({ color: "#2b8be0" })),
      green: lam("offGreen", () => ({ color: "#2e844a" })),
      orange: lam("offOrange", () => ({ color: "#f08a2c" })),
      pot: lam("offPot", () => ({ color: "#cf6a4a" })),
      leaf: lam("offLeaf", () => ({ color: "#3c9a55" })),
      rack: lam("offRack", () => ({ color: "#33415f" })),
    };
    const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: THREE.Material, bottom = false) =>
      b.add(boxGeo(V(Math.min(x0, x1), D0 + y0, Math.min(z0, z1)), V(Math.max(x0, x1), D0 + y1, Math.max(z0, z1)), 0, bottom), m);
    // floor (tiles 2 m), walls, baseboards
    const fl = new THREE.BufferGeometry(), fx0 = -XM, fx1 = XM, fz0 = ZB, fz1 = WALL_Z, u = (fx1 - fx0) / 4, vv = (fz1 - fz0) / 4;
    fl.setAttribute("position", new THREE.Float32BufferAttribute([fx0, D0, fz1, fx1, D0, fz1, fx1, D0, fz0, fx0, D0, fz1, fx1, D0, fz0, fx0, D0, fz0], 3));
    fl.setAttribute("normal", new THREE.Float32BufferAttribute(Array(6).fill([0, 1, 0]).flat(), 3));
    fl.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, u, 0, u, vv, 0, 0, u, vv, 0, vv], 2));
    b.add(fl, M.floor);
    box(-XM, 0, WALL_Z, XM, 7.4, WALL_Z + 0.5, M.wall);
    box(-XM - 0.5, 0, ZB, -XM, 7.4, WALL_Z + 0.5, M.wall); box(XM, 0, ZB, XM + 0.5, 7.4, WALL_Z + 0.5, M.wall);
    box(-XM, 0, ZB - 0.5, XM, 7.4, ZB, M.wall);
    box(-XM, 0, WALL_Z - 0.06, XM, 0.35, WALL_Z, M.dark);
    // wall display bay: dark glass bezel behind the screen
    box(-2.95, 1.9, WALL_Z - 0.16, 2.95, 4.75, WALL_Z, M.dark);
    box(-2.95, 0.35, WALL_Z - 0.4, 2.95, 1.2, WALL_Z, M.white); // low credenza under the display
    // stations: desk + stand + big monitor (the screen quads are added below)
    for (const sx of [-3.4, 3.4]) {
      const x = X(sx), acc = sx < 0 ? M.green : M.orange;
      box(x - 1.1, 0, 0.1, x + 1.1, 0.78, 1.0, M.white); box(x - 1.1, 0.78, 0.1, x + 1.1, 0.84, 1.0, M.wood);
      box(x - 1.1, 0.3, 0.06, x + 1.1, 0.4, 0.1, acc);
      box(x - 0.07, 0.84, 0.5, x + 0.07, 1.5, 0.62, M.dark);
      box(x - 1.3, 1.45, 0.62, x + 1.3, 3.0, 0.7, M.dark); // monitor body (screen on its -z face)
    }
    // server rack + plants + a second window set
    const rx = X(6.0);
    box(rx - 0.5, 0, 3.6, rx + 0.5, 3.1, 4.6, M.rack);
    const plant = (sx: number, z: number, s = 1) => {
      b.add(new THREE.CylinderGeometry(0.4 * s, 0.3 * s, 0.7 * s, 14), M.pot, new THREE.Matrix4().makeTranslation(X(sx), D0 + 0.35 * s, z));
      for (const [dx, dy, r] of [[0, 1.1, 0.55], [0.3, 1.5, 0.42], [-0.3, 1.45, 0.4]] as const)
        b.add(new THREE.SphereGeometry(r * s, 14, 10), M.leaf, new THREE.Matrix4().makeTranslation(X(sx) + dx * s, D0 + dy * s, z));
    };
    plant(-6.4, 3.3); plant(6.4, -2.5, 1.2); plant(-7.4, -9, 1.2); plant(7.2, -14, 1.3); plant(-5.6, -17, 1.1);
    // low sofa / coffee table so the room reads as an office lounge
    box(X(-7.6) - 1.0, 0, -4.4, X(-7.6) + 1.0, 0.5, -3.2, M.blue); box(X(-7.6) - 1.0, 0.5, -4.4, X(-7.6) + 1.0, 1.0, -4.1, M.blue);
    b.build(R);
    // ceiling (unlit, with light panels)
    const ct = ceilTex(); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(6, 8);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(XM * 2, WALL_Z - ZB).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ map: ct, fog: false, side: THREE.DoubleSide }));
    ceil.position.set(0, CEIL, (WALL_Z + ZB) / 2); ceil.layers.set(NOINK); R.add(ceil);
    // windows (skyline posters) on the back wall + side wall
    const sky = panelTex("skyline");
    for (const sx of [-6.0, 6.0]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2 / sky.aspect), new THREE.MeshBasicMaterial({ map: sky.tex, fog: false }));
      w.position.set(X(sx), D0 + 3.9, WALL_Z - 0.02); w.rotation.y = Math.PI; w.layers.set(NOINK); R.add(w);
    }
    for (const side of [-1, 1]) for (const z of [-4, -12, -20]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2 / sky.aspect), new THREE.MeshBasicMaterial({ map: sky.tex, fog: false }));
      w.position.set(side * (XM - 0.02), D0 + 3.9, z); w.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; w.layers.set(NOINK); R.add(w);
    }
    // station screens
    for (const [sx, art] of [[-3.4, "uiRenew"], [3.4, "uiEsc"]] as const) {
      const { tex, aspect } = panelTex(art), w = 2.5;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / aspect), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
      m.position.set(X(sx), D0 + 2.22, 0.58); m.rotation.y = Math.PI; m.layers.set(NOINK); R.add(m);
    }
    // rack status lights
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.07), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? "#ffb347" : "#52e0a0", fog: false }));
      m.position.set(rx, D0 + 0.5 + i * 0.26, 3.58); m.rotation.y = Math.PI; m.layers.set(NOINK); R.add(m);
    }
    // glowing floor pads under the cast's home spots
    for (const [sx, col] of [[-1.5, "#2e844a"], [0, "#1b96ff"], [1.5, "#fe9339"]] as const) {
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, fog: false, depthWrite: false });
      const m = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 40).rotateX(-Math.PI / 2), mat);
      m.position.set(X(sx), D0 + 0.03, -6.7); m.layers.set(NOINK); R.add(m); this.pads.push({ m, mat, k: sx });
    }
    // panels: wall display images and the flying documents
    PANELS.forEach((p, i) => {
      const { tex, aspect } = panelTex(p.art), h = p.w / aspect;
      const g = new THREE.Group(); g.visible = false;
      const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, fog: false });
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
      plane.layers.set(NOINK); plane.renderOrder = 3; g.add(plane); g.rotation.y = p.yaw; R.add(g);
      this.panels.push({ g, plane, mat, p, h, y0: p.pos[1] - D0, i });
    });
    // beams (dashed light lines) with travelling packets
    const dt = dashTex(), gt = glowTex();
    for (const bm of BEAMS) {
      const mat = new THREE.MeshBasicMaterial({ map: dt.clone(), color: bm.col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
      mat.map!.wrapS = THREE.RepeatWrapping; mat.map!.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.12), mat); m.layers.set(NOINK); m.visible = false; R.add(m);
      const dots: THREE.Sprite[] = [];
      for (let k = 0; k < 3; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: bm.col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.layers.set(NOINK); s.visible = false; s.scale.setScalar(0.55); R.add(s); dots.push(s); }
      this.beams.push({ m, mat, dots, b: bm });
    }
  }

  private shotSun(id: number, s: ShotDef) {
    let v = this.sunCache.get(id);
    if (v) return v;
    let fx = 0, fz = 0;
    for (let f = s.a; f < s.b; f += 3) { const c = camAt(id, f), x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2], n = Math.hypot(x, z) || 1; fx += x / n; fz += z / n; }
    const n = Math.hypot(fx, fz) || 1; fx /= n; fz /= n;
    const az = THREE.MathUtils.degToRad(75), el = THREE.MathUtils.degToRad(48);
    const hx = fx * Math.cos(az) - fz * Math.sin(az), hz = fz * Math.cos(az) + fx * Math.sin(az);
    v = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
    this.sunCache.set(id, v);
    return v;
  }
  private actor(i: number) { while (this.actors.length <= i) this.actors.push(new Actor(this.root)); return this.actors[i]; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1], L = LIGHTS.day;
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    cam.layers.enable(NOINK);
    const sunDir = this.shotSun(id, s);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.15 + 7, 14, 60);
    this.sun.position.copy(focus).addScaledVector(sunDir, 60); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera;
    sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 5; sc.far = 160; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    this.fill.intensity = 0;
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(0.9, 0.9, 1.0); TONE.uSat.value = 1.06;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad;
    CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    untone("#dfe8f6", this.fog.color); this.fog.near = 28; this.fog.far = 140; scene.fog = this.fog; scene.background = null;

    // ---- pads pulse ----
    for (const p of this.pads) { p.mat.opacity = 0.55 + 0.3 * Math.sin(t * 2.2 + p.k); p.m.scale.setScalar(1 + 0.04 * Math.sin(t * 2.2 + p.k)); }
    // ---- panels: pop in at their screen position, or fly in from a character ----
    this.panels.forEach((q) => {
      const p = q.p, on = id === p.shot && f >= p.a && f < p.b;
      q.g.visible = on;
      if (!on) return;
      const dur = p.from ? 16 : 11, k = (f - p.a) / dur, out = 1 - smooth((f - (p.b - 7)) / 7);
      const pop = p.from ? smooth(k) * 0.5 + 0.5 * backOut(k) : backOut(k), sc2 = Math.max(0.001, pop * out);
      const e = p.from ? smooth(k) : 1, arc = p.from ? Math.sin(Math.PI * Math.min(1, k)) * 0.9 : 0;
      const fx0 = p.from ? p.from[0] : p.pos[0], fz0 = p.from ? p.from[2] : p.pos[2], fy0 = p.from ? p.from[1] : p.pos[1];
      q.g.position.set(fx0 + (p.pos[0] - fx0) * e, D0, fz0 + (p.pos[2] - fz0) * e);
      q.plane.scale.set(p.w * sc2, q.h * sc2, 1);
      q.plane.position.y = fy0 - D0 + (p.pos[1] - fy0) * e + arc + (p.from ? 0 : 0.03 * Math.sin(t * 1.7 + q.i));
      if (ART[p.art].dyn) panelDyn(p.art, p.dynU ? p.dynU(f) : 0);
    });
    // ---- beams ----
    this.beams.forEach((q) => {
      const bm = q.b, on = id === bm.shot && f >= bm.a && f < bm.b;
      q.m.visible = on; q.dots.forEach((d) => (d.visible = on));
      if (!on) return;
      const a = V(...bm.from), z = V(...bm.to), len = a.distanceTo(z), grow = smooth((f - bm.a) / 10) * (1 - smooth((f - (bm.b - 8)) / 8));
      q.m.position.copy(a).lerp(z, 0.5); q.m.lookAt(cam.position); // face camera, then roll to align with the line
      const dir = z.clone().sub(a), ang = Math.atan2(dir.clone().project(cam).y - a.clone().project(cam).y, dir.clone().project(cam).x - a.clone().project(cam).x);
      q.m.rotation.set(0, 0, 0); q.m.quaternion.copy(cam.quaternion); q.m.rotateZ(ang);
      q.m.scale.set(len * grow, 1, 1);
      const tex = q.mat.map!; tex.repeat.set(len / 0.7, 1); tex.offset.x = -t * 1.2 * (bm.rev ? -1 : 1); q.mat.opacity = 0.9 * grow;
      q.dots.forEach((d, k) => { const u = (((t * 0.9 * (bm.rev ? -1 : 1)) + k / 3) % 1 + 1) % 1; d.position.copy(a).lerp(z, u); d.scale.setScalar(0.5 * grow); });
    });
    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const st = stage(id, t, { bounce: 0, drop: 0, snap: 0, collapsed: false }, { pos: cam.position, right });
    this.frustum.setFromProjectionMatrix(this.m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    let ai = 0; const used: Actor[] = [];
    for (const p of st.places) {
      const sc2 = p.scale ?? 1;
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y + 1.1 * sc2, p.z), 3.5))) continue;
      const a = this.actor(ai++);
      const [w, h, k] = p.size ?? [300, 500, 0.5];
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc2 : sc2, sc2, sc2);
      if (a.mat.emissiveMap) a.mat.emissive.set("#ffffff");
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0; const fused: Fx[] = [];
    for (const p of st.fx) {
      if (!this.frustum.intersectsSphere(this.sph.set(this.v.set(p.x, p.y, p.z), Math.max(p.w, p.h)))) continue;
      const e = this.fx(fi++);
      e.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); e.use(!!p.soft);
      e.mesh.visible = true; e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
      else { e.mesh.quaternion.copy(cam.quaternion); e.mesh.rotateZ(p.rot ?? 0); }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
    return focus;
  }
}
