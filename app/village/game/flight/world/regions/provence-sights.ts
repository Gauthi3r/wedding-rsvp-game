import * as THREE from "three";
import { Build, seeded, solid } from "../../../kit";
import { hang, meshOf, rope, slab, Stamps } from "../../../shapes";
import { ball, box, cone, egg, Facets, folk, house, join, lettering, mix, pea, placed, tube } from "./provence-shapes";
import { cypress } from "./provence-props";

const { sin, cos, PI, hypot } = Math;
const TILE_LOW = "#cf6b43";
const TILE_HIGH = "#f0a06c";
const group = (...parts: THREE.Object3D[]) => new THREE.Group().add(...parts);

export const farmhouse = () => house({ w: 5, h: 2.7, d: 3.4, pitch: 1, over: 0.35, walls: "#fbe6bd", roof: TILE_LOW, roofTop: TILE_HIGH, shutter: "#8fa9d8", door: "#7f93c9", floors: 1 });

/** A windmill, and the witness who wanted a photo with it. */
export function windmill() {
  const b = new Build();
  b.add(tube(1.9, 2.6, 6.4, 14), "#e9cfa0", { p: [0, 3, 0], to: "#fff4da" }).add(tube(2.05, 2.05, 0.3, 14), "#d9bb8a", { p: [0, 6.25, 0] });
  b.add(tube(0.12, 2.35, 2.3, 14), "#7a5442", { p: [0, 7.5, 0], to: "#a87a5c" }).add(ball, "#ffcf6b", { p: [0, 8.8, 0], s: 0.2 });
  b.add(slab(1.1, 1.9, 0.3), "#7f93c9", { p: [0, 0.95, 2.42], r: [-0.11, 0, 0] });
  for (const [x, y] of [[-0.95, 3.4], [0.95, 3.4], [0, 4.9]]) b.add(box, "#5f7389", { p: [x, y, Math.sqrt(4.9 - y * 0.35 - x * x)], s: [0.5, 0.7, 0.3] }).add(box, "#8fa9d8", { p: [x + 0.4, y, Math.sqrt(4.95 - y * 0.35 - x * x)], s: [0.24, 0.76, 0.3] });
  b.add(tube(0.2, 0.2, 1.4, 8), "#6b4a3c", { p: [0, 6.9, 1.9], r: [PI / 2, 0, 0] });
  for (let i = 0; i < 7; i++) b.add(pea, i % 2 ? "#eadcbb" : "#fff6e0", { p: [cos(i * 0.9) * 2.9, 0.1, sin(i * 0.9) * 2.9], s: 0.5 });
  const wife = folk({ fur: "#fff3e2", ears: "long", top: "#ffffff", dress: true, arms: [2.5, 2.7] });
  const body = meshOf(join(b.merge(), placed(wife, { p: [3.4, 0, 2.6], r: [0, 0.4, 0], s: 1.5 })), solid);

  const s = new Build();
  s.add(ball, "#6b4a3c", { s: [0.42, 0.42, 0.3] });
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    const at = (x: number, y: number, z: number): [number, number, number] => [cos(a) * x - sin(a) * y, sin(a) * x + cos(a) * y, z];
    s.add(box, "#8a5f47", { p: at(0, 2.9, 0), r: [0, 0, a], s: [0.17, 5.8, 0.14] });
    s.add(box, "#fff6e4", { p: at(0.62, 3.5, 0.02), r: [0, 0, a], s: [1.05, 4.2, 0.05], to: "#ffffff" });
    for (let k = 0; k < 6; k++) s.add(box, "#a9795a", { p: at(0.6, 1.5 + k * 0.82, 0.06), r: [0, 0, a], s: [1.25, 0.08, 0.06] });
  }
  // He holds on. The veil went up first.
  const him = folk({ fur: "#d98a4e", ears: "sharp", top: "#4b4364", bow: "#ef5a48", arms: [2.9, 2.9] });
  const veil = new Facets();
  const white = new THREE.Color("#ffffff");
  const rosy = new THREE.Color("#ffe3ea");
  for (let k = 0; k < 6; k++) {
    const at = (i: number, x: number): [number, number, number] => [0.4 + i * 0.62 + sin(i) * 0.2, -5.2 + x * (0.4 + i * 0.09) - i * i * 0.05, 0.2 + sin(i * 1.4) * 0.25];
    veil.quad(at(k, -1), at(k + 1, -1), at(k + 1, 1), at(k, 1), () => (k % 2 ? rosy : white)).quad(at(k, 1), at(k + 1, 1), at(k + 1, -1), at(k, -1), () => (k % 2 ? rosy : white));
  }
  const sails = meshOf(join(s.merge(), placed(him, { p: [0, 3.4, 0.35], s: 1.35 }), veil.merge()), solid);
  sails.position.set(0, 6.9, 2.7);
  return group(body, sails);
}

