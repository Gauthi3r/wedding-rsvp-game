import * as THREE from "three";
import { bent, glow, solid } from "../../../kit";
import { clump, join, meshOf } from "../../../shapes";
import { ball, board, guest, heart, Mason, pair, pipe, placed, seeded, tinted } from "./clouds-tools";
import { rays } from "./paris-lights";

type Vec = THREE.Vector3Tuple;
const WARM = ["#ffd27a", "#ffbe5e", "#ffe6a8", "#ffa94e", "#ffd99a"];

/** Brighter than white under the moon: a monument with floodlights on it. */
export function flooded(g: THREE.BufferGeometry, k: number) {
  const colour = g.attributes.color;
  for (let i = 0; i < colour.array.length; i++) colour.array[i] *= k;
  return g;
}

type Kind = { seed: number; w: number; d: number; floors: number; cols: number; rich: boolean; dome?: boolean };
/** A block of flats from the time of Baron Haussmann. The front looks towards +z. Its lamps are a shape of their own. */
function block({ seed, w, d, floors, cols, rich, dome }: Kind) {
  const random = seeded(seed);
  const [body, lamps] = [new Mason(), new Mason()];
  const FLOOR = 2.05;
  const base = 2.5;
  const top = base + floors * FLOOR;
  // Street lamps warm the bottom of the walls, the night cools the top.
  body.box([0, -1.5, 0], [w, base + 1.5, d], "#ffb878", "#ffd2a0", { open: true });
  body.box([0, base, 0], [w - 0.1, top - base, d - 0.1], "#f7cfa8", "#c3b4e6", { open: true });
  for (const [y, out, h] of [[base - 0.1, 0.3, 0.26], [top - 0.12, 0.5, 0.34]]) body.box([0, y, 0], [w + out, h, d + out], "#ffe6c8", "#e9dcf4");
  const roof = 2.5;
  body.box([0, top + 0.2, 0], [w - 0.1, roof, d - 0.1], "#5a6cae", "#8ea4e0", { tx: 1 - 2.2 / w, tz: 1 - 2.2 / d, top: "#7488c6" });

  type Side = (s: number, y: number, out: number) => Vec;
  const sides: [Side, number, number][] = [
    [(s, y, o) => [s, y, d / 2 + o], w, cols],
    [(s, y, o) => [w / 2 + o, y, -s], d, Math.round((cols * d) / w)],
    [(s, y, o) => [-w / 2 - o, y, s], d, Math.round((cols * d) / w)],
  ];
  if (!rich) sides.push([(s, y, o) => [-s, y, -d / 2 - o], w, cols]);
  const pane = (m: Mason, at: Side, s: number, y: number, ww: number, hh: number, out: number, low: string, high: string) =>
    m.quad(at(s - ww / 2, y, out), at(s + ww / 2, y, out), at(s + ww / 2, y + hh, out), at(s - ww / 2, y + hh, out), low, high);
  sides.forEach(([at, wide, n], side) => {
    const step = (wide - 0.7) / n;
    for (let floor = 0; floor < floors; floor++) {
      const y = base + floor * FLOOR + 0.42;
      for (let i = 0; i < n; i++) {
        const s = (i - (n - 1) / 2) * step;
        const lit = random() < (rich ? 0.72 : 0.55);
        const c = WARM[Math.floor(random() * WARM.length)];
        if (rich) pane(body, at, s, y - 0.08, step * 0.62, 1.52, 0.03, "#fff0d8", "#dccff0");
        if (lit) pane(lamps, at, s, y, step * 0.44, 1.34, 0.07, c, "#fff0c0");
        else if (rich || random() < 0.6) pane(body, at, s, y, step * 0.44, 1.34, 0.06, "#6a5fa8", "#8a86d0");
      }
      if (rich && (floor === 1 || floor === floors - 1)) {
        const [a, b] = [at(-wide / 2 + 0.2, y - 0.2, 0), at(wide / 2 - 0.2, y - 0.2, 0.42)];
        body.box([(a[0] + b[0]) / 2, y - 0.2, (a[2] + b[2]) / 2], [Math.max(0.5, Math.abs(a[0] - b[0])), 0.3, Math.max(0.42, Math.abs(a[2] - b[2]))], "#54509a", "#7a74c0");
      }
    }
    // Windows in the roof
    if (rich || side < 3) {
      for (let i = 0; i < n; i += rich ? 1 : 2) {
        const s = (i - (n - 1) / 2) * step * 0.86;
        const [x, , z] = at(s, 0, -0.55);
        body.box([x, top + 0.35, z], [side ? 1 : step * 0.6, 1.35, side ? step * 0.6 : 1], "#8294d2", "#b4c4f2");
        if (random() < 0.55) pane(lamps, at, s, top + 0.55, step * 0.36, 0.9, -0.02, "#ffbe5e", "#ffe6a8");
      }
    }
    // Shops and cafés
    if (rich) {
      const shops = side ? 2 : 3;
      for (let i = 0; i < shops; i++) {
        const [s, ww] = [(i - (shops - 1) / 2) * (wide / shops), wide / shops - 0.7];
        pane(lamps, at, s, 0.2, ww, 1.45, 0.06, "#ffb24a", "#fff0c0");
        const c = ["#d9556a", "#2f9a8c", "#e08a3a", "#4a6fd0"][Math.floor(random() * 4)];
        const [a, b, e, f] = [at(s - ww / 2 - 0.1, 1.55, 1.15), at(s + ww / 2 + 0.1, 1.55, 1.15), at(s + ww / 2 + 0.1, 2.3, 0.08), at(s - ww / 2 - 0.1, 2.3, 0.08)];
        body.quad(a, b, e, f, c, "#ffd9b0").quad(b, a, f, e, "#ffb878");
      }
    }
  });
  // Chimneys, with their rows of pots
  for (const x of rich ? [-w / 2 + 1.1, w * 0.08, w / 2 - 1.1] : [-w * 0.26, w * 0.24]) {
    const deep = d * (0.3 + random() * 0.2);
    const h = 1.5 + random() * 0.7;
    body.box([x, top + roof - 0.3, -d * 0.08], [0.55, h, deep], "#d99a86", "#f2bfa0");
    const pots = rich ? 4 : 2;
    for (let i = 0; i < pots; i++) body.box([x, top + roof - 0.3 + h, -d * 0.08 + ((i - (pots - 1) / 2) * deep) / pots], [0.28, 0.5, 0.28], "#e0704a", "#ff9a6a", { tx: 0.8, tz: 0.8 });
  }
  if (dome) {
    const [x, z] = [w / 2 - 1.3, d / 2 - 1.3];
    const drum = (r: number, y: number, h: number, a: string, b: string, r2 = r) => body.add(pipe(r2, r, h, a, b, [x, y + h / 2, z], [0, 0, 0], 12));
    drum(2.3, 0, top + 0.5, "#f7cfa8", "#cdbfea");
    drum(2.5, top + 0.4, 0.4, "#ffe6c8", "#e9dcf4");
    body.add(ball("#5a6cae", "#a4b8ee", [x, top + 0.8, z], [2.25, 3.2, 2.25], [0, 0, 0], 2));
    drum(0.42, top + 3.7, 1, "#ffe6c8", "#fff0d8");
    body.add(pipe(0.02, 0.5, 1.1, "#8294d2", "#d0dcff", [x, top + 5.2, z], [0, 0, 0], 8));
    for (let floor = 0; floor < floors; floor++) {
      for (let i = 0; i < 4; i++) {
        const a = -0.35 + i * 0.75;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const y = base + floor * FLOOR + 0.42;
        const p = (side: number, h: number): Vec => [x + s * 2.36 + c * side, y + h, z + c * 2.36 - s * side];
        if (random() < 0.8) lamps.quad(p(-0.36, 0), p(0.36, 0), p(0.36, 1.34), p(-0.36, 1.34), "#ffbe5e", "#fff0c0");
      }
    }
  }
  return { body: body.merge(), lamps: lamps.merge() };
}
const cache = new Map<string, ReturnType<typeof block>>();
const once = (name: string, kind: Kind) => {
  if (!cache.has(name)) cache.set(name, block(kind));
  return cache.get(name)!;
};
const KINDS: Record<string, Kind> = {
  flats1: { seed: 5, w: 10.3, d: 9, floors: 5, cols: 6, rich: true },
  flats2: { seed: 71, w: 10.3, d: 9, floors: 6, cols: 5, rich: true },
  flats3: { seed: 23, w: 10.3, d: 9, floors: 5, cols: 5, rich: true, dome: true },
  back1: { seed: 91, w: 11.5, d: 10, floors: 5, cols: 4, rich: false },
};
export const flats = (name: string) => () => once(name, KINDS[name]).body;
export const flatLamps = (name: string) => () => once(name, KINDS[name]).lamps;

