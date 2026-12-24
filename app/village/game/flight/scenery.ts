import * as THREE from "three";
import { bent, Build, glow } from "../kit";
import { clump, orb, slab } from "../shapes";
import type { RegionId } from "./course";
import type { Danger } from "./rules";

const ball = orb(3);
const small = orb(1);
const cone = new THREE.ConeGeometry(1, 1, 14);
const tube = (a: number, b: number, h: number, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
const pill = (r: number, h: number) => new THREE.CapsuleGeometry(r, h, 3, 8);
const torus = (r: number, t: number, a = 9, b = 26) => new THREE.TorusGeometry(r, t, a, b);
const heart = (depth: number) =>
  new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(0, -0.3).bezierCurveTo(-0.5, 0.05, -0.32, 0.4, 0, 0.17).bezierCurveTo(0.32, 0.4, 0.5, 0.05, 0, -0.3), { depth, bevelEnabled: false, curveSegments: 8 });
const { PI } = Math;
/** Everything looks back at the plane, which comes from -z. */
const BACK: [number, number, number] = [0, PI, 0];

/** An engagement ring, big enough to fly through. */
const ring = () =>
  new Build()
    .add(torus(1.25, 0.1, 8, 34), "#ffb52e", { to: "#ffe58a" })
    .add(new THREE.OctahedronGeometry(0.34), "#bff4ff", { p: [0, 1.62, 0], s: [1, 0.85, 1], to: "#ffffff" })
    .add(tube(0.2, 0.12, 0.14, 8), "#ffcf4d", { p: [0, 1.36, 0] })
    .merge();
const coupe = () =>
  new Build()
    .add(tube(0.29, 0.1, 0.22, 14), "#ffc545", { p: [0, 0.18, 0], to: "#fff3b0" })
    .add(tube(0.025, 0.025, 0.28, 6), "#fff8e4", { p: [0, -0.06, 0] })
    .add(tube(0.15, 0.15, 0.03, 12), "#fff8e4", { p: [0, -0.2, 0] })
    .merge();
const plaster = () =>
  new Build()
    .add(slab(1.5, 0.5, 0.14, 0.07), "#ffc48f", { r: [0, 0, 0.7] })
    .add(slab(1.5, 0.5, 0.13, 0.07), "#ffd2a6", { r: [0, 0, -0.7] })
    .add(slab(0.46, 0.46, 0.18, 0.05), "#fff8ec", { r: [0, 0, 0.7] })
    .add(heart(0.06), "#ef5a48", { p: [0, 0, 0.1], s: 0.5 })
    .add(heart(0.06), "#ef5a48", { p: [0, 0, -0.16], s: 0.5 })
    .merge();
const flower = (b: Build, colour: string, [x, y, z]: number[], s = 1) => {
  for (let k = 0; k < 5; k++) b.add(small, colour, { p: [x + Math.cos(k * 1.257) * 0.09 * s, y + Math.sin(k * 1.257) * 0.09 * s, z], s: [0.085 * s, 0.085 * s, 0.05 * s] });
  b.add(small, "#e8892b", { p: [x, y, z - 0.03 * s], s: 0.055 * s });
};
/** Flowers all the way round: the border between two regions. */
const gate = () => {
  const b = new Build();
  const R = 5.1;
  b.add(torus(R, 0.2, 7, 60), "#4fa054", { to: "#86cf68" });
  const tints = ["#ffffff", "#ff9ec4", "#ffd24a", "#ffffff", "#ff7f6b", "#ffc3d9"];
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * PI * 2;
    const r = R + Math.sin(i * 2.4) * 0.2;
    b.add(small, i % 2 ? "#5fae58" : "#79c566", { p: [Math.cos(a) * r, Math.sin(a) * r, 0.05], s: [0.36, 0.36, 0.3] });
    flower(b, tints[i % tints.length], [Math.cos(a + 0.07) * (r + 0.06), Math.sin(a + 0.07) * (r + 0.06), -0.3], 2.1 + Math.sin(i * 1.7) * 0.5);
  }
  // A bow at the very top, where everybody looks.
  for (const x of [-1, 1]) {
    b.add(ball, "#ef5a48", { p: [x * 0.62, R + 0.15, -0.35], s: [0.6, 0.36, 0.2], r: [0, 0, x * 0.35], to: "#ff8a72" });
    b.add(slab(0.26, 1.2, 0.08, 0.03), "#ef5a48", { p: [x * 0.34, R - 0.6, -0.4], r: [0, 0, x * 0.32] });
  }
  b.add(ball, "#ff8a72", { p: [0, R + 0.1, -0.45], s: [0.24, 0.26, 0.2] });
  return b.merge();
};

