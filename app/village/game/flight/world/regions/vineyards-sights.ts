import * as THREE from "three";
import { Build, glow, solid } from "../../../kit";
import { join, meshOf, shape } from "../../../shapes";
import { noise } from "../noise";
import { ball, block, boards, cone, gable, guest, heart, hoop, house, inside, lathe, pane, pearl, pipe, posts, sheet, small, tube, type Add } from "./bay-kit";

/** The sights of the vineyards. +x is the right of the way, +z back towards the plane. */

const lettering = boards({
  town: { rows: [["Hangover", 78], ["twinned with", 50], ["Open Bar", 50]], paper: "#fffaf0", ink: "#3b3452", edge: "#e05545" },
  tasting: { rows: [["Tasting", 88], ["Spitting would", 46], ["be rude.", 46]], paper: "#fff6e0", ink: "#8c3f5c" },
  castle: { rows: [["Reception", 74], ["Speeches are over,", 42], ["come quick.", 42]], paper: "#fff6e0", ink: "#5a6fa8" },
  plate: { rows: [["Yay us", 104]], paper: "#fffaf0", ink: "#e05545" },
  late: { rows: [["Nearly there", 84], ["(sort of)", 62]], paper: "#fffaf0", ink: "#3f7f66" },
});
const group = (...parts: THREE.Object3D[]) => new THREE.Group().add(...parts);

