import * as THREE from "three";
import { Build, seeded } from "./kit";
import { clump, join, leaves, orb, shape } from "./shapes";

/** Everything that grows, made once and stamped all over the island. */

const random = seeded(41);

/** A trunk that spreads into roots, so trees stand in the ground rather than on it. */
function trunk(height: number, low = "#6f452c", high = "#a5744b") {
  const rings = [[-0.06, 0.46], [0.05, 0.33], [0.2, 0.225], [0.5, 0.17], [0.85, 0.15], [1, 0.19]];
  const around = 10;
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const [a, b] = [new THREE.Color(low), new THREE.Color(high)];
  const mixed = new THREE.Color();
  rings.forEach(([t, r], j) => {
    for (let i = 0; i < around; i++) {
      const angle = (i / around) * Math.PI * 2;
      const root = 1 + (i % 2 ? -0.24 : 0.24) * Math.max(0, 1 - t * 3.2);
      position.push(Math.cos(angle) * r * root + Math.sin(t * 2.4) * 0.05, t * height, Math.sin(angle) * r * root);
      mixed.copy(a).lerp(b, Math.min(1, t * 1.5) * (i % 2 ? 0.75 : 1)).toArray(colour, colour.length);
      if (j) {
        const [p, q] = [(j - 1) * around + i, (j - 1) * around + ((i + 1) % around)];
        index.push(p, p + around, q, q, p + around, q + around);
      }
    }
  });
  return shape(position, null, colour, index);
}

type Crown = Parameters<typeof clump>[0];
const CROWNS: Crown[] = [
  [[0, 2.28, 0, 0.68], [-0.62, 1.78, 0.2, 0.56], [0.64, 1.84, 0.12, 0.55], [0.08, 1.62, 0.58, 0.53], [-0.3, 2.12, -0.42, 0.5], [0.42, 2.26, 0.34, 0.42], [-0.36, 2.3, 0.4, 0.4], [0.1, 1.62, -0.5, 0.5]],
  [[0.12, 2.42, 0, 0.6], [-0.5, 2.02, 0.26, 0.56], [0.58, 1.92, 0.2, 0.5], [-0.1, 1.6, 0.52, 0.5], [0.3, 1.66, -0.44, 0.55], [-0.66, 1.62, -0.12, 0.44], [0.2, 2.1, 0.5, 0.42]],
];

function broad(crown: Crown, low: string, high: string, dark: string, dabs: string[], fruit?: string) {
  const top = clump(crown, { detail: 5, low, high, dark, core: [0, 1.9, 0] });
  const parts = [trunk(1.45), top, leaves(top, 14, 0.1, dabs, random)];
  if (fruit) {
    const b = new Build();
    for (const [x, y, z] of [[-0.62, 1.48, 0.66], [0.52, 1.62, 0.6], [0.02, 1.36, 1.02], [0.36, 2.42, 0.68], [-0.42, 2.12, 0.74], [1.1, 1.72, 0.1], [-1.1, 1.62, 0.1]]) b.add(orb(1), "#d8402f", { p: [x, y, z], s: 0.125, to: fruit });
    parts.push(b.merge());
  }
  return join(...parts);
}

/** Drooping skirts with a ragged hem, one over the other. */
function pine() {
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const [dark, mid, tip] = ["#1f6b52", "#38966a", "#7ccf8b"].map((c) => new THREE.Color(c));
  const mixed = new THREE.Color();
  const around = 16;
  [[0.72, 1.12, 0.98], [1.3, 0.93, 0.94], [1.85, 0.72, 0.86], [2.36, 0.48, 0.84]].forEach(([y, r, h], layer) => {
    const base = position.length / 3;
    // Apex, a shoulder, the hem, then back under it.
    for (const [ring, k, up] of [[0, 0.04, 1], [1, 0.52, 0.42], [2, 1, 0], [3, 0.4, 0.1]]) {
      for (let i = 0; i < around; i++) {
        const out = i % 2 ? 1 : 0.8;
        const a = ((i + layer * 0.6) / around) * Math.PI * 2;
        const radius = r * k * (ring === 2 ? out : 1);
        position.push(Math.cos(a) * radius, y + h * up - (ring === 2 && i % 2 ? 0.09 : 0), Math.sin(a) * radius);
        mixed.copy(ring === 3 ? dark : mid).lerp(ring === 2 && i % 2 ? tip : dark, ring === 0 ? 0.45 : ring === 2 ? 0.8 : ring === 1 ? 0.12 : 0).toArray(colour, colour.length);
        if (ring) {
          const [p, q] = [base + (ring - 1) * around + i, base + (ring - 1) * around + ((i + 1) % around)];
          index.push(p, q, p + around, q, q + around, p + around);
        }
      }
    }
  });
  return join(trunk(1.05), shape(position, null, colour, index.map((_, i) => index[i - (i % 3) + [0, 2, 1][i % 3]])));
}

const BUSH: Crown = [[0, 0.3, 0, 0.42], [-0.4, 0.2, 0.05, 0.32], [0.4, 0.22, 0.02, 0.33], [0.08, 0.18, 0.3, 0.3]];
function bush(low: string, high: string, dark: string, dabs: string[], flower?: string) {
  const top = clump(BUSH, { detail: 3, low, high, dark, core: [0, 0.2, 0], flat: -0.04 });
  const parts = [top, leaves(top, 7, 0.085, dabs, random)];
  if (flower) {
    const b = new Build();
    for (const [x, y, z] of [[-0.4, 0.42, 0.24], [0.1, 0.36, 0.56], [0.46, 0.46, 0.2], [0.02, 0.7, 0.14], [-0.14, 0.5, 0.36], [0.3, 0.6, 0.24]]) b.add(orb(0), flower, { p: [x, y, z], s: 0.07 });
    parts.push(b.merge());
  }
  return join(...parts);
}