/** Heart-shaped hot-air balloons, let go by a very enthusiastic decorator. */
const balloon = () => {
  const b = new Build();
  b.add(ball, "#e8413a", { p: [0, 0.18, 0], s: [0.95, 1.02, 0.95], to: "#ff8a72" }).add(cone, "#d2342f", { p: [0, -0.82, 0], r: [PI, 0, 0], s: [0.62, 0.62, 0.62] });
  for (const side of [-1, 1]) b.add(heart(0.1), "#fff3da", { p: [0, 0.22, side * 0.9 - (side < 0 ? 0.1 : 0)], s: 1.35 });
  b.add(torus(0.5, 0.05, 5, 18), "#ffd24a", { p: [0, -0.66, 0], r: [PI / 2, 0, 0] });
  b.add(slab(0.46, 0.34, 0.46, 0.06), "#a9713f", { p: [0, -1.4, 0], to: "#c98f55" }).add(slab(0.52, 0.08, 0.52, 0.03), "#ffe0ae", { p: [0, -1.22, 0] });
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) b.add(tube(0.014, 0.014, 0.4, 4), "#fff3da", { p: [x, -1.05, z] });
  return b.merge();
};
/** A seagull who has already been to the buffet. */
const gull = () => {
  const b = new Build();
  b.add(ball, "#ffffff", { s: [0.25, 0.23, 0.54], to: "#f4f7fb" }).add(ball, "#ffffff", { p: [0, 0.18, 0.46], s: 0.21 }).add(cone, "#ffa53a", { p: [0, 0.14, 0.72], r: [PI / 2, 0, 0], s: [0.08, 0.28, 0.08] });
  b.add(slab(0.26, 0.05, 0.32, 0.02), "#cfd6e2", { p: [0, 0.04, -0.58] });
  for (const x of [-1, 1]) b.add(small, "#2d2320", { p: [x * 0.13, 0.24, 0.58], s: 0.045 });
  // The canapé it is leaving with
  b.add(slab(0.26, 0.08, 0.2, 0.02), "#e2ab5f", { p: [0, 0.06, 0.9] }).add(small, "#ff7f6b", { p: [0, 0.13, 0.9], s: [0.1, 0.05, 0.08] }).add(small, "#7cc46a", { p: [0.05, 0.17, 0.9], s: 0.03 });
  return b.merge();
};
/** White, so that each bird can tint its own. */
const wing = () => new Build().add(ball, "#dfe6f0", { p: [0.5, 0, 0], s: [0.6, 0.05, 0.25], to: "#ffffff" }).add(ball, "#6b7286", { p: [1.02, 0, -0.05], s: [0.22, 0.045, 0.15] }).merge();
/** Paris sends its regulars. They have come for the rice. */
const pigeon = () => {
  const b = new Build();
  b.add(ball, "#8fa0d0", { s: [0.33, 0.31, 0.5], to: "#c3cff0" }).add(ball, "#5fc7a8", { p: [0, 0.2, 0.34], s: [0.2, 0.24, 0.2], to: "#d58fd8" }).add(ball, "#aab8e6", { p: [0, 0.44, 0.44], s: 0.21 });
  b.add(cone, "#ffb35a", { p: [0, 0.4, 0.68], r: [PI / 2, 0, 0], s: [0.06, 0.18, 0.06] }).add(slab(0.32, 0.06, 0.4, 0.02), "#6f7fb4", { p: [0, 0.02, -0.55] });
  for (const x of [-1, 1]) b.add(small, "#ffffff", { p: [x * 0.16, 0.5, 0.52], s: 0.075 }).add(small, "#e8433a", { p: [x * 0.2, 0.5, 0.55], s: 0.045 }).add(tube(0.025, 0.025, 0.2, 4), "#ff8a72", { p: [x * 0.12, -0.34, -0.1] });
  return b.merge();
};
/** The photographer's drone. It wants one more, just in case. */
const drone = () => {
  const b = new Build();
  b.add(slab(0.72, 0.3, 0.72, 0.12), "#7a86c0", { to: "#c3ccf4" }).add(ball, "#262a42", { p: [0, -0.12, -0.4], s: 0.21 }).add(ball, "#8fe6ff", { p: [0, -0.12, -0.55], s: 0.12 });
  b.add(slab(0.3, 0.14, 0.12, 0.03), "#fff8e0", { p: [0, 0.2, -0.36] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(slab(0.62, 0.07, 0.1, 0.03), "#8f9ad2", { p: [x * 0.44, 0.06, z * 0.44], r: [0, x * z * -0.78, 0] }).add(tube(0.37, 0.37, 0.03, 16), "#e6ecff", { p: [x * 0.7, 0.17, z * 0.7] }).add(tube(0.06, 0.06, 0.14, 6), "#ffcf4d", { p: [x * 0.7, 0.17, z * 0.7] });
  return b.merge();
};

/** The cork, riding on a head of foam. */
const cork = () => {
  const b = new Build().add(tube(0.27, 0.27, 0.34, 14), "#d9a968", { p: [0, 0.22, 0] }).add(ball, "#c98f4c", { p: [0, 0.48, 0], s: [0.38, 0.24, 0.38], to: "#eac592" }).add(tube(0.29, 0.29, 0.06, 14), "#ffcf4d", { p: [0, 0.36, 0] });
  for (let i = 0; i < 9; i++) b.add(ball, "#ffeeb8", { p: [Math.cos(i * 2.4) * 0.34, -0.12 - (i % 3) * 0.16, Math.sin(i * 2.4) * 0.3], s: 0.24 + (i % 3) * 0.05, to: "#ffffff" });
  return b.merge();
};
/** One unit of fountain, stretched to the height it needs. */
const jet = () => {
  const edge = Array.from({ length: 19 }, (_, i) => new THREE.Vector2(0.2 + Math.sin(i * 1.4) * 0.055 + (i / 18) * 0.1, i / 18));
  return new Build().add(new THREE.LatheGeometry(edge, 10), "#ffd873", { to: "#fffbe9" }).merge();
};
const bottle = () =>
  new Build()
    .add(tube(0.46, 0.46, 1.05, 16), "#2a7350", { p: [0, 0.52, 0], to: "#3f9a68" })
    .add(ball, "#3f9a68", { p: [0, 1.04, 0], s: [0.46, 0.42, 0.46] })
    .add(tube(0.17, 0.24, 0.55, 14), "#3f9a68", { p: [0, 1.52, 0] })
    .add(tube(0.2, 0.22, 0.4, 12), "#ffc53d", { p: [0, 1.68, 0], to: "#ffe58a" })
    .add(torus(0.2, 0.05, 6, 14), "#ffe58a", { p: [0, 1.88, 0], r: [PI / 2, 0, 0] })
    .add(tube(0.475, 0.475, 0.5, 16), "#fff3da", { p: [0, 0.55, 0] })
    .add(heart(0.05), "#ef5a48", { p: [0, 0.55, -0.47], r: BACK, s: 0.75 })
    .merge();

const boule = () => {
  const b = new Build().add(ball, "#5f6c8c", { s: 0.52, to: "#dfe8f6" });
  for (const [x, z] of [[0, 0], [PI / 2, 0], [0, PI / 2]]) b.add(torus(0.515, 0.02, 4, 28), "#39435f", { r: [x, 0, z] });
  return b.merge();
};
const dot = () => new Build().add(small, "#ffffff", { s: 0.11 }).merge();

/** Cable car, just married: empty but for a very large cheese. */
const cabin = () => {
  const b = new Build();
  b.add(slab(1.55, 1.25, 1.15, 0.2), "#d93b34", { to: "#f4685a" }).add(slab(1.6, 0.18, 1.2, 0.05), "#fff3da", { p: [0, -0.24, 0] }).add(slab(1.3, 0.14, 0.95, 0.05), "#fff3da", { p: [0, 0.66, 0] });
  for (const x of [-0.37, 0.37]) b.add(slab(0.6, 0.5, 1.19, 0.08), "#8fd8f2", { p: [x, 0.16, 0], to: "#dff8ff" });
  for (const x of [-1, 1]) b.add(slab(0.03, 0.5, 0.75, 0.01), "#bdeaf8", { p: [x * 0.78, 0.16, 0] });
  b.add(tube(0.26, 0.26, 0.16, 14), "#ffc545", { p: [0.36, 0.05, -0.56] }).add(heart(0.05), "#ef5a48", { p: [0, -0.24, -0.62], r: BACK, s: 0.55 });
  b.add(slab(0.09, 0.95, 0.09, 0.02), "#5b6a8a", { p: [0, 1.12, 0] }).add(slab(0.7, 0.12, 0.14, 0.04), "#5b6a8a", { p: [0, 1.58, 0] });
  for (const x of [-0.24, 0.24]) b.add(tube(0.12, 0.12, 0.1, 10), "#ffcf4d", { p: [x, 1.66, 0], r: [PI / 2, 0, 0] });
  return b.merge();
};
/** The cable and the two masts that hold it, clear of the way. */
const cable = () => {
  const b = new Build().add(tube(0.045, 0.045, 15.4, 5), "#51607e", { r: [0, 0, PI / 2] });
  for (const x of [-1, 1]) b.add(tube(0.16, 0.34, 15, 8), "#c8553f", { p: [x * 7.7, -7.3, 0], to: "#f08a5f" }).add(slab(1.3, 0.2, 0.3, 0.06), "#fff3da", { p: [x * 7.7, 0.1, 0] });
  return b.merge();
};
/** A whole reblochon that slipped off the buffet, rolling on its edge. */
const cheese = () => {
  const b = new Build();
  b.add(tube(0.92, 0.92, 0.62, 26), "#f0a43c", { r: [0, 0, PI / 2] });
  for (const x of [-1, 1]) {
    b.add(torus(0.84, 0.1, 6, 26), "#e08a2c", { p: [x * 0.27, 0, 0], r: [0, PI / 2, 0] }).add(tube(0.8, 0.8, 0.04, 26), "#ffe08a", { p: [x * 0.33, 0, 0], r: [0, 0, PI / 2] }).add(heart(0.03), "#ef5a48", { p: [x * 0.35, 0, 0], r: [0, (x * PI) / 2, 0], s: 1 });
  }
  // Stripes across the rind, so that one sees it roll.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * PI * 2;
    b.add(slab(0.5, 0.05, 0.26, 0.02), "#fff0c0", { p: [0, Math.sin(a) * 0.92, Math.cos(a) * 0.92], r: [PI / 2 - a, 0, 0] });
  }
  return b.merge();
};

/** Late replies to the invitation, folded and sent back by air. */
const paper = () => {
  const sheet = (points: number[][]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([...points, points[0], points[2], points[1]].flat(), 3));
    g.computeVertexNormals();
    return g;
  };
  const b = new Build();
  for (const x of [-1, 1]) {
    b.add(sheet([[0, 0.02, 0.95], [x * 0.86, 0.2, -0.62], [x * 0.1, 0.06, -0.62]]), "#ffffff");
    b.add(sheet([[0, 0.02, 0.95], [x * 0.1, 0.06, -0.62], [0, -0.42, -0.55]]), "#d7dcf2");
    b.add(sheet([[x * 0.5, 0.135, 0.05], [x * 0.88, 0.215, -0.66], [x * 0.7, 0.18, -0.64]]), "#ff7f6b");
  }
  b.add(heart(0.03), "#ef5a48", { p: [0.42, 0.17, -0.32], r: [-PI / 2, 0.2, 0], s: 0.5 }).add(heart(0.03), "#ef5a48", { p: [-0.42, 0.17, -0.32], r: [-PI / 2, -0.2, 0], s: 0.5 });
  return b.merge();
};
/** Was not on the guest list, and knows it. */
const storm = () => {
  const cloud = clump([[0, 0.1, 0, 0.72], [-0.72, -0.05, 0, 0.52], [0.72, -0.05, 0, 0.52], [-0.36, 0.45, 0.05, 0.5], [0.4, 0.5, 0.05, 0.46], [0, -0.1, -0.2, 0.6], [1.12, -0.18, 0, 0.32], [-1.12, -0.18, 0, 0.32]], { detail: 7, low: "#5d5a92", high: "#a9a4dc", dark: "#454075", flat: -0.42 });
  const b = new Build();
  for (const x of [-1, 1]) {
    b.add(ball, "#ffffff", { p: [x * 0.3, 0.12, -0.72], s: [0.17, 0.2, 0.1] }).add(small, "#2d2350", { p: [x * 0.26, 0.09, -0.81], s: [0.08, 0.1, 0.05] });
    b.add(slab(0.46, 0.12, 0.12, 0.04), "#38336a", { p: [x * 0.31, 0.34, -0.76], r: [0, 0, x * 0.42] });
  }
  b.add(torus(0.17, 0.045, 5, 12), "#38336a", { p: [0, -0.3, -0.72], s: [1, 0.7, 1] });
  return merge(cloud, b.merge());
};
const merge = (...parts: THREE.BufferGeometry[]) => {
  const all = new THREE.BufferGeometry();
  const index: number[] = [];
  const data: Record<string, number[]> = { position: [], normal: [], color: [] };
  for (const g of parts) {
    const from = data.position.length / 3;
    for (let i = 0; i < g.index!.count; i++) index.push(g.index!.getX(i) + from);
    for (const key of Object.keys(data)) for (const n of g.attributes[key].array) data[key].push(n);
  }
  for (const key of Object.keys(data)) all.setAttribute(key, new THREE.Float32BufferAttribute(data[key], 3));
  return all.setIndex(index);
};
/** One unit of lightning, stretched from the cloud to the ground. */
const bolt = () => {
  const zig = [[0.1, 1], [-0.16, 0.7], [0.04, 0.68], [-0.2, 0.36], [0.02, 0.35], [-0.06, 0]];
  const zag = [[0.12, 0.4], [-0.02, 0.42], [0.2, 0.74], [0.02, 0.75], [0.34, 1]];
  const shape = new THREE.Shape([...zig, ...zag].map(([x, y]) => new THREE.Vector2(x * 1.7, y)));
  return new Build().add(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }), "#ffb800", { to: "#ffe14a" }).merge();
};