/** A village wound round its rock, up to a church with an iron belfry. */
export function village() {
  const random = seeded(23);
  const [turns, foot, top] = [2.35, 15.5, 22];
  // The street climbs in a spiral; the rock is whatever holds it up.
  const street = (t: number) => {
    const a = t * turns * PI * 2 - 0.9;
    const r = mix(foot, 3.4, t ** 0.82);
    return { a, r, x: cos(a) * r, z: sin(a) * r, y: 1 + t ** 1.05 * (top - 1) };
  };
  const cream = ["#f3dfb6", "#e6c994", "#fbeed0", "#d9b985"].map((hex) => new THREE.Color(hex));
  const moss = new THREE.Color("#b4bd79");
  const f = new Facets();
  const steps = 58;
  const wall = (k: number, down: number, out: number): [number, number, number] => {
    const p = street(k / steps);
    const r = p.r + out + sin(k * 2.3) * 0.35;
    return [cos(p.a) * r, p.y - down, sin(p.a) * r];
  };
  const drop = (k: number) => {
    const lap = steps / turns;
    return k < lap ? street(k / steps).y + 4 : street(k / steps).y - street((k - lap) / steps).y + 0.6;
  };
  for (let k = 0; k < steps; k++) {
    const rock = () => cream[Math.floor(random() * 4)].clone().lerp(cream[0], random() * 0.5);
    const [m, n] = [drop(k), drop(k + 1)];
    f.quad(wall(k + 1, 0, 1.7), wall(k, 0, 1.7), wall(k, m * 0.55, 2.3), wall(k + 1, n * 0.55, 2.3), rock);
    f.quad(wall(k + 1, n * 0.55, 2.3), wall(k, m * 0.55, 2.3), wall(k, m, 3), wall(k + 1, n, 3), rock);
    f.quad(wall(k, 0, 1.7), wall(k + 1, 0, 1.7), wall(k + 1, 0, -4.4), wall(k, 0, -4.4), () => (random() < 0.4 ? moss : cream[2]));
  }
  const homes = [
    house({ w: 2.5, h: 2.6, d: 2.2, pitch: 0.75, over: 0.22, roof: TILE_LOW, roofTop: TILE_HIGH, shutter: "#8fb7c9", door: "#7f93c9" }),
    house({ w: 2.2, h: 3.7, d: 2.3, pitch: 0.7, over: 0.22, roof: "#d97a4c", roofTop: "#f3ac7a", shutter: "#a3bf8a", door: "#a5694a", floors: 2 }),
    house({ w: 3.1, h: 3, d: 2.2, pitch: 0.8, over: 0.22, roof: "#c96242", roofTop: "#ea9665", shutter: "#c3a3dd", door: "#8a6fb8" }),
  ];
  const tints = ["#fff0cf", "#ffe2b0", "#fbd3a0", "#fff7e4", "#f7dcae", "#ffd9c0"];
  const s = new Stamps();
  const count = 40;
  for (let i = 0; i < count; i++) {
    const p = street((i + 0.4) / count);
    s.add(homes[i % 3], p.x, p.y - 0.1, p.z, { yaw: PI / 2 - p.a + (random() - 0.5) * 0.3, s: 0.98 + random() * 0.2, tint: tints[i % 6] });
  }
  const tree = cypress();
  for (const t of [0.05, 0.17, 0.31, 0.44, 0.56, 0.7, 0.83]) {
    const p = street(t);
    s.add(tree, cos(p.a) * (p.r + 1.5), p.y - 0.2, sin(p.a) * (p.r + 1.5), { s: 0.85 + random() * 0.3 });
  }
  const b = new Build();
  b.add(tube(4.4, 6, 5, 12), "#ecd3a2", { p: [0, top - 2.6, 0], to: "#fbeed0" });
  b.add(box, "#fff1d2", { p: [0.4, top + 2, 0], s: [3, 4.4, 4.6] }).add(cone, TILE_LOW, { p: [0.4, top + 4.9, 0], r: [0, PI / 4, 0], s: [2.9, 1.5, 3.7], to: TILE_HIGH });
  b.add(box, "#ffe9c0", { p: [-1.9, top + 3.8, 0.8], s: [2.1, 8.4, 2.1], to: "#fff7e4" }).add(box, "#e3c391", { p: [-1.9, top + 8.1, 0.8], s: [2.45, 0.3, 2.45] });
  for (const [x, z] of [[-1.9, 1.88], [-0.82, 0.8], [-2.98, 0.8]]) b.add(box, "#6b7f93", { p: [x, top + 6.6, z], s: [z > 1 ? 0.8 : 0.1, 1.5, z > 1 ? 0.1 : 0.8] });
  b.add(tube(0.6, 0.6, 0.08, 14), "#fffaf0", { p: [-1.9, top + 4.7, 1.9], r: [PI / 2, 0, 0] }).add(box, "#4a3a4a", { p: [-1.9, top + 4.88, 1.96], s: [0.08, 0.4, 0.05] }).add(box, "#4a3a4a", { p: [-1.75, top + 4.7, 1.96], s: [0.32, 0.08, 0.05] });
  // The bell sings in a cage, so that the mistral can go through.
  for (let i = 0; i < 4; i++) b.add(new THREE.TorusGeometry(0.85, 0.05, 4, 10, PI), "#5d5468", { p: [-1.9, top + 8.9, 0.8], r: [0, (i * PI) / 4, 0], s: [1, 1.5, 1] });
  for (let i = 0; i < 8; i++) b.add(box, "#5d5468", { p: [-1.9 + cos((i * PI) / 4) * 0.85, top + 8.6, 0.8 + sin((i * PI) / 4) * 0.85], s: [0.08, 0.8, 0.08] });
  b.add(tube(0.2, 0.42, 0.6, 8), "#ffcf6b", { p: [-1.9, top + 9.1, 0.8] }).add(box, "#5d5468", { p: [-1.9, top + 10.7, 0.8], s: [0.07, 1, 0.07] });
  return meshOf(join(f.merge(), s.merge(), b.merge()), solid);
}

