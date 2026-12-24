import * as THREE from "three";
import { Build, glow, solid } from "../../../kit";
import { clump, join, meshOf, shape, Stamps } from "../../../shapes";
import { noise, smooth } from "../noise";
import { ball, block, boards, cone, crag, guest, heart, hoop, house, hull, inside, lathe, limestone, parasol, pearl, pipe, posts, sheet, small, tube } from "./bay-kit";

/** The big things of the bay. In all of them 0 is the level of the sea, +x the right of the way and +z back towards the plane. */

const lettering = boards({
  bar: { rows: [["Open bar", 104], ["straight on", 80]], paper: "#2f6fc0", ink: "#ffffff" },
  family: { rows: [["The in-laws", 74], ["No turning", 58], ["back", 58]], paper: "#2f6fc0", ink: "#ffffff" },
  love: { rows: [["All other", 74], ["directions", 74], ["♥", 96]], paper: "#fff6e0", ink: "#e05545" },
  singles: { rows: [["Singles,", 84], ["swim!", 104]], paper: "#fff6e0", ink: "#e05545" },
  ring: { rows: [["Ring lost here.", 56], ["Not a word", 72], ["to the bride.", 72]], paper: "#fff6e0", ink: "#3f7f96" },
  port: { rows: [["Cold Feet", 88], ["Harbor", 78]], paper: "#fffaf0", ink: "#3b3452", edge: "#e05545" },
  label: { rows: [["B & G", 130], ["The morning after", 44]], paper: "#fff6e0", ink: "#b8803a" },
});
const group = (...parts: THREE.Object3D[]) => new THREE.Group().add(...parts);
const still = (b: Build, shadow = true) => meshOf(b.merge(), solid, shadow);

/** Icing that has run over the edge, further in some places than in others. */
function icing(r: number, y: number, depth: number, drops: number, colour: string, from = 0, length = Math.PI * 2) {
  const n = drops * 4;
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = from + (i / n) * length;
    const run = depth * (0.35 + 0.65 * Math.abs(Math.cos((i / 4) * Math.PI)) ** 1.6 * (0.65 + 0.35 * Math.sin(i * 1.7)));
    for (const [k, h] of [[0.86, 0.14], [1.0, 0.1], [1.035, -0.12], [1.04, -run], [1.0, -run - 0.1]]) position.push(Math.sin(a) * r * k, y + h, Math.cos(a) * r * k);
    if (!i) continue;
    for (let k = 1; k < 5; k++) {
      const v = i * 5 + k;
      index.push(v, v - 1, v - 6, v, v - 6, v - 5);
    }
  }
  const c = new THREE.Color(colour).toArray();
  return shape(position, null, position.map((_, i) => c[i % 3]), index);
}