const bouquet = () => {
  const b = new Build();
  // Stems fanned out below a white ribbon, flowers above
  for (let i = 0; i < 6; i++) b.add(tube(0.025, 0.025, 0.5, 5), "#4e9f46", { p: [Math.cos(i * 1.05) * 0.1, -0.32, Math.sin(i * 1.05) * 0.1], r: [Math.sin(i * 1.05) * -0.4, 0, Math.cos(i * 1.05) * 0.4] });
  b.add(tube(0.13, 0.13, 0.12, 12), "#ffffff", { p: [0, -0.16, 0] }).add(ball, "#5fae58", { p: [0, 0.04, 0], s: [0.42, 0.18, 0.42], to: "#8fd46a" });
  ["#ffffff", "#ff7f9f", "#ffffff", "#ff5f7a", "#ffd24a", "#ffffff", "#ff9ec4"].forEach((c, i) => {
    const [x, y, z] = i ? [Math.cos(i * 1.05) * 0.3, 0.15, Math.sin(i * 1.05) * 0.3] : [0, 0.27, 0];
    for (let k = 0; k < 5; k++) b.add(small, c, { p: [x + Math.cos(k * 1.257) * 0.09, y, z + Math.sin(k * 1.257) * 0.09], s: [0.085, 0.05, 0.085] });
    b.add(small, "#e8892b", { p: [x, y + 0.03, z], s: 0.055 });
  });
  return b.merge();
};