/** Forty metres of tablecloth, a siesta, and a donkey at the cake. */
export function feast() {
  const b = new Build();
  const long = 15;
  b.add(slab(2.3, 0.16, long, 0.05), "#ffffff", { p: [0, 1.12, 0] });
  for (const x of [-1.12, 1.12]) b.add(box, "#f4ead8", { p: [x, 0.82, 0], s: [0.06, 0.6, long - 0.1], to: "#ffffff" });
  b.add(box, "#f4ead8", { p: [0, 0.82, long / 2 - 0.05], s: [2.2, 0.6, 0.06], to: "#ffffff" }).add(box, "#b39ae6", { p: [0, 1.215, 0], s: [0.62, 0.03, long - 0.3] });
  for (let i = 0; i < 10; i++) {
    const z = (i - 4.5) * 1.5;
    for (const x of [-0.78, 0.78]) b.add(tube(0.26, 0.26, 0.03, 8), i % 3 ? "#ffd98a" : "#fff6e0", { p: [x, 1.23, z] }).add(tube(0.07, 0.04, 0.26, 5), "#ffb2a4", { p: [x * 0.6, 1.36, z + 0.42] });
    if (i % 2) b.add(tube(0.09, 0.1, 0.42, 6), "#4f8f63", { p: [0, 1.42, z + 0.3] }).add(pea, "#ffb84f", { p: [0.2, 1.36, z - 0.3], s: 0.18 });
    else b.add(egg, "#ff9db4", { p: [0, 1.42, z], s: [0.24, 0.24, 0.24], to: "#fff0f2" });
    if (i !== 8) for (const x of [-1.75, 1.75]) b.add(box, "#d8a468", { p: [x, 0.6, z], s: [0.6, 0.08, 0.6] }).add(box, "#e2b57c", { p: [x + Math.sign(x) * 0.3, 1.05, z], s: [0.08, 0.95, 0.6] }).add(box, "#c58f58", { p: [x, 0.3, z], s: [0.5, 0.6, 0.5] });
  }
  // What is left of the cake
  b.add(tube(0.62, 0.66, 0.45, 12), "#fff2ea", { p: [0, 1.42, 6.6], to: "#ffffff" }).add(tube(0.42, 0.44, 0.4, 12), "#ffd3dc", { p: [0, 1.84, 6.6] }).add(egg, "#ff7f9f", { p: [0.05, 2.12, 6.6], s: 0.13 });
  // The donkey
  const [fur, pale] = ["#a99aa8", "#efe3da"];
  b.add(egg, fur, { p: [0, 1.5, 9.2], s: [0.62, 0.6, 1.05], to: "#c1b2bd" }).add(egg, fur, { p: [0, 2.15, 8.25], s: [0.3, 0.6, 0.36], r: [-0.6, 0, 0] }).add(egg, fur, { p: [0, 2.35, 7.7], s: [0.34, 0.34, 0.55], r: [0.5, 0, 0] }).add(egg, pale, { p: [0, 2.12, 7.3], s: [0.27, 0.25, 0.3] });
  for (const x of [-1, 1]) {
    b.add(egg, fur, { p: [x * 0.22, 2.95, 8.05], s: [0.1, 0.45, 0.09], r: [0.35, 0, -x * 0.3] }).add(pea, "#2d2320", { p: [x * 0.27, 2.48, 7.55], s: 0.07 });
    for (const z of [8.6, 9.8]) b.add(tube(0.13, 0.12, 1.1, 6), pale, { p: [x * 0.34, 0.55, z], to: fur });
    b.add(cone, "#ef5a48", { p: [x * 0.14, 1.85, 7.95], r: [0, 0, (x * PI) / 2], s: [0.13, 0.26, 0.1] });
  }
  return meshOf(b.merge(), solid);
}
/** Everyone at that table, and nobody awake for the donkey. */
export function guests() {
  const awake = [folk({ fur: "#fff3e2", ears: "long", top: "#f7a8bd", sit: true, straw: true }), folk({ fur: "#a9774f", ears: "round", top: "#7fb7d8", sit: true, arms: [2.6, 0.5] })];
  const asleep = folk({ fur: "#f0a052", ears: "sharp", top: "#fff6e0", sit: true, asleep: true, arms: [1.4, 1.4] });
  const s = new Stamps();
  for (const [i, z, side, kind] of [[0, -6.7, -1, 2], [1, -5.2, -1, 0], [2, -3.7, 1, 1], [3, -2.2, -1, 1], [4, -0.7, -1, 2], [5, -0.7, 1, 0], [6, 0.8, 1, 2], [7, 2.2, -1, 0], [8, 3.8, 1, 2], [9, 3.8, -1, 2]]) {
    const g = kind === 2 ? asleep : awake[kind];
    s.add(g, side * 1.72, 0.55, z, { yaw: (-side * PI) / 2, s: 1.15, shade: i % 2 ? 1 : 0.97 });
  }
  const bride = folk({ fur: "#fff3e2", ears: "long", top: "#ffffff", dress: true, veil: true, arms: [2.4, 0.6] });
  const groom = folk({ fur: "#c98a5a", ears: "round", top: "#4b4364", bow: "#ef5a48", topHat: true, arms: [0.5, 2.3] });
  const nap = folk({ fur: "#9fcf7f", top: "#ffd24a", asleep: true, straw: true, arms: [0.8, 0.8] });
  return meshOf(join(s.merge(), placed(bride, { p: [-3.6, 0, 8.6], r: [0, -0.3, 0], s: 1.35 }), placed(groom, { p: [-4.9, 0, 8], r: [0, 0.1, 0], s: 1.35 }), placed(nap, { p: [3.4, 0.35, 6.4], r: [-PI / 2, 0, 0.5], s: 1.2 })), solid);
}
/** Little flags from tree to tree. */
export function bunting() {
  const f = new Facets();
  const hues = ["#ef5a48", "#fff6e0", "#ffc94f", "#8fd0c4", "#f7a8bd", "#b39ae6"].map((hex) => new THREE.Color(hex));
  const strings: THREE.BufferGeometry[] = [];
  const poles: [number, number, number][] = [[-3.6, 4.6, 8], [3.8, 4.8, 3], [-3.6, 4.6, -2], [3.8, 4.8, -8]];
  for (let i = 0; i < 3; i++) {
    const line = hang(poles[i], poles[i + 1], 1, 14);
    strings.push(rope(line, 0.025, "#fff6e0"));
    for (let k = 1; k < 14; k++) {
      const [x, y, z] = line[k];
      const w = 0.24;
      const [a, c, e]: [number, number, number][] = [[x - w, y, z], [x, y - 0.55, z], [x + w, y, z]];
      f.tri(a, c, e, () => hues[k % 6]).tri(e, c, a, () => hues[k % 6]);
    }
  }
  return meshOf(join(f.merge(), ...strings), solid);
}

