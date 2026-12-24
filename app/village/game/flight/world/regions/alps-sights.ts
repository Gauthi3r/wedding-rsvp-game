import * as THREE from "three";
import { bent, Build, solid } from "../../../kit";
import { hang, meshOf, rope, shape, slab } from "../../../shapes";
import { ball, box, cone, crag, egg, Facets, folk, join, lettering, pea, placed, tube } from "./provence-shapes";
import { ROCK } from "./alps-props";

const { sin, cos, PI, sqrt } = Math;
const group = (...parts: THREE.Object3D[]) => new THREE.Group().add(...parts);

/** An island church with an onion for a hat. */
export function church() {
  const b = new Build();
  b.add(tube(6.2, 7, 1.2, 14), "#d9cfc4", { p: [0, -0.5, 0], to: "#fff4e4" }).add(tube(5.9, 6, 0.2, 14), "#8fcf6c", { p: [0, 0.14, 0] });
  b.add(box, "#fff3df", { p: [1.4, 2.2, 0], s: [5.6, 4.4, 4], to: "#ffffff" });
  const gable = new THREE.CylinderGeometry(2.45, 2.45, 6.2, 3, 1).rotateX(PI / 2).rotateY(PI / 2);
  b.add(gable, "#a35a50", { p: [1.4, 5.3, 0], s: [1, 0.85, 1.12], to: "#cf8068" });
  b.add(tube(1.9, 1.9, 4.2, 8), "#ffffff", { p: [4.3, 2.1, 0] }).add(cone, "#a35a50", { p: [4.3, 5, 0], s: [2.2, 1.7, 2.2], to: "#cf8068" });
  for (const x of [0.2, 1.8, 3.2]) b.add(slab(0.62, 1.6, 0.1), "#7fb0cf", { p: [x, 2.3, 2.02] }).add(tube(0.31, 0.31, 0.1, 10), "#7fb0cf", { p: [x, 3.1, 2.02], r: [PI / 2, 0, 0] });
  b.add(box, "#fff8ea", { p: [-2.4, 4.6, 0], s: [2.7, 9.2, 2.7], to: "#ffffff" });
  for (const y of [6.9, 9.2]) b.add(box, "#efd9ba", { p: [-2.4, y, 0], s: [3.05, 0.3, 3.05] });
  b.add(slab(0.95, 1.9, 0.12), "#a87450", { p: [-2.4, 0.95, 1.36] }).add(tube(0.8, 0.8, 0.1, 16), "#fffdf5", { p: [-2.4, 6, 1.38], r: [PI / 2, 0, 0] }).add(box, "#4b4364", { p: [-2.4, 6.22, 1.46], s: [0.1, 0.55, 0.06] }).add(box, "#4b4364", { p: [-2.2, 6, 1.46], s: [0.45, 0.1, 0.06] });
  for (const [x, z, a] of [[-2.4, 1.36, 0], [-3.76, 0, PI / 2], [-1.04, 0, PI / 2]]) b.add(box, "#6f86a4", { p: [x, 8.05, z], r: [0, a, 0], s: [1, 1.4, 0.08] });
  const onion = [[1.35, 0], [1.25, 0.5], [0.85, 0.85], [1.15, 1.25], [1.6, 1.9], [1.5, 2.6], [0.85, 3.4], [0.32, 4.1], [0.12, 4.9]].map(([r, y]) => new THREE.Vector2(r, y));
  b.add(new THREE.LatheGeometry(onion, 14), "#4f9a8f", { p: [-2.4, 9.3, 0], to: "#a6e0c8" }).add(ball, "#ffcf4d", { p: [-2.4, 14.4, 0], s: 0.3 }).add(box, "#ffcf4d", { p: [-2.4, 15.3, 0], s: [0.12, 1.5, 0.12] }).add(box, "#ffcf4d", { p: [-2.4, 15.5, 0], s: [0.8, 0.12, 0.12] });
  for (const [x, z, s] of [[-5, 1.6, 1], [5, 3.4, 1.2], [2.8, 4.4, 0.8]]) b.add(egg, "#5fae6a", { p: [x, 0.6 * s, z], s: [0.9 * s, 0.8 * s, 0.9 * s], to: "#b5dc84" });
  const bride = folk({ fur: "#fff3e2", ears: "long", top: "#ffffff", dress: true, veil: true, arms: [0.5, 2.4] });
  const groom = folk({ fur: "#c98a5a", ears: "round", top: "#4b4364", bow: "#ef5a48", topHat: true, arms: [2.4, 0.5] });
  return meshOf(join(b.merge(), placed(bride, { p: [-3.2, 0.2, 3.6], s: 1.15 }), placed(groom, { p: [-1.9, 0.2, 3.7], s: 1.15 })), solid);
}