/** Somebody waving with both arms, feet at 0. */
const body = (b: Build, fur: string, ears: "long" | "sharp" | "round", shirt?: string) => {
  b.add(ball, shirt ?? fur, { p: [0, 0.5, 0], s: [0.37, 0.44, 0.33] }).add(ball, fur, { p: [0, 1.2, 0], s: [0.57, 0.51, 0.5] }).add(ball, "#fffaf0", { p: [0, 1.06, -0.36], s: [0.24, 0.17, 0.18] });
  for (const x of [-1, 1]) {
    b.add(ball, fur, { p: [x * 0.19, 0.09, -0.08], s: [0.16, 0.12, 0.22] });
    b.add(small, "#2d2320", { p: [x * 0.22, 1.25, -0.45], s: [0.065, 0.095, 0.05] }).add(small, "#ff9d8c", { p: [x * 0.36, 1.08, -0.38], s: [0.1, 0.055, 0.05] });
    b.add(pill(0.105, 0.52), fur, { p: [x * 0.55, 1.03, 0], r: [0, 0, -x * 0.55] });
    if (ears === "long") b.add(ball, fur, { p: [x * 0.2, 1.88, 0], s: [0.13, 0.42, 0.1], r: [0, 0, -x * 0.12] }).add(ball, "#ffb9c4", { p: [x * 0.2, 1.88, -0.06], s: [0.07, 0.3, 0.06], r: [0, 0, -x * 0.12] });
    if (ears === "sharp") b.add(cone, fur, { p: [x * 0.33, 1.7, 0], s: [0.19, 0.38, 0.12], r: [0, 0, -x * 0.25] });
    if (ears === "round") b.add(ball, fur, { p: [x * 0.41, 1.6, 0], s: [0.19, 0.19, 0.12] });
  }
  return b.add(small, "#3a2a26", { p: [0, 1.13, -0.53], s: [0.07, 0.05, 0.05] }).add(small, "#e8606a", { p: [0, 0.99, -0.5], s: [0.09, 0.06, 0.05] });
};
const rabbit = () => {
  const b = body(new Build(), "#fff6ea", "long");
  flower(b, "#ff7f9f", [0.36, 1.58, -0.3], 1.4);
  return b.merge();
};
const fox = () => {
  const b = body(new Build(), "#f0a052", "sharp");
  for (const x of [-1, 1]) b.add(cone, "#3a62c4", { p: [x * 0.13, 0.78, -0.33], r: [0, 0, (x * PI) / 2], s: [0.1, 0.2, 0.07] });
  return b.merge();
};
const bear = () => body(new Build(), "#a9774f", "round").add(cone, "#4fc3b8", { p: [0, 1.88, 0], s: [0.24, 0.5, 0.24], to: "#ffe58a" }).add(small, "#ffffff", { p: [0, 2.15, 0], s: 0.09 }).merge();
/** He has been told it is only a friendly match. */
const player = () => {
  const b = body(new Build(), "#c9a583", "round", "#ffffff");
  for (const y of [0.36, 0.52, 0.68]) b.add(torus(0.34, 0.035, 5, 18), "#3a62c4", { p: [0, y, 0], r: [PI / 2, 0, 0] });
  return b.add(ball, "#33477e", { p: [0.06, 1.66, 0], s: [0.55, 0.15, 0.5] }).add(small, "#33477e", { p: [0.06, 1.83, 0], s: 0.06 }).merge();
};