/** The point is measured, contested, and measured again. The jack is a ring box. */
export function petanque() {
  const b = new Build().add(tube(1, 1, 0.12, 22), "#f7dcae", { p: [0, 0, 0], s: [2.9, 1, 5.6], to: "#ffeccb" });
  b.add(slab(0.34, 0.24, 0.34), "#c2313f", { p: [0.2, 0.2, 1.6] }).add(slab(0.34, 0.1, 0.34), "#d8485a", { p: [0.2, 0.4, 1.4], r: [-1, 0, 0] }).add(pea, "#fff6c8", { p: [0.2, 0.36, 1.62], s: 0.1 });
  for (const [x, z] of [[-0.3, 1.3], [0.7, 1.9], [-0.1, 2.3], [1, 0.9], [-0.9, 2]]) b.add(egg, "#8f9bb5", { p: [x, 0.24, z], s: 0.2, to: "#e4ebf6" });
  b.add(tube(0.03, 0.03, 1, 4), "#ffcf4d", { p: [0.05, 0.12, 1.45], r: [PI / 2, 0, 0.7] });
  const old = folk({ fur: "#e9dfe6", ears: "sharp", top: "#7fb7d8", legs: "#e9d9b4", straw: true, arms: [0.4, 0.4] });
  const cross = folk({ fur: "#c98a5a", ears: "round", top: "#ef7a5f", legs: "#e9d9b4", arms: [1.7, 0.5] });
  const calm = folk({ fur: "#9fcf7f", top: "#fff6e0", legs: "#8fa9d8", straw: true, arms: [2.8, 0.3] });
  const groom = folk({ fur: "#fff3e2", ears: "long", top: "#4b4364", bow: "#ef5a48", arms: [0.9, 0.9] });
  return meshOf(join(b.merge(), placed(old, { p: [-0.9, 0.05, 0.5], r: [0.75, 0.6, 0], s: 1.3 }), placed(cross, { p: [2, 0, 2.2], r: [0, -1, 0], s: 1.3 }), placed(calm, { p: [0.6, 0, -3.6], r: [0, 0.1, 0], s: 1.3 }), placed(groom, { p: [-2.1, 0, 2.6], r: [0, 1.1, 0], s: 1.3 })), solid);
}