/** Pedal boats, very much in love. */
export function swans() {
  const b = new Build();
  for (const x of [-1, 1]) {
    b.add(egg, "#ffffff", { p: [x * 1.9, 0.5, 0], s: [1.35, 0.72, 0.95] }).add(cone, "#f4f8ff", { p: [x * 3.2, 0.95, 0], r: [0, 0, -x * 1.1], s: [0.5, 1.2, 0.5] });
    const neck = [[1, 0.8], [0.95, 1.5], [1.25, 2.2], [1.05, 2.85], [0.55, 2.9], [0.3, 2.55]].map(([a, y]) => [x * a, y, 0] as [number, number, number]);
    b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(neck.map((p) => new THREE.Vector3(...p))), 12, 0.2, 6), "#ffffff");
    b.add(egg, "#ffffff", { p: [x * 0.4, 2.65, 0], s: [0.3, 0.27, 0.26] }).add(cone, "#ff9a3c", { p: [x * 0.12, 2.42, 0], r: [0, 0, x * 2.3], s: [0.1, 0.36, 0.1] }).add(pea, "#2d2320", { p: [x * 0.42, 2.74, 0.24], s: 0.06 });
    b.add(egg, x > 0 ? "#ff9db4" : "#7fc4c0", { p: [x * 2, 1.05, 0], s: [0.62, 0.24, 0.5] });
  }
  return meshOf(b.merge(), solid);
}