/** Little houses of Montmartre and of the mouth of the river. */
export function cottage() {
  const m = new Mason();
  m.box([0, -2, 0], [3.4, 4.6, 3], "#ffc48c", "#efd6e6").box([0, 2.6, 0], [3.8, 1.9, 3.4], "#b85a6a", "#ea8f7a", { tz: 0.08 }).box([0.9, 3.4, 0], [0.5, 1.6, 0.5], "#d99a86", "#f2bfa0");
  return m.merge();
}
export function cottageLamps() {
  const m = new Mason();
  for (const x of [-0.85, 0.85]) {
    m.quad([x - 0.35, 0.9, 1.53], [x + 0.35, 0.9, 1.53], [x + 0.35, 1.9, 1.53], [x - 0.35, 1.9, 1.53], "#ffb24a", "#ffe6a8");
    for (const s of [-1, 1]) m.quad([s * 1.73, 0.9, x * 0.8 + 0.3 * s], [s * 1.73, 0.9, x * 0.8 - 0.3 * s], [s * 1.73, 1.9, x * 0.8 - 0.3 * s], [s * 1.73, 1.9, x * 0.8 + 0.3 * s], "#ffb24a", "#ffe6a8");
  }
  return m.merge();
}

/** Eight units of embankment: the wall by the water, the walk, the wall of the street with its bookstalls. Right-hand side. */
export function quay() {
  const m = new Mason();
  m.box([12.4, -1.6, 0], [3.6, 2.5, 8.9], "#8f7fc0", "#f2c39c", { top: "#ffd9b0" });
  m.box([14.6, 0.4, 0], [1.6, 2.5, 8.9], "#ffb06a", "#e0b4b8", { top: "#ffdcb8" }).box([14.25, 2.9, 0], [0.45, 0.75, 8.9], "#f4c6a4", "#ffe2c4");
  // Arches in the lower wall, just above the water
  for (const z of [-2.2, 2.2]) m.quad([10.57, -0.2, z - 0.8], [10.57, -0.2, z + 0.8], [10.57, 0.62, z + 0.55], [10.57, 0.62, z - 0.55], "#4a4590", "#6a5fae");
  for (const z of [-2.7, -0.6]) m.box([14.3, 3.65, z], [0.9, 0.62, 1.8], "#2f7a66", "#57b494", { top: "#79d0ae" });
  m.box([12.6, 0.9, 2.6], [0.5, 0.42, 1.5], "#a86a4a", "#d99a6a");
  return m.merge();
}
/** A lamp post with three globes. All of it shines a little. */
export function lamp() {
  const m = new Mason().add(pipe(0.07, 0.16, 3.3, "#7a5a8a", "#caa27a", [0, 1.65, 0], [0, 0, 0], 6), pipe(0.24, 0.32, 0.4, "#6a4f86", "#8a6a8a", [0, 0.2, 0], [0, 0, 0], 8));
  m.beam([-0.55, 3, 0], [0.55, 3, 0], 0.08, "#caa27a");
  for (const [x, y] of [[-0.55, 3.3], [0.55, 3.3], [0, 3.75]]) m.add(ball("#ffd98a", "#fff8dc", [x, y, 0], 0.27));
  return m.merge();
}
export function plane() {
  const crown = clump([[0, 0.2, 0, 1.15], [0.8, 0, 0.3, 0.85], [-0.75, 0.1, -0.2, 0.9], [0.1, 0.9, -0.1, 0.85], [-0.2, 0, 0.8, 0.75], [0.2, 0.1, -0.8, 0.75]], { detail: 3, low: "#e8a04a", high: "#4f9a8e", dark: "#2f5a78", soft: 0.2 });
  return join(placed(crown, [0, 3.6, 0]), pipe(0.13, 0.2, 2.9, "#c98a5a", "#8a6a70", [0, 1.4, 0], [0, 0, 0], 6));
}