/** Wedding photographs in the lavender, which already belonged to the bees. */
export function photo() {
  const b = new Build();
  b.add(box, "#4b4364", { p: [0, 1.15, 3.35], s: [0.34, 0.26, 0.3] }).add(tube(0.1, 0.1, 0.24, 6), "#8fe6ff", { p: [0, 1.15, 3.1], r: [PI / 2, 0, 0] });
  for (let i = 0; i < 3; i++) b.add(tube(0.03, 0.03, 1.15, 4), "#7a5442", { p: [cos(i * 2.1) * 0.24, 0.5, 3.4 + sin(i * 2.1) * 0.24], r: [sin(i * 2.1) * -0.4, 0, cos(i * 2.1) * 0.4] });
  const bride = folk({ fur: "#f7d9b8", ears: "sharp", top: "#ffffff", dress: true, veil: true, arms: [1.2, 0.5] });
  const groom = folk({ fur: "#a9774f", ears: "round", top: "#4b4364", bow: "#ef5a48", arms: [0.5, 1.2] });
  const him = folk({ fur: "#9fcf7f", top: "#ffd24a", legs: "#7f93c9", arms: [2.6, 2.4] });
  return meshOf(join(b.merge(), placed(bride, { p: [-0.75, 0, 0], r: [0, 0.2, 0], s: 1.35 }), placed(groom, { p: [0.75, 0, 0], r: [0, -0.2, 0], s: 1.4 }), placed(him, { p: [2.6, 0, 4.4], r: [0.35, 0.5, 0], s: 1.35 })), solid);
}
export function bees() {
  const b = new Build();
  for (let i = 0; i < 14; i++) {
    const [x, y, z] = [cos(i * 2.4) * (0.4 + (i % 4) * 0.24), sin(i * 1.7) * 0.7, sin(i * 2.4) * (0.4 + (i % 3) * 0.26)];
    b.add(pea, i % 3 ? "#ffc53a" : "#4a3322", { p: [x, y, z], s: [0.1, 0.09, 0.13] }).add(pea, "#ffffff", { p: [x, y + 0.1, z], s: [0.12, 0.02, 0.06] });
  }
  return meshOf(b.merge(), solid, false);
}