/** A slate roof that leans in from all four sides. */
const hipped = (w: number, h: number, d: number, top = 0.45) => {
  const [x, z, X, Z] = [w / 2, d / 2, (w / 2) * top, (d / 2) * top * 0.45];
  const corners = [[-x, 0, z], [x, 0, z], [x, 0, -z], [-x, 0, -z]];
  const upper = [[-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z]];
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < 4; i++) {
    const k = (i + 1) % 4;
    const s = position.length / 3;
    position.push(...corners[i], ...corners[k], ...upper[k], ...upper[i]);
    index.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  const s = position.length / 3;
  position.push(...upper.flat());
  index.push(s, s + 1, s + 2, s, s + 2, s + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
};
const SLATE = ["#6d82b4", "#a3b6dc"] as const;
const pennant = (put: Add, x: number, y: number, z: number, c: string) => {
  put(tube(0.04, 0.05, 1.7, 4), "#fff6e4", { p: [x, y + 0.85, z] });
  put(cone, c, { p: [x + 0.55, y + 1.45, z], r: [0, 0, -Math.PI / 2], s: [0.3, 1.1, 0.06] });
};

const HONEY: [string, string][] = [["#f3c98c", "#ffe6b8"], ["#f7d6a0", "#ffeecb"], ["#edbd84", "#fbdcae"], ["#fbdcb0", "#fff2d8"]];
/** Gueule-de-Bois, 312 inhabitants, all of them invited. */
export function village() {
  const b = new Build();
  const list: [x: number, z: number, y: number, w: number, h: number, floors: number][] = [
    [-9.5, 7.5, -0.6, 3.8, 3.4, 1], [-4.6, 9.4, -0.4, 4.2, 4.4, 2], [1.2, 9.8, -0.4, 3.6, 3.8, 1], [6.8, 8.6, -0.5, 4.4, 4.2, 2],
    [-11.4, 2.2, -0.4, 3.6, 4.6, 2], [-6.6, 4, 0.7, 3.6, 4.8, 2], [-1.4, 4.8, 1, 4, 4.2, 2], [4.4, 4, 0.9, 3.6, 5, 2], [9.8, 3.2, 0.2, 4, 4.2, 2],
    [-9, -3.4, 0.6, 3.8, 4.4, 2], [7.4, -2, 1.2, 3.8, 5, 2], [2.4, -8, 0.8, 4, 4.4, 2],
  ];
  list.forEach(([x, z, y, w, h, floors], i) =>
    house(inside(b, x, y, z, noise(i * 3.1, 2) * 0.34), {
      w, h, d: 3.5, floors, cols: w > 4 ? 3 : 2, wall: HONEY[i % 4][0], to: HONEY[i % 4][1], roof: i % 2 ? "#c9744f" : "#d58a5e", ridge: "#eaa877", pitch: 0.36,
      shutter: ["#7fa8c9", "#9fb87a", "#c97f86", "#fff6e4"][i % 4], lit: i % 4 === 1 ? 1 : -1,
    }),
  );
  const church = inside(b, -1.2, 1.6, -2.6, 0);
  church(block, "#f3c98c", { p: [0.6, 2.2, -2.6], s: [4.4, 6.4, 8.4], to: "#ffedca" });
  church(gable(8.4, 2.4, 4.4), "#ffedca", { p: [0.6, 5.4, -2.6], r: [0, Math.PI / 2, 0] });
  for (const side of [-1, 1]) church(block, "#c9744f", { p: [0.6 + side * 1.2, 6.55, -2.6], r: [0, 0, -side * 0.83], s: [3.4, 0.18, 8.8], to: "#eaa877" });
  church(block, "#f0c388", { p: [-0.2, 5, 2], s: [3.1, 12, 3.1], to: "#fff0cf" });
  church(block, "#fff4dc", { p: [-0.2, 11.1, 2], s: [3.5, 0.34, 3.5] });
  church(hipped(3.5, 8.6, 3.5, 0.02), SLATE[0], { p: [-0.2, 11.2, 2], to: SLATE[1] });
  church(ball, "#ffcf4d", { p: [-0.2, 19.9, 2], s: 0.24 });
  church(tube(0.05, 0.05, 1.3, 4), "#ffcf4d", { p: [-0.2, 20.6, 2] });
  church(block, "#ffcf4d", { p: [0.12, 21.1, 2], s: [0.75, 0.3, 0.06] });
  church(tube(0.82, 0.82, 0.14, 16), "#fffaf0", { p: [-0.2, 7.2, 3.56], r: [Math.PI / 2, 0, 0] });
  church(block, "#3b3452", { p: [-0.2, 7.42, 3.66], s: [0.1, 0.5, 0.04] });
  church(block, "#3b3452", { p: [0, 7.2, 3.66], s: [0.42, 0.1, 0.04] });
  for (const x of [-0.75, 0.35]) church(pane, "#7f6f8c", { p: [x, 9.7, 3.56], s: [0.62, 1.5, 1], to: "#a898b4" });
  church(tube(0.62, 0.62, 0.05, 14), "#8a5b3c", { p: [-0.2, 1.7, 3.56], r: [Math.PI / 2, 0, 0] });
  church(pane, "#8a5b3c", { p: [-0.2, 0.6, 3.59], s: [1.24, 2.2, 1] });
  // Bunting from the church to the baker's
  const from = [-0.5, 6.6, 1.2];
  const flags: THREE.BufferGeometry[] = [];
  for (const [x, y, z] of [[-9.6, 4.6, 8.4], [6.4, 5.2, 9.2]]) {
    const at = (t: number): THREE.Vector3Tuple => [from[0] + (x - from[0]) * t, from[1] + (y - from[1]) * t - Math.sin(t * Math.PI) * 1, from[2] + (z - from[2]) * t];
    b.add(pipe([0, 0.25, 0.5, 0.75, 1].map(at), 0.035, 8, 3), "#fff6e4");
    for (let i = 0; i < 11; i++) {
      const [fx, fy, fz] = at((i + 0.6) / 11.4);
      flags.push(sheet(1, 1, (u, v) => [fx + (u - 0.5) * 0.62 * (1 - v), fy - v * 0.8, fz + 0.05], () => ["#ff7f9f", "#fffaf0", "#4fc3b8", "#ffd24a"][i % 4]));
    }
  }
  return group(meshOf(join(b.merge(), ...flags), solid));
}

export function townSign() {
  const b = posts(new Build(), 5, 3.4, 3.7);
  // Somebody asleep on their feet
  guest(inside(b, 3.6, 0, 0.3, -0.5, 1), "#c08a5c", "round", { suit: "#2f3f72", arms: 0.1 });
  return group(meshOf(b.merge(), solid, false), lettering([{ key: "town", w: 5, p: [0, 3.7, 0] }]));
}
const barrel = (put: Add, x: number, y: number, z: number, lying = false) => {
  const r: THREE.Vector3Tuple = lying ? [Math.PI / 2, 0, 0] : [0, 0, 0];
  const at = (h: number): THREE.Vector3Tuple => (lying ? [x, y, z + h - 0.75] : [x, y + h, z]);
  put(lathe([[0, 0], [0.52, 0], [0.66, 0.5], [0.66, 1], [0.52, 1.5], [0, 1.5]], 12), "#a8683f", { p: at(0), r, to: "#d99a62" });
  for (const [h, w] of [[0.3, 0.63], [1.2, 0.63]]) put(tube(w + 0.02, w + 0.02, 0.12, 12), "#6f7898", { p: at(h), r });
};
/** Free tasting. The barrels are the furniture, and also the point. */
export function tasting() {
  const b = posts(new Build(), 5, 3.4, 4.2);
  const put = inside(b, 0, 0, 0);
  for (const x of [-1.4, 0, 1.4]) barrel(put, x, 0.66, 1.5, true);
  for (const x of [-0.7, 0.7]) barrel(put, x, 1.8, 1.5, true);
  barrel(put, -3.6, 0, 1.3);
  put(tube(0.06, 0.16, 0.26, 8), "#8c3f5c", { p: [-3.8, 1.64, 1.4], to: "#c96f8c" });
  put(tube(0.12, 0.12, 0.5, 8), "#2f7a4f", { p: [-3.4, 1.76, 1.2] });
  guest(inside(b, -4.7, 0, 1.5, 0.7), "#f0a052", "sharp", { suit: "#fffaf0", arms: 1.3 });
  return group(meshOf(b.merge(), solid, false), lettering([{ key: "tasting", w: 5, p: [0, 4.2, 0] }]));
}

/** Three arches over the river, wide enough for one car and a lot of politeness. */
export function bridge() {
  const outline = new THREE.Shape().moveTo(-9.5, 0.4).lineTo(-9.5, 3.5).quadraticCurveTo(0, 6.4, 9.5, 3.5).lineTo(9.5, 0.4).lineTo(9.5, -1.6).lineTo(-9.5, -1.6).lineTo(-9.5, 0.4);
  for (const [x, r] of [[-5, 1.7], [0, 2.15], [5, 1.7]]) {
    const hole = new THREE.Path().moveTo(x - r, -1.5).lineTo(x - r, 1).absarc(x, 1, r, Math.PI, 0, true).lineTo(x + r, -1.5).lineTo(x - r, -1.5);
    outline.holes.push(hole);
  }
  const b = new Build().add(new THREE.ExtrudeGeometry(outline, { depth: 3, bevelEnabled: false, curveSegments: 9 }), "#dba877", { p: [0, 0, -1.5], to: "#fff0cf" });
  const top = (x: number) => 3.5 + 1.45 * (1 - (x / 9.5) ** 2);
  for (const z of [-1.55, 1.55]) for (let i = 0; i < 16; i++) {
    const x = -8.9 + i * 1.187;
    b.add(block, i % 2 ? "#f6dcb0" : "#ffedca", { p: [x, top(x) + 0.28, z], r: [0, 0, -0.03 * x], s: [1.12, 0.62, 0.4], to: "#fff6e0" });
  }
  // Keystones, and the feet that part the water
  for (const [x, r] of [[-5, 1.7], [0, 2.15], [5, 1.7]]) for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    b.add(block, i % 2 ? "#fff2d4" : "#f0cf9c", { p: [x + Math.cos(a) * (r + 0.22), 1 + Math.sin(a) * (r + 0.22), 1.52], r: [0, 0, a], s: [0.5, 0.62, 0.12] });
  }
  for (const x of [-2.75, 2.75]) b.add(new THREE.CylinderGeometry(0.62, 0.78, 2.6, 4), "#d9ab80", { p: [x, 0.3, 1.55], to: "#ffe9c4" });
  return group(meshOf(b.merge(), solid));
}