// Where people wait for a bouquet, one place for each region.
const float = () => {
  const b = new Build().add(torus(0.74, 0.27, 9, 22), "#ff7f9f", { p: [0, 0.1, 0], r: [PI / 2, 0, 0], to: "#ffa9bf" });
  for (let i = 0; i < 4; i++) b.add(ball, "#ffffff", { p: [Math.cos(i * 1.571 + 0.4) * 0.74, 0.12, Math.sin(i * 1.571 + 0.4) * 0.74], s: [0.2, 0.285, 0.2] });
  return b.merge();
};
const picnic = () => {
  const b = new Build();
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) b.add(slab(0.48, 0.05, 0.48, 0.02), (x + z) % 2 ? "#fff8ec" : "#ef5a48", { p: [x * 0.48, 0.03, z * 0.48] });
  b.add(slab(0.62, 0.34, 0.44, 0.08), "#c48a4c", { p: [0.86, 0.24, -0.35], to: "#e2b06c" }).add(torus(0.24, 0.035, 5, 14), "#a9713f", { p: [0.86, 0.42, -0.35] });
  b.add(tube(0.11, 0.11, 0.42, 10), "#2f7a4f", { p: [-0.84, 0.26, -0.5] }).add(tube(0.045, 0.06, 0.2, 8), "#ffcf4d", { p: [-0.84, 0.55, -0.5] });
  for (let i = 0; i < 7; i++) b.add(small, "#8a4f9e", { p: [-0.5 + (i % 3) * 0.12, 0.12 + (i > 3 ? 0.1 : 0), -0.86 + (i >> 2) * 0.1], s: 0.09 });
  return b.merge();
};
const parasol = () => {
  const b = new Build();
  b.add(tube(1.05, 1.15, 0.12, 22), "#e9c48a", { p: [0, 0.03, 0], to: "#f8dfae" }).add(tube(0.045, 0.045, 2.9, 8), "#fff8ec", { p: [0.7, 1.45, 0.55] });
  for (let i = 0; i < 10; i++) b.add(new THREE.ConeGeometry(1.35, 0.62, 3, 1, false, (i / 10) * PI * 2, PI / 5), i % 2 ? "#fff8ec" : "#8f6fd0", { p: [0.7, 2.95, 0.55] });
  b.add(ball, "#ffd24a", { p: [0.7, 3.3, 0.55], s: 0.1 }).add(tube(0.34, 0.34, 0.06, 14), "#ffffff", { p: [-0.86, 0.52, -0.2] }).add(tube(0.05, 0.09, 0.5, 6), "#ffffff", { p: [-0.86, 0.28, -0.2] }).add(tube(0.1, 0.08, 0.24, 10), "#ffe27a", { p: [-0.86, 0.67, -0.2] });
  return b.merge();
};
const skis = () => {
  const b = new Build().add(ball, "#dbeafc", { p: [0, 0, 0.1], s: [1.35, 0.17, 1.2], to: "#ffffff" });
  for (const x of [-1, 1]) b.add(slab(0.17, 0.06, 1.9, 0.03), "#ef5a48", { p: [x * 0.2, 0.2, -0.25] }).add(slab(0.17, 0.06, 0.34, 0.03), "#ffd24a", { p: [x * 0.2, 0.29, -1.3], r: [0.55, 0, 0] }).add(tube(0.025, 0.025, 1.3, 5), "#4b5f8f", { p: [x * 0.82, 1.62, 0], r: [0, 0, -x * 0.25] }).add(torus(0.1, 0.02, 4, 10), "#4b5f8f", { p: [x * 0.96, 2.15, 0], r: [PI / 2, 0, 0] });
  return b.merge();
};
/** Cupids have put in for overtime. */
const cupid = () => {
  const b = new Build();
  for (const x of [-1, 1]) for (const [k, dx, dy, r] of [[0, 0.55, 1.0, 0.62], [1, 0.62, 0.78, -0.05], [2, 0.52, 0.6, -0.5]]) b.add(ball, "#e5ecff", { p: [x * dx, dy, 0.32], s: [0.46 - k * 0.06, 0.14, 0.07], r: [0, 0, x * r], to: "#ffffff" });
  b.add(torus(0.32, 0.045, 6, 20), "#ffd24a", { p: [0, 2.32, 0], r: [PI / 2 - 0.25, 0, 0], to: "#fff0a0" });
  return merge(clump([[0, 0, 0, 0.75], [0.78, -0.05, 0, 0.55], [-0.78, -0.05, 0, 0.55], [0.35, 0.02, -0.5, 0.5], [-0.4, 0.02, -0.5, 0.48], [0, 0, 0.5, 0.55]], { detail: 5, low: "#ffc9c4", high: "#ffffff", dark: "#d9a3bd", flat: -0.35, core: [0, -0.1, 0] }).translate(0, -0.42, 0), b.merge());
};
const boat = () => {
  const b = new Build();
  b.add(slab(3.5, 0.5, 1.3, 0.2), "#24408c", { p: [0, 0.05, 0], to: "#3f66c4" }).add(slab(3.6, 0.1, 1.4, 0.05), "#fff3da", { p: [0, 0.32, 0] });
  for (const x of [-1, 1]) {
    b.add(slab(0.95, 0.5, 0.95, 0.12), "#ffd98a", { p: [x * 1.12, 0.62, 0], to: "#fff4cf" }).add(slab(1.05, 0.08, 1.05, 0.03), "#ef5a48", { p: [x * 1.12, 0.9, 0] });
    for (const dx of [-0.24, 0.24]) b.add(slab(0.05, 0.5, 0.98, 0.01), "#c78a3c", { p: [x * 1.12 + dx, 0.62, 0] });
  }
  for (let i = 0; i < 9; i++) b.add(small, i % 2 ? "#ffffff" : "#ffe27a", { p: [-1.6 + i * 0.4, 0.16, -0.68], s: 0.075 });
  return b.merge();
};