/** Where the tower sends out sparks, in its own space. */
export const sparks: Vec[] = [];
/** Four legs, two floors and a spire: 70 high, with the river between its feet. */
export function tower() {
  const m = new Mason();
  const random = seeded(12);
  const [LOW, HIGH] = [new THREE.Color("#ff9430"), new THREE.Color("#ffe6a4")];
  const at = (y: number) => LOW.clone().lerp(HIGH, Math.min(1, y / 62));
  const bar = (a: Vec, b: Vec, t: number, k = 1) => {
    m.beam(a, b, t, at(a[1]).multiplyScalar(k), at(b[1]).multiplyScalar(k), true);
    if (random() < 0.3) sparks.push([0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * random()) as Vec);
  };
  /** Half the width at a height, outside and inside. */
  const outer = (y: number) => (y < 14.5 ? 16.8 - 6 * Math.pow(y / 14.5, 0.86) : y < 30 ? 10.8 - 5.4 * Math.pow((y - 14.5) / 15.5, 0.85) : 5.4 * Math.pow(1 - (y - 30) / 34, 1.35) + 0.75);
  const inner = (y: number) => (y < 14.5 ? 10.2 - 4.4 * (y / 14.5) : 5.8 - 3.6 * ((y - 14.5) / 15.5));
  const lattice = (corners: (y: number) => [number, number][], levels: number[], thick: number) => {
    for (let i = 0; i < levels.length - 1; i++) {
      const [y0, y1] = [levels[i], levels[i + 1]];
      const [low, high] = [corners(y0), corners(y1)];
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        const [a, b, c, d]: Vec[] = [[low[k][0], y0, low[k][1]], [low[j][0], y0, low[j][1]], [high[j][0], y1, high[j][1]], [high[k][0], y1, high[k][1]]];
        bar(a, d, thick, 1.08);
        bar(a, c, thick * 0.45, 0.86);
        bar(b, d, thick * 0.45, 0.86);
        bar(d, c, thick * 0.55);
      }
    }
  };
  const legs = (levels: number[], thick: number) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) lattice((y) => [[sx * outer(y), sz * outer(y)], [sx * inner(y), sz * outer(y)], [sx * inner(y), sz * inner(y)], [sx * outer(y), sz * inner(y)]], levels, thick);
  };
  legs([0.6, 3.8, 7.2, 10.8, 14.2], 0.62);
  legs([16.2, 20.4, 24.8, 29], 0.46);
  lattice((y) => { const o = outer(y); return [[-o, o], [o, o], [o, -o], [-o, -o]]; }, [31, 34, 37.2, 40.6, 44, 47.6, 51.2, 54.8, 58.4, 62], 0.34);
  // Arches between the legs: more than nine units clear over the way
  for (const quarter of [0, 1, 2, 3]) {
    const turn = (u: number, y: number, z: number): Vec => (quarter === 0 ? [u, y, z] : quarter === 1 ? [z, y, -u] : quarter === 2 ? [-u, y, -z] : [-z, y, u]);
    let last: [Vec, Vec] | undefined;
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI * (0.1 + (0.8 * i) / 14);
      const [u, y] = [Math.cos(a) * 9.9, Math.sin(a) * 8.4 + 4.4];
      const [p, q] = [turn(u, y, outer(y) - 0.2), turn(u * 1.1, y + 1, outer(y + 1) - 0.2)];
      if (last) {
        bar(last[0], p, 0.36, 1.1);
        bar(last[1], q, 0.24);
      }
      bar(p, q, 0.16, 0.9);
      last = [p, q];
    }
  }
  const floor = (y: number, half: number, h: number) => {
    m.box([0, y, 0], [half * 2, h * 0.45, half * 2], "#e8772a", "#ffa84a").box([0, y + h * 0.45, 0], [half * 2 + 0.9, h * 0.55, half * 2 + 0.9], "#ffd27a", "#fff0c0", { top: "#ff9a3c" });
  };
  // The first floor is a ring, so that the plane looks up through the middle.
  for (const s of [-1, 1]) {
    m.box([0, 14, s * 8.6], [23, 0.9, 5.4], "#e8772a", "#ffa84a").box([0, 14.9, s * 8.8], [23.8, 1.2, 5.8], "#ffd27a", "#fff0c0", { top: "#ff9a3c" });
    m.box([s * 8.6, 14, 0], [5.4, 0.9, 12], "#e8772a", "#ffa84a").box([s * 8.8, 14.9, 0], [5.8, 1.2, 12], "#ffd27a", "#fff0c0", { top: "#ff9a3c" });
    // Undersides
    m.quad([-11.5, 14, s > 0 ? 5.9 : -11.3], [11.5, 14, s > 0 ? 5.9 : -11.3], [11.5, 14, s > 0 ? 11.3 : -5.9], [-11.5, 14, s > 0 ? 11.3 : -5.9], "#c2571f", "#e8772a");
  }
  floor(29, 5.9, 2);
  floor(61.6, 1.9, 1.8);
  m.add(ball("#ffd27a", "#fff8dc", [0, 63.8, 0], [1.3, 1.5, 1.3], [0, 0, 0], 2)).beam([0, 65, 0], [0, 70.5, 0], 0.26, "#ffd98a", "#fff8dc", true);
  // Stone feet on the quays
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.box([x * 13.5, -2, z * 13.5], [8, 2.8, 8], "#c98a5a", "#ffc88a", { tx: 0.92, tz: 0.92 });
  for (let i = 0; i < 40; i++) sparks.push([(random() - 0.5) * 24, 15.6, (random() < 0.5 ? -1 : 1) * 12]);
  // It is seen from much further away than anything else.
  const far = bent(new THREE.MeshBasicMaterial({ vertexColors: true }), { uniforms: { uHaze: { value: new THREE.Vector2(150, 330) } } });
  far.customProgramCacheKey = () => "tour";
  const group = new THREE.Group();
  group.add(meshOf(m.merge(), far, false));
  const beacon = rays(95, 5, "#ffe9b0");
  beacon.name = "beacon";
  beacon.position.y = 64;
  group.add(beacon);
  return group;
}

