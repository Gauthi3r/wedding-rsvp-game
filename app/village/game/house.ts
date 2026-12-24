import * as THREE from "three";
import { hang, join, meshOf, orb, rope, shadowed, shape, slab, Stamps } from "./shapes";
import { bent, Build, damp, glow, seeded, solid } from "./kit";
import { paintPortrait } from "./portrait";
import { createSigns } from "./signs";

/** The inside of the house, far from the village in the same scene. */
export const ROOM_X = 80;

const W = 9.6;
const BACK = -3.4;
/** The picture rail: paper below it, plain plaster and beams above. */
const RAIL = 3.72;
const TABLE = { x: 3.2, z: -1.9 };
const BED = -3.25;

const ball = new THREE.SphereGeometry(1, 12, 8);
const tube = (a: number, b: number, h: number, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const heart = (depth: number) => new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(0, -0.3).bezierCurveTo(-0.5, 0.05, -0.32, 0.4, 0, 0.17).bezierCurveTo(0.32, 0.4, 0.5, 0.05, 0, -0.3), { depth, bevelEnabled: false, curveSegments: 6 });
const UP: THREE.Vector3Tuple = [Math.PI / 2, 0, 0];

/** The room itself: floor, paper, beams, two windows on the bay. */
function buildShell() {
  const random = seeded(5);
  const b = new Build();
  const woods = ["#d6a26c", "#dfae79", "#cd9560", "#d99f66"];
  for (let i = 0; i < 16; i++) {
    let z = -3.4;
    // Boards end where they end, not all on one line.
    for (const length of [1.4 + ((i * 7) % 5) * 0.42, 2.4, 4]) {
      const end = Math.min(3.8, z + length);
      if (end - z > 0.1) b.add(slab(0.59, 0.1, end - z - 0.012, 0.012), woods[Math.floor(random() * 4)], { p: [-W / 2 + 0.3 + i * 0.6, -0.05, (z + end) / 2] });
      z = end;
    }
  }
  b.add(slab(W + 0.3, 0.4, 7.4, 0.06), "#8f6040", { p: [0, -0.3, 0.2] });

  for (let i = 0; i < 24; i++) b.add(slab(0.402, RAIL, 0.16, 0.001), i % 2 ? "#fdf0d2" : "#f9e2b9", { p: [-W / 2 + 0.2 + i * 0.4, RAIL / 2, BACK] });
  b.add(slab(W, 2.6, 0.14, 0.001), "#f3dcb4", { p: [0, RAIL + 1.3, BACK], to: "#e2c294" });
  for (const x of [-1, 1]) {
    for (let i = 0; i < 18; i++) b.add(slab(0.16, RAIL, 0.402, 0.001), i % 2 ? "#f9e8c6" : "#f4d9aa", { p: [x * (W / 2 + 0.06), RAIL / 2, BACK + 0.2 + i * 0.4] });
    b.add(slab(0.14, 2.6, 7.2, 0.001), "#ecd2a5", { p: [x * (W / 2 + 0.06), RAIL + 1.3, 0.2], to: "#dcbb8b" });
    b.add(slab(0.1, 0.92, 7.1, 0.01), "#6fae9c", { p: [x * (W / 2 - 0.05), 0.46, 0.2] }).add(slab(0.16, 0.1, 7.1, 0.03), "#fffaf0", { p: [x * (W / 2 - 0.07), 0.95, 0.2] });
  }
  // Panelling: each frame a little proud of the wall
  b.add(slab(W, 0.92, 0.1, 0.01), "#6fae9c", { p: [0, 0.46, BACK + 0.11] }).add(slab(W, 0.1, 0.18, 0.03), "#fffaf0", { p: [0, 0.95, BACK + 0.14] }).add(slab(W, 0.13, 0.16, 0.03), "#5f9d8b", { p: [0, 0.07, BACK + 0.15] });
  for (let i = 0; i < 9; i++) b.add(slab(0.86, 0.6, 0.05, 0.025), "#7dbba8", { p: [-4.24 + i * 1.06, 0.5, BACK + 0.16], to: "#93cbb8" });
  b.add(slab(W, 0.09, 0.14, 0.03), "#a9713f", { p: [0, RAIL, BACK + 0.13], to: "#c08a55" });
  // Beams
  for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) b.add(slab(0.26, 0.3, 3.4, 0.05), "#8f5c38", { p: [x, 4.72, BACK + 1.7], to: "#a5704a" }).add(slab(0.2, 0.7, 0.16, 0.04), "#8f5c38", { p: [x, 4.3, BACK + 0.16], to: "#a5704a" });
  b.add(slab(W + 0.3, 0.22, 0.3, 0.05), "#8f5c38", { p: [0, 4.98, BACK + 0.1] });

  // Small sprigs on the paper, printed by hand: every other one leans the other way
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const inks = ["#f0a9a4", "#a9cfa0", "#e9c67d"].map((c) => new THREE.Color(c));
  for (let row = 0; row < 6; row++) for (let i = 0; i < 24; i++) {
    if ((row + i) % 2) continue;
    const [x, y] = [-W / 2 + 0.2 + i * 0.4, 1.25 + row * 0.44];
    for (const [k, a] of [[0, 0], [1, 2.2], [1, -2.2]] as const) {
      const s = position.length / 3;
      const turn = a + (i % 4 ? 0.3 : -0.3);
      for (const [u, v] of [[0, 0.02], [0.035, 0.06], [0, 0.125], [-0.035, 0.06]]) {
        position.push(x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn), BACK + 0.084);
        inks[k ? 1 : row % 2 ? 0 : 2].toArray(colour, colour.length);
      }
      index.push(s, s + 1, s + 2, s, s + 2, s + 3);
    }
  }
  const print = shape(position, position.map((_, i) => (i % 3 === 2 ? 1 : 0)), colour, index);

  // Rug, with a fringe
  for (const [r, y, c] of [[1.78, 0.02, "#d95f4c"], [1.6, 0.024, "#ffe6b8"], [1.48, 0.028, "#ef8a74"], [0.95, 0.032, "#ffe6b8"], [0.86, 0.036, "#e8715c"]] as [number, number, string][]) b.add(tube(r, r, 0.03, 36), c, { p: [0, y, -0.7], s: [1.15, 1, 0.85] });
  for (let i = 0; i < 12; i++) b.add(heart(0.01), "#fff3da", { p: [Math.cos(i * 0.5236) * 1.4, 0.052, -0.7 + Math.sin(i * 0.5236) * 1.03], r: [-Math.PI / 2, 0, -i * 0.5236 - Math.PI / 2], s: 0.3 });

  // Windows. The one over the bed is small; the one over the table has the view.
  const view = new Build();
  for (const [x, y, w, h] of [[BED, 2.32, 1.3, 1.1], [TABLE.x + 0.15, 2.32, 1.66, 1.3]]) {
    const z = BACK + 0.12;
    b.add(slab(w + 0.26, h + 0.26, 0.1, 0.03), "#fffaf0", { p: [x, y, z - 0.02] }).add(slab(w + 0.42, 0.09, 0.26, 0.03), "#fffaf0", { p: [x, y - h / 2 - 0.13, z + 0.07] });
    b.add(slab(0.05, h, 0.05, 0.015), "#fffaf0", { p: [x, y, z + 0.08] }).add(slab(w, 0.05, 0.05, 0.015), "#fffaf0", { p: [x, y + h * 0.12, z + 0.08] });
    view.add(new THREE.PlaneGeometry(w, h), "#c9eef6", { p: [x, y, z + 0.035], to: "#79cdf0" });
    view.add(new THREE.PlaneGeometry(w, h * 0.3), "#7fdfd6", { p: [x, y - h * 0.35, z + 0.04], to: "#3fb4cf" });
    view.add(new THREE.CircleGeometry(0.34, 10, 0, Math.PI), "#8fc7d6", { p: [x + w * 0.24, y - h * 0.2, z + 0.038], s: [1, 0.55, 1] }).add(new THREE.CircleGeometry(0.2, 8, 0, Math.PI), "#6fb0a6", { p: [x + w * 0.38, y - h * 0.2, z + 0.039], s: [1, 0.7, 1] });
    view.add(new THREE.CircleGeometry(0.1, 3, Math.PI / 2), "#fffdf6", { p: [x - w * 0.22, y - h * 0.17, z + 0.042], s: [0.8, 1.2, 1] });
    for (const [dx, dy, r] of [[-0.3, 0.3, 0.12], [-0.17, 0.33, 0.16], [-0.02, 0.3, 0.1]]) view.add(new THREE.CircleGeometry(r, 10), "#ffffff", { p: [x + dx * w, y + dy * h, z + 0.037], s: [1.3, 0.8, 1] });
    // Curtains that hang in folds from a rod
    b.add(tube(0.025, 0.025, w + 0.95, 7), "#a9713f", { p: [x, y + h / 2 + 0.24, z + 0.14], r: [0, 0, Math.PI / 2] });
    for (const k of [-1, 1]) {
      b.add(orb(1), "#f5cf52", { p: [x + k * (w / 2 + 0.49), y + h / 2 + 0.24, z + 0.14], s: 0.05 });
      for (let i = 0; i < 4; i++) b.add(tube(0.05, 0.062, h + 0.46, 7), i % 2 ? "#ee7f8e" : "#f79aa6", { p: [x + k * (w / 2 + 0.36 - i * 0.085), y - 0.02, z + 0.14 + (i % 2) * 0.03], to: "#ffb9c1" });
      b.add(slab(0.36, 0.06, 0.16, 0.02), "#fff3da", { p: [x + k * (w / 2 + 0.23), y - 0.2, z + 0.15] });
    }
  }
  return { still: join(b.merge(), print), view: view.merge() };
}