/** They row well. Not in the same direction. */
export function canoe() {
  const b = new Build().add(egg, "#e0523c", { p: [0, 0.2, 0], s: [0.75, 0.42, 2.6], to: "#ff9a6c" }).add(egg, "#7a3a35", { p: [0, 0.46, 0], s: [0.56, 0.2, 2.2] });
  for (const [z, x] of [[-0.95, 1], [0.95, -1]]) b.add(tube(0.04, 0.04, 2.3, 5), "#e2b57c", { p: [x * 0.75, 0.9, z], r: [0, 0, x * 0.9] }).add(slab(0.32, 0.62, 0.08), "#ffd24a", { p: [x * 1.6, 0.22, z], r: [0, 0, x * 0.9] });
  const bride = folk({ fur: "#fff3e2", ears: "long", top: "#ffffff", veil: true, sit: true, arms: [0.9, 1.3] });
  const groom = folk({ fur: "#c98a5a", ears: "round", top: "#4b4364", bow: "#ef5a48", topHat: true, sit: true, arms: [0.9, 1.3] });
  return meshOf(join(b.merge(), placed(bride, { p: [0, 0.3, 0.9], s: 1.25 }), placed(groom, { p: [0, 0.3, -0.9], r: [0, PI, 0], s: 1.25 })), solid);
}