/** From the hot chocolate to the summit. The bride has reserved the whole cabin. */
export const LINE = { from: [-38, 12, 0], to: [58, 47, 0], sag: 4 } as const;
export const onLine = (t: number, out: THREE.Vector3) => out.set(LINE.from[0] + (LINE.to[0] - LINE.from[0]) * t, LINE.from[1] + (LINE.to[1] - LINE.from[1]) * t - 4 * t * (1 - t) * LINE.sag, 0);
export function cableway() {
  const b = new Build();
  b.add(box, "#e4dce0", { p: [-41, 1, 0], s: [8, 16, 8], to: "#fff8ee" }).add(box, "#a87450", { p: [-41, 11, 0], s: [8.4, 5, 8.4], to: "#c99468" }).add(box, "#4b4364", { p: [-36.9, 11, 0], s: [0.3, 3.8, 6.4] });
  b.add(box, "#ef5a48", { p: [-41, 14, 0], s: [10, 0.6, 10], to: "#ff8a6a" }).add(box, "#ffffff", { p: [-41, 14.45, 0], s: [9.2, 0.3, 9.2] });
  for (const z of [-1, 1]) b.add(tube(0.25, 0.42, 34, 6), "#c2563f", { p: [57 + z, 32, z * 1.6], r: [z * 0.05, 0, 0], to: "#ff8a6a" });
  b.add(box, "#ef5a48", { p: [58, 47, 0], s: [1, 0.6, 6] });
  const lines = [-1.5, 1.5].map((z) => rope(hang([LINE.from[0], LINE.from[1], z], [LINE.to[0], LINE.to[1], z], LINE.sag, 14), 0.075, "#5d5a78"));
  return meshOf(join(b.merge(), ...lines), solid);
}
const cabin = (paint: string, light: string, party: boolean) => {
  const b = new Build();
  b.add(slab(3.6, 1.35, 2.9, 0.35), paint, { p: [0, -4.4, 0], to: light }).add(slab(3.3, 1.35, 2.6, 0.2), "#bfe9f7", { p: [0, -3.2, 0], to: "#e9faff" }).add(slab(3.7, 0.42, 3, 0.18), paint, { p: [0, -2.35, 0], to: light });
  for (const x of [-1.65, 0, 1.65]) for (const z of [-1.3, 1.3]) b.add(box, "#fff8ee", { p: [x, -3.2, z], s: [0.16, 1.4, 0.12] });
  b.add(slab(3.66, 0.26, 2.96, 0.08), "#fff8ee", { p: [0, -4.1, 0] }).add(egg, "#ff7f9f", { p: [0, -4.65, 1.46], s: [0.42, 0.36, 0.06] });
  b.add(box, "#5d5a78", { p: [0, -1.1, 0], s: [0.24, 2.5, 0.24] }).add(slab(2, 0.34, 0.5), "#5d5a78", { p: [0, 0, 0] });
  for (const x of [-0.7, 0.7]) b.add(tube(0.26, 0.26, 0.2, 10), "#ffcf4d", { p: [x, 0.1, 0], r: [PI / 2, 0, 0] });
  if (!party) return b.merge();
  // What is tied to the bumper of a car without a bumper
  for (let i = 0; i < 5; i++) b.add(tube(0.02, 0.02, 1 + (i % 3) * 0.5, 3), "#fff6e0", { p: [-1.4 + i * 0.7, -5.5 - (i % 3) * 0.25, 0] }).add(tube(0.19, 0.19, 0.4, 8), i % 2 ? "#d9e3f0" : "#ffc94f", { p: [-1.4 + i * 0.7, -6.1 - (i % 3) * 0.5, 0], r: [0, 0, 0.3 * (i - 2)] });
  const bride = folk({ fur: "#fff3e2", ears: "long", top: "#ffffff", veil: true, arms: [2.6, 0.5] });
  const witness = folk({ fur: "#d98a4e", ears: "sharp", top: "#4b4364", bow: "#ef5a48", sit: true, arms: [2.4, 2.4] });
  return join(b.merge(), placed(bride, { p: [-0.7, -4.7, 1.25], s: 0.95 }), placed(witness, { p: [0.9, -2.15, 0.5], s: 1.1 }));
};
export const cabins = () => group(meshOf(cabin("#e8443c", "#ff8a6a", true), solid), meshOf(cabin("#f2a52e", "#ffd772", false), solid));

/** The colours of this shape are not colours: across the water, down it, and 1 for the fall or 0 for the pool. */
const spray = () =>
  bent(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), {
    colour: /* glsl */ `
      vec3 q = diffuseColor.rgb;
      float lane = floor(q.r * 13.);
      float luck = fract(sin(lane * 12.9) * 43758.5);
      float rope = 1. - abs(fract(q.r * 13.) - .5) * 1.3;
      float rush = fract(q.g * (1.1 + luck * .5) - uTime * (.55 + luck * .3) + luck);
      float white = smoothstep(.1, .5, rush) * smoothstep(1., .6, rush) * rope + smoothstep(.62, 1., q.g) * .8 + smoothstep(.08, .0, q.g) * .5;
      vec3 fall = mix(vec3(.28, .66, .84), vec3(.94, .99, 1.), clamp(.22 + white * .85, 0., 1.));
      float ring = smoothstep(.62, .9, sin(q.g * 26. - uTime * 3.)) * (1. - q.g * .5);
      diffuseColor.rgb = mix(mix(vec3(.2, .68, .76), vec3(.8, .97, .98), ring * .7 + smoothstep(.45, .0, q.g) * .8), fall, q.b);`,
  });