/** The château, and the big white tent where the speeches have just finished. */
export function castle() {
  const b = new Build();
  const put = inside(b, 0, 0, 0);
  const [stone, light] = ["#f6d3a0", "#fff3da"];
  const windows = (n: number, w: number, y: number, z: number, tall: number, x0 = 0) => {
    for (let i = 0; i < n; i++) {
      const x = x0 + (i - (n - 1) / 2) * (w / n);
      put(pane, "#fff8ea", { p: [x, y, z + 0.02], s: [0.95, tall + 0.3, 1] });
      put(pane, "#5f7fa8", { p: [x, y, z + 0.05], s: [0.62, tall, 1], to: "#a9c6dc" });
    }
  };
  put(block, stone, { p: [0, 2.6, 0], s: [15, 7.2, 5.4], to: light });
  put(block, "#fffaf0", { p: [0, 6.2, 0], s: [15.5, 0.32, 5.9] });
  put(hipped(15.4, 3.6, 5.8, 0.72), SLATE[0], { p: [0, 6.35, 0], to: SLATE[1] });
  put(block, stone, { p: [0, 3.2, 0.7], s: [4.6, 8.6, 5.2], to: light });
  put(block, "#fffaf0", { p: [0, 7.5, 0.7], s: [5, 0.3, 5.6] });
  put(hipped(4.9, 4.2, 5.5, 0.4), SLATE[0], { p: [0, 7.6, 0.7], to: SLATE[1] });
  windows(3, 5, 1.9, 2.7, 1.7, -4.8);
  windows(3, 5, 1.9, 2.7, 1.7, 4.8);
  windows(3, 5, 4.8, 2.7, 1.3, -4.8);
  windows(3, 5, 4.8, 2.7, 1.3, 4.8);
  windows(3, 4.4, 5, 3.3, 1.6);
  put(pane, "#8a5b3c", { p: [0, 1.5, 3.35], s: [1.5, 2.8, 1], to: "#b47a50" });
  put(tube(1.05, 1.05, 0.1, 14), "#fffaf0", { p: [0, 8.9, 2.6], r: [1.12, 0, 0] });
  for (let i = 0; i < 3; i++) put(block, "#ffedd0", { p: [0, 0.75 - i * 0.28, 3.6 + i * 0.45], s: [3 + i * 0.8, 0.28, 0.9] });
  for (const x of [-4.8, 4.8]) {
    put(block, light, { p: [x, 7.3, 1.9], s: [1.2, 1.6, 1] });
    put(gable(1.5, 0.7, 1.4), SLATE[1], { p: [x, 8.1, 1.9] });
    put(pane, "#5f7fa8", { p: [x, 7.4, 2.43], s: [0.6, 0.95, 1] });
  }
  // Round towers with pointed hats
  for (const [x, z, r, h, hat] of [[-7.9, 2.2, 1.9, 8.6, 5.4], [7.9, 2.2, 1.9, 8.6, 5.4], [-6.8, -3, 1.6, 11.6, 5], [6.8, -3, 1.6, 11.6, 5]]) {
    put(lathe([[r * 1.12, -1], [r, 0.8], [r, h - 0.8], [r * 1.14, h - 0.3], [r * 1.14, h]], 16), stone, { p: [x, 0, z], to: light });
    put(lathe([[r * 1.32, 0], [r * 0.82, hat * 0.32], [r * 0.3, hat * 0.74], [0.02, hat]], 16), SLATE[0], { p: [x, h - 0.05, z], to: SLATE[1] });
    pennant(put, x, h + hat - 0.2, z, x < 0 ? "#ff7f9f" : "#ffd24a");
    for (const y of [2.4, 5.6]) put(pane, "#5f7fa8", { p: [x, y, z + r + 0.03], s: [0.55, 1.2, 1], to: "#a9c6dc" });
  }
  // Clipped hedges, and a carpet the dog has already used
  put(block, "#f06f7c", { p: [0, 0.1, 7.4], s: [1.7, 0.1, 6.6] });
  for (const x of [-1, 1]) for (let i = 0; i < 4; i++) put(ball, "#4f9e5a", { p: [x * 2, 0.6, 5.2 + i * 1.7], s: [0.62, 0.72, 0.62], to: "#a3d873" });
  // The tent
  const tent = inside(b, 8.6, -0.2, 10, -0.35);
  const drape: THREE.BufferGeometry[] = [];
  const [w, d] = [8.4, 5.6];
  for (const x of [-w / 2, -w / 6, w / 6, w / 2]) for (const z of [-d / 2, d / 2]) tent(tube(0.07, 0.07, 3, 5), "#e8b75a", { p: [x, 1.5, z] });
  const roof = sheet(10, 24, (u, v) => {
    const ridge = 1 - Math.abs(v - 0.5) * 2;
    const peaks = 0.5 + 0.5 * Math.cos(u * Math.PI * 6);
    const edge = v < 0.01 || v > 0.99 || u < 0.01 || u > 0.99;
    return [(u - 0.5) * (w + 0.7), 2.95 + ridge ** 1.5 * (1.3 + (1 - peaks) * 1.5) * (u < 0.03 || u > 0.97 ? 0.4 : 1) - (edge ? 0.12 : 0), (v - 0.5) * (d + 0.7)];
  }, (u, v) => (Math.abs(v - 0.5) > 0.46 ? "#ffe3e0" : u < 0.02 || u > 0.98 ? "#fff0e0" : "#fffdf8"));
  roof.rotateY(-0.35).translate(8.6, -0.2, 10);
  drape.push(roof);
  for (const x of [-2.4, 0, 2.4]) {
    tent(tube(0.85, 0.95, 0.9, 12), "#fffaf0", { p: [x, 0.5, 0.6] });
    tent(small, ["#ff7f9f", "#ffd24a", "#c9b6ff"][Math.round(x / 2.4) + 1], { p: [x, 1.15, 0.6], s: 0.26 });
  }
  const crowd: [number, number, string, "long" | "sharp" | "round", string][] = [[-1.2, 1.9, "#fff1e0", "long", "#ff9fb6"], [1.2, 1.6, "#a9774f", "round", "#2f3f72"], [3.4, 2, "#f0a052", "sharp", "#4fc3b8"]];
  for (const [x, z, fur, ears, suit] of crowd) guest(inside(b, 8.6 + x, 0, 10 + z + 1.4, 0.1), fur, ears, { suit, arms: 1.3, shades: false });
  const lamps = new Build();
  for (let i = 0; i < 13; i++) lamps.add(pearl, "#ffe08a", { p: [8.6 + Math.cos(0.35) * (-4.2 + i * 0.7) - Math.sin(0.35) * 3, 2.55 - Math.abs(Math.sin(i * 0.785)) * 0.3, 10 + Math.sin(0.35) * (-4.2 + i * 0.7) + Math.cos(0.35) * 3], s: 0.13 });
  return group(meshOf(join(b.merge(), ...drape), solid), lamps.mesh(glow, false));
}
export const castleSign = () => {
  const b = posts(new Build(), 5, 3.4, 4);
  return group(meshOf(b.merge(), solid, false), lettering([{ key: "castle", w: 5, p: [0, 4, 0] }]));
};