/** A 2CV on its way to the snow, with love for an engine. */
export function car() {
  const b = new Build();
  const [paint, light] = ["#7fc4c0", "#b9e6df"];
  b.add(slab(1.7, 0.75, 3.4, 0.22), paint, { p: [0, 0.85, 0], to: light }).add(egg, paint, { p: [0, 1.15, -1.1], s: [0.62, 0.42, 0.95], to: light }).add(slab(1.45, 0.85, 1.9, 0.3), "#8fdcf0", { p: [0, 1.6, 0.35] }).add(slab(1.52, 0.16, 1.85, 0.07), "#fff6e0", { p: [0, 2.06, 0.38] });
  for (const x of [-1, 1]) {
    for (const z of [-1.1, 1.15]) b.add(tube(0.42, 0.42, 0.24, 12), "#4a4152", { p: [x * 0.82, 0.42, z], r: [0, 0, PI / 2] }).add(tube(0.2, 0.2, 0.26, 8), "#fff6e0", { p: [x * 0.83, 0.42, z], r: [0, 0, PI / 2] }).add(egg, paint, { p: [x * 0.8, 0.72, z], s: [0.26, 0.36, 0.6], to: light });
    b.add(box, paint, { p: [x * 0.7, 1.6, 0.35], s: [0.08, 0.9, 0.1] }).add(slab(0.16, 0.08, 3.2, 0.03), x > 0 ? "#ef5a48" : "#ffc94f", { p: [x * 0.3, 2.24, 0.2] }).add(tube(0.02, 0.02, 1.1, 3), "#fff6e0", { p: [x * 0.45, 0.35, 2.1], r: [PI / 2 - 0.3, 0, 0] }).add(tube(0.13, 0.13, 0.26, 7), "#cfd9e8", { p: [x * 0.45, 0.16, 2.7 + x * 0.2], r: [PI / 2, 0, 0.4] });
  }
  b.add(egg, "#ff7f9f", { p: [0, 1.25, 1.78], s: [0.3, 0.26, 0.08] });
  const bride = folk({ fur: "#fff3e2", ears: "long", top: "#ffffff", veil: true, arms: [2.8, 0.4] });
  const groom = folk({ fur: "#c98a5a", ears: "round", top: "#4b4364", bow: "#ef5a48", arms: [1.5, 1.5] });
  return meshOf(join(b.merge(), placed(bride, { p: [-0.3, 1, 0], s: 1.05 }), placed(groom, { p: [0, 0, 2.7], r: [-0.5, PI, 0], s: 1.25 })), solid);
}

/** A town sign: white, red border, and one honest line. */
export function townSign(title: string, line: string) {
  const board = lettering(4.8, 2.3, (g, font, w, h) => {
    g.fillStyle = "#ef5a48";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#fffaf0";
    g.fillRect(16, 16, w - 32, h - 32);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#3f3448";
    g.font = `700 66px ${font}`;
    g.fillText(title, w / 2, h * 0.38, w - 60);
    g.font = `600 38px ${font}`;
    g.fillText(line, w / 2, h * 0.72, w - 60);
  });
  board.position.set(0, 3, 0.1);
  const b = new Build().add(slab(5, 2.5, 0.14, 0.05), "#e9d9b4", { p: [0, 3, 0] });
  for (const x of [-1.7, 1.7]) b.add(tube(0.1, 0.12, 3.4, 7), "#a87a5c", { p: [x, 1.3, -0.12] });
  return group(b.mesh(), board);
}