/** Bed, desk, table and all that lives on them. */
function furnish() {
  const b = new Build();
  const rough = new Build();
  const lights = new Build();
  const plant = new Stamps();
  const [OAK, WALNUT, GOLD] = ["#b57d49", "#8f5c33", "#f5cf52"];

  // Bed: turned posts, a headboard with a heart cut in it
  b.add(slab(1.92, 0.3, 2.62, 0.06), OAK, { p: [BED, 0.34, -1.9], to: "#c99461" }).add(slab(1.7, 1.12, 0.12, 0.06), WALNUT, { p: [BED, 0.86, -3.17], to: "#a9713f" }).add(tube(0.86, 0.86, 0.12, 22), WALNUT, { p: [BED, 1.36, -3.17], r: UP, s: [1, 1, 0.42], to: "#a9713f" });
  b.add(heart(0.02), "#f7b7c0", { p: [BED, 1.38, -3.105], s: 0.62 });
  for (const x of [-0.93, 0.93]) for (const [z, h] of [[-3.17, 1.42], [-0.62, 0.72]]) b.add(tube(0.07, 0.085, h, 9), WALNUT, { p: [BED + x, h / 2, z], to: "#a9713f" }).add(ball, OAK, { p: [BED + x, h + 0.06, z], s: 0.1 });
  b.add(slab(1.76, 0.28, 2.5, 0.1), "#fffdf5", { p: [BED, 0.58, -1.88] });
  for (const x of [-0.44, 0.44]) b.add(ball, "#e8eef4", { p: [BED + x, 0.83, -2.82], s: [0.42, 0.14, 0.27], r: [0.25, 0, 0], to: "#ffffff" });
  // His helmet on her side of the bed, two pairs of slippers, one suitcase too many
  b.add(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), "#f0bd3a", { p: [BED + 0.93, 0.8, -0.62], s: [0.19, 0.17, 0.19], to: "#ffe08a" }).add(tube(0.2, 0.225, 0.03, 14), "#d99f27", { p: [BED + 0.93, 0.8, -0.62] }).add(ball, "#d99f27", { p: [BED + 0.93, 0.96, -0.62], s: [0.02, 0.06, 0.13] });
  for (const [x, z, c, s] of [[-2.12, -1.1, "#f7a9b8", 0.85], [-1.94, -1.06, "#f7a9b8", 0.85], [-2.1, -1.62, "#4f7fae", 1], [-1.88, -1.66, "#4f7fae", 1]] as [number, number, string, number][]) b.add(ball, c, { p: [x, 0.05, z], s: [0.08 * s, 0.05, 0.15 * s], r: [0, -0.15, 0] }).add(ball, "#fffaf0", { p: [x, 0.085, z + 0.04 * s], s: [0.05 * s, 0.03, 0.06 * s] });

  // Bedside: a lamp, a clock, and a jar of earplugs. The walls are thin.
  b.add(slab(0.64, 0.56, 0.54, 0.04), OAK, { p: [-1.86, 0.32, -2.9], to: "#c99461" }).add(slab(0.7, 0.06, 0.6, 0.02), WALNUT, { p: [-1.86, 0.62, -2.9] }).add(slab(0.5, 0.2, 0.03, 0.01), "#d2a06d", { p: [-1.86, 0.42, -2.62] }).add(orb(1), GOLD, { p: [-1.86, 0.42, -2.59], s: 0.035 });
  b.add(tube(0.09, 0.13, 0.05), GOLD, { p: [-1.86, 0.675, -2.95] }).add(tube(0.03, 0.04, 0.3, 8), GOLD, { p: [-1.86, 0.84, -2.95] });
  lights.add(tube(0.15, 0.27, 0.32, 14), "#ffdc8f", { p: [-1.86, 1.12, -2.95], to: "#fff0c4" });
  b.add(tube(0.075, 0.075, 0.13, 10), "#d8eef2", { p: [-1.66, 0.71, -2.72], to: "#f2fbfd" }).add(tube(0.08, 0.08, 0.03, 10), "#ef6a55", { p: [-1.66, 0.79, -2.72] });
  for (let i = 0; i < 5; i++) b.add(orb(0), "#ff9d3c", { p: [-1.66 + Math.cos(i * 1.3) * 0.045, 0.68 + i * 0.016, -2.72 + 0.05 + Math.sin(i * 1.3) * 0.02], s: 0.032 });
  b.add(tube(0.085, 0.085, 0.05, 12), "#64b3a7", { p: [-2.06, 0.75, -2.72], r: UP }).add(tube(0.068, 0.068, 0.055, 12), "#fffaf0", { p: [-2.06, 0.75, -2.718], r: UP }).add(slab(0.012, 0.05, 0.01, 0.002), "#2d2320", { p: [-2.06, 0.77, -2.685] }).add(slab(0.035, 0.012, 0.01, 0.002), "#2d2320", { p: [-2.045, 0.75, -2.685] });
  rough.add(slab(1.9, 0.7, 2.6, 0.02), OAK, { p: [BED, 0.36, -1.9] }).add(slab(1.7, 1.6, 0.12, 0.02), OAK, { p: [BED, 0.85, -3.17] }).add(slab(0.6, 0.6, 0.5, 0.02), OAK, { p: [-1.86, 0.32, -2.9] }).add(tube(0.15, 0.24, 0.28, 7), OAK, { p: [-1.86, 1.12, -2.95] });

  // Desk: drawers, a register, a bell, somebody's boarding passes
  b.add(slab(1.76, 0.1, 0.86, 0.035), OAK, { p: [0, 0.79, -2.1], to: "#cf9a66" }).add(slab(1.5, 0.3, 0.6, 0.02), WALNUT, { p: [0, 0.6, -2.12], to: "#a9713f" });
  for (const x of [-0.66, 0.66]) {
    b.add(slab(0.34, 0.68, 0.62, 0.03), WALNUT, { p: [x, 0.36, -2.12], to: "#a9713f" });
    for (const y of [0.2, 0.44, 0.63]) b.add(slab(0.26, 0.17, 0.03, 0.012), "#b57d49", { p: [x, y, -1.8] }).add(orb(1), GOLD, { p: [x, y, -1.775], s: 0.026 });
  }
  b.add(slab(0.98, 0.05, 0.62, 0.02), "#c2413b", { p: [0, 0.865, -2.04], r: [0.12, 0, 0] });
  for (const x of [-1, 1]) {
    b.add(slab(0.45, 0.05, 0.55, 0.02), "#fffdf5", { p: [x * 0.225, 0.9, -2.04], r: [0.12, 0, x * 0.09] });
    for (let i = 0; i < 5; i++) b.add(slab(0.3 - (i % 3) * 0.05, 0.006, 0.02, 0.002), "#a9b3c4", { p: [x * 0.225, 0.938 + (0.18 - i * 0.09) * 0.12, -2.22 + i * 0.09], r: [0.12, 0, x * 0.09] });
  }
  b.add(slab(0.05, 0.012, 0.5, 0.004), "#ef5a48", { p: [0.02, 0.93, -1.98], r: [0.12, 0, 0] });
  b.add(tube(0.02, 0.055, 0.48, 6), "#ffffff", { p: [0.66, 1.12, -2.2], r: [0.2, 0, -0.45], to: "#ffd3da" }).add(tube(0.06, 0.085, 0.1, 10), "#26324f", { p: [0.58, 0.89, -2.18] });
  b.add(new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), GOLD, { p: [-0.68, 0.86, -1.9], s: [0.1, 0.085, 0.1], to: "#fff0b8" }).add(tube(0.115, 0.115, 0.025, 12), WALNUT, { p: [-0.68, 0.85, -1.9] }).add(orb(0), GOLD, { p: [-0.68, 0.955, -1.9], s: 0.022 });
  for (let i = 0; i < 3; i++) b.add(slab(0.3, 0.012, 0.13, 0.004), "#fffdf5", { p: [0.64, 0.85 + i * 0.013, -1.84], r: [0, 0.2 + i * 0.22, 0] }).add(slab(0.07, 0.013, 0.131, 0.004), "#64b3a7", { p: [0.64 - 0.1 * Math.cos(0.2 + i * 0.22), 0.851 + i * 0.013, -1.84 + 0.1 * Math.sin(0.2 + i * 0.22)], r: [0, 0.2 + i * 0.22, 0] });
  rough.add(slab(1.7, 0.8, 0.8, 0.02), OAK, { p: [0, 0.42, -2.1] });

  // Table with a cloth that falls in folds, and two chairs
  const cloth: number[] = [];
  const dye: number[] = [];
  const weave: number[] = [];
  const [white, rose, deep] = ["#fffdf8", "#ffd9de", "#f0a9b4"].map((c) => new THREE.Color(c));
  const around = 40;
  [[0, 0.852], [1.06, 0.852], [1.13, 0.83], [1.15, 0.7], [1.2, 0.42]].forEach(([r, y], j) => {
    for (let i = 0; i < around; i++) {
      const a = (i / around) * Math.PI * 2;
      const fold = j > 2 ? Math.sin(a * 10) * 0.05 * (j - 2) : 0;
      cloth.push(Math.cos(a) * (r + fold), y - (j === 4 ? Math.cos(a * 10) * 0.02 : 0), Math.sin(a) * (r + fold));
      white.clone().lerp(j < 3 ? white : fold > 0 ? rose : deep, j < 3 ? 0 : 0.85).toArray(dye, dye.length);
      if (j) {
        const [p, q] = [(j - 1) * around + i, (j - 1) * around + ((i + 1) % around)];
        weave.push(p, q, p + around, q, q + around, p + around);
      }
    }
  });
  plant.add(shape(cloth, null, dye, weave), TABLE.x, 0, TABLE.z);
  b.add(tube(0.1, 0.13, 0.8, 9), WALNUT, { p: [TABLE.x, 0.4, TABLE.z] }).add(tube(0.42, 0.48, 0.06, 14), WALNUT, { p: [TABLE.x, 0.03, TABLE.z] });
  rough.add(tube(1.12, 1.18, 0.42, 14), OAK, { p: [TABLE.x, 0.64, TABLE.z] });
  const seat = new Build();
  seat.add(tube(0.3, 0.28, 0.06, 14), OAK, { p: [0, 0.48, 0] }).add(tube(0.27, 0.27, 0.06, 14), "#64b3a7", { p: [0, 0.525, 0], to: "#8fd0c4" });
  for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) seat.add(tube(0.03, 0.025, 0.48, 6), WALNUT, { p: [x, 0.24, z], to: OAK });
  for (const x of [-0.2, 0, 0.2]) seat.add(tube(0.022, 0.026, 0.56, 6), OAK, { p: [x, 0.78, -0.23], r: [-0.1, 0, 0] });
  seat.add(slab(0.52, 0.13, 0.05, 0.025), OAK, { p: [0, 1.08, -0.26], r: [-0.1, 0, 0], to: "#cf9a66" });
  const chair = seat.merge();
  for (const [x, z, yaw] of [[TABLE.x - 1.42, TABLE.z - 0.5, 1.25], [TABLE.x + 0.55, TABLE.z - 1.12, -0.2]]) {
    plant.add(chair, x, 0, z, { yaw });
    rough.add(tube(0.29, 0.29, 0.06, 8), OAK, { p: [x, 0.48, z] });
  }
  // Plates, and a jug of what was left of the bouquet
  for (const [x, z] of [[-0.28, 0.72], [0.55, 0.62], [-0.86, 0.12]]) b.add(tube(0.2, 0.13, 0.03, 16), "#ffffff", { p: [TABLE.x + x, 0.87, TABLE.z + z] }).add(tube(0.13, 0.13, 0.032, 14), "#dcefee", { p: [TABLE.x + x, 0.873, TABLE.z + z] });
  b.add(tube(0.07, 0.1, 0.24, 10), "#7eb7dd", { p: [TABLE.x + 0.5, 0.97, TABLE.z - 0.5], to: "#b9dcf0" });
  for (let i = 0; i < 9; i++) b.add(orb(1), ["#ff8fa8", "#fffaf0", "#ffc94f", "#6fbf5a"][i % 4], { p: [TABLE.x + 0.5 + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i + 1), 1.17 + (i % 3) * 0.06, TABLE.z - 0.5 + Math.sin(i * 2.4) * 0.05 * Math.sqrt(i + 1)], s: 0.075 });

  // Lamp over the table
  b.add(tube(0.012, 0.012, 1.25, 4), "#4b3527", { p: [TABLE.x - 0.1, 4.1, TABLE.z + 0.1] }).add(tube(0.07, 0.44, 0.3, 18), "#ef6a55", { p: [TABLE.x - 0.1, 3.42, TABLE.z + 0.1], to: "#ff917c" }).add(tube(0.445, 0.445, 0.03, 18), "#fffaf0", { p: [TABLE.x - 0.1, 3.27, TABLE.z + 0.1] });
  lights.add(orb(2), "#fff0b8", { p: [TABLE.x - 0.1, 3.25, TABLE.z + 0.1], s: 0.13 });

  // High shelf, all the way along: plates, copper, jars, and one trophy nobody explains
  for (const [x, w] of [[TABLE.x + 0.1, 2.9], [BED + 0.15, 2.6]]) {
    b.add(slab(w, 0.07, 0.34, 0.02), OAK, { p: [x, 3.98, BACK + 0.24], to: "#c99461" });
    for (const k of [-0.42, 0, 0.42]) b.add(slab(0.06, 0.24, 0.22, 0.02), WALNUT, { p: [x + k * w, 3.84, BACK + 0.2] });
  }
  for (let i = 0; i < 4; i++) b.add(tube(0.19, 0.17, 0.03, 16), ["#ffffff", "#bfe0dc", "#ffd9de", "#ffffff"][i], { p: [TABLE.x - 1.02 + i * 0.36, 4.2, BACK + 0.2], r: [Math.PI / 2 - 0.16, 0, 0] }).add(tube(0.11, 0.11, 0.034, 14), ["#7eb7dd", "#fffaf0", "#ef6a55", "#7eb7dd"][i], { p: [TABLE.x - 1.02 + i * 0.36, 4.2, BACK + 0.203], r: [Math.PI / 2 - 0.16, 0, 0] });
  for (const [x, c] of [[0.55, "#d9824a"], [0.92, "#ffc94f"], [1.2, "#e8715c"]] as [number, string][]) b.add(tube(0.12, 0.12, 0.24, 10), c, { p: [TABLE.x + x, 4.13, BACK + 0.24] }).add(tube(0.125, 0.125, 0.05, 10), "#fff3da", { p: [TABLE.x + x, 4.27, BACK + 0.24] });
  b.add(tube(0.13, 0.05, 0.18, 10), GOLD, { p: [BED - 0.7, 4.24, BACK + 0.24], to: "#fff0b8" }).add(tube(0.03, 0.09, 0.12, 8), GOLD, { p: [BED - 0.7, 4.08, BACK + 0.24] });
  for (const k of [-1, 1]) b.add(new THREE.TorusGeometry(0.06, 0.014, 5, 9), GOLD, { p: [BED - 0.7 + k * 0.14, 4.25, BACK + 0.24] });
  ["#e8715c", "#7eb7dd", "#f5cf52", "#7fb8a4", "#c58bf0", "#ef9a5a", "#4f7fae"].forEach((c, i) => b.add(slab(0.11, 0.34 + (i % 3) * 0.05, 0.22, 0.012), c, { p: [BED - 0.2 + i * 0.125, 4.19 + (i % 3) * 0.025, BACK + 0.24], r: [0, 0, i === 6 ? -0.14 : 0] }).add(slab(0.112, 0.03, 0.222, 0.004), "#fff3da", { p: [BED - 0.2 + i * 0.125, 4.12, BACK + 0.24], r: [0, 0, i === 6 ? -0.14 : 0] }));

  // Copper pans under the shelf
  for (const [x, r] of [[TABLE.x - 1.24, 0.15], [TABLE.x + 1.42, 0.17]]) b.add(tube(r, r * 0.9, 0.08, 14), "#d9824a", { p: [x, 3.42, BACK + 0.2], r: UP, to: "#f3ab72" }).add(slab(0.035, 0.28, 0.02, 0.008), "#8f5c33", { p: [x, 3.42 + r + 0.1, BACK + 0.2] });

  // A fig tree that is doing very well, and a small one that is not
  b.add(tube(0.3, 0.22, 0.44, 14), "#fffaf0", { p: [4.32, 0.22, -2.92] }).add(tube(0.31, 0.31, 0.07, 14), "#ef9a7c", { p: [4.32, 0.4, -2.92] }).add(tube(0.035, 0.05, 1.1, 6), "#8a5b3c", { p: [4.32, 0.9, -2.92], r: [0, 0, 0.05] });
  for (let i = 0; i < 26; i++) {
    const [a, r] = [i * 2.4, 0.16 + 0.3 * Math.sin((i / 26) * Math.PI)];
    b.add(orb(1), i % 2 ? "#3a8f4d" : "#4aa25a", { p: [4.3 + Math.cos(a) * r, 0.85 + (i / 26) * 1.15, -2.88 + Math.sin(a) * r], s: [0.2, 0.05, 0.12], r: [0.5 * Math.sin(a), -a, 0.55], to: "#8fd86c" });
  }
  rough.add(orb(1), OAK, { p: [4.32, 1.4, -2.9], s: [0.45, 0.6, 0.4] }).add(tube(0.3, 0.22, 0.44, 8), OAK, { p: [4.32, 0.22, -2.92] });
  b.add(tube(0.11, 0.08, 0.16, 10), "#e8715c", { p: [TABLE.x + 0.75, 1.68, BACK + 0.28] });
  for (let i = 0; i < 5; i++) b.add(orb(1), "#6fae5a", { p: [TABLE.x + 0.75 + Math.cos(i * 1.26) * 0.09, 1.8 + (i % 2) * 0.05, BACK + 0.28 + Math.sin(i * 1.26) * 0.05], s: [0.08, 0.05, 0.06], to: "#a8dc80" });

  // Around the photo: a frame with a mount, a brass lamp above, small pictures on the left
  b.add(slab(1.92, 1.54, 0.09, 0.04), WALNUT, { p: [0, 2.12, BACK + 0.12], to: "#b57d49" }).add(slab(1.74, 1.36, 0.1, 0.02), "#fffdf5", { p: [0, 2.12, BACK + 0.13] });
  b.add(tube(0.045, 0.045, 0.8, 8), GOLD, { p: [0, 3.02, BACK + 0.36], r: [0, 0, Math.PI / 2] }).add(tube(0.016, 0.016, 0.26, 5), GOLD, { p: [0, 2.97, BACK + 0.23], r: [1.2, 0, 0] });
  lights.add(slab(0.7, 0.03, 0.05, 0.01), "#fff3c4", { p: [0, 2.978, BACK + 0.37] });
  const frame = (x: number, y: number, w: number, h: number, wood: string, mount: string) => b.add(slab(w, h, 0.06, 0.02), wood, { p: [x, y, BACK + 0.11] }).add(slab(w - 0.09, h - 0.09, 0.07, 0.01), mount, { p: [x, y, BACK + 0.112] });
  frame(-1.72, 3.1, 0.42, 0.42, GOLD, "#cfe9f2");
  b.add(ball, "#ef5a48", { p: [-1.72, 3.1, BACK + 0.15], s: [0.12, 0.035, 0.02], r: [0, 0, 0.3] }).add(slab(0.05, 0.2, 0.012, 0.004), "#ef5a48", { p: [-1.71, 3.1, BACK + 0.155], r: [0, 0, 0.5] });
  frame(-1.24, 3.12, 0.34, 0.4, WALNUT, "#ffe3d6");
  b.add(heart(0.012), "#ef5a48", { p: [-1.24, 3.12, BACK + 0.148], s: 0.32 });
  frame(1.32, 3.14, 0.36, 0.36, GOLD, "#ffeec4");
  b.add(new THREE.CircleGeometry(0.1, 12, 0, Math.PI), "#e2a52c", { p: [1.32, 3.12, BACK + 0.15] }).add(slab(0.26, 0.025, 0.01, 0.003), "#c98d1e", { p: [1.32, 3.11, BACK + 0.152] });

  // Fairy lights and flags along the rail
  const string: THREE.BufferGeometry[] = [];
  for (const [a, z, sag] of [[-4.7, -1.4, 0.22], [-1.4, 1.4, 0.2], [1.4, 4.7, 0.22]]) {
    const points = hang([a, 3.66, BACK + 0.26], [z, 3.66, BACK + 0.26], sag, 12);
    string.push(rope(points, 0.01, "#a9713f"));
    points.slice(1, -1).forEach(([x, y, zz], i) => {
      if (i % 2) lights.add(orb(1), "#ffe08a", { p: [x, y - 0.05, zz], s: 0.045 });
      else b.add(new THREE.ConeGeometry(0.1, 0.2, 3), ["#ff7f8f", "#ffd24a", "#64c3b8", "#fffaf0", "#c58bf0"][(i / 2 + Math.round(a)) & 3], { p: [x, y - 0.1, zz], r: [Math.PI, 0, 0], s: [1, 1, 0.2] });
    });
  }
  return { still: join(b.merge(), plant.merge(), ...string), rough: rough.merge(), lights };
}