/** Thirty metres of cold water between two shoulders of rock. */
export function waterfall() {
  const stone = ["#a0a5c8", "#bab8d2", "#8d93bb", "#cbc3d2"];
  const [a, c] = [crag({ radius: 10, height: 27, seed: 21, spurs: 3, bulge: 2.1, rock: stone, foot: "#8fc46c", meadow: 0.14, around: 15, rings: 7 }), crag({ radius: 9, height: 23, seed: 55, spurs: 3, bulge: 2.2, rock: stone, foot: "#8fc46c", meadow: 0.14, around: 14, rings: 7 })];
  const rocks = join(placed(a, { p: [-9, -2, -4] }), placed(c, { p: [8.5, -2, -5], r: [0, 1, 0] }), placed(a, { p: [0, -4, -13], s: [1.5, 0.92, 1.1], r: [0, 2, 0] }));
  // It leaves the edge, falls clear, and spreads a little.
  const [n, m] = [10, 5];
  const [at, code, index]: number[][] = [[], [], []];
  for (let i = 0; i <= n; i++) {
    for (let k = 0; k <= m; k++) {
      const t = i / n;
      const x = (k / m - 0.5) * (3.8 + t * 2.6);
      at.push(x, 20.5 * (1 - t * t), -5 + sqrt(t) * 5.6 - x * x * 0.05);
      code.push(k / m, t, 1);
      const p = i * (m + 1) + k;
      if (i < n && k < m) index.push(p, p + m + 1, p + 1, p + 1, p + m + 1, p + m + 2);
    }
  }
  const middle = code.length / 3;
  at.push(0, 0.45, 3);
  code.push(0, 0, 0);
  for (let i = 0; i <= 18; i++) {
    at.push(cos((i / 9) * PI) * 6.4, 0.45, 4 + sin((i / 9) * PI) * 4.8);
    code.push(0, 1, 0);
    if (i) index.push(middle, middle + i + 1, middle + i);
  }
  const fall = meshOf(shape(at, null, code, index), spray(), false);
  const b = new Build();
  for (let i = 0; i < 9; i++) b.add(egg, "#e4f6fb", { p: [(i - 4) * 0.85, 0.5 + (i % 3) * 0.3, 1.4 + (i % 2) * 0.8], s: 0.75 + (i % 3) * 0.25, to: "#ffffff" });
  for (let i = 0; i < 12; i++) b.add(pea, i % 2 ? "#aaaeca" : "#c5c3d6", { p: [cos(i * 0.52) * 6.6, 0.3, 4 + sin(i * 0.52) * 4.8], s: [1, 0.7, 0.9] });
  return group(meshOf(join(rocks, b.merge()), solid), fall);
}
/** Seen from the right place, at the right time of the afternoon. */
export function rainbow() {
  const b = new Build();
  ["#ff8a7a", "#ffc36b", "#fff08a", "#a5e59a", "#8fcaf5", "#b9a3ee"].forEach((hue, i) => b.add(new THREE.RingGeometry(7.6 - i * 0.36, 7.98 - i * 0.36, 28, 1, 0, PI), hue));
  return meshOf(b.merge(), bent(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide })), false);
}

const ski = (b: Build, y = 0) => {
  for (const x of [-1, 1]) b.add(slab(0.14, 0.06, 2.3, 0.02), "#ef5a48", { p: [x * 0.15, y + 0.03, 0.15] }).add(box, "#ef5a48", { p: [x * 0.15, y + 0.12, 1.36], r: [-0.6, 0, 0], s: [0.14, 0.05, 0.36] }).add(tube(0.025, 0.025, 1.2, 4), "#5d5a78", { p: [x * 0.62, y + 0.55, -0.1], r: [-0.5, 0, 0] });
};
/** For better, for worse, and for the black run. */
export function skiers() {
  const boards = (() => {
    const b = new Build();
    ski(b);
    return b.merge();
  })();
  const bride = join(boards, placed(folk({ fur: "#fff3e2", ears: "long", top: "#ffffff", dress: true, veil: true, arms: [0.9, 2.2] }), { r: [0.18, 0, 0] }));
  const groom = join(boards, placed(folk({ fur: "#c98a5a", ears: "round", top: "#4b4364", bow: "#ef5a48", topHat: true, arms: [2.2, 0.9] }), { r: [0.18, 0, 0] }));
  return meshOf(join(placed(bride, { p: [-0.75, 0, 0], s: 1.4 }), placed(groom, { p: [1, 0, -0.7], s: 1.45 })), solid);
}
/** The best man. He had said he knew how. */
export function snowball() {
  const b = new Build().add(egg, "#dfeafa", { p: [0, 1.3, 0], s: 1.5, to: "#ffffff" }).add(egg, "#e4eefb", { p: [0.8, 0.6, 0.7], s: 0.6, to: "#ffffff" });
  for (const x of [-1, 1]) b.add(tube(0.17, 0.2, 1.3, 6), "#4b4364", { p: [x * 0.6, 3, 0.1], r: [0.2, 0, -x * 0.35] }).add(slab(0.2, 0.1, 2.9, 0.03), "#ffc94f", { p: [x * 0.85, 3.7, 0.25], r: [x * 0.5, x * 0.6, 0.2] }).add(pea, "#d98a4e", { p: [x * 1.5, 1.6, 0.4], s: 0.22 });
  b.add(tube(0.42, 0.42, 0.06, 10), "#3c3550", { p: [2, 0.1, 1] }).add(tube(0.3, 0.27, 0.5, 9), "#4b4364", { p: [2, 0.36, 1] });
  return meshOf(b.merge(), solid);
}