/** The great bridge. The way goes through the biggest arch. */
const ARCHES = [[0, 8.7], [18.9, 7], [35.6, 6.5], [51.4, 6]].flatMap(([x, r]) => (x ? [[x, r], [-x, r]] : [[x, r]]));
const HALF = 60;
type Tier = { y: number; top: number; deep: number; spring: number; arches: number[][]; from: string; to: string };
const TIERS: Tier[] = [
  { y: -7, top: 17.6, deep: 5.4, spring: 6.4, arches: ARCHES, from: "#dba96a", to: "#f0cd92" },
  { y: 18.4, top: 28.6, deep: 4, spring: 20, arches: ARCHES.map(([x, r]) => [x, r - 1.4]), from: "#ecc78a", to: "#f8deab" },
  { y: 29.3, top: 34, deep: 2.6, spring: 31.2, arches: Array.from({ length: 31 }, (_, i) => [(i - 15) * 3.78, 1.42]), from: "#f5d8a0", to: "#fff0cc" },
];
const arcade = (tiers: Tier[], feet: boolean) => () => {
  const b = new Build();
  tiers.forEach(({ y, top, deep, spring, arches, from, to }) => {
    // One piece for each arch: anything longer would not follow the curve of the planet.
    const row = [...arches].sort((p, q) => p[0] - q[0]);
    row.forEach(([x, r], i) => {
      const left = i ? (row[i - 1][0] + row[i - 1][1] + x - r) / 2 : -HALF;
      const right = i < row.length - 1 ? (x + r + row[i + 1][0] - row[i + 1][1]) / 2 : HALF;
      const wall = new THREE.Shape().moveTo(left, top).lineTo(left, y).lineTo(x - r, y).lineTo(x - r, spring);
      wall.absarc(x, spring, r, PI, 0, true);
      wall.lineTo(x + r, y).lineTo(right, y).lineTo(right, top).lineTo(x, top);
      b.add(new THREE.ExtrudeGeometry(wall, { depth: deep, bevelEnabled: false, curveSegments: arches.length > 9 ? 6 : 11 }), from, { p: [0, 0, -deep / 2], to });
      const [middle, wide] = [(left + right) / 2, right - left];
      b.add(box, "#fff0cc", { p: [middle, top + 0.35, 0], s: [wide, 0.7, deep + 0.9] }).add(box, "#d9a869", { p: [middle, top - 0.12, 0], s: [wide, 0.3, deep + 0.4] });
    });
  });
  // Feet that part the water
  if (feet) for (const x of [10.3, 27.3, 43.6]) for (const side of [-1, 1]) b.add(tube(2.1, 2.5, 13.4, 4), "#cf9c60", { p: [x * side, -0.4, 0], r: [0, PI / 4, 0], s: [0.86, 1, 1.75], to: "#eac68a" });
  return meshOf(b.merge(), solid);
};
/** In two halves, because one is a long piece of work for a phone. */
export const aqueduct = arcade(TIERS.slice(0, 2), true);
export const channel = arcade(TIERS.slice(2), false);
/** Arch stones, and blocks of every shade of honey. */
export function masonry() {
  const random = seeded(61);
  const tones = ["#f9dfae", "#e3b676", "#fff0cf", "#d6a263", "#f1cc92"].map((hex) => new THREE.Color(hex));
  const f = new Facets();
  TIERS.slice(0, 2).forEach(({ y, top, deep, spring, arches }, tier) => {
    const front = deep / 2 + 0.14;
    for (const [x, r] of arches) {
      const n = tier ? 13 : 17;
      for (let i = 0; i < n; i++) {
        const [a, c] = [(i / n) * PI, ((i + 0.93) / n) * PI];
        const wide = r + (i % 2 ? 1.5 : 1.2);
        const at = (angle: number, radius: number, z: number): [number, number, number] => [x + cos(angle) * radius, spring + sin(angle) * radius, z];
        const tone = tones[i % 2 ? 2 : 0].clone().lerp(tones[4], random() * 0.6);
        f.quad(at(a, r - 0.05, front), at(a, wide, front), at(c, wide, front), at(c, r - 0.05, front), () => tone);
        f.quad(at(a, r - 0.05, front), at(c, r - 0.05, front), at(c, r - 0.05, front - 0.6), at(a, r - 0.05, front - 0.6), () => tone);
      }
    }
    const inside = (x: number, h: number) => arches.some(([ax, r]) => Math.abs(x - ax) < r + 2 && (h < spring + 0.4 || hypot(x - ax, h - spring) < r + 2.1));
    for (let i = 0; i < 420; i++) {
      const [x, h] = [(random() - 0.5) * (HALF * 2 - 4), y + 0.4 + Math.floor((random() * (top - y - 1.6)) / 1.02) * 1.02];
      const w = 0.7 + random() * 0.9;
      if (inside(x, h) || inside(x + w, h) || inside(x, h + 0.9)) continue;
      const z = deep / 2 + 0.07;
      const tone = tones[Math.floor(random() * 5)];
      f.quad([x, h, z], [x + w, h, z], [x + w, h + 0.92, z], [x, h + 0.92, z], () => tone);
    }
  });
  const cloth = lettering(13, 2.4, (g, font, w, h) => {
    g.fillStyle = "#fff8ea";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ef5a48";
    g.fillRect(0, 0, w, 9);
    g.fillRect(0, h - 9, w, 9);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `700 58px ${font}`;
    g.fillText("JUST MARRIED", w / 2, h / 2 + 3, w - 24);
  });
  cloth.position.set(0, 20.4, 2.5);
  return group(meshOf(f.merge(), solid, false), cloth);
}