/** Four floors of wedding cake, on an island of its own. Somebody has already been at it. */
export function cake() {
  const b = new Build();
  const extra: THREE.BufferGeometry[] = [];
  const sugar = new Stamps();
  const dots = new Map<string, THREE.BufferGeometry>();
  const dot = (colour: string) => dots.get(colour) ?? dots.set(colour, new Build().add(pearl, colour).merge()).get(colour)!;
  b.add(lathe([[0, 0], [8.5, 0], [8.8, 0.18], [8.5, 0.4], [0, 0.4]], 40), "#e8b75a", { p: [0, 0.2, 0], to: "#fff0b8" });
  const [gap, wide] = [0.18, 0.62];
  let y = 0.6;
  const tiers: [number, number, string, string, string][] = [[7, 3.1, "#ffe9d6", "#fffaf0", "#ff9fb6"], [5.2, 2.9, "#ffb9c8", "#ffdbe2", "#fff8ee"], [3.55, 2.6, "#ffe9d6", "#fffaf0", "#ff9fb6"], [2.1, 2.3, "#ffb9c8", "#ffdbe2", "#fff8ee"]];
  tiers.forEach(([r, h, low, high, cream], floor) => {
    const [from, length] = floor ? [0, Math.PI * 2] : [gap + wide, Math.PI * 2 - wide];
    b.add(lathe([[floor ? r * 0.5 : 0.01, 0], [r, 0], [r * 1.01, h * 0.5], [r, h - 0.22], [r - 0.2, h], [0.01, h]], 40, from, length), low, { p: [0, y, 0], to: high });
    extra.push(icing(r, y + h, h * 0.42, Math.round(r * 2.6), cream, from, length));
    const pearls = Math.round(r * 3);
    for (let i = 0; i < pearls; i++) {
      const a = from + ((i + 0.5) / pearls) * length;
      sugar.add(dot(floor % 2 ? "#fff8ee" : "#ffc2d0"), Math.sin(a) * (r + 0.05), y + 0.2, Math.cos(a) * (r + 0.05), { s: 0.34 });
    }
    // The slice that is missing shows what is inside.
    if (!floor) {
      for (const [a, side] of [[gap, -1], [gap + wide, 1]]) {
        const layers = ["#e8a860", "#fff4dc", "#f2788c", "#fff4dc", "#e8a860", "#fff4dc", "#f2788c", "#e8a860"];
        layers.forEach((c, k) => b.add(block, c, { p: [Math.sin(a) * r * 0.5 + Math.cos(a) * 0.03 * side, y + ((k + 0.5) / layers.length) * (h - 0.1), Math.cos(a) * r * 0.5 - Math.sin(a) * 0.03 * side], r: [0, a, 0], s: [0.07, (h - 0.1) / layers.length + 0.01, r * 0.99] }));
      }
      b.add(tube(5.25, 5.25, 0.1, 30), "#e8a860", { p: [0, y + h - 0.05, 0] });
    }
    y += h;
  });
  const roses = ["#ff6f8c", "#fff4ea", "#ffb04a", "#ff9fb6"].map((colour) => {
    const rose = new Build();
    for (let k = 0; k < 5; k++) rose.add(pearl, colour, { p: [Math.cos(k * 1.257) * 0.62, Math.sin(k * 1.257) * 0.62, 0.05], s: [0.62, 0.62, 0.4], to: "#fffaf2" });
    return rose.add(pearl, colour, { p: [0, 0, 0.35], s: 0.44 }).add(pearl, "#6fb765", { p: [0.9, -0.7, -0.05], s: [0.75, 0.3, 0.2], r: [0, 0, -0.6] }).merge();
  });
  // Sugar roses fall down the side in a garland.
  for (let i = 0; i < 17; i++) {
    const t = i / 16;
    const a = -0.95 + t * 1.9 + Math.sin(i * 2.4) * 0.12;
    const floor = Math.min(3, Math.floor((1 - t) * 4));
    const r = tiers[floor][0] + 0.12;
    const up = 0.6 + tiers.slice(0, floor).reduce((sum, [, h]) => sum + h, 0) + ((1 - t) * 4 - floor) * tiers[floor][1];
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    const size = 0.42 + (i % 3) * 0.1;
    sugar.add(roses[i % 4], x, up, z, { yaw: a * 0.6, s: size });
  }
  // The couple on top, under a heart.
  const [bride, groom] = [inside(b, -0.62, y, 0.3, 0.25), inside(b, 0.62, y, 0.3, -0.25)];
  bride(cone, "#fffdf8", { p: [0, 0.75, 0], s: [0.72, 1.6, 0.72] });
  bride(ball, "#efc09a", { p: [0, 1.75, 0], s: 0.42 });
  bride(ball, "#8a5a3c", { p: [0, 1.86, -0.1], s: [0.46, 0.42, 0.4] });
  bride(cone, "#ffffff", { p: [0, 1.4, -0.42], s: [0.62, 1.9, 0.3], r: [0.22, 0, 0] });
  groom(tube(0.36, 0.3, 1.2, 10), "#2f3f72", { p: [0, 0.65, 0] });
  groom(ball, "#f8d0b0", { p: [0, 1.72, 0], s: 0.42 });
  groom(ball, "#7a4d32", { p: [0, 1.88, -0.08], s: [0.45, 0.36, 0.42] });
  groom(block, "#ef5a48", { p: [0, 1.24, 0.34], s: [0.3, 0.14, 0.08] });
  const lit = new Build().add(heart(0.4), "#ff5f7a", { p: [0, y + 3.4, -0.5], s: 3, to: "#ffa3b5" });
  for (let i = 0; i < 26; i++) {
    const a = gap + wide + 0.1 + (i / 25) * (Math.PI * 2 - wide - 0.2);
    lit.add(pearl, "#fff0b0", { p: [Math.sin(a) * 7.12, 2.05 + Math.cos(i * Math.PI) * 0.16, Math.cos(a) * 7.12], s: 0.15 });
  }
  for (const x of [-1.25, 1.25]) b.add(pipe([[x, y - 0.1, -0.35], [x * 1.15, y + 1.6, -0.4], [x * 0.5, y + 2.8, -0.4]], 0.07, 6, 5), "#f0b93c", { to: "#fff0b8" });
  return group(meshOf(join(b.merge(), sugar.merge(), ...extra), solid), lit.mesh(glow, false));
}