/** They have been frozen in this moment since December. */
export function snowmen() {
  const b = new Build();
  const man = (x: number, z: number, s: number) => {
    b.add(egg, "#dbe7f9", { p: [x, 0.7 * s, z], s: s * 0.95, to: "#ffffff" }).add(egg, "#e4eefb", { p: [x, 1.9 * s, z], s: s * 0.68, to: "#ffffff" }).add(egg, "#e9f1fc", { p: [x, 2.85 * s, z], s: s * 0.5, to: "#ffffff" });
    b.add(cone, "#ff8a3c", { p: [x, 2.82 * s, z + 0.66 * s], r: [PI / 2, 0, 0], s: [0.09 * s, 0.5 * s, 0.09 * s] });
    for (const e of [-1, 1]) b.add(pea, "#3a3040", { p: [x + e * 0.18 * s, 3 * s, z + 0.44 * s], s: 0.07 * s }).add(tube(0.03, 0.05, 1.1 * s, 4), "#8a5f47", { p: [x + e * 0.95 * s, 2.2 * s, z], r: [0, 0, -e * 1.05] });
  };
  man(-1.35, 0, 1);
  man(1.35, 0, 1.08);
  man(0, -2, 1.15);
  b.add(tube(0.25, 1.05, 2.1, 9), "#ffffff", { p: [-1.35, 2.2, -0.45], r: [0.1, 0, 0], s: [1, 1, 0.4], to: "#ffeef4" });
  for (let i = 0; i < 6; i++) b.add(pea, i % 2 ? "#ff7f9f" : "#ffd24a", { p: [-1.35 + cos((i / 5) * PI) * 0.42, 3.2 + sin((i / 5) * PI) * 0.12, 0.05], s: 0.14 }).add(pea, i % 2 ? "#ff9db4" : "#ffffff", { p: [-0.55 + cos(i) * 0.18, 2.3 + sin(i) * 0.18, 0.75], s: 0.15 });
  b.add(tube(0.62, 0.62, 0.08, 12), "#3c3550", { p: [1.35, 3.5, 0] }).add(tube(0.44, 0.4, 0.75, 11), "#4b4364", { p: [1.35, 3.9, 0] }).add(tube(0.42, 0.41, 0.14, 11), "#ef5a48", { p: [1.35, 3.62, 0] });
  for (const x of [-1, 1]) b.add(cone, "#ef5a48", { p: [1.35 + x * 0.17, 2.55, 0.62], r: [0, 0, (x * PI) / 2], s: [0.16, 0.32, 0.1] });
  // The mayor
  b.add(slab(0.24, 1.6, 0.06), "#5b8fe0", { p: [-0.2, 2.2, -1.2], r: [0, 0, -0.6] }).add(slab(0.24, 1.6, 0.06), "#ffffff", { p: [0, 2.2, -1.18], r: [0, 0, -0.6] }).add(slab(0.24, 1.6, 0.06), "#ef5a48", { p: [0.2, 2.2, -1.2], r: [0, 0, -0.6] });
  return meshOf(b.merge(), solid);
}

