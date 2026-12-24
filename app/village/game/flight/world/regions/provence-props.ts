import * as THREE from "three";
import { Build, seeded } from "../../../kit";
import { clump } from "../../../shapes";
import { box, egg, Facets, join, pea, placed, tube } from "./provence-shapes";

const { sin, cos, PI } = Math;

/** One length of a planted row: a bumpy hedge with flower spikes, lying along z. */
export function lavender() {
  const random = seeded(5);
  const f = new Facets();
  const [low, high, tip] = [new THREE.Color("#6c58a8"), new THREE.Color("#a585e4"), new THREE.Color("#cdb4ff")];
  const long = 3.4;
  const steps = 5;
  const rings = Array.from({ length: steps + 1 }, (_, i) => {
    const swell = i % 2 ? 1.12 : 0.88;
    const z = (i / steps - 0.5) * long;
    return ([[-0.58, 0], [-0.42, 0.34], [0, 0.52], [0.42, 0.34], [0.58, 0]] as const).map(([x, y]) => [x * swell, y * swell - 0.04, z + x * 0.1] as [number, number, number]);
  });
  const tone = (up: number, y: number) => low.clone().lerp(high, Math.min(1, y * 1.9 + up * 0.25));
  for (let i = 0; i < steps; i++) for (let k = 0; k < 4; k++) f.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1], tone);
  for (let i = 0; i < 11; i++) {
    const [x, z] = [(random() - 0.5) * 0.8, ((i + random()) / 11 - 0.5) * long];
    const y = 0.42 - Math.abs(x) * 0.3;
    const h = 0.32 + random() * 0.2;
    const [dx, dz] = [x * 0.35, (random() - 0.5) * 0.12];
    const w = 0.09;
    f.tri([x - w, y, z + w], [x + w, y, z + w], [x + dx, y + h, z + dz], () => tip).tri([x + w, y, z + w], [x, y, z - w], [x + dx, y + h, z + dz], () => high).tri([x, y, z - w], [x - w, y, z + w], [x + dx, y + h, z + dz], () => high);
  }
  return f.merge();
}

/** They all look the same way: at whoever is late. */
export function sunflower() {
  const f = new Facets();
  const [petal, deep, heart, stem, leaf] = ["#ffc931", "#ffab1f", "#7a4a2c", "#6d9a48", "#8fbd5c"].map((hex) => new THREE.Color(hex));
  const n = 9;
  f.quad([-0.05, 0, 0], [0.05, 0, 0], [0.05, 1.3, 0], [-0.05, 1.3, 0], () => stem);
  for (const [x, y] of [[-1, 0.45], [1, 0.75]]) f.tri([0, y, 0], [x * 0.55, y + 0.28, 0.1], [x * 0.2, y + 0.34, 0.02], () => leaf).tri([0, y, 0], [x * 0.2, y + 0.34, 0.02], [x * 0.55, y + 0.28, 0.1], () => leaf);
  const at = (i: number, r: number, z: number): [number, number, number] => [sin((i / n) * PI * 2) * r, 1.45 + cos((i / n) * PI * 2) * r * 0.92, z + cos((i / n) * PI * 2) * r * -0.3];
  for (let i = 0; i < n; i++) f.tri(at(i + 1.15, 0.2, 0.08), at(i + 0.5, 0.72, 0.06), at(i - 0.15, 0.2, 0.08), () => (i % 2 ? petal : deep)).tri([0, 1.45, 0.14], at(i + 1, 0.24, 0.1), at(i, 0.24, 0.1), () => heart);
  return f.merge();
}

/** A square of ripe wheat, with the odd poppy. */
export function wheat() {
  const random = seeded(17);
  const f = new Facets();
  const [low, high, ear] = ["#c99b3f", "#f0c95f", "#ffe59a"].map((hex) => new THREE.Color(hex));
  for (let i = 0; i < 24; i++) {
    const [x, z] = [((i % 5) / 4 - 0.5) * 1.9 + (random() - 0.5) * 0.4, (Math.floor(i / 5) / 4 - 0.5) * 1.9 + (random() - 0.5) * 0.4];
    const [h, a, w] = [0.75 + random() * 0.35, random() * PI, 0.17];
    const [dx, dz] = [cos(a) * w, sin(a) * w];
    const [tx, tz] = [x + (random() - 0.5) * 0.3, z + (random() - 0.5) * 0.3];
    f.tri([x - dx, 0, z - dz], [x + dx, 0, z + dz], [tx, h, tz], () => (random() < 0.5 ? low : high)).tri([x + dx, 0, z + dz], [x - dx, 0, z - dz], [tx, h, tz], () => high);
    f.tri([tx - dx * 0.6, h * 0.72, tz + 0.06], [tx + dx * 0.6, h * 0.72, tz + 0.06], [tx, h * 1.16, tz], () => ear);
  }
  return f.merge();
}