/** Lunch for forty, laid at eight in the morning. */
export const lunch = () => {
  const b = new Build();
  b.add(block, "#fffaf0", { p: [0, 1.02, 0], s: [1.9, 0.12, 13] });
  for (const x of [-0.94, 0.94]) b.add(block, "#f3e4d2", { p: [x, 0.72, 0], s: [0.06, 0.55, 13], to: "#fffaf0" });
  for (let i = 0; i < 9; i++) {
    const z = 5.6 - i * 1.4;
    for (const x of [-0.6, 0.6]) b.add(tube(0.26, 0.26, 0.05, 10), "#ffd6dc", { p: [x, 1.11, z] });
    if (i % 2) b.add(tube(0.1, 0.1, 0.5, 7), "#2f7a4f", { p: [0.05, 1.33, z] });
    else for (const [x, y, c] of [[0, 1.3, "#ff7f9f"], [0.2, 1.24, "#fffaf0"], [-0.2, 1.24, "#ffd24a"]] as const) b.add(small, c, { p: [x, y, z], s: 0.19 });
    for (const x of [-1.6, 1.6]) b.add(block, "#d99a62", { p: [x, 0.55, z], s: [0.62, 0.1, 0.62] }).add(block, "#efbc84", { p: [x + Math.sign(x) * 0.28, 0.95, z], s: [0.08, 0.9, 0.6] }).add(block, "#a9713f", { p: [x, 0.25, z], s: [0.4, 0.55, 0.4] });
  }
  // Three have already sat down. One will not be getting up.
  guest(inside(b, 1.55, 0.42, 5.6, -0.9), "#fff1e0", "long", { suit: "#4fc3b8", arms: 1.2 });
  guest(inside(b, -1.55, 0.42, 4.2, 0.9), "#a9774f", "round", { suit: "#fffaf0", arms: 1.4 });
  b.add(ball, "#f0a052", { p: [0.75, 1.5, 2.8], s: [0.5, 0.44, 0.52] }).add(ball, "#2f3f72", { p: [1.45, 0.95, 2.8], s: [0.5, 0.46, 0.4], r: [0, 0, 0.7] });
  for (const z of [2.45, 3.15]) b.add(cone, "#f0a052", { p: [0.85, 1.96, z], s: [0.14, 0.32, 0.18] });
  return group(meshOf(b.merge(), solid));
};