/** A bottle for about nine hundred guests, in its bucket. */
export function bottle() {
  const b = new Build();
  b.add(lathe([[4.1, 0], [4.4, 0.2], [5.2, 4.6], [5.55, 4.85], [5.5, 5.15], [5.1, 5.1], [4.9, 4.4]], 34), "#9fb4d0", { to: "#f4f8ff" });
  for (const y of [1, 3.9]) b.add(hoop(4.55 + y * 0.145, 0.1, 34), "#ffffff", { p: [0, y, 0], r: [Math.PI / 2, 0, 0] });
  for (const x of [-1, 1]) b.add(hoop(0.75, 0.17, 14), "#d9a640", { p: [x * 5.45, 3.4, 0], to: "#ffe9a0" });
  for (let i = 0; i < 24; i++) b.add(block, "#a9dff0", { p: [Math.cos(i * 2.4) * (2.9 + (i % 3) * 0.75), 4.75 + (i % 4) * 0.22, Math.sin(i * 2.4) * (2.9 + (i % 3) * 0.75)], r: [i, i * 2, i * 3], s: 1.15, to: "#ffffff" });
  // Tipped to one side, as it was left.
  const tip = new Build();
  tip.add(lathe([[0.1, 0], [2.3, 0], [2.4, 0.4], [2.4, 7], [2.2, 8], [1.4, 9.4], [0.86, 10.6], [0.8, 13]], 30), "#1f5f45", { to: "#4fa574" });
  tip.add(lathe([[1.02, 10.3], [0.9, 12.6], [0.98, 12.7], [0.98, 13.3], [0.8, 13.4], [0.5, 13.4]], 22), "#e3a32e", { to: "#ffe69a" });
  tip.add(lathe([[2.43, 3.3], [2.44, 6.6]], 30), "#fff6e0");
  for (const y of [3.35, 6.55]) tip.add(hoop(2.42, 0.07, 30), "#e3a32e", { p: [0, y, 0], r: [Math.PI / 2, 0, 0] });
  // Foam that nobody has thought of stopping
  const foam = clump([[0, 13.5, 0, 0.75], [0.7, 13.1, 0.4, 0.55], [1, 12.3, 0.45, 0.5], [1.1, 11.5, 0.5, 0.4], [-0.5, 13.9, 0.3, 0.5], [0.1, 14.3, 0, 0.45]], { detail: 4, low: "#ffedc4", high: "#ffffff", dark: "#f2d9a4", core: [0.4, 13.1, 0.2] });
  const label = lettering([{ key: "label", w: 3.7, h: 2.6, p: [0, 5, 0], round: 2.47 }]);
  const tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.06, 0, -0.17)).setPosition(-0.7, 0.7, 0.2);
  label.geometry.applyMatrix4(tilt);
  const all = join(b.merge(), join(tip.merge(), foam).applyMatrix4(tilt));
  const cork = new Build().add(tube(0.6, 0.6, 0.9, 12), "#d9a968").add(tube(0.85, 0.66, 0.7, 12), "#c98f4c", { p: [0, 0.75, 0], to: "#ecc88a" }).mesh(solid, false);
  const fizz = new Build();
  for (let i = 0; i < 18; i++) fizz.add(pearl, i % 3 ? "#fff3c4" : "#ffffff", { p: [Math.sin(i * 2.1) * (0.3 + i * 0.09), i * 0.42, Math.cos(i * 2.1) * (0.3 + i * 0.09)], s: 0.16 + (i % 3) * 0.08 });
  return group(meshOf(all, solid, false), label, cork, fizz.mesh(glow, false));
}
export const moveBottle = ({ children }: THREE.Object3D, time: number) => {
  const [, , cork, fizz] = children;
  // The cork leaves every six seconds, and goes a long way.
  const t = time % 6;
  cork.position.set(1.7 + t * 2.4, 14.2 + t * 13 - t * t * 4.6, t * 1.2);
  cork.rotation.set(t * 4, 0, t * 5);
  cork.visible = cork.position.y > -1;
  fizz.position.set(1.7, 13.9, 0.4);
  fizz.scale.setScalar(0.35 + smooth(0, 0.5, t) * 0.85);
  fizz.scale.y *= 1 - t / 7;
  fizz.rotation.y = time * 1.5;
};