/** A dark flame of a tree. */
export function cypress() {
  const profile = [[0.05, 0.1], [0.4, 0.35], [0.56, 1], [0.54, 1.9], [0.4, 3], [0.2, 4], [0, 4.7]].map(([r, y]) => new THREE.Vector2(r, y));
  const g = new THREE.LatheGeometry(profile, 9);
  const p = g.attributes.position;
  const random = seeded(31);
  const bumps = Array.from({ length: 9 * 7 }, () => 0.84 + random() * 0.32);
  for (let i = 0; i < p.count; i++) {
    const k = bumps[(Math.floor(i / 7) % 9) * 7 + (i % 7)];
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return new Build().add(tube(0.1, 0.14, 0.5, 5), "#8a6a4c", { p: [0, 0.2, 0] }).add(g, "#1f5a45", { to: "#5b9d5c" }).merge();
}

/** Grey-green, gnarled, older than the oldest aunt. */
export const olive = () =>
  join(
    new Build().add(tube(0.17, 0.3, 0.9, 6), "#8f7a63", { p: [0, 0.4, 0], r: [0, 0, 0.2] }).add(tube(0.1, 0.16, 0.9, 5), "#a18b70", { p: [-0.32, 1.05, 0], r: [0, 0, 0.65] }).add(tube(0.1, 0.15, 0.8, 5), "#a18b70", { p: [0.18, 1.1, 0.1], r: [0.2, 0, -0.5] }).merge(),
    clump([[0, 1.95, 0, 0.85], [-0.8, 1.75, 0.2, 0.7], [0.75, 1.8, -0.1, 0.72], [0.1, 1.8, 0.75, 0.65], [-0.1, 1.9, -0.7, 0.65]], { detail: 3, low: "#7f9a78", high: "#c9d8ae", dark: "#5f7f6b", core: [0, 1.8, 0] }),
  );

/** The big shade over a village square. */
export function plane() {
  const b = new Build().add(tube(0.42, 0.62, 3.6, 8), "#cdbb98", { p: [0, 1.7, 0], to: "#e4d6b6" });
  for (const [x, z, a, c] of [[0.7, 0.2, 0, -0.55], [-0.75, 0.1, 0.1, 0.6], [0, -0.7, -0.6, 0]]) b.add(tube(0.2, 0.3, 2, 6), "#dccdac", { p: [x, 4.1, z], r: [a, 0, c] });
  // Bark that comes off in patches
  for (let i = 0; i < 9; i++) b.add(pea, i % 2 ? "#a8976f" : "#f3ead0", { p: [cos(i * 2.4) * 0.48, 0.6 + i * 0.32, sin(i * 2.4) * 0.48], s: [0.17, 0.26, 0.17] });
  const crown = clump([[0, 6.4, 0, 2.3], [-2, 5.8, 0.4, 1.8], [2, 5.9, -0.2, 1.9], [0.3, 5.7, 2, 1.7], [-0.2, 5.8, -2, 1.8], [1, 7.3, 0.7, 1.4], [-1.1, 7.2, -0.5, 1.4]], { detail: 4, low: "#6fa648", high: "#cbe07c", dark: "#4b8443", core: [0, 6, 0], flat: 4.7, soft: 0.3 });
  return join(b.merge(), crown);
}

/** An umbrella pine: a bare trunk and a flat cushion of needles. */
export const pine = () =>
  join(
    new Build().add(tube(0.14, 0.26, 2.6, 6), "#a8704a", { p: [0.1, 1.2, 0], r: [0, 0, -0.12] }).add(tube(0.1, 0.15, 1.7, 6), "#b97f56", { p: [0.05, 3.1, 0], r: [0, 0, 0.24] }).add(tube(0.07, 0.1, 1.2, 5), "#b97f56", { p: [0.7, 3.2, 0.1], r: [0.1, 0, -0.9] }).merge(),
    clump([[0, 4.3, 0, 1.15], [-1.2, 4.15, 0.3, 0.9], [1.25, 4.1, 0.2, 0.95], [0.2, 4.15, 1.1, 0.85], [0, 4.15, -1.1, 0.9]], { detail: 2, low: "#3f7f4d", high: "#9cc768", dark: "#2f6846", core: [0, 4.05, 0], flat: 3.72, soft: 0.2 }),
  );

export function bale() {
  const b = new Build().add(tube(0.95, 0.95, 1.25, 14), "#e8bd55", { p: [0, 0.9, 0], r: [0, 0, PI / 2], to: "#ffe08a" });
  for (const x of [-0.64, 0.64]) for (const r of [0.75, 0.42]) b.add(new THREE.TorusGeometry(r, 0.05, 3, 9), "#c9973c", { p: [x, 0.9, 0], r: [0, PI / 2, 0] });
  return b.merge();
}

/** White stone, tinted where the hills are ochre. */
export function stone() {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + sin(p.getY(i) * 9) * 0.14), p.getY(i) * 0.7, p.getZ(i) * (1 + cos(p.getX(i) * 7) * 0.16));
  g.computeVertexNormals();
  return new Build().add(g, "#d8c4a0", { p: [0, 0.25, 0], to: "#fff8e8" }).add(g, "#cdb893", { p: [0.95, 0.05, 0.4], s: 0.45, r: [0, 1, 0.3], to: "#fff3dc" }).merge();
}