/** "Over here!" above the heads of those who are still waiting. */
const bubble = () => new Build().add(ball, "#ffffff", { s: [0.42, 0.38, 0.14] }).add(cone, "#ffffff", { p: [0, -0.4, 0], r: [PI, 0, 0], s: [0.13, 0.22, 0.09] }).add(heart(0.08), "#f0425e", { p: [0, -0.01, -0.13], r: BACK, s: 0.78 }).merge();

// What the plane ends up in. It sits in the middle of each.
const splash = (b: Build, colour: string, n: number, r: number, to = "#ffffff") => {
  for (let i = 0; i < n; i++) b.add(ball, colour, { p: [Math.cos((i / n) * PI * 2) * r * (1 + Math.sin(i * 2.3) * 0.12), -0.3, Math.sin((i / n) * PI * 2) * r * (1 + Math.sin(i * 1.7) * 0.12)], s: [0.42, 0.16 + (i % 3) * 0.05, 0.42], to });
  return b;
};
const duck = (b: Build, [x, y, z]: number[], s: number) =>
  b.add(ball, "#ffcf33", { p: [x, y, z], s: [0.34 * s, 0.24 * s, 0.42 * s], to: "#ffe574" }).add(ball, "#ffdc4d", { p: [x, y + 0.36 * s, z - 0.24 * s], s: 0.24 * s }).add(cone, "#ff8f3a", { p: [x, y + 0.33 * s, z - 0.52 * s], r: [-PI / 2, 0, 0], s: [0.11 * s, 0.16 * s, 0.06 * s] }).add(small, "#2d2320", { p: [x - 0.1 * s, y + 0.42 * s, z - 0.43 * s], s: 0.04 * s }).add(small, "#2d2320", { p: [x + 0.1 * s, y + 0.42 * s, z - 0.43 * s], s: 0.04 * s });
