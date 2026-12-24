import * as THREE from "three";
import { Build, seeded } from "../../../kit";
import { clump, slab } from "../../../shapes";
import { ball, box, cone, crag, egg, Facets, join, pea, tube } from "./provence-shapes";

const { sin, cos, PI } = Math;
export const ROCK = ["#a2a5ca", "#bcb8d2", "#8a90bd", "#cdc1cf"];

export const peak = () => crag({ radius: 31, height: 46, seed: 19, spurs: 5, rock: ROCK, snowline: 0.36, foot: "#9fc07a", meadow: 0.16, around: 24, rings: 9 });
export const alp = () => crag({ radius: 34, height: 34, seed: 47, spurs: 4, bulge: 1.15, rock: ROCK, snowline: 0.7, foot: "#86bd68", meadow: 0.55, around: 22, rings: 8 });
export const needle = () => crag({ radius: 15, height: 40, seed: 83, spurs: 3, bulge: 0.92, lean: [2, 1], rock: ROCK, snowline: 0.45, around: 16, rings: 8 });
/** The mountain on the chocolate box. */
export const horn = () => crag({ radius: 33, height: 72, seed: 12, spurs: 4, bulge: 1.02, lean: [9, 5], rock: ROCK, snowline: 0.3, around: 26, rings: 11 });
export const drift = () => crag({ radius: 3.6, height: 4, seed: 33, spurs: 3, bulge: 1.5, rock: ROCK, snowline: 0.3, around: 11, rings: 5 });
export const outcrop = () => crag({ radius: 3.4, height: 4.6, seed: 9, spurs: 3, bulge: 1.6, rock: ["#9da0bf", "#b9b6cd", "#878db0"], around: 11, rings: 5 });

/** Three skirts of branches, each with a ragged hem. */
const tree = (low: string, high: string, hem: string) => {
  const f = new Facets();
  const [a, b, c] = [low, high, hem].map((hex) => new THREE.Color(hex));
  const n = 9;
  for (const [y, r, h] of [[0.6, 1.15, 1.9], [1.7, 0.9, 1.7], [2.8, 0.62, 1.7]]) {
    const rim = Array.from({ length: n * 2 }, (_, i): [number, number, number] => {
      const t = (i / n) * PI + y;
      const wide = r * (i % 2 ? 0.78 : 1.06);
      return [cos(t) * wide, y + (i % 2 ? 0.2 : 0), sin(t) * wide];
    });
    for (let i = 0; i < n * 2; i++) {
      const [p, q] = [rim[i], rim[(i + 1) % (n * 2)]];
      const mid = (v: [number, number, number]): [number, number, number] => [v[0] * 0.5, y + h * 0.48, v[2] * 0.5];
      f.quad(q, p, mid(p), mid(q), () => a.clone().lerp(c, i % 2 ? 0.75 : 0.35)).tri(mid(q), mid(p), [0, y + h, 0], () => b.clone().lerp(a, i % 2 ? 0.35 : 0));
    }
  }
  return join(new Build().add(tube(0.14, 0.2, 0.9, 5), "#8a5f47", { p: [0, 0.35, 0] }).merge(), f.merge());
};
export const fir = () => tree("#2b7059", "#58a873", "#3f8f68");
export const snowFir = () => tree("#4f8f84", "#ffffff", "#e9f3ff");