/** A summit cross with the flags of a party that got this far. */
export function cross() {
  const b = new Build();
  for (let i = 0; i < 9; i++) b.add(pea, ROCK[i % 4], { p: [cos(i * 0.7) * (1.5 - (i % 3) * 0.3), (i % 3) * 0.4, sin(i * 0.7) * (1.5 - (i % 3) * 0.3)], s: [0.8, 0.5, 0.7], to: "#ffffff" });
  b.add(slab(0.42, 7.4, 0.42, 0.08), "#8a5f47", { p: [0, 4, 0], to: "#c08a60" }).add(slab(3.4, 0.42, 0.42, 0.08), "#b07c56", { p: [0, 5.9, 0] });
  b.add(new THREE.TorusGeometry(0.75, 0.13, 6, 16), "#ffcf4d", { p: [0, 5.9, 0.05] });
  const f = new Facets();
  const hues = ["#5b9fe8", "#ffffff", "#ef5a48", "#6fc27a", "#ffc94f"].map((hex) => new THREE.Color(hex));
  const ropes = [[4.6, 0.6, 2.2], [2.9, 0.5, -4.6]].map(([x, y, z], side) => {
    const line = hang([side ? 1.6 : -1.6, 5.9, 0], [side ? x : -x, y, z], 0.5, 9);
    for (let k = 1; k < 9; k++) {
      const [px, py, pz] = line[k];
      const w = 0.3;
      f.quad([px - w, py - 0.75, pz], [px + w, py - 0.75, pz], [px + w, py, pz], [px - w, py, pz], () => hues[k % 5]).quad([px - w, py, pz], [px + w, py, pz], [px + w, py - 0.75, pz], [px - w, py - 0.75, pz], () => hues[k % 5]);
    }
    return rope(line, 0.03, "#fff6e0");
  });
  return meshOf(join(b.merge(), f.merge(), ...ropes), solid);
}

/** Whistle once for the bride, twice for the eagle. */
export function marmots() {
  const b = new Build();
  [[-0.9, 0, 1], [0.7, 0.3, 1.1], [0, -1.6, 0.85]].forEach(([x, z, s], i) => {
    b.add(egg, "#97795f", { p: [x, 0.75 * s, z], s: [0.46 * s, 0.78 * s, 0.42 * s], to: "#bd9d7c" }).add(egg, "#f3d9b0", { p: [x, 0.7 * s, z + 0.2 * s], s: [0.32 * s, 0.56 * s, 0.28 * s] }).add(egg, "#8d7160", { p: [x, 1.6 * s, z + 0.06], s: [0.4 * s, 0.36 * s, 0.4 * s], to: "#b3937a" }).add(egg, "#f3dcb8", { p: [x, 1.5 * s, z + 0.38 * s], s: [0.2 * s, 0.15 * s, 0.13 * s] }).add(pea, "#3a2a2a", { p: [x, 1.58 * s, z + 0.52 * s], s: 0.07 }).add(box, "#fffdf5", { p: [x, 1.36 * s, z + 0.5 * s], s: [0.13, 0.17, 0.04] });
    for (const e of [-1, 1]) b.add(pea, "#2d2320", { p: [x + e * 0.17 * s, 1.7 * s, z + 0.39 * s], s: 0.06 }).add(pea, "#a5714a", { p: [x + e * 0.3 * s, 1.9 * s, z], s: 0.12 }).add(egg, "#97795f", { p: [x + e * 0.4 * s, 0.95 * s, z + 0.24], s: [0.1, 0.3 * s, 0.1], r: [-0.5, 0, e * 0.3] });
    if (i === 1) for (const e of [-1, 1]) b.add(cone, "#ef5a48", { p: [x + e * 0.13, 1.28, z + 0.44], r: [0, 0, (e * PI) / 2], s: [0.12, 0.26, 0.09] });
    if (!i) b.add(tube(0.16, 0.6, 1.25, 8), "#ffffff", { p: [x, 1.35, z - 0.3], r: [0.15, 0, 0], s: [1, 1, 0.4] });
  });
  return meshOf(b.merge(), solid);
}