/** A flat petal or blade: two triangles seen from both sides. */
const blade = (tip: THREE.Vector3Tuple, width: number, low: string, high: string, bend = 0.5) => {
  const [x, y, z] = tip;
  const length = Math.hypot(x, z) || 1;
  const [px, pz] = [(-z / length) * width, (x / length) * width];
  const [a, b] = [new THREE.Color(low), new THREE.Color(high)];
  const m = a.clone().lerp(b, 0.5);
  const [mx, my, mz] = [x * bend, y * 0.62, z * bend];
  return shape(
    [-px * 0.7, 0, -pz * 0.7, px * 0.7, 0, pz * 0.7, mx - px, my, mz - pz, mx + px, my, mz + pz, x, y, z],
    [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    [...a.toArray(), ...a.toArray(), ...m.toArray(), ...m.toArray(), ...b.toArray()],
    [0, 1, 3, 0, 3, 2, 2, 3, 4, 0, 3, 1, 0, 2, 3, 2, 4, 3],
  );
};
const tuft = (n: number, height: number, spread: number, low: string, high: string) =>
  join(...Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + i * 0.7;
    const s = spread * (0.6 + (i % 3) * 0.3);
    return blade([Math.cos(a) * s, height * (0.72 + ((i * 5) % 4) * 0.12), Math.sin(a) * s], 0.032, low, high, 0.35);
  }));

const petals = (n: number, size: number, y: number, cup: number, width = 0.42) => {
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const s = position.length / 3;
    for (const [u, v, up] of [[0.12, 0, 0], [0.62, width, 0.45], [1, 0, 1], [0.62, -width, 0.45]]) position.push((Math.cos(a) * u - Math.sin(a) * v) * size, y + up * cup, (Math.sin(a) * u + Math.cos(a) * v) * size);
    index.push(s, s + 1, s + 2, s, s + 2, s + 3, s, s + 2, s + 1, s, s + 3, s + 2);
  }
  // White takes the tint of each copy.
  return shape(position, position.map((_, i) => (i % 3 === 1 ? 1 : 0)), position.map(() => 1), index);
};
const stem = (h: number) => new Build().add(new THREE.CylinderGeometry(0.014, 0.02, h, 3, 1, true), "#3f8f41", { p: [0, h / 2, 0], to: "#6cb556" }).merge();
const eye = (y: number, r: number, colour: string) => new Build().add(orb(0), colour, { p: [0, y, 0], s: [r, r * 0.7, r] }).merge();

export function plants() {
  const green = ["#a4e07a", "#8fd46a", "#76c25f"];
  return {
    fruit: CROWNS.map((c) => broad(c, "#3d9a52", "#8fd868", "#22744a", green, "#ff7a55")),
    blossom: CROWNS.map((c) => broad(c, "#ee8fb1", "#ffdbe4", "#c9628f", ["#ffe6ed", "#ffc9d8", "#f3a0bc"])),
    pine: pine(),
    /** Stand-ins that only throw shadows */
    rough: {
      fruit: CROWNS.map((c) => join(trunk(1.45), clump(c, { detail: 2, low: "#fff", high: "#fff", dark: "#fff", core: [0, 1.9, 0] }))),
      pine: new Build().add(new THREE.ConeGeometry(0.95, 1.1, 8), "#fff", { p: [0, 1.2, 0] }).add(new THREE.ConeGeometry(0.72, 1.9, 8), "#fff", { p: [0, 2.2, 0] }).add(new THREE.CylinderGeometry(0.16, 0.3, 0.8, 5), "#fff", { p: [0, 0.4, 0] }).merge(),
      bush: clump(BUSH, { detail: 1, low: "#fff", high: "#fff", dark: "#fff", core: [0, 0.2, 0], flat: 0 }),
    },
    bush: bush("#3f9a50", "#8ed467", "#26764a", green),
    roses: bush("#3f9a50", "#7fc860", "#26764a", green, "#ff8fb3"),
    hydrangea: bush("#5b9f63", "#9bd07b", "#2f7a52", ["#a9c4ff", "#c9b6ff", "#e2d4ff"], "#b7a6f5"),
    tuft: tuft(7, 0.34, 0.2, "#3f9a48", "#a5e077"),
    reed: tuft(8, 0.62, 0.26, "#7fae5a", "#e6dc93"),
    daisy: join(stem(0.24), tuft(3, 0.13, 0.11, "#3f9a48", "#8fd46a"), petals(7, 0.092, 0.24, 0.014, 0.36), eye(0.252, 0.027, "#ffcf4d")),
    tulip: join(stem(0.3), tuft(3, 0.22, 0.1, "#3f9a48", "#8fd46a"), petals(4, 0.075, 0.27, 0.13, 0.62)),
    cluster: join(stem(0.2), petals(5, 0.07, 0.2, 0.03, 0.5), petals(4, 0.05, 0.25, 0.03, 0.5)),
    petal: petals(1, 0.1, 0.018, 0.012),
    stone: clump([[0, 0.08, 0, 0.3], [0.2, 0.06, 0.06, 0.2], [-0.16, 0.05, 0.1, 0.18]], { detail: 2, low: "#8f97a3", high: "#dde1e4", dark: "#737c8c", core: [0, 0.05, 0], flat: -0.05 }),
  };
}
export type Plants = ReturnType<typeof plants>;