/** Sacré-Coeur: five white eggs on a hill. */
export function basilica() {
  const m = new Mason();
  const [a, b] = ["#ffcf98", "#fff6ea"];
  m.box([0, -2, 0], [13, 9, 15], a, b).box([0, 7, 0], [11, 1, 13], b).box([0, -2, 8], [9, 7.2, 3], a, b).box([0, 5.2, 8], [9.6, 1.8, 3.4], b, "#fffaf0", { tx: 0.1 });
  const egg = (x: number, y: number, z: number, r: number, drum: number) =>
    m.add(pipe(r, r * 1.04, drum, a, b, [x, y + drum / 2, z], [0, 0, 0], 12), pipe(r * 1.12, r * 1.12, r * 0.18, b, b, [x, y + drum, z], [0, 0, 0], 12), ball(b, "#ffffff", [x, y + drum, z], [r, r * 1.9, r], [0, 0, 0], 2), pipe(r * 0.16, r * 0.2, r * 0.5, b, "#ffffff", [x, y + drum + r * 2, z], [0, 0, 0], 8), pipe(0.01, r * 0.22, r * 0.5, "#ffffff", "#ffffff", [x, y + drum + r * 2.45, z], [0, 0, 0], 8));
  egg(0, 7.6, -1, 3.5, 3.6);
  for (const [x, z] of [[-4.2, 4.6], [4.2, 4.6], [-4.2, -5.4], [4.2, -5.4]]) egg(x, 6.6, z, 1.5, 2);
  m.box([0, 0, -10], [3.2, 19, 3.2], a, b);
  egg(0, 19, -10, 1.4, 1.2);
  for (let i = 0; i < 6; i++) m.box([0, -2.4 - i * 0.7, 11 + i * 1.3], [12 + i * 0.6, 0.7, 1.5], a, b);
  const g = new Mason();
  const arch = (x: number, y: number, z: number, w: number, h: number) => g.quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], "#ff9f45", "#ffe6a8");
  for (const x of [-2.8, 0, 2.8]) arch(x, -1.2, 9.54, 1.5, 3.4);
  for (let i = 0; i < 8; i++) {
    const t = (i / 8) * Math.PI * 2;
    const [s, c] = [Math.sin(t), Math.cos(t)];
    const p = (side: number, h: number): Vec => [s * 3.62 + c * side, 8.4 + h, -1 + c * 3.62 - s * side];
    g.quad(p(-0.5, 0), p(0.5, 0), p(0.5, 2), p(-0.5, 2), "#ffb24a", "#ffe6a8");
  }
  return pair(flooded(m.merge(), 1.75), g);
}

/** The glass pyramid, lit from below, and its two children. */
export function pyramid() {
  const [bars, glass] = [new Mason(), new Mason()];
  const one = (x: number, z: number, half: number, h: number, n: number) => {
    for (let side = 0; side < 4; side++) {
      const spin = (a: number, y: number, b: number): Vec => (side === 0 ? [x + a, y, z + b] : side === 1 ? [x + b, y, z - a] : side === 2 ? [x - a, y, z - b] : [x - b, y, z + a]);
      const k = (row: number) => half * (1 - row / n);
      const y = (row: number) => 0.3 + (h * row) / n;
      glass.quad(spin(-half, y(0), half), spin(half, y(0), half), spin(0.01, y(n), 0.01), spin(-0.01, y(n), 0.01), "#ffc060", "#fff3c8", side === 0 ? 0.95 : 0.8);
      for (let r = 0; r < n; r++) {
        const w = k(r);
        bars.beam(spin(-w, y(r), w + 0.03), spin(w, y(r), w + 0.03), 0.09, "#fff8e4");
        // Lozenges
        for (let i = -n + r; i < n - r; i += 2) {
          const at = (i * half) / n;
          if (i + 2 > n - r) continue;
          bars.beam(spin(at, y(r), w + 0.03), spin(at + half / n, y(r + 1), k(r + 1) + 0.03), 0.07, "#fff8e4").beam(spin(at + (2 * half) / n, y(r), w + 0.03), spin(at + half / n, y(r + 1), k(r + 1) + 0.03), 0.07, "#fff8e4");
        }
      }
    }
  };
  one(0, 0, 5, 7.4, 6);
  one(-7.4, 3.4, 1.4, 2.1, 2);
  one(4.4, 8, 1.4, 2.1, 2);
  bars.box([0, -1, 0], [11.4, 1.35, 11.4], "#e8b890", "#ffe2c0");
  return pair(flooded(bars.merge(), 1.3), glass);
}