const flowers = (b: Build, y: number, z: number, wide: number, n: number) => {
  b.add(box, "#8a5a3f", { p: [0, y, z], s: [wide, 0.2, 0.26] });
  for (let i = 0; i < n; i++) b.add(pea, ["#ff4f4a", "#ff7f9f", "#ff5f3f"][i % 3], { p: [((i + 0.5) / n - 0.5) * wide, y + 0.17, z + 0.06], s: [0.17, 0.15, 0.17] });
};
/** Old wood, a wide roof with stones on it, and more geraniums than wall. */
export function chalet() {
  const b = new Build();
  b.add(box, "#e9e0d6", { p: [0, 0.2, 0], s: [4.6, 2.8, 4.4], to: "#fff8ee" }).add(box, "#8f5a3a", { p: [0, 2.7, 0], s: [4.8, 2.3, 4.6], to: "#bb8052" });
  const gable = new THREE.BufferGeometry();
  gable.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-2.4, 3.8, 2.3, 2.4, 3.8, 2.3, 0, 5.2, 2.3, 2.4, 3.8, -2.3, -2.4, 3.8, -2.3, 0, 5.2, -2.3]), 3));
  gable.computeVertexNormals();
  b.add(gable, "#bb8052", { to: "#d59a68" });
  const lean = Math.atan2(1.4, 2.4);
  for (const x of [-1, 1]) {
    b.add(box, "#7d5550", { p: [x * 1.62, 4.38, 0.25], r: [0, 0, -x * lean], s: [3.9, 0.2, 6.2], to: "#a87468" });
    for (let i = 0; i < 4; i++) b.add(pea, "#d9d3dc", { p: [x * (0.9 + (i % 2) * 1.3), 4.95 - (i % 2) * 0.76, -2 + i * 1.4], s: [0.24, 0.16, 0.24] });
  }
  b.add(box, "#cdb8a8", { p: [1.2, 5.3, -0.9], s: [0.7, 1.5, 0.7] }).add(box, "#8d7a80", { p: [1.2, 6.1, -0.9], s: [0.9, 0.14, 0.9] });
  b.add(box, "#d59a68", { p: [0, 2.05, 2.75], s: [4.9, 0.14, 0.95] }).add(box, "#e2b080", { p: [0, 2.75, 3.16], s: [4.9, 0.1, 0.1] });
  for (let i = 0; i < 9; i++) b.add(box, "#d59a68", { p: [(i - 4) * 0.58, 2.4, 3.16], s: [0.16, 0.66, 0.07] });
  flowers(b, 2.72, 3.34, 4.7, 9);
  for (const x of [-1.5, 0, 1.5]) {
    b.add(box, "#ffe3a0", { p: [x, 3.1, 2.31], s: [0.62, 0.86, 0.06] });
    for (const k of [-1, 1]) b.add(box, "#4f9a83", { p: [x + k * 0.48, 3.1, 2.34], s: [0.3, 0.92, 0.07] });
    if (x) b.add(box, "#7c93ad", { p: [x, 0.95, 2.21], s: [0.7, 0.8, 0.06] });
  }
  flowers(b, 0.5, 2.36, 4, 6);
  b.add(box, "#7d5550", { p: [0, 0.75, 2.22], s: [0.85, 1.6, 0.08] }).add(egg, "#ef5a48", { p: [0, 4.35, 2.36], s: [0.22, 0.2, 0.06] });
  return b.merge();
}

/** She has the right of way, and the bell to say so. */
export function cow(dressed = false) {
  const [coat, dark] = ["#b5714a", "#8a5238"];
  const b = new Build();
  b.add(egg, coat, { p: [0, 1.25, 0], s: [0.62, 0.6, 1.12], to: "#d08f62" }).add(egg, "#fff6ec", { p: [0, 1.12, 0.15], s: [0.64, 0.42, 0.55] }).add(egg, "#fff6ec", { p: [0, 1.5, -0.75], s: [0.4, 0.38, 0.42] });
  b.add(egg, "#fff6ec", { p: [0, 1.72, 1.25], s: [0.36, 0.36, 0.42] }).add(egg, "#f7b9b0", { p: [0, 1.56, 1.6], s: [0.29, 0.21, 0.18] });
  for (const x of [-1, 1]) {
    b.add(egg, dark, { p: [x * 0.24, 1.8, 1.42], s: [0.16, 0.18, 0.14] }).add(pea, "#2d2320", { p: [x * 0.25, 1.82, 1.57], s: 0.065 }).add(egg, coat, { p: [x * 0.48, 1.84, 1.12], s: [0.22, 0.1, 0.09], r: [0, 0, -x * 0.25] });
    b.add(cone, "#fff1cf", { p: [x * 0.25, 2.14, 1.15], s: [0.07, 0.34, 0.07], r: [0, 0, -x * 0.5] }).add(pea, "#7a4a44", { p: [x * 0.1, 1.58, 1.76], s: 0.045 });
    for (const z of [-0.7, 0.62]) b.add(tube(0.14, 0.12, 0.85, 6), "#fff6ec", { p: [x * 0.33, 0.45, z], to: coat }).add(tube(0.13, 0.14, 0.14, 6), "#5a4048", { p: [x * 0.33, 0.06, z] });
  }
  b.add(egg, "#f7b9b0", { p: [0, 0.78, -0.4], s: [0.3, 0.2, 0.28] }).add(tube(0.03, 0.05, 0.9, 4), dark, { p: [0, 1.1, -1.16], r: [-0.15, 0, 0] }).add(pea, "#fff6ec", { p: [0, 0.62, -1.24], s: 0.12 });
  b.add(new THREE.TorusGeometry(0.34, 0.06, 4, 10), "#ef5a48", { p: [0, 1.42, 0.98], r: [0.5, 0, 0] }).add(tube(0.13, 0.22, 0.3, 7), "#ffcf4d", { p: [0, 1.02, 1.16], to: "#ffe9a0" });
  if (dressed) {
    b.add(tube(0.25, 0.75, 1.3, 8), "#ffffff", { p: [0, 1.75, 0.55], r: [0.75, 0, 0], s: [1, 1, 0.4], to: "#ffeef2" });
    for (let i = 0; i < 6; i++) b.add(pea, i % 2 ? "#ff7f9f" : "#ffffff", { p: [cos((i / 5) * PI) * 0.32, 2.1 + sin((i / 5) * PI) * 0.1, 1.2], s: 0.12 });
  }
  return b.merge();
}