/** The way through the cliffs. The hole is 21 wide and 13 high: nobody has to be brave. */
export function arch() {
  const spine: [number, number, number, number][] = [[-19, -3, 7.2, 6.4], [-18, 3.5, 6.6, 6], [-16, 9.5, 5.4, 5.4], [-11.5, 14.6, 3.9, 4.8], [-5, 17, 2.7, 4.3], [2, 16.8, 2.4, 4], [8.6, 14.4, 2.5, 3.8], [12.9, 9.6, 2.35, 3.5], [14.4, 4.2, 2.5, 3.6], [14.9, -3, 3.4, 4.3]];
  const curve = new THREE.CatmullRomCurve3(spine.map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const [long, around] = [60, 20];
  const position: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= long; i++) {
    const t = i / long;
    const at = curve.getPoint(t);
    const along = curve.getTangent(t);
    const k = Math.min(spine.length - 2, Math.floor(t * (spine.length - 1)));
    const f = t * (spine.length - 1) - k;
    const [thick, deep] = [2, 3].map((n) => spine[k][n] + (spine[k + 1][n] - spine[k][n]) * f);
    for (let j = 0; j < around; j++) {
      const a = (j / around) * Math.PI * 2;
      const [out, back] = [Math.cos(a), Math.sin(a)];
      // Squarer than a pipe, with ledges at the same heights as the cliffs.
      const square = 1 / Math.max(Math.abs(out) ** 0.7, Math.abs(back) ** 0.7, 0.86);
      const [px, py] = [at.x - along.y * out * thick, at.y + along.x * out * thick];
      const ledge = 1 - smooth(0.5, 0.8, (py / 2.1 + 20) % 1) * 0.13 + noise(px * 0.5, py * 0.5 + back) * 0.12;
      position.push(px, py, back * deep * square * ledge + Math.sin(px * 0.5) * 0.5);
      if (!i) continue;
      const [p, q] = [(i - 1) * around + j, (i - 1) * around + ((j + 1) % around)];
      index.push(p, q, p + around, q, q + around, p + around);
    }
  }
  const rock = join(limestone(position, index), crag(3, 9, 15.5, { x: -27, z: -3, long: 1.2, around: 26 }), crag(8, 5.5, 8.5, { x: -20, z: 6.5, around: 18 }), crag(12, 3.4, 3.6, { x: 17.5, z: 2.5, around: 14 }));
  const pines = [[-24, 15.6, -2, 1.25, 5], [-29, 15.8, 1, 1.05, 9], [-9.5, 17.6, 0.6, 0.85, 14], [3.6, 18.8, 0.2, 0.7, 21], [-20.5, 8.6, 7, 0.85, 33]].map(([x, y, z, size, seed]) => parasol(seed).scale(size, size, size).translate(x, y, z));
  // Bunting, because the decorator had a ladder and no supervision.
  const b = new Build();
  for (const [x, w, d] of [[14.7, 3.5, 4.7], [-18.6, 7.5, 7]]) b.add(tube(1, 1, 0.04, 24), "#e9fff8", { p: [x, 0.03, 0.2], s: [w, 1, d] });
  const line = (t: number): THREE.Vector3Tuple => [-9.8 + t * 20.8, 11.6 - Math.sin(t * Math.PI) * 1.3 - t * 0.6, 4.6];
  b.add(pipe(Array.from({ length: 9 }, (_, i) => line(i / 8)), 0.05, 16, 3), "#fff6e4");
  const flags = Array.from({ length: 15 }, (_, i) => {
    const [x, y, z] = line((i + 0.7) / 15.4);
    const c = ["#ff7f9f", "#fff6e4", "#4fc3b8", "#ffd24a"][i % 4];
    return sheet(1, 1, (u, v) => [x + (u - 0.5) * 0.95 * (1 - v), y - v * 1.15, z + v * 0.12], () => c);
  });
  // No shadow: it would lie right across the way, on water that should stay easy to read.
  return group(meshOf(join(rock, ...pines, b.merge(), ...flags), solid, false));
}