/** A big wheel in the colours of the party. */
export function wheel() {
  const group = new THREE.Group();
  const stand = new Mason();
  for (const z of [-1.7, 1.7]) for (const x of [-6.4, 6.4]) stand.beam([x, -1, z * 1.5], [0, 15.5, z], 0.6, "#ffcfa8", "#fff4e8");
  stand.beam([0, 15.5, -2], [0, 15.5, 2], 1.2, "#fff4e8").box([0, -1, 0], [16, 2, 7], "#d9607a", "#ff9a8a", { tx: 0.94, tz: 0.9 });
  group.add(meshOf(flooded(stand.merge(), 1.2), solid, false));
  const lit = new Mason();
  const n = 14;
  const R = 13;
  const p = (i: number, r: number, z: number): Vec => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r, z];
  const hues = ["#ff7fa8", "#ffd76a", "#8fe0ff", "#ffffff"];
  for (const z of [-1.3, 1.3]) {
    for (let i = 0; i < n; i++) {
      lit.beam(p(i, R, z), p(i + 1, R, z), 0.26, "#fff0c0").beam(p(i, R - 1.7, z), p(i + 1, R - 1.7, z), 0.15, "#ff9ec4").beam(p(i, 0.9, z), p(i, R, z), 0.13, "#ffb86a", "#fff0c0").beam(p(i, R - 1.7, z), p(i + 1, R, z), 0.1, "#ffd98a");
      for (let k = 0; k < 2; k++) lit.add(ball(hues[(i * 2 + k) % 4], "#ffffff", p(i + k / 2, R + 0.15, z), 0.3, [0, 0, 0], 0));
    }
  }
  lit.add(tinted(heart(0.6), "#ff4f7a", "#ff9ec4", [0, -0.2, 1.7], [0, 0, 0], 5));
  const turning = new THREE.Group();
  turning.name = "wheel";
  turning.position.y = 15.5;
  turning.add(meshOf(lit.merge(), glow, false));
  group.add(turning);
  // The cabins stay upright by themselves.
  const cabin = new Mason().box([0, -2, 0], [1.7, 0.85, 1.9], "#ffffff", "#ffffff", { tx: 1.1, tz: 1.1 }).box([0, -0.35, 0], [2, 0.35, 2.1], "#ffffff", "#ffffff", { tx: 0.6, tz: 0.6 }).beam([0.8, -1.2, 0], [0.8, -0.3, 0], 0.1, "#fff4e2").beam([-0.8, -1.2, 0], [-0.8, -0.3, 0], 0.1, "#fff4e2").add(ball("#ffe2b0", "#fff4d8", [-0.3, -0.95, 0.2], 0.34), ball("#c98a5a", "#e8b07a", [0.35, -0.95, 0.2], 0.34)).merge();
  const cabins = new THREE.InstancedMesh(cabin, glow, n);
  cabins.name = "cabins";
  cabins.frustumCulled = false;
  const tint = new THREE.Color();
  for (let i = 0; i < n; i++) cabins.setColorAt(i, tint.set(["#ff8f8a", "#ffd76a", "#7fd8cf", "#b49cf5"][i % 4]));
  group.add(cabins);
  return group;
}
const cabinAt = new THREE.Matrix4();
export function turnWheel(object: THREE.Object3D, time: number) {
  const a = time * 0.16;
  object.getObjectByName("wheel")!.rotation.z = a;
  const cabins = object.getObjectByName("cabins") as THREE.InstancedMesh;
  for (let i = 0; i < cabins.count; i++) {
    const t = a + (i / cabins.count) * Math.PI * 2;
    cabins.setMatrixAt(i, cabinAt.makeRotationZ(Math.sin(time * 1.3 + i) * 0.07).setPosition(Math.cos(t) * 13, 15.5 + Math.sin(t) * 13, 0));
  }
  cabins.instanceMatrix.needsUpdate = true;
}

const neon = (text: string, w: number, h: number, colour: string, halo: string, pixels = 640) => {
  const mesh = board(w, h, (g, font, pw, ph) => {
    g.font = `700 ${ph * 0.66}px ${font}`;
    g.shadowColor = halo;
    g.shadowBlur = ph * 0.2;
    g.fillStyle = colour;
    for (let i = 0; i < 2; i++) g.fillText(text, pw / 2, ph * 0.52, pw * 0.9);
  }, pixels);
  (mesh.material as THREE.MeshBasicMaterial).transparent = true;
  (mesh.material as THREE.MeshBasicMaterial).depthWrite = false;
  return mesh;
};