/** What lands on the table when a guest says yes. In the order one needs it the morning after. */
const menu = () => {
  const croissant = (b: Build, x: number, y: number, z: number, turn: number) => {
    for (let i = 0; i < 7; i++) {
      const a = turn + (i - 3) * 0.38;
      const fat = 0.085 - Math.abs(i - 3) * 0.017;
      b.add(ball, "#c9792f", { p: [x + Math.cos(a) * 0.17, y + fat * 0.7, z + Math.sin(a) * 0.17], s: [fat, fat * 0.95, 0.052], r: [0, -a, 0], to: "#f3bd6b" });
    }
    return b;
  };
  return [
    croissant(croissant(new Build(), 0, 0, 0, 0.6), 0.2, 0.04, 0.12, 2.4),
    [0, 1, 2, 3].reduce((n, i) => n.add(tube(0.23, 0.23, 0.055, 16), i % 2 ? "#dd9f4b" : "#eab765", { p: [i * 0.012, i * 0.06, 0], to: "#ffdf9e" }), new Build()).add(slab(0.12, 0.05, 0.12, 0.02), "#fff3a8", { p: [0.02, 0.25, 0] }).add(ball, "#d9772c", { p: [0.05, 0.215, 0.06], s: [0.15, 0.018, 0.13] }),
    new Build().add(tube(0.11, 0.09, 0.32), "#ffa53a", { p: [0, 0.14, 0], to: "#ffc45e" }).add(tube(0.118, 0.115, 0.05), "#fff6e6", { p: [0, 0.31, 0] }).add(tube(0.012, 0.012, 0.36, 5), "#ef5a48", { p: [0.05, 0.34, 0], r: [0, 0, -0.25] }).add(tube(0.08, 0.08, 0.02, 10), "#ffc94f", { p: [-0.1, 0.33, 0.02], r: UP }),
    new Build().add(tube(0.13, 0.09, 0.18), "#fffaf0", { p: [0, 0.09, 0] }).add(tube(0.11, 0.11, 0.02), "#6b4028", { p: [0, 0.175, 0] }).add(new THREE.TorusGeometry(0.06, 0.02, 5, 10), "#fffaf0", { p: [0.15, 0.09, 0] }).add(tube(0.2, 0.15, 0.02, 14), "#ffffff", { p: [0, 0, 0] }).add(heart(0.005), "#f3d6b4", { p: [0, 0.187, 0], r: [-Math.PI / 2, 0, 0], s: 0.2 }),
    new Build().add(ball, "#f0593e", { p: [0, 0.06, 0], s: 0.1, to: "#ff8a6b" }).add(ball, "#f0593e", { p: [0.17, 0.05, 0.05], s: 0.09, to: "#ff8a6b" }).add(ball, "#7fc45a", { p: [0.07, 0.08, 0.15], s: 0.1, to: "#b5e283" }),
    // Aspirin, still fizzing
    new Build().add(tube(0.085, 0.07, 0.24, 10), "#dff3f7", { p: [0, 0.11, 0], to: "#ffffff" }).add(tube(0.04, 0.04, 0.018, 9), "#ffffff", { p: [0.17, 0.012, 0.05] }).add(tube(0.045, 0.045, 0.19, 9), "#64b3a7", { p: [0.19, 0.045, -0.08], r: [0, 0.5, Math.PI / 2] }).add(tube(0.047, 0.047, 0.04, 9), "#ef5a48", { p: [0.27, 0.045, -0.124], r: [0, 0.5, Math.PI / 2] }),
  ];
};
const PLACES = [[-0.42, 0.42], [0.14, 0.4], [0.74, 0.16], [-0.74, -0.18], [0.08, -0.3], [-0.24, 0.02]];