const wrecks: Record<RegionId, () => THREE.BufferGeometry> = {
  // The rescue is under way: one rubber duck.
  bay: () => duck(splash(new Build(), "#c9f1f5", 11, 1.35), [1.9, -0.12, -0.7], 1.3).merge(),
  // A year's work, on the wings.
  vineyards: () => {
    const b = new Build();
    for (let i = 0; i < 13; i++) {
      const [x, z] = [Math.cos(i * 2.4) * (0.9 + (i % 4) * 0.3), Math.sin(i * 2.4) * (0.8 + (i % 3) * 0.35)];
      b.add(ball, "#4f9a48", { p: [x, -0.15, z], s: [0.44, 0.36, 0.4], to: "#94cf5e" });
      if (i % 2) for (let k = 0; k < 7; k++) b.add(small, "#6a3b8c", { p: [x + ((k % 3) - 1) * 0.11, 0.2 - (k >> 1) * 0.1, z - 0.36], s: 0.095, to: "#a56fc4" });
    }
    return b.add(slab(0.09, 1.7, 0.09, 0.02), "#a9713f", { p: [1.35, 0.3, 0.3], r: [0.2, 0, -0.5] }).add(slab(0.09, 1.5, 0.09, 0.02), "#a9713f", { p: [-1.45, 0.2, -0.2], r: [-0.1, 0, 0.35] }).merge();
  },
  provence: () => {
    const b = new Build();
    for (let i = 0; i < 46; i++) {
      const [r, a] = [0.75 + (i % 5) * 0.27, i * 2.4];
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      b.add(pill(0.075, 0.34), "#7a58c8", { p: [x, 0.28 + (i % 3) * 0.1, z], r: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4], to: "#b79af0" });
      if (i % 2) b.add(tube(0.02, 0.03, 0.6, 4), "#6f9f58", { p: [x * 0.95, -0.1, z * 0.95], r: [Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4] });
    }
    return b.merge();
  },
  alps: () => {
    const b = splash(new Build(), "#8fb0de", 12, 1.45, "#dfeaf8").add(ball, "#8fb0de", { p: [0, -0.25, 0], s: [1.6, 0.62, 1.5], to: "#e6effa" }).add(ball, "#a9c4ea", { p: [0.55, 0.05, 0.5], s: [0.8, 0.5, 0.75], to: "#e6effa" });
    for (const x of [-1, 1]) b.add(slab(0.15, 1.9, 0.06, 0.03), "#ef5a48", { p: [1.5 + x * 0.12, 0.55, 0.3], r: [0.1, 0.3, x * 0.16], to: "#ffd24a" });
    // Two boots, and nobody in them.
    for (const x of [-1, 1]) b.add(slab(0.2, 0.36, 0.2, 0.07), "#3a62c4", { p: [-1.35 + x * 0.15, 0.2, -0.55] }).add(slab(0.2, 0.15, 0.36, 0.06), "#3a62c4", { p: [-1.35 + x * 0.15, 0.05, -0.65] });
    return b.merge();
  },
  clouds: () => clump([[0, 0, 0, 1.2], [1.2, 0, 0.1, 0.8], [-1.2, 0, 0, 0.85], [0.6, 0, -1, 0.75], [-0.6, 0, -1, 0.7], [0.5, 0, 1, 0.8], [-0.6, 0, 1, 0.75]], { detail: 7, low: "#f3a9b8", high: "#ffe6e4", dark: "#cf8fb4", flat: -0.7, core: [0, -0.3, 0] }).translate(0, -0.72, 0),
  // The Seine, a lifebelt, and somebody who lives here.
  paris: () => {
    const b = splash(new Build(), "#9fc3f0", 11, 1.35).add(torus(0.42, 0.14, 8, 20), "#ffffff", { p: [1.75, -0.14, -0.5], r: [PI / 2 - 0.15, 0, 0] });
    for (let i = 0; i < 4; i++) b.add(ball, "#ef5a48", { p: [1.75 + Math.cos(i * 1.571) * 0.42, -0.13, -0.5 + Math.sin(i * 1.571) * 0.42], s: [0.14, 0.155, 0.14] });
    return duck(b, [-1.7, -0.12, -0.8], 0.8).merge();
  },
};