/** Somebody did not want to take the cable car. */
export function glider() {
  const f = new Facets();
  const hues = ["#ff7f9f", "#ffffff", "#ff9db4", "#ffc94f"].map((hex) => new THREE.Color(hex));
  const n = 12;
  const at = (i: number, z: number, y = 0): [number, number, number] => {
    const a = (i / n - 0.5) * 2.1;
    return [sin(a) * 5.2, cos(a) * 3.4 + 2.6 + y - z * z * 0.12, z * cos(a * 0.6)];
  };
  for (let i = 0; i < n; i++) {
    const hue = () => hues[i % 4];
    f.quad(at(i, 1.3), at(i + 1, 1.3), at(i + 1, 0, 0.3), at(i, 0, 0.3), hue).quad(at(i, 0, 0.3), at(i + 1, 0, 0.3), at(i + 1, -1.4), at(i, -1.4), hue);
    f.quad(at(i, -1.4), at(i + 1, -1.4), at(i + 1, 1.3), at(i, 1.3), hue);
  }
  const lines = [0, 3, 6, 9, 12].map((i) => rope([at(i, 0.2), [(i - 6) * 0.05, 1.1, 0]], 0.022, "#fff6e0"));
  const bride = folk({ fur: "#f7d9b8", ears: "sharp", top: "#ffffff", dress: true, veil: true, arms: [2.6, 2.6] });
  return meshOf(join(f.merge(), ...lines, placed(bride, { p: [0, -0.7, 0], s: 1.25 })), solid, false);
}

const board = (w: number, h: number, draw: Parameters<typeof lettering>[2], clear = false) => {
  const plate = lettering(w, h, draw, clear);
  plate.position.set(0, 3.2, 0.12);
  return plate;
};
/** Snow chains are obligatory. So are the other ones. */
export function roadSign() {
  const plate = board(4.4, 4.4, (g, font, w) => {
    g.fillStyle = "#fffaf0";
    g.fillRect(0, 0, w, w);
    g.fillStyle = "#3f7fd0";
    g.beginPath();
    g.arc(w / 2, w * 0.36, w * 0.31, 0, 7);
    g.fill();
    g.lineWidth = 17;
    g.strokeStyle = "#ffd24a";
    for (const x of [-34, 34]) {
      g.beginPath();
      g.arc(w / 2 + x, w * 0.37, 52, 0, 7);
      g.stroke();
    }
    g.fillStyle = "#3f3448";
    g.textAlign = "center";
    g.font = `700 74px ${font}`;
    g.fillText("WEDDING RINGS", w / 2, w * 0.82, w - 40);
    g.font = `700 56px ${font}`;
    g.fillText("REQUIRED", w / 2, w * 0.94, w - 40);
  });
  plate.position.y = 3.6;
  const b = new Build().add(slab(4.6, 4.6, 0.14, 0.06), "#cdd6ea", { p: [0, 3.6, 0] }).add(tube(0.13, 0.15, 3, 7), "#8a86a8", { p: [0, 0.6, -0.12] });
  return group(b.mesh(), plate);
}
export function passSign() {
  const plate = board(5, 2.2, (g, font, w, h) => {
    g.fillStyle = "#a9734c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#c08a60";
    for (let i = 0; i < 4; i++) g.fillRect(0, i * (h / 4) + 3, w, h / 4 - 6);
    g.textAlign = "center";
    g.fillStyle = "#fffaf0";
    g.font = `700 66px ${font}`;
    g.fillText("BIG YES PASS", w / 2, h * 0.46, w - 44);
    g.font = `600 46px ${font}`;
    g.fillText("altitude 2,000 m", w / 2, h * 0.8, w - 60);
  });
  const b = new Build().add(slab(5.2, 2.4, 0.16, 0.06), "#8a5f47", { p: [0, 3.2, 0] }).add(slab(5.3, 0.34, 0.6, 0.14), "#f1f7ff", { p: [0, 4.5, 0], to: "#ffffff" });
  for (const x of [-1.9, 1.9]) b.add(tube(0.14, 0.17, 3.6, 7), "#8a5f47", { p: [x, 1.3, -0.1] }).add(egg, "#e4eefb", { p: [x, 0, 0], s: [0.6, 0.35, 0.6], to: "#ffffff" });
  return group(b.mesh(), plate);
}