/** The red windmill, with the guests who said they were going to bed. */
export function moulin() {
  const m = new Mason();
  m.box([0, -1, -1], [15, 7.4, 8], "#ff9a6a", "#e8788a").box([0, 6.2, -1], [15.6, 0.6, 8.6], "#ffe2c0").box([0, 0, 3.6], [15.4, 0.4, 3], "#b04a5a", "#d9607a");
  m.add(pipe(2.1, 3.3, 8.6, "#e0343f", "#ff5f5a", [-1.5, 10.6, -1], [0, 0, 0], 10), pipe(2.5, 2.5, 0.4, "#ffe2c0", "#ffe2c0", [-1.5, 14.9, -1], [0, 0, 0], 10), pipe(0.05, 2.6, 2.8, "#a8283a", "#e0444a", [-1.5, 16.5, -1], [0, 0, 0], 10));
  const g = new Mason();
  for (let i = 0; i < 5; i++) g.quad([-6.6 + i * 2.8, 0.3, 3.04], [-4.7 + i * 2.8, 0.3, 3.04], [-4.7 + i * 2.8, 3, 3.04], [-6.6 + i * 2.8, 3, 3.04], "#ffa23c", "#fff0c0");
  for (let i = 0; i < 25; i++) g.add(ball(i % 2 ? "#ffe27a" : "#ff8fa8", "#fff8dc", [-7.5 + i * 0.625, 6.9, 3.3], 0.2, [0, 0, 0], 0));
  for (const y of [9, 11.6]) g.quad([-2, y, 1.75 - (y - 9) * 0.12], [-1, y, 1.75 - (y - 9) * 0.12], [-1, y + 1.3, 1.6 - (y - 9) * 0.12], [-2, y + 1.3, 1.6 - (y - 9) * 0.12], "#ffb24a", "#ffe6a8");
  const group = pair(flooded(m.merge(), 1.35), g);
  const sign = neon("MOULIN ROSÉ", 13.5, 2.3, "#fff0e4", "#ff2a4a");
  sign.position.set(0, 4.75, 3.12);
  group.add(sign);
  const sails = new Mason();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const at = (r: number, s: number): Vec => [Math.cos(a) * r - Math.sin(a) * s, Math.sin(a) * r + Math.cos(a) * s, 0];
    sails.beam(at(0, 0), at(7.6, 0), 0.24, "#ffd27a", "#fff0c0").beam(at(1.8, 1.4), at(7.6, 1.4), 0.14, "#ff8a7a").beam(at(1.8, 0.7), at(7.6, 0.7), 0.1, "#ff8a7a");
    for (let k = 0; k < 6; k++) sails.beam(at(1.8 + k * 1.16, 0), at(1.8 + k * 1.16, 1.4), 0.12, "#ff8a7a").add(ball("#fff0a0", "#fffbe6", at(1.8 + k * 1.16, 0), 0.2, [0, 0, 0], 0));
  }
  const mill = meshOf(sails.merge(), glow, false);
  mill.name = "sails";
  mill.position.set(-1.5, 13.2, 1.9);
  group.add(mill);
  // French cancan
  const line = new Mason();
  const cast = [["#f5e3c8", "long"], ["#f0a052", "sharp"], ["#a9774f", "round"], ["#ffffff", "sharp"], ["#c9b2e8", "round"]] as const;
  cast.forEach(([fur, ears], i) => {
    const [x, s] = [i * 2.2 - 4.4, 1.35];
    line.add(placed(guest({ fur, ears, dress: "#ff6f8f", arms: [1.9, 1.9] }), [x, 0.5, 5], [0, 0, 0], s), pipe(0.42, 0.95, 0.6, "#ffffff", "#ff6f8f", [x, 0.9, 5], [0, 0, 0], 9), ball("#ffffff", "#ff9db4", [x + 0.55, 1.5, 5.7], [0.15, 0.15, 0.62], [-0.5, 0.4, 0], 1));
  });
  const dancers = meshOf(flooded(line.merge(), 1.4), solid, false);
  dancers.name = "dancers";
  group.add(dancers);
  return group;
}