/** Thyme, broom and rosemary. */
export function scrub() {
  const b = new Build().add(egg, "#7f9f62", { p: [0, 0.28, 0], s: [0.62, 0.45, 0.55], to: "#b9cb84" }).add(pea, "#6f935c", { p: [0.55, 0.18, 0.2], s: [0.42, 0.34, 0.42], to: "#a9c27a" });
  const flower = new THREE.TetrahedronGeometry(1);
  for (let i = 0; i < 6; i++) b.add(flower, i % 2 ? "#d9bcff" : "#fff6e0", { p: [cos(i * 1.9) * 0.42 + 0.1, 0.62 - (i % 3) * 0.09, sin(i * 1.9) * 0.34], s: 0.12 });
  return b.merge();
}

export function poppies() {
  const f = new Facets();
  const [stem, red, light, heart] = ["#7fa65a", "#ff5a3c", "#ff8763", "#4a2f3a"].map((hex) => new THREE.Color(hex));
  for (let i = 0; i < 5; i++) {
    const [x, z, h] = [cos(i * 2.2) * 0.55, sin(i * 2.2) * 0.5, 0.5 + (i % 3) * 0.12];
    const at = (k: number, r: number, y: number): [number, number, number] => [x + cos(k * 1.257 + i) * r, y, z + sin(k * 1.257 + i) * r];
    f.tri([x - 0.03, 0, z], [x + 0.03, 0, z], [x, h, z], () => stem);
    for (let k = 0; k < 5; k++) f.tri([x, h - 0.06, z], at(k + 1, 0.22, h + 0.1), at(k, 0.22, h + 0.1), () => (k % 2 ? light : red)).tri([x, h - 0.06, z], at(k, 0.22, h + 0.1), at(k + 1, 0.22, h + 0.1), () => red);
    f.tri(at(0, 0.08, h + 0.05), at(3.4, 0.08, h + 0.05), at(1.7, 0.08, h + 0.05), () => heart);
  }
  return f.merge();
}

/** A stack of ochre earth, cut by the rain. */
export function ochre() {
  const random = seeded(77);
  const [n, rings] = [13, 7];
  const f = new Facets();
  const bands = ["#c9552f", "#e07a3c", "#f0a350", "#f7c56e", "#e98d49", "#f9d58c", "#f3b45f"].map((hex) => new THREE.Color(hex));
  const ribs = Array.from({ length: n }, (_, i) => (i % 2 ? 0.78 : 1.08) * (0.88 + random() * 0.24));
  const tops = Array.from({ length: n }, () => 0.82 + random() * 0.3);
  const at = Array.from({ length: rings + 1 }, (_, r) => ribs.map((rib, i) => {
    const t = r / rings;
    const wide = (1.25 - t ** 0.8 * 0.42) * (1 + (rib - 1) * (1 - t * 0.35)) * (t === 1 ? 0.8 : 1);
    const a = (i / n) * PI * 2;
    return [cos(a) * wide * 1.3, t * 3.4 * (t > 0.7 ? tops[i] : 1) - 0.4, sin(a) * wide] as [number, number, number];
  }));
  for (let r = 0; r < rings; r++) for (let i = 0; i < n; i++) f.quad(at[r][i], at[r + 1][i], at[r + 1][(i + 1) % n], at[r][(i + 1) % n], () => bands[r].clone().lerp(bands[(r + 1) % 7], random() * 0.5));
  for (let i = 0; i < n; i++) f.tri(at[rings][(i + 1) % n], at[rings][i], [0, 3.5, 0], () => bands[5]);
  return f.merge();
}

/** A farmhouse far away on a hill, with its own two cypresses. */
export function hamlet(house: THREE.BufferGeometry) {
  const tree = cypress();
  return join(house, placed(house, { p: [3.6, -0.3, -1.4], r: [0, 1.3, 0], s: 0.72 }), placed(tree, { p: [-3.2, -0.3, 0.4], s: 1.05 }), placed(tree, { p: [-4.1, -0.3, -0.6], s: 0.85 }));
}

export function hives() {
  const b = new Build();
  [["#7fc7c4", 0], ["#f7b8c4", 1.4], ["#ffe08a", 2.8]].forEach(([hue, x]) => {
    b.add(box, hue as string, { p: [x as number, 0.5, 0], s: [0.8, 0.7, 0.7] }).add(box, "#fff6e0", { p: [x as number, 0.92, 0], s: [0.95, 0.14, 0.85] }).add(box, "#6b4a33", { p: [x as number, 0.28, 0.37], s: [0.4, 0.07, 0.04] });
  });
  return b.merge();
}