const wheel = (put: Add, x: number, y: number, z: number, r: number, hub = "#ffe9b0") => {
  put(tube(r, r, 0.26, 14), "#4a4152", { p: [x, y, z], r: [0, 0, Math.PI / 2] });
  put(tube(r * 0.55, r * 0.55, 0.3, 10), hub, { p: [x, y, z], r: [0, 0, Math.PI / 2] });
};
/** The side view of a car, given a width and soft edges. */
const pressed = (points: [number, number][], width: number) => {
  const outline = new THREE.Shape(new THREE.SplineCurve(points.map(([z, y]) => new THREE.Vector2(z, y))).getPoints(points.length * 3));
  return new THREE.ExtrudeGeometry(outline, { depth: width - 0.24, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.12, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -(width - 0.24) / 2).rotateY(-Math.PI / 2);
};
/** Two horsepower, two newlyweds, five tin cans. Drives towards +z. */
export function deuche() {
  const b = new Build();
  const [paint, pale] = ["#7fb6c9", "#c9e8ea"];
  b.add(pressed([[-1.75, 0.55], [-1.72, 1], [-1.2, 1.35], [0.6, 1.36], [1.5, 1.2], [1.82, 0.85], [1.75, 0.5], [0, 0.45], [-1.75, 0.55]], 1.35), paint, { to: pale });
  b.add(pressed([[-1.5, 1.2], [-1.15, 1.85], [-0.4, 2.12], [0.25, 1.98], [0.75, 1.32], [0, 1.2], [-1.5, 1.2]], 1.3), pale, { to: "#fffaf0" });
  for (const z of [-1.1, 1.15]) for (const x of [-1, 1]) {
    b.add(ball, paint, { p: [x * 0.78, 0.62, z], s: [0.26, 0.42, 0.62], to: pale });
    wheel(inside(b, 0, 0, 0), x * 0.8, 0.34, z, 0.36);
  }
  // Seen from behind: the window, the lamps, the bumper
  b.add(block, "#5f7f98", { p: [0, 1.62, -1.38], r: [0.5, 0, 0], s: [0.85, 0.42, 0.06] });
  b.add(tube(0.05, 0.05, 1.7, 6), "#fff6e4", { p: [0, 0.62, -1.98], r: [0, 0, Math.PI / 2] });
  for (const x of [-0.62, 0.62]) b.add(small, "#ff5a48", { p: [x, 0.98, -1.82], s: [0.1, 0.12, 0.06] }).add(small, "#fff3c0", { p: [x, 1.18, 1.72], s: 0.2 });
  for (const [x, c] of [[-0.32, "#8a5a3c"], [0.32, "#7a4d32"]] as const) b.add(ball, c, { p: [x, 2.22, -0.1], s: 0.31 });
  // Her veil goes on for some time
  const veil = sheet(6, 3, (u, v) => [-0.42 + (u - 0.5) * (0.34 + v * 0.3) - v * 0.5, 2.46 + v * 0.35 + Math.sin(v * 7) * 0.12, -0.3 - v * 1.9], () => "#ffffff");
  for (let i = 0; i < 5; i++) b.add(small, ["#ff7f9f", "#fffaf0", "#ffd24a"][i % 3], { p: [-0.7 + i * 0.35, 1.24, -1.72], s: 0.15 });
  const plate = lettering([{ key: "plate", w: 1.15, h: 0.56, p: [0, 0.98, -1.93], r: [0, Math.PI, 0] }]);
  const cans = new Build();
  for (let i = 0; i < 5; i++) {
    const [x, z] = [-0.7 + i * 0.35, -3 - ((i * 7) % 5) * 0.32];
    cans.add(pipe([[x * 0.6, 0.55, -1.95], [x * 0.8, 0.25, -2.4], [x, 0.18, z]], 0.02, 4, 3), "#fff6e4");
    cans.add(tube(0.15, 0.15, 0.36, 8), i % 2 ? "#e8edf6" : "#ffb35c", { p: [x, 0.17, z - 0.15], r: [Math.PI / 2, 0, i] }).add(tube(0.155, 0.155, 0.16, 8), i % 2 ? "#ef6a58" : "#fffaf0", { p: [x, 0.17, z - 0.15], r: [Math.PI / 2, 0, i] });
  }
  const love = new Build().add(heart(0.08), "#ff5f7a", { p: [0, 1.26, -1.86], s: 0.62, r: [0.25, 0, 0] });
  return group(meshOf(join(b.merge(), veil, love.merge()), solid), plate, cans.mesh(solid, false));
}
export const rattle = (object: THREE.Object3D, time: number) => {
  const cans = object.children[2];
  cans.position.y = Math.abs(Math.sin(time * 13)) * 0.09;
  cans.rotation.y = Math.sin(time * 6.1) * 0.07;
};

/** The guests who trusted the best man with the directions. Drives towards +z. */
export function tractor() {
  const b = new Build();
  const put = inside(b, 0, 0, 0);
  put(block, "#3f9f82", { p: [0, 1.35, 2.5], s: [0.95, 0.85, 1.9], to: "#7fd0b0" });
  put(tube(0.48, 0.48, 1.9, 12), "#5fbb9a", { p: [0, 1.72, 2.5], r: [Math.PI / 2, 0, 0], to: "#a4e2c8" });
  put(block, "#3f9f82", { p: [0, 1.3, 1.1], s: [1.3, 0.9, 1.1] });
  put(tube(0.07, 0.07, 1.2, 6), "#4a4152", { p: [0.3, 2.6, 2.9] });
  for (const x of [-1, 1]) {
    wheel(put, x * 0.95, 1, 0.9, 1.02, "#ffd24a");
    wheel(put, x * 0.75, 0.52, 3.1, 0.52, "#ffd24a");
    put(block, "#3f9f82", { p: [x * 0.95, 2.05, 0.9], s: [0.42, 0.12, 1.6], to: "#7fd0b0" });
  }
  // A driver of the old school
  put(ball, "#5a78b0", { p: [0, 2.15, 0.85], s: [0.42, 0.55, 0.36] });
  put(ball, "#f8d0b0", { p: [0, 2.95, 0.85], s: 0.42 });
  put(lathe([[0.95, 0], [0.5, 0.08], [0.44, 0.42], [0, 0.5]], 14), "#f0c56a", { p: [0, 3.12, 0.85], to: "#ffe5a0" });
  // The trailer
  put(block, "#c07f4f", { p: [0, 1.15, -2.6], s: [2.5, 0.2, 4.4], to: "#d99a62" });
  for (const x of [-1.2, 1.2]) put(block, "#d99a62", { p: [x, 1.55, -2.6], s: [0.12, 0.62, 4.4], to: "#efbc84" });
  put(block, "#d99a62", { p: [0, 1.55, -4.75], s: [2.5, 0.62, 0.12], to: "#efbc84" });
  put(tube(0.08, 0.08, 1.6, 5), "#8a5b3c", { p: [0, 1, -0.1], r: [Math.PI / 2, 0, 0] });
  for (const x of [-1.15, 1.15]) for (const z of [-1.5, -3.6]) wheel(put, x, 0.55, z, 0.55, "#efbc84");
  for (const [x, z] of [[-0.6, -1.3], [0.6, -1.3], [-0.6, -3.9], [0.6, -3.9]]) put(block, "#f3cf72", { p: [x, 1.55, z], s: [1, 0.6, 0.9], to: "#ffe9a0" });
  const crowd: [number, number, number, string, "long" | "sharp" | "round", string][] = [[-0.62, -1.4, 2.6, "#fff1e0", "long", "#2f3f72"], [0.62, -1.7, 3.5, "#f0a052", "sharp", "#ff9fb6"], [-0.6, -3.6, 3.1, "#a9774f", "round", "#fffaf0"], [0.6, -3.8, 2.9, "#d9b48c", "long", "#c9b6ff"]];
  for (const [x, z, turn, fur, ears, suit] of crowd) {
    const who = inside(b, x, 1.6, z, turn, 0.86);
    guest(who, fur, ears, { suit, arms: 1.5 });
    who(tube(0.14, 0.04, 0.24, 7), "#ffe08a", { p: [0.86, 1.62, 0.05], to: "#fff8dc" });
  }
  const board = lettering([{ key: "late", w: 1.9, h: 0.95, p: [0, 1.5, -4.84], r: [0, Math.PI, 0] }]);
  for (const x of [-1.15, 1.15]) put(tube(0.04, 0.04, 2.4, 4), "#8a5b3c", { p: [x, 2.6, -4.7] });
  const flags = Array.from({ length: 6 }, (_, i) => sheet(1, 1, (u, v) => [-1 + i * 0.4 + (u - 0.5) * 0.34 * (1 - v), 3.7 - Math.sin(((i + 0.5) / 6) * Math.PI) * 0.35 - v * 0.42, -4.7], () => ["#ff7f9f", "#fffaf0", "#4fc3b8"][i % 3]));
  b.add(hoop(0.4, 0.09, 12), "#ff7f9f", { p: [0, 1.6, 3.5] });
  return group(meshOf(join(b.merge(), ...flags), solid), board);
}

/** A few vines, in rows that go somewhere: one bush, 4 long, that is cheap enough to plant by the hundred. */
export function vine() {
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const [dark, leaf, tip] = ["#3f7d43", "#6fb04c", "#c0dd6c"].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  const section: [number, number, number][] = [[-0.34, 0.12, 0], [-0.62, 0.72, 0.35], [-0.34, 1.28, 0.8], [0, 1.46, 1], [0.34, 1.28, 0.8], [0.62, 0.72, 0.35], [0.34, 0.12, 0]];
  const steps = 7;
  for (let i = 0; i <= steps; i++) {
    const end = i === 0 || i === steps ? 0.5 : 1;
    const swell = (i % 2 ? 1.12 : 0.86) * end;
    section.forEach(([x, y, t], k) => {
      position.push(x * swell + noise(i * 1.7, k) * 0.06, (y - 0.7) * (0.5 + 0.5 * end) * (i % 2 ? 1.05 : 0.95) + 0.7, (i / steps - 0.5) * 4.1);
      c.copy(dark).lerp(leaf, Math.min(1, t * 1.7)).lerp(tip, Math.max(0, t - 0.55) * 1.7).multiplyScalar(i % 2 ? 1 : 0.88);
      colour.push(c.r, c.g, c.b);
      if (!i || !k) return;
      const v = i * 7 + k;
      index.push(v, v - 1, v - 8, v, v - 8, v - 7);
    });
  }
  const caps = [0, 1].flatMap((end) => [1, 2, 3, 4, 5].flatMap((k) => (end ? [steps * 7, steps * 7 + k + 1, steps * 7 + k] : [0, k, k + 1])));
  const b = new Build();
  for (const [x, z] of [[0.6, -1.1], [-0.6, 0.5], [0.58, 1.3]]) b.add(new THREE.OctahedronGeometry(0.17), "#7f4f8c", { p: [x, 0.62, z], s: [1, 1.5, 1], to: "#a878b8" });
  return join(shape(position, null, colour, [...index, ...caps]), b.merge());
}

export const poplar = (seed: number) => {
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const [dark, mid, tip] = ["#3f8a50", "#6fb557", "#c4e57c"].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  const [rings, around] = [9, 10];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings;
    const r = 1.05 * Math.sin(Math.min(1, t * 1.05 + 0.1) * Math.PI) ** 0.62 * (1 - t * 0.35) + (j === rings ? 0 : 0.05);
    for (let i = 0; i < around; i++) {
      const a = ((i + (j % 2) * 0.5) / around) * Math.PI * 2;
      const puff = 1 + ((i + j) % 2 ? 0.13 : -0.1) + noise(i + seed, j * 0.9) * 0.12;
      position.push(Math.cos(a) * r * puff, 1 + t * 8, Math.sin(a) * r * puff);
      c.copy(dark).lerp(mid, Math.min(1, t * 1.6 + 0.15)).lerp(tip, Math.max(0, t - 0.45) * 0.9 + ((i + j) % 2 ? 0.16 : 0));
      colour.push(c.r, c.g, c.b);
      if (!j) continue;
      const [p, q] = [(j - 1) * around + i, (j - 1) * around + ((i + 1) % around)];
      index.push(p, p + around, q, q, p + around, q + around);
    }
  }
  return join(new Build().add(tube(0.16, 0.26, 1.8, 6), "#8a6248", { p: [0, 0.6, 0], to: "#b58a66" }).merge(), shape(position, null, colour, index));
};