/** Height of the road of a bridge, and of the arch under it. More than nine units clear in the middle. */
const deck = (u: number) => 11.9 - 9 * (u / 20) ** 2;
const arch = (u: number) => 3.2 + 7.6 * (1 - (u / 14.2) ** 2);
/** A bridge high enough for a small plane with a tired pilot. */
export function bridge(golden: boolean) {
  const m = new Mason();
  const g = new Mason();
  const n = 26;
  const half = 1.9;
  const [low, high] = golden ? ["#d9a070", "#ffe6c0"] : ["#6fae9a", "#c4ead0"];
  const under = (u: number) => (Math.abs(u) < 14.2 ? arch(u) : -1);
  for (let i = 0; i < n; i++) {
    const [a, b] = [-20 + (40 * i) / n, -20 + (40 * (i + 1)) / n];
    const [ya, yb, da, db] = [deck(a), deck(b), deck(a) - 0.85, deck(b) - 0.85];
    m.quad([a, ya, half], [b, yb, half], [b, yb, -half], [a, ya, -half], "#e8b48c", "#e8b48c").quad([a, da, half], [b, db, half], [b, yb, half], [a, ya, half], low, high).quad([b, db, -half], [a, da, -half], [a, ya, -half], [b, yb, -half], low, high);
    m.quad([b, db, half], [a, da, half], [a, da, -half], [b, db, -half], "#a86a7a");
    // Arch ring and the bars that carry the road
    if (Math.abs(a) < 14 && Math.abs(b) < 14.1) {
      for (const z of [-1.6, 1.6]) m.beam([a, under(a) + 0.3, z], [b, under(b) + 0.3, z], 0.6, high).beam([a, under(a) + 0.3, z], [a, da, z], 0.2, low, high);
      m.quad([b, under(b), half - 0.2], [a, under(a), half - 0.2], [a, under(a), -half + 0.2], [b, under(b), -half + 0.2], i % 2 ? "#8a6a94" : "#a07ea4", i % 2 ? "#8a6a94" : "#a07ea4");
    }
    // Railing, with a padlock for every couple
    for (const z of [-half, half]) {
      m.beam([a, ya + 0.8, z], [b, yb + 0.8, z], 0.13, high).beam([a, ya, z], [a, ya + 0.8, z], 0.12, high);
      if (!golden && z > 0) for (let k = 0; k < 4; k++) g.add(tinted(heart(0.08), ["#ffd24a", "#ff7f9f", "#ffb52e", "#ff5f6a"][(i + k) % 4], "#fff0c0", [a + (b - a) * (k + 0.5) * 0.25, ya + (yb - ya) * (k + 0.5) * 0.25 + 0.42 + ((i * k) % 3) * 0.1, z + 0.05], [0, 0, 0], 0.5));
    }
  }
  for (const s of [-1, 1]) {
    m.box([s * 15.6, -1.5, 0], [3, deck(15.6) + 1.2, 4.4], "#ffa862", "#ffe2c4");
    if (golden) {
      // Pillars with winged horses, roughly
      m.box([s * 17.2, 0, 2.2], [1.5, 13, 1.5], "#ffbe84", "#fff0dc").box([s * 17.2, 13, 2.2], [2, 0.5, 2], "#fff0dc");
      g.add(ball("#ff9f2e", "#ffe58a", [s * 17.2, 14.6, 2.2], [0.5, 0.65, 1.1], [-0.4, 0, 0]), ball("#ffb52e", "#ffe58a", [s * 17.2, 15.6, 3], [0.32, 0.6, 0.36], [0.5, 0, 0]), ball("#ffcf4d", "#fff0a0", [s * 17.2 - 0.9, 15.3, 1.9], [0.9, 0.28, 0.42], [0, 0, -0.6]), ball("#ffcf4d", "#fff0a0", [s * 17.2 + 0.9, 15.3, 1.9], [0.9, 0.28, 0.42], [0, 0, 0.6]));
      for (let i = 0; i < 5; i++) g.add(ball("#ff9f2e", "#ffe58a", [s * (3 + i * 2.4), deck(s * (3 + i * 2.4)) - 0.4, 2.05], [0.75, 0.3, 0.16]));
    }
  }
  if (golden) g.add(tinted(heart(0.3), "#ffa52e", "#ffe58a", [0, 11.2, 1.95], [0, 0, 0], 3.2));
  const group = pair(flooded(m.merge(), 1.25), g);
  if (!golden) {
    const banner = board(11, 1.75, (c, font, w, h) => {
      c.fillStyle = "#fff6e4";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#e0444a";
      c.font = `700 ${h * 0.44}px ${font}`;
      c.fillText("Love locks: €5", w / 2, h * 0.29, w * 0.94);
      c.fillStyle = "#5a4a8a";
      c.font = `600 ${h * 0.34}px ${font}`;
      c.fillText("Bolt cutters: €500", w / 2, h * 0.73, w * 0.94);
    }, 720);
    banner.position.set(0, 14, 1.9);
    group.add(banner, meshOf(new Mason().box([-5.3, 11.4, 1.7], [0.2, 3.5, 0.2], high).box([5.3, 11, 1.7], [0.2, 3.9, 0.2], high).merge(), solid, false));
  }
  return group;
}
export const bridgeLamps = [-16, -9.6, -3.2, 3.2, 9.6, 16].map((u): Vec => [u, deck(u), 0]);

/** A river cruise, dinner and dancing included. Its bow is towards -z. */
export function cruise() {
  const m = new Mason();
  const g = new Mason();
  const hull = new THREE.Shape().moveTo(-1.35, -4.4).lineTo(1.35, -4.4).lineTo(1.4, 2.6).quadraticCurveTo(1.2, 4.6, 0, 5.2).quadraticCurveTo(-1.2, 4.6, -1.4, 2.6);
  const body = new THREE.ExtrudeGeometry(hull, { depth: 0.85, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 1, curveSegments: 5 });
  body.setIndex(Array.from({ length: body.attributes.position.count }, (_, i) => i));
  m.add(tinted(body.rotateX(-Math.PI / 2), "#d9556a", "#fff4e2"));
  m.box([0, 0.9, 0.9], [2.2, 0.12, 6], "#e8b07a");
  for (const x of [-1.15, 1.15]) for (const z of [-2, 0, 2, 3.8]) m.beam([x, 0.9, z], [x, 2.9, z], 0.09, "#fff4e2");
  for (let i = 0; i < 9; i++) for (const x of [-1.2, 1.2]) g.add(ball(i % 2 ? "#ffd76a" : "#ff9ec4", "#fff8dc", [x, 2.95 - Math.sin((i / 8) * Math.PI) * 0.25, -2.1 + i * 0.75], 0.13, [0, 0, 0], 0));
  for (const x of [-1, 1]) g.quad([x * 1.47, 0.32, x * 2.6], [x * 1.47, 0.32, x * -3.4], [x * 1.47, 0.62, x * -3.4], [x * 1.47, 0.62, x * 2.6], "#ffc45a", "#fff0c0");
  m.box([0, 2.9, 0.9], [2.6, 0.12, 6.2], "#ff9a8a", "#ffd9c0");
  const group = pair(join(flooded(m.merge(), 1.3), flooded(g.merge(), 2.1)));
  const cast = [["#f5e3c8", "long", "#ffffff"], ["#a9774f", "round", "#3f58a8"], ["#f0a052", "sharp", "#7fd8cf"], ["#ffe08a", "none", "#ff7f9f"], ["#c9b2e8", "sharp", "#ffd24a"]] as const;
  {
    const d = new Mason();
    cast.forEach(([fur, ears, dress], i) => {
      d.add(placed(guest({ fur, ears, dress, veil: i === 0, arms: i % 3 ? [2.5, 0.8] : [2.4, 2.4] }), [i % 2 ? 0.5 : -0.5, 0.95, -1.4 + i * 1.15], [0, (i % 3) - 1, 0], 1.02));
    });
    const mesh = meshOf(flooded(d.merge(), 1.5), solid, false);
    mesh.name = "dance";
    group.add(mesh);
  }
  return group;
}