export function buildHouse() {
  const group = new THREE.Group();
  group.position.x = ROOM_X;
  const shell = buildShell();
  const walls = meshOf(shell.still, solid, false);
  walls.receiveShadow = true;
  const pane = bent(new THREE.MeshBasicMaterial({ vertexColors: true }));
  group.add(walls, meshOf(shell.view, pane, false));

  // Quilt: turned back at the top, a swan folded out of a towel at the foot
  const quilt = new Build().add(slab(1.94, 0.26, 1.78, 0.12), "#6faad6", { p: [0, 0, 0], to: "#8cc0e6" }).add(slab(1.96, 0.27, 0.26, 0.1), "#fffdf5", { p: [0, 0.012, -0.8] });
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) quilt.add(slab(0.4, 0.03, 0.42, 0.015), ["#fff3da", "#ffc3cc", "#a9d3c6", "#ffe08a"][(i + j * 3) % 4], { p: [-0.66 + i * 0.44, 0.13, -0.4 + j * 0.47] }).add(heart(0.01), ["#ef7d6b", "#fffaf0", "#fffaf0", "#ef7d6b"][(i + j * 3) % 4], { p: [-0.66 + i * 0.44, 0.148, -0.4 + j * 0.47], r: [-Math.PI / 2, 0, 0], s: 0.28 });
  const neck = new THREE.CatmullRomCurve3([[0, 0.05, 0], [0.12, 0.22, 0], [0.05, 0.38, 0], [0.12, 0.46, 0], [0.19, 0.4, 0]].map((p) => new THREE.Vector3(...(p as THREE.Vector3Tuple))));
  for (const k of [-1, 1]) {
    const x = k * 0.27;
    quilt.add(ball, "#e8eef4", { p: [x + k * 0.1, 0.23, 0.66], s: [0.2, 0.11, 0.13], to: "#ffffff" }).add(ball, "#f3f6fa", { p: [x + k * 0.22, 0.29, 0.66], s: [0.13, 0.07, 0.1], r: [0, 0, k * 0.6], to: "#ffffff" });
    quilt.add(new THREE.TubeGeometry(neck, 10, 0.045, 6), "#eef2f7", { p: [x - k * 0.02, 0.19, 0.66], r: [0, k > 0 ? Math.PI : 0, 0], to: "#ffffff" });
  }
  const blanket = quilt.mesh();
  blanket.position.set(BED, 0.66, -1.42);
  group.add(blanket);

  const texture = paintPortrait();
  const picture = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 1.169), bent(new THREE.MeshBasicMaterial({ map: texture })));
  picture.position.set(0, 2.12, BACK + 0.19);
  group.add(picture);

  /** The second half, so that no single piece of work is long enough to be felt. Safe to ask twice. */
  let rest: { food: THREE.Mesh[]; signs: ReturnType<typeof createSigns> } | undefined;
  const complete = () => {
    if (rest) return rest;
    const { still, rough, lights } = furnish();
    group.add(shadowed(meshOf(join(rough, still), solid), rough.index!.count), lights.mesh(glow, false));
    const signs = createSigns([
      { text: "BRUNCH", ink: "#fff9e8", paper: "#33413f", lines: ["croissants", "coffee", "aspirin"] },
      { text: "TABLE 9", ink: "#6b4a33", paper: "#fff6e0", lines: ["the ex", "the mother", "the lawyer"] },
    ]);
    [[1.62, 2.12, 0.86, 1], [-1.5, 2.12, 0.76, 0.86]].forEach(([x, y, w, h], i) => {
      const board = signs.sign(i, w, h);
      board.position.set(x, y, BACK + 0.2);
      const back = new Build().add(slab(w + 0.12, h + 0.12, 0.08, 0.03), i ? "#64b3a7" : "#a9713f", { p: [x, y, BACK + 0.14] }).mesh(solid, false);
      group.add(back, board);
    });
    const food = menu().map((build, i) => {
      const mesh = build.mesh();
      mesh.position.set(TABLE.x + PLACES[i][0], 0.87, TABLE.z + PLACES[i][1]);
      mesh.scale.setScalar(0.001);
      group.add(mesh);
      return mesh;
    });
    return (rest = { food, signs });
  };

  let served = 0;
  let sleepy = 0;
  const wanted = { brunch: false, sleep: false };
  const day = new THREE.Color("#ffffff");
  const dark = new THREE.Color("#2b3768");
  const update = (dt: number) => {
    const { food, signs } = complete();
    served = Math.max(0, Math.min(2, served + (wanted.brunch ? dt * 1.8 : -dt * 5)));
    food.forEach((mesh, i) => {
      const t = Math.max(0, Math.min(1, served - i * 0.18));
      mesh.visible = t > 0;
      mesh.scale.setScalar(Math.max(0.001, t * (1 + Math.sin(t * Math.PI) * 0.45)) * 1.15);
      mesh.position.y = 0.87 + Math.sin(t * Math.PI) * 0.5;
    });
    sleepy = damp(sleepy, wanted.sleep ? 1 : 0, 5, dt);
    pane.color.copy(day).lerp(dark, sleepy);
    signs.night.value = sleepy * 0.8;
    blanket.position.y = 0.68 + sleepy * 0.4;
    return sleepy;
  };
  return { group, wanted, complete, update, bed: { x: ROOM_X + BED, z: -2.45, y: 0.86 } };
}