/** Hot-air balloons for people who booked. Stripes, scallops, and a basket. */
export function montgolfier(stripes: string[]) {
  const b = new Build();
  const gores = 14;
  const profile: [number, number][] = [[0.55, 0], [1.5, 1.4], [2.55, 3.1], [2.95, 4.7], [2.7, 6.2], [1.75, 7.4], [0.6, 7.95], [0, 8]];
  for (let i = 0; i < gores; i++) b.add(lathe(profile, 1, (i / gores) * Math.PI * 2, (Math.PI * 2) / gores), stripes[i % stripes.length]);
  b.add(tube(3, 2.98, 0.34, 20), "#ffd98a", { p: [0, 4.75, 0] });
  b.add(block, "#b97a4c", { p: [0, -1.7, 0], s: [1, 0.8, 1], to: "#dba06c" }).add(block, "#8a5b3c", { p: [0, -1.28, 0], s: [1.12, 0.12, 1.12] });
  for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) b.add(tube(0.025, 0.025, 1.4, 3), "#fff6e4", { p: [x, -0.6, z] });
  return b.merge();
}

export const sheep = () => {
  const b = new Build();
  for (const [x, y, z, r] of [[0, 0.72, 0, 0.5], [0.26, 0.78, -0.3, 0.38], [-0.26, 0.76, -0.3, 0.38], [0, 0.95, 0.1, 0.4], [0, 0.72, 0.4, 0.36]]) b.add(small, "#f2e6d4", { p: [x, y, z], s: r, to: "#ffffff" });
  b.add(small, "#6a5866", { p: [0, 0.98, 0.72], s: [0.2, 0.25, 0.24] });
  for (const x of [-1, 1]) {
    b.add(pearl, "#6a5866", { p: [x * 0.24, 1.06, 0.62], s: [0.16, 0.06, 0.08] });
    for (const z of [-0.3, 0.3]) b.add(tube(0.06, 0.05, 0.45, 4), "#6a5866", { p: [x * 0.22, 0.2, z] });
    // Formal wear was compulsory
    b.add(cone, "#ef5a6a", { p: [x * 0.12, 0.7, 0.84], r: [0, 0, (x * Math.PI) / 2], s: [0.12, 0.22, 0.07] });
  }
  return b.merge();
};
export const barrels = () => {
  const b = new Build();
  const put = inside(b, 0, 0, 0);
  barrel(put, -0.7, 0, 0);
  barrel(put, 0.75, 0, 0.2);
  barrel(put, 0.1, 0.66, 1.5, true);
  return b.merge();
};
export const farm = () => {
  const b = new Build();
  house(inside(b, 0, 0, 0), { w: 6, h: 3.4, d: 4, wall: "#f3c98c", to: "#ffeccb", roof: "#c9744f", ridge: "#eaa877", cols: 3, floors: 2, pitch: 0.34, shutter: "#8fb0c9" });
  house(inside(b, 4.4, 0, 0.6), { w: 3.4, h: 2.1, d: 3.2, wall: "#edbd84", to: "#fbdcae", roof: "#d58a5e", ridge: "#eaa877", cols: 2, floors: 1, pitch: 0.36, chimney: false, sides: false });
  return b.merge();
};