/** She has caught the bouquet. */
export function liberty() {
  const m = new Mason();
  const [a, b] = ["#5fb8a0", "#c4f2dc"];
  m.box([0, -1.6, 0], [4, 2.7, 4], "#c98a6a", "#ffd0a0").box([0, 1.1, 0], [2.7, 3.2, 2.7], "#ffb878", "#ffe6c8", { tx: 0.84, tz: 0.84 });
  m.add(pipe(0.62, 1.12, 4.2, a, b, [0, 6.3, 0], [0, 0, 0], 11), ball(a, b, [0, 8.1, 0], [0.8, 0.95, 0.65], [0, 0, 0], 2), ball(a, b, [0, 9.55, 0], [0.62, 0.7, 0.6], [0, 0, 0], 2));
  m.add(ball(a, b, [0.95, 9.4, 0.1], [0.24, 1.15, 0.24], [0, 0, -0.3]), ball(a, b, [-0.8, 7.7, 0.4], [0.24, 0.72, 0.26], [0.5, 0, 0.3])).add(placed(new Mason().box([0, 0, 0], [0.75, 1.1, 0.2], a, b).merge(), [-0.85, 6.8, 0.75], [-0.2, 0.2, 0.15]));
  for (const x of [-0.22, 0.22]) m.add(ball("#2d4a5a", "#2d4a5a", [x, 9.62, 0.56], [0.06, 0.09, 0.05], [0, 0, 0], 0));
  for (let i = 0; i < 7; i++) {
    const t = (i - 3) * 0.42;
    m.beam([Math.sin(t) * 0.5, 10 + Math.cos(t) * 0.1, 0], [Math.sin(t) * 1.25, 10 + Math.cos(t) * 0.9, 0], 0.13, b, "#fff0c0");
  }
  const g = new Mason();
  const flowers = ["#ffffff", "#ff7f9f", "#ffd24a", "#ff9ec4", "#ffffff", "#ff5f7a", "#ffffff"];
  flowers.forEach((c, i) => g.add(ball(c, "#ffffff", [1.32 + (i ? Math.cos(i * 1.05) * 0.42 : 0), 11.1 + (i ? 0 : 0.35), 0.15 + (i ? Math.sin(i * 1.05) * 0.42 : 0)], 0.3)));
  const group = pair(join(flooded(m.merge(), 1.3), flooded(g.merge(), 2.1)));
  const plate = board(2.3, 1.3, (c, font, w, h) => {
    c.fillStyle = "#4a3f86";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffe6a8";
    c.font = `700 ${h * 0.34}px ${font}`;
    c.fillText("Liberty", w / 2, h * 0.32, w * 0.9);
    c.font = `600 ${h * 0.23}px ${font}`;
    c.fillText("until Saturday", w / 2, h * 0.7, w * 0.9);
  }, 256);
  plate.position.set(0, 2.55, 1.4);
  group.add(plate);
  return group;
}

/** The last lamp before the sea. */
export function lighthouse() {
  const m = new Mason();
  m.add(clump([[0, 0, 0, 2.6], [2, -0.4, 0.6, 1.7], [-1.9, -0.3, 0.8, 1.8], [0.3, -0.4, 2, 1.6]], { detail: 4, low: "#8a76b8", high: "#f2c8b8", dark: "#6a5aa8" }));
  for (let i = 0; i < 5; i++) m.add(pipe(1.42 - i * 0.13, 1.55 - i * 0.13, 1.9, i % 2 ? "#ff7a7a" : "#ffe6d8", i % 2 ? "#ff9a8a" : "#ffffff", [0, 2.6 + i * 1.9, 0], [0, 0, 0], 14));
  m.add(pipe(1.25, 1.1, 0.35, "#ffffff", "#ffffff", [0, 11.7, 0], [0, 0, 0], 14), pipe(0.06, 1.05, 1.1, "#e0505a", "#ff8a7a", [0, 14.2, 0], [0, 0, 0], 12));
  const g = new Mason().add(pipe(0.7, 0.7, 1.7, "#ffd76a", "#fff8dc", [0, 12.7, 0], [0, 0, 0], 10));
  const group = pair(join(flooded(m.merge(), 1.15), flooded(g.merge(), 2.1)));
  const beam = rays(34, 3.2, "#ffe0a0");
  beam.name = "beacon";
  beam.position.y = 12.8;
  group.add(beam);
  return group;
}
export const lantern = () => new Mason().box([0, 0, 0], [0.95, 0.1, 0.95], "#ff8a3a", "#ffb85a").box([0, 0.1, 0], [0.62, 0.85, 0.62], "#ff9a3a", "#fff0b8", { tx: 1.12, tz: 1.12 }).merge();
/** Sailing home before anybody wakes up. */
export function sail() {
  const hull = tinted(new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), "#a8485a", "#ff9a8a", [0, 0.75, 0], [0, 0, 0], [0.85, 0.95, 2]);
  const m = new Mason().add(hull, tinted(new THREE.CircleGeometry(1, 12), "#ffd9b0", "#ffd9b0", [0, 0.75, 0], [-Math.PI / 2, 0, 0], [0.85, 2, 1]));
  m.beam([0, 0.6, 0], [0, 5.6, 0], 0.12, "#a86a5a", "#ffe2c4");
  const [a, b, c]: Vec[] = [[0.05, 1.2, 0.15], [0.5, 1.3, 2.3], [0.05, 5.4, 0.15]];
  m.quad(a, b, c, c, "#ffd0c0", "#fff8ee").quad(b, a, c, c, "#ffd0c0", "#fff8ee");
  const [d, e, f]: Vec[] = [[0.3, 1.2, -1.8], [0.05, 1.2, -0.2], [0.05, 4.8, -0.15]];
  m.quad(d, e, f, f, "#ff9a9a", "#ffd9d0").quad(e, d, f, f, "#ff9a9a", "#ffd9d0");
  return m.merge();
}