/** Round, soft at the edge: shadows on the ground, light in the air. */
const disc = (middle: number, n = 22) => {
  const [position, colour, index]: number[][] = [[0, 0, 0], [1, 1, 1, middle], []];
  for (const [r, a] of [[0.55, middle * 0.62], [1, 0]]) for (let i = 0; i < n; i++) {
    position.push(Math.cos((i / n) * PI * 2) * r, Math.sin((i / n) * PI * 2) * r, 0);
    colour.push(1, 1, 1, a);
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [i + 1, ((i + 1) % n) + 1];
    index.push(0, a, b, a, a + n, b, b, a + n, b + n);
  }
  const g = new THREE.BufferGeometry().setIndex(index);
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colour, 4));
  return g;
};
/** A line of wind, one unit long, gone at both ends. */
const streak = () => {
  const g = new THREE.BufferGeometry().setIndex([0, 1, 2, 1, 3, 2]);
  g.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.5, -0.5, 0, 0, 0.5, 0, 0, 0, 0, 0.5], 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute([1, 1, 1, 0, 1, 1, 1, 0.5, 1, 1, 1, 0.5, 1, 1, 1, 0], 4));
  return g;
};

/** How much things shine by themselves: more at night, so that they can always be read. */
export const lift = { value: 0.14 };
const lit = bent(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.5, fragmentHead: "uniform float uLift;", colour: "totalEmissiveRadiance += diffuseColor.rgb * uLift;", uniforms: { uLift: lift } });
const veil = { vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide } as const;
export const soft = bent(new THREE.MeshBasicMaterial(veil));
/** For marks on the ground: drawn a little nearer than they are, so that grass and lavender do not swallow them. */
const mark = bent(new THREE.MeshBasicMaterial(veil), { vertex: "bentWorld.xyz += normalize(cameraPosition - bentWorld.xyz) * .9;" });
const light = bent(new THREE.MeshBasicMaterial({ ...veil, blending: THREE.AdditiveBlending }));

type Recipe = [make: () => THREE.BufferGeometry, most: number, material?: THREE.Material];
const DANGERS: Record<Danger, Recipe> = {
  balloon: [balloon, 14], gull: [gull, 14], cork: [cork, 12], boule: [boule, 10], cabin: [cabin, 10], cheese: [cheese, 8], paper: [paper, 16], storm: [storm, 10], drone: [drone, 16], pigeon: [pigeon, 26],
};
const RECIPES = {
  ring: [ring, 24, glow], coupe: [coupe, 130, glow], plaster: [plaster, 4, glow], gate: [gate, 2], bouquet: [bouquet, 6],
  ...DANGERS,
  wing: [wing, 80], bottle: [bottle, 12], jet: [jet, 12, glow], player: [player, 10], dot: [dot, 60, glow], cable: [cable, 6], bolt: [bolt, 10, glow],
  rabbit: [rabbit, 6], fox: [fox, 6], bear: [bear, 6], bubble: [bubble, 8, glow],
  seat_bay: [float, 8], seat_vineyards: [picnic, 8], seat_provence: [parasol, 8], seat_alps: [skis, 8], seat_clouds: [cupid, 8], seat_paris: [boat, 8],
  wreck_bay: [wrecks.bay, 1], wreck_vineyards: [wrecks.vineyards, 1], wreck_provence: [wrecks.provence, 1], wreck_alps: [wrecks.alps, 1], wreck_clouds: [wrecks.clouds, 1], wreck_paris: [wrecks.paris, 1],
  aim: [() => new Build().add(new THREE.RingGeometry(0.74, 1, 34).rotateX(-PI / 2), "#ffffff").add(new THREE.CircleGeometry(0.16, 14).rotateX(-PI / 2), "#ffffff").merge(), 14, mark],
  shade: [() => disc(0.42).rotateX(-PI / 2), 40, mark], halo: [() => disc(0.9), 30, light], streak: [streak, 40, soft],
} satisfies Record<string, Recipe>;
export type Piece = keyof typeof RECIPES;

/** One instanced mesh per kind: whatever is in view is about a dozen draw calls. */
export function buildPieces(parent: THREE.Object3D) {
  const made = new Map<Piece, THREE.InstancedMesh>();
  const todo = Object.keys(RECIPES) as Piece[];
  const get = (name: Piece) => {
    const there = made.get(name);
    if (there) return there;
    const [make, most, material = lit] = RECIPES[name] as Recipe;
    const mesh = new THREE.InstancedMesh(make(), material, most);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(most * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.visible = false;
    mesh.name = name;
    if (material === soft || material === mark || material === light) mesh.renderOrder = 2;
    parent.add(mesh);
    made.set(name, mesh);
    return mesh;
  };
  // One of each material, so that they are ready before anybody boards.
  for (const name of ["ring", "balloon", "aim", "halo", "streak"] as const) get(name);
  return {
    get,
    all: () => made.values(),
    /** Makes one more, a little work at a time. False when there is nothing left to do. */
    next() {
      while (todo.length && made.has(todo[0])) todo.shift();
      if (!todo.length) return false;
      get(todo.shift()!);
      return true;
    },
  };
}
export type Pieces = ReturnType<typeof buildPieces>;