/** The lighthouse is dressed for the occasion. */
export function lighthouse() {
  const b = new Build();
  const rock = join(crag(21, 7.5, 5.2, { around: 24, long: 1.25 }), crag(26, 4.2, 2.6, { x: -5.2, z: 6, around: 16 }));
  const y = 4.6;
  const wide = (t: number) => 2.05 - t * 0.85;
  for (let i = 0; i < 6; i++) b.add(tube(wide((i + 1) / 6), wide(i / 6), 2, 20), i % 2 ? "#e8503f" : "#ffeeda", { p: [0, y + i * 2 + 1, 0], to: i % 2 ? "#ff7a62" : "#ffffff" });
  b.add(tube(1.75, 1.35, 0.5, 20), "#ffeeda", { p: [0, y + 12.2, 0], to: "#ffffff" }).add(hoop(1.72, 0.06, 20), "#3f7f96", { p: [0, y + 13.1, 0], r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 10; i++) b.add(tube(0.04, 0.04, 0.7, 4), "#3f7f96", { p: [Math.cos(i * 0.628) * 1.72, y + 12.75, Math.sin(i * 0.628) * 1.72] });
  b.add(lathe([[1.35, 0], [1.2, 0.3], [0.5, 1.05], [0.12, 1.25], [0.1, 1.7], [0, 1.75]], 18), "#e8503f", { p: [0, y + 14.1, 0], to: "#ff8a6b" });
  for (let i = 0; i < 6; i++) b.add(tube(0.05, 0.05, 1.7, 4), "#3f7f96", { p: [Math.cos(i * 1.047) * 0.92, y + 13.25, Math.sin(i * 1.047) * 0.92] });
  for (const [h, a] of [[2.4, 0.3], [5.4, -0.4], [10.6, 0.1]]) b.add(block, "#56758f", { p: [Math.sin(a) * (wide(h / 12) + 0.01), y + h, Math.cos(a) * (wide(h / 12) + 0.01)], r: [0, a, 0], s: [0.5, 0.85, 0.12] });
  // Black tie was requested; navy is close enough.
  for (const x of [-1, 1]) b.add(cone, "#2f3f72", { p: [x * 1, y + 8.4, wide(0.7) + 0.3], r: [0, 0, (x * Math.PI) / 2], s: [0.95, 1.9, 0.42], to: "#4a5f9c" });
  b.add(ball, "#4a5f9c", { p: [0, y + 8.4, wide(0.7) + 0.4], s: [0.42, 0.45, 0.4] });
  house(inside(b, 4, 4.4, 1.6, -0.25), { w: 3.6, h: 2, d: 2.6, wall: "#ffe6cc", floors: 1, shutter: "#e8503f", lit: 0 });
  const lamp = new Build().add(ball, "#fff0a8", { p: [0, y + 13.25, 0], s: [0.72, 0.85, 0.72] });
  const pines = [parasol(4).translate(-3.6, 4.6, -2), parasol(17).scale(0.8, 0.8, 0.8).translate(4.6, 4.3, -4)];
  return group(meshOf(join(rock, b.merge(), ...pines), solid, false), lamp.mesh(glow, false));
}

const WALLS: [string, string][] = [["#ffb877", "#ffd7a3"], ["#ff9c86", "#ffc4ae"], ["#ffe09a", "#fff0c4"], ["#a9d6cf", "#d4efe6"], ["#fff0dc", "#fffaf0"], ["#f7a8b4", "#ffd0d4"], ["#b9c9ec", "#dde6fa"]];
/** Houses round a cove, looking at the sea and at each other. */
export function harbour() {
  const b = new Build();
  const RING = 13;
  // Quay: a horseshoe of pale stone.
  const quay: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = -1.95 + (i / 20) * 3.1;
    for (const [r, y] of [[RING - 5, -1.4], [RING - 5, 0.75], [RING - 4.8, 0.9], [RING + 9, 0.95], [RING + 9, -1.4]]) quay.push(Math.sin(a) * r, y, -Math.cos(a) * r);
    if (i) for (let k = 1; k < 5; k++) {
      const v = i * 5 + k;
      faces.push(v, v - 6, v - 1, v, v - 5, v - 6);
    }
  }
  const row = (r: number, base: number, list: [a: number, w: number, h: number, wall: number, floors: number][]) =>
    list.forEach(([a, w, h, c, floors], i) =>
      house(inside(b, Math.sin(a) * r, base, -Math.cos(a) * r, -a), { w, h, d: 3.6, wall: WALLS[c][0], to: WALLS[c][1], floors, cols: w > 3.4 ? 3 : 2, shutter: ["#4f9fb0", "#fff6e4", "#5fae8c", "#e8705a"][(i + c) % 4], lit: i % 3 === 1 ? 7 : -1, sides: i === 0 || i === list.length - 1, roof: i % 2 ? "#d9744c" : "#e28458" }),
    );
  row(RING, 0.9, [[-1.5, 3.4, 5, 2, 2], [-1.22, 3, 6.6, 1, 3], [-0.95, 3.6, 5.6, 4, 2], [-0.67, 3.1, 7.2, 0, 3], [-0.4, 3.3, 6, 3, 3], [-0.13, 3.1, 7.4, 5, 3], [0.14, 3.4, 5.6, 2, 2], [0.42, 3.2, 6.8, 6, 3], [0.7, 3.5, 5.2, 1, 2]]);
  row(RING + 6, 3.6, [[-1.1, 3.4, 5, 4, 2], [-0.86, 3.2, 6, 5, 2], [-0.36, 3.4, 5.4, 2, 2], [0.06, 3.2, 6.2, 1, 2], [0.3, 3.4, 5.2, 4, 2]]);
  // The bell tower, with a clock that stopped at the cocktail hour
  const tower = inside(b, Math.sin(-0.6) * (RING + 6.4), 3.4, -Math.cos(-0.6) * (RING + 6.4), 0.5);
  tower(block, "#ffd7a3", { p: [0, 5.6, 0], s: [2.8, 12, 2.8], to: "#fff4dc" });
  tower(block, "#fff6e4", { p: [0, 11.7, 0], s: [3.2, 0.35, 3.2] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) tower(block, "#fff0d4", { p: [x, 12.9, z], s: [0.55, 2.2, 0.55] });
  tower(cone, "#d9a640", { p: [0, 12.75, 0], s: [0.7, 1.1, 0.7] });
  tower(lathe([[2.1, 0], [1.9, 0.5], [1.2, 1.3], [0.3, 1.9], [0.12, 2.8], [0, 2.9]], 12), "#d9744c", { p: [0, 14, 0], to: "#f3b07c" });
  tower(tube(0.85, 0.85, 0.12, 18), "#fffaf0", { p: [0, 9.8, 1.42], r: [Math.PI / 2, 0, 0] });
  for (const [r, l] of [[0.4, 0.62], [-1.9, 0.46]]) tower(block, "#3b3452", { p: [Math.sin(r) * l * 0.42, 9.8 + Math.cos(r) * l * 0.42, 1.52], r: [0, 0, -r], s: [0.1, l, 0.05] });
  // Boats at rest, a jetty, parasols on the quay
  const boats: THREE.BufferGeometry[] = [];
  for (const [x, z, a, c] of [[-4.6, -4.4, 0.7, "#3f8fb8"], [-1.2, -5.6, 0.2, "#ef6a52"], [2.4, -5.2, -0.3, "#ffd24a"], [-6.4, -0.8, 1.2, "#4fb39a"]] as const) boats.push(hull(1.5, 0.75, 3.6, c).rotateY(a).translate(x, 0, z));
  b.add(block, "#c08a5c", { p: [3.4, 0.55, 0.6], s: [1.5, 0.16, 11], to: "#e0b07c" });
  for (let i = 0; i < 5; i++) for (const x of [2.75, 4.05]) b.add(tube(0.13, 0.13, 2.4, 6), "#8a5b3c", { p: [x, 0, 5.4 - i * 2.4] });
  [[-0.98, "#ff7f9f"], [-0.52, "#fff6e4"], [-0.02, "#4fc3b8"], [0.5, "#ffd24a"]].forEach(([a, c]) => {
    const [x, z] = [Math.sin(a as number) * (RING - 3.4), -Math.cos(a as number) * (RING - 3.4)];
    b.add(tube(0.05, 0.05, 1.9, 5), "#8a5b3c", { p: [x, 1.8, z] }).add(new THREE.ConeGeometry(1.25, 0.6, 10), c as string, { p: [x, 2.9, z], to: "#fffaf0" }).add(tube(0.5, 0.5, 0.08, 10), "#fffaf0", { p: [x, 1.6, z] });
  });
  // This morning's washing: one shirt each, and the tablecloth
  const wash = (t: number): THREE.Vector3Tuple => [-7.6 + t * 5.4, 4.7 - Math.sin(t * Math.PI) * 0.5, -8.4 - t * 2.4];
  b.add(pipe([wash(0), wash(0.33), wash(0.66), wash(1)], 0.03, 6, 3), "#fff6e4");
  const linen = [["#ffffff", 0.9], ["#2f3f72", 1.2], ["#ffffff", 1.5], ["#ff9fb6", 0.8], ["#ffffff", 0.9]].map(([c, l], i) => {
    const [x, y, z] = wash((i + 0.8) / 6);
    return sheet(1, 1, (u, v) => [x + (u - 0.5) * 0.7, y - v * (l as number), z - (u - 0.5) * 0.3 + v * 0.12], () => c as string);
  });
  posts(b, 4.6, 3.2, 3.4);
  const board = lettering([{ key: "port", w: 4.6, p: [0, 3.4, 0] }]);
  const rock = limestone(quay, faces, 0);
  return group(meshOf(join(b.merge(), rock, ...boats, ...linen), solid), board);
}

/** The road sign that says it all, over open water. */
export function gantry() {
  const b = new Build();
  for (const x of [-9.4, 9.4]) {
    b.add(lathe([[1.5, -1.5], [1.4, 0.5], [1.1, 0.75], [0, 0.8]], 14), "#e8b99a", { p: [x, 0, 0], to: "#fff0dc" });
    for (const [dx, dz] of [[-0.35, -0.3], [0.35, -0.3], [-0.35, 0.3], [0.35, 0.3]]) b.add(tube(0.09, 0.11, 12.6, 6), "#e9eef6", { p: [x + dx, 6.6, dz], to: "#ffffff" });
    for (let i = 0; i < 8; i++) b.add(tube(0.05, 0.05, 1.7, 4), "#dbe4f0", { p: [x, 1.6 + i * 1.5, 0.3], r: [0, 0, i % 2 ? 0.44 : -0.44] });
  }
  for (const [y, z] of [[11.3, -0.3], [11.3, 0.3], [12.7, -0.3], [12.7, 0.3]]) b.add(tube(0.09, 0.09, 19.6, 6), "#e9eef6", { p: [0, y, z], r: [0, 0, Math.PI / 2] });
  for (let i = 0; i < 14; i++) b.add(tube(0.05, 0.05, 1.9, 4), "#dbe4f0", { p: [-8.8 + i * 1.35, 12, 0.3], r: [0, 0, i % 2 ? 0.75 : -0.75] });
  const panels: [number, "bar" | "family" | "love"][] = [[-5.4, "bar"], [0, "love"], [5.4, "family"]];
  for (const [x, key] of panels) b.add(block, key === "love" ? "#c98a5c" : "#fff8ec", { p: [x, 11.9, 0.46], s: [5, 3.5, 0.14] });
  // Two regulars
  for (const [x, c] of [[-2.6, "#ffffff"], [7.9, "#fff4e6"]] as const) b.add(ball, c, { p: [x, 13.15, 0.2], s: [0.22, 0.26, 0.4] }).add(ball, c, { p: [x, 13.48, 0.42], s: 0.2 }).add(cone, "#ffa53a", { p: [x, 13.45, 0.68], r: [Math.PI / 2, 0, 0], s: [0.06, 0.2, 0.06] });
  return group(still(b, false), lettering(panels.map(([x, key]) => ({ key, w: 4.8, p: [x, 11.9, 0.55] as THREE.Vector3Tuple }))));
}

const signpost = (key: "singles" | "ring") => {
  const b = posts(new Build(), 5.2, 3.6, 4.1);
  if (key === "ring") {
    // Someone is already looking.
    b.add(pipe([[-3.6, -0.4, 2], [-3.6, 0.8, 2], [-3.55, 1, 2.1]], 0.11, 6, 6), "#ffb52e").add(ball, "#ff7f9f", { p: [-3.4, 0, 2.4], s: [0.5, 0.3, 0.42] });
    for (const x of [-3.9, -3.3]) b.add(small, "#4fc3b8", { p: [x, -0.02, 1.2], s: [0.22, 0.1, 0.5], r: [-0.5, 0, 0] });
  } else {
    b.add(hoop(0.62, 0.2, 16), "#ff6a58", { p: [2.2, 1.7, 0.1] });
    for (let i = 0; i < 4; i++) b.add(small, "#ffffff", { p: [2.2 + Math.cos(i * 1.571 + 0.7) * 0.62, 1.7 + Math.sin(i * 1.571 + 0.7) * 0.62, 0.1], s: [0.2, 0.2, 0.22] });
  }
  return group(still(b, false), lettering([{ key, w: 5.2, p: [0, 4.1, 0] }]));
};
export const singles = () => signpost("singles");
export const lost = () => signpost("ring");

/** A pontoon with a counter, stools and no closing time. */
export function openBar() {
  const b = new Build();
  b.add(block, "#c08a5c", { p: [0, 0.35, 0], s: [6.4, 0.3, 5], to: "#e8bd88" });
  for (let i = 0; i < 6; i++) b.add(tube(0.42, 0.42, 5, 10), i % 2 ? "#4fc3b8" : "#fff6e4", { p: [-2.65 + i * 1.06, 0.02, 0], r: [Math.PI / 2, 0, 0] });
  b.add(block, "#f7a8b4", { p: [0, 1.15, 0.4], s: [4.2, 1.35, 0.9], to: "#ffd8dc" }).add(block, "#fffaf0", { p: [0, 1.88, 0.4], s: [4.6, 0.14, 1.2] });
  for (const x of [-2.2, 2.2]) for (const z of [-1.2, 1]) b.add(tube(0.08, 0.08, 3.6, 6), "#fff6e4", { p: [x, 2.2, z] });
  const roof = Array.from({ length: 8 }, (_, i) =>
    sheet(4, 1, (u, v) => [-2.8 + (i + u) * 0.7, 4.75 - (v - 0.5) ** 2 * 2.6 - (v > 0.99 || v < 0.01 ? 0.35 * Math.sin(u * Math.PI) : 0), -1.7 + v * 3.4], () => (i % 2 ? "#ff7466" : "#fffaf0")),
  );
  for (let i = 0; i < 7; i++) b.add(tube(0.12, 0.12, 0.42, 7), ["#2f7a4f", "#ffb52e", "#ff7f9f"][i % 3], { p: [-1.7 + i * 0.56, 2.15, 0.3] }).add(tube(0.045, 0.09, 0.26, 6), "#fff0c4", { p: [-1.7 + i * 0.56, 2.46, 0.3] });
  for (const x of [-1.4, 0, 1.4]) b.add(tube(0.32, 0.32, 0.12, 10), "#4fc3b8", { p: [x, 1.25, 1.6] }).add(tube(0.06, 0.06, 0.8, 5), "#8a5b3c", { p: [x, 0.85, 1.6] });
  guest(inside(b, 0.5, 0.7, -0.5, 0), "#a9774f", "round", { suit: "#fffaf0", arms: 1.1 });
  // The best man has been here since last night.
  guest(inside(b, -1.4, 1.1, 1.62, 0.35, 0.85), "#f0a052", "sharp", { suit: "#2f3f72", arms: 1.5 });
  const bulbs = new Build();
  for (let i = 0; i < 9; i++) bulbs.add(pearl, "#ffe48a", { p: [-2.4 + i * 0.6, 3.75 - Math.sin((i / 8) * Math.PI) * 0.32, 1.74], s: 0.13 });
  return group(meshOf(join(b.merge(), ...roof), solid), bulbs.mesh(glow, false));
}

/** Three dolphins on a wheel that turns under the water. */
export function dolphins() {
  const one = () => {
    const b = new Build();
    const back = (t: number) => ({ a: (t - 0.5) * 1.3 });
    // One smooth body bent along the wheel, from the tail to the beak.
    const [skin, paint, index]: number[][] = [[], [], []];
    const [dark, light, belly] = ["#4f86bd", "#86bbe0", "#fbf7f0"].map((c) => new THREE.Color(c));
    const c = new THREE.Color();
    const girth = [0.06, 0.1, 0.17, 0.26, 0.36, 0.43, 0.46, 0.46, 0.43, 0.38, 0.32, 0.17, 0.11, 0.09, 0.01];
    girth.forEach((r, i) => {
      const { a } = back(i / 13);
      for (let j = 0; j < 12; j++) {
        const [side, up] = [Math.sin((j / 12) * Math.PI * 2), Math.cos((j / 12) * Math.PI * 2)];
        const out = 3.1 + up * r * 1.05 - (i > 10 ? 0.1 : 0);
        skin.push(side * r, Math.cos(a) * out, Math.sin(a) * out);
        c.copy(light).lerp(dark, smooth(0, 0.8, up)).lerp(belly, smooth(0.15, 0.4, -up)).toArray(paint, paint.length);
        if (!i) continue;
        const [p, q] = [(i - 1) * 12 + j, (i - 1) * 12 + ((j + 1) % 12)];
        index.push(p, p + 12, q, q, p + 12, q + 12);
      }
    });
    b.add(cone, "#5f92c4", { p: [0, 3.68, -0.1], r: [-0.5, 0, 0], s: [0.09, 0.62, 0.3] });
    const tail = back(-0.07);
    for (const x of [-1, 1]) {
      b.add(small, "#5f92c4", { p: [x * 0.3, Math.cos(tail.a) * 3.1, Math.sin(tail.a) * 3.1], s: [0.4, 0.07, 0.17], r: [tail.a, x * 0.5, 0] });
      b.add(small, "#5f92c4", { p: [x * 0.52, 2.78, 0.75], s: [0.36, 0.07, 0.16], r: [0.3, x * 0.6, -x * 0.5] });
      b.add(pearl, "#33305a", { p: [x * 0.27, Math.cos(0.58) * 3.16, Math.sin(0.58) * 3.16], s: 0.055 });
    }
    return join(shape(skin, null, paint, index), b.merge());
  };
  const first = one();
  const parts = [0, 1, 2].map((i) => first.clone().rotateX(i * 2.094).translate((i - 1) * 1.5, 0, 0));
  const wheel = meshOf(join(...parts), solid, false);
  wheel.position.y = -1.5;
  return group(wheel);
}
/** They jump away from the plane, in turn. */
export const moveDolphins = ({ children }: THREE.Object3D, time: number) => {
  children[0].rotation.x = -((time * 1.5) % (Math.PI * 2));
};

/** She was not on the guest list. */
export function whale() {
  const skin: number[] = [];
  const paint: number[] = [];
  const index: number[] = [];
  const [back, side, belly, fold] = ["#4f7fb4", "#79a9d6", "#fff4e4", "#ecd2c0"].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  const [long, around] = [22, 18];
  for (let i = 0; i <= long; i++) {
    const t = i / long;
    const r = t < 0.62 ? 0.42 + 2.05 * Math.sin((t / 0.62) * Math.PI * 0.5) ** 1.5 : 2.47 * Math.sqrt(Math.max(0.0005, 1 - ((t - 0.62) / 0.38) ** 2.6));
    for (let j = 0; j < around; j++) {
      const a = (j / around) * Math.PI * 2;
      const [x, y] = [Math.sin(a), Math.cos(a)];
      const low = smooth(0.12, 0.3, -y) * smooth(0.3, 0.5, t);
      skin.push(x * r * 1.06, y * r * 0.86 + (1 - t) ** 3 * 2.2 + 0.5, (t - 0.55) * 11);
      c.copy(side).lerp(back, smooth(-0.1, 0.8, y)).lerp(belly, low);
      if (low > 0.5 && j % 2) c.lerp(fold, 0.8);
      c.toArray(paint, paint.length);
      if (!i) continue;
      const [p, q] = [(i - 1) * around + j, (i - 1) * around + ((j + 1) % around)];
      index.push(p, p + around, q, q, p + around, q + around);
    }
  }
  const b = new Build();
  for (const x of [-1, 1]) {
    b.add(ball, "#79a9d6", { p: [x * 1.25, 3.05, -6.6], s: [1.35, 0.17, 0.72], r: [0.75, x * 0.4, x * 0.28], to: "#4f7fb4" });
    b.add(ball, "#4f7fb4", { p: [x * 2.9, -0.2, 1], s: [1.3, 0.16, 0.6], r: [0.2, x * 0.5, -x * 0.35] });
    b.add(small, "#fffaf0", { p: [x * 2.24, 0.95, 2.7], s: [0.24, 0.32, 0.3] }).add(small, "#33305a", { p: [x * 2.38, 0.95, 2.82], s: [0.15, 0.21, 0.2] }).add(small, "#ff9fa0", { p: [x * 2.3, 0.35, 3.1], s: [0.12, 0.17, 0.32] });
  }
  // The hat was in the water already.
  const hat = inside(b, -0.35, 2.35, 2.1);
  hat(cone, "#ff7f9f", { p: [0, 0.95, 0], r: [0.12, 0, 0.2], s: [0.8, 2, 0.8], to: "#ffd24a" });
  hat(small, "#fffaf0", { p: [-0.2, 1.95, 0.12], s: 0.28 });
  hat(hoop(0.75, 0.13, 14), "#fffaf0", { p: [0, 0.02, 0], r: [Math.PI / 2 + 0.12, 0.2, 0] });
  const body = meshOf(join(shape(skin, null, paint, index), b.merge()), solid, false);
  const spray = new Build();
  for (let i = 0; i < 15; i++) {
    const [a, h] = [i * 2.4, i / 14];
    spray.add(small, i % 2 ? "#ffffff" : "#d8f6ff", { p: [Math.cos(a) * h * h * 1.3, h < 0.75 ? h * 3.2 : 4.4 - h * 2.2, Math.sin(a) * h * h * 1.3], s: 0.2 + h * 0.2 });
  }
  return group(body, spray.mesh(glow, false));
}
export const moveWhale = ({ children }: THREE.Object3D, time: number) => {
  const [body, spray] = children;
  body.position.y = Math.sin(time * 0.7) * 0.35 - 0.35;
  body.rotation.x = Math.sin(time * 0.7 + 0.6) * 0.06;
  const t = (time * 0.4) % 1;
  spray.position.set(0.1, 2.5 + body.position.y, -1.4);
  spray.scale.set(0.5 + t * 0.6, Math.sin(Math.min(1, t * 1.6) * Math.PI) * 1.1 + 0.001, 0.5 + t * 0.6);
  spray.visible = t < 0.62;
};