/** Gentians, edelweiss, and whatever is in the bouquet this year. */
const bloom = (hues: string[]) => () => {
  const f = new Facets();
  const [petals, leaf, stem, heart] = [hues.map((hex) => new THREE.Color(hex)), new THREE.Color("#a5dc7c"), new THREE.Color("#7cc262"), new THREE.Color("#ffe27a")];
  for (let i = 0; i < 7; i++) {
    const [x, z, h] = [cos(i * 2.4) * (0.16 + i * 0.11), sin(i * 2.4) * (0.16 + i * 0.11), 0.2 + (i % 3) * 0.07];
    // Five petals round a dip, and a tuft of green below
    const at = (k: number, r: number, y: number): [number, number, number] => [x + cos(k * 1.257 + i) * r, y, z + sin(k * 1.257 + i) * r];
    for (let k = 0; k < 5; k++) f.tri([x, h + 0.02, z], at(k + 1, 0.19, h + 0.09), at(k, 0.19, h + 0.09), () => petals[i % petals.length]);
    f.tri(at(0, 0.07, h + 0.07), at(3.4, 0.07, h + 0.07), at(1.7, 0.07, h + 0.07), () => heart);
    for (let k = 0; k < 3; k++) f.tri(at(k * 1.67 + 1.67, 0.15, 0), at(k * 1.67, 0.15, 0), [x, h + 0.03, z], () => (k ? leaf : stem));
  }
  return f.merge();
};
export const gentian = bloom(["#6f86ff", "#ffffff", "#8fa4ff"]);
export const alpenrose = bloom(["#ff8fb8", "#fff3f8", "#ffd75f"]);

/** A block of old ice at the front of the glacier. */
export function serac() {
  const f = new Facets();
  const tones = ["#7fd3ea", "#a9e6f3", "#5fbfe0", "#c9f1f8"].map((hex) => new THREE.Color(hex));
  const white = new THREE.Color("#ffffff");
  const random = seeded(71);
  for (const [cx, cz, r, h] of [[0, 0, 1.5, 3.2], [1.9, 0.5, 1.1, 2.2], [-1.7, 0.7, 1.2, 2.6]]) {
    const n = 5;
    const ring = (y: number, wide: number) => Array.from({ length: n }, (_, i): [number, number, number] => [cx + cos((i / n) * PI * 2 + cx) * wide, y + (y > 0 ? sin(i * 2.1) * 0.35 : 0), cz + sin((i / n) * PI * 2 + cx) * wide]);
    const [low, high] = [ring(-1, r * 1.1), ring(h, r * 0.86)];
    for (let i = 0; i < n; i++) f.quad(low[(i + 1) % n], low[i], high[i], high[(i + 1) % n], () => tones[Math.floor(random() * 4)]).tri(high[(i + 1) % n], high[i], [cx, h + 0.5, cz], () => white);
  }
  return f.merge();
}

/** A heap of cloud. */
export const puff = () => clump([[0, 0.5, 0, 1.5], [-1.7, 0.2, 0.3, 1.2], [1.8, 0.25, -0.2, 1.25], [0.6, 0.2, 1.3, 1.1], [-0.5, 0.3, -1.3, 1.15]], { detail: 3, low: "#cfdcf6", high: "#ffffff", dark: "#bccdf0", core: [0, 0.2, 0], flat: -0.5, soft: 0.4 });

/** Three puffs above a chimney. */
export const smoke = () => new Build().add(ball, "#f4eef2", { p: [0, 0.2, 0], s: 0.32 }).add(ball, "#fbf7fa", { p: [0.35, 0.95, 0.1], s: 0.46 }).add(ball, "#ffffff", { p: [0.95, 1.85, 0.1], s: [0.66, 0.56, 0.6] }).merge();

export const fence = () => {
  const b = new Build();
  for (const x of [-1.5, 0, 1.5]) b.add(tube(0.09, 0.11, 1.15, 5), "#a9795a", { p: [x, 0.45, 0], r: [0, 0, x * 0.03] });
  for (const y of [0.45, 0.85]) b.add(slab(3.4, 0.12, 0.09, 0.03), "#c79a72", { p: [0, y, 0.09], r: [0, 0, 0.02] });
  return b.merge();
};
