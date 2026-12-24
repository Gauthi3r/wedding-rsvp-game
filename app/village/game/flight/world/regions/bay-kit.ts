import * as THREE from "three";
import { bent, Build, seeded, type Place } from "../../../kit";
import { clump, join, leaves, orb, shape } from "../../../shapes";
import { noise, smooth } from "../noise";

/** Shapes shared by the bay and the vineyards: rock, pines, houses, boats, lettering. */

export const ball = orb(2);
export const small = orb(1);
/** For pearls, grapes and rivets: 24 triangles. */
export const pearl = new THREE.SphereGeometry(1, 6, 3);
export const cone = new THREE.ConeGeometry(1, 1, 12);
export const block = new THREE.BoxGeometry(1, 1, 1);
export const pane = new THREE.PlaneGeometry(1, 1);
export const tube = (a: number, b: number, h: number, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
export const hoop = (r: number, thick: number, n = 18) => new THREE.TorusGeometry(r, thick, 6, n);
export const lathe = (points: [number, number][], n = 20, from = 0, length = Math.PI * 2) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), n, from, length);
export const heart = (depth: number) =>
  new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(0, -0.3).bezierCurveTo(-0.5, 0.05, -0.32, 0.4, 0, 0.17).bezierCurveTo(0.32, 0.4, 0.5, 0.05, 0, -0.3), { depth, bevelEnabled: false, curveSegments: 6 });
export const pipe = (points: THREE.Vector3Tuple[], radius: number, steps = 8, sides = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), steps, radius, sides);

export type Add = (g: THREE.BufferGeometry, colour: string, place?: Place) => void;
const [spin, own, euler] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Euler()];
/** Adds shapes in the frame of something that has itself been moved and turned. */
export const inside = (b: Build, x: number, y: number, z: number, turn = 0, size = 1): Add => {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return (g, colour, { p = [0, 0, 0], r = [0, 0, 0], s = 1, to } = {}) => {
    spin.setFromEuler(euler.set(0, turn, 0)).multiply(own.setFromEuler(euler.set(r[0], r[1], r[2])));
    euler.setFromQuaternion(spin);
    b.add(g, colour, {
      p: [x + (p[0] * cos + p[2] * sin) * size, y + p[1] * size, z + (p[2] * cos - p[0] * sin) * size],
      r: [euler.x, euler.y, euler.z],
      s: typeof s === "number" ? s * size : [s[0] * size, s[1] * size, s[2] * size],
      to,
    });
  };
};

/** A grid of points seen from both sides: sails, flags, awnings. */
export function sheet(rows: number, cols: number, at: (u: number, v: number) => THREE.Vector3Tuple, colour: (u: number, v: number) => string) {
  const position: number[] = [];
  const paint: number[] = [];
  const index: number[] = [];
  const c = new THREE.Color();
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      position.push(...at(i / cols, j / rows));
      c.set(colour(i / cols, j / rows)).toArray(paint, paint.length);
      if (!i || !j) continue;
      const k = j * (cols + 1) + i;
      index.push(k, k - 1, k - cols - 2, k, k - cols - 2, k - cols - 1);
    }
  }
  return join(shape(position, null, paint, index), shape(position, null, paint, index.map((_, i) => index[i - (i % 3) + 2 - (i % 3)])));
}

const LIME = ["#fff6e4", "#f3d8b4", "#d99f78", "#a98078", "#9fd070", "#6cae5c"].map((c) => new THREE.Color(c));
/** Pale limestone: strata, warm cracks, a wet foot, and scrub wherever it is flat enough. */
export function limestone(position: number[], index: number[], green = 1) {
  const g = shape(position, null, new Float32Array(position.length), index);
  const { position: p, normal, color } = g.attributes;
  const c = new THREE.Color();
  const [light, mid, warm, wet, scrub, dark] = LIME;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z, up] = [p.getX(i), p.getY(i), p.getZ(i), normal.getY(i)];
    // Beds of rock, thick and thin, that dip a little to one side.
    const bed = y + x * 0.05 + noise(x * 0.25, z * 0.25) * 0.6;
    const band = smooth(0.25, 0.75, noise(bed * 0.85, 3.7) + 0.5) * 0.75 + smooth(0.55, 0.9, noise(bed * 2.1, 9.2) + 0.5) * 0.4;
    c.copy(mid).lerp(light, smooth(-0.1, 0.55, up)).lerp(warm, Math.min(1, band) * 0.8 * (1 - smooth(0.4, 0.8, up)));
    const plants = smooth(0.62, 0.88, up) * smooth(0.9, 2.4, y) * green;
    c.lerp(noise(x * 0.8, z * 0.8) > 0.1 ? scrub : dark, plants * 0.95);
    c.lerp(wet, 0.75 * (1 - smooth(0.15, 0.8, y)));
    color.setXYZ(i, c.r, c.g, c.b);
  }
  return g;
}

/** A tower or a slab of rock in layers, with ledges and cracks, standing in the sea. `long` stretches it. */
export function crag(seed: number, r: number, h: number, { around = 22, long = 1, x = 0, z = 0, taper = 0.32, green = 1, foam = true } = {}) {
  const position: number[] = [];
  const index: number[] = [];
  const deep: number[] = [];
  const layers = Math.max(2, Math.round(h / 1.9));
  // Two rings for each layer, a foot under water, and a rounded top.
  const rings = layers * 2 + 3;
  for (let j = 0; j <= rings; j++) {
    const layer = Math.min(layers - 1, Math.max(0, (j - 1) >> 1));
    const cap = Math.max(0, j - layers * 2) / 3;
    const level = j ? Math.min(layers, layer + ((j - 1) % 2 || cap ? 1 : 0)) / layers : 0;
    for (let i = 0; i < around; i++) {
      const a = (i / around) * Math.PI * 2;
      const [cos, sin] = [Math.cos(a), Math.sin(a)];
      const crack = Math.max(0, 0.3 - Math.abs(noise(cos * 2.4 + seed * 2, sin * 2.4 + layer * 0.12))) / 0.3;
      const bulge = 1 + noise(cos * 1.1 + seed, sin * 1.1 - seed) * 0.32 - crack * 0.17 + noise(cos * 4.7 - seed, sin * 4.7 + layer * 2.1) * 0.07;
      const ledge = 1 - (taper * layer) / layers + noise(cos * 1.7 + layer * 5.3, sin * 1.7 + seed) * 0.15 - ((j - 1) % 2 && !cap ? 0.012 : 0);
      const tall = h * (0.88 + noise(cos * 0.9 - seed, sin * 0.9) * 0.2);
      const y = j ? tall * level + (cap ? Math.sqrt(cap) * h * 0.07 : (j - 1) % 2 ? 0 : 0.16) : -1.7;
      const radius = r * bulge * (j ? ledge : 1.08) * (1 - cap ** 1.6 * 0.999);
      position.push(x + cos * radius, y, z + sin * radius * long);
      deep.push(cap ? 0 : crack);
      if (!j) continue;
      const [p, q] = [(j - 1) * around + i, (j - 1) * around + ((i + 1) % around)];
      index.push(p, p + around, q, q, p + around, q + around);
    }
  }
  const g = limestone(position, index, green);
  const { array } = g.attributes.color;
  for (let i = 0; i < array.length; i++) array[i] *= 1 - deep[Math.floor(i / 3)] * [0.26, 0.42, 0.46][i % 3];
  if (!foam) return g;
  // The sea breaks in a white ring that is never the same width twice.
  const surf: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i < around; i++) {
    const k = (around + i) * 3;
    const [dx, dz] = [position[k] - x, position[k + 2] - z];
    const size = Math.hypot(dx, dz);
    const wide = 0.34 + noise(i * 0.9, seed) * 0.22;
    for (const out of [-0.4, wide]) surf.push(x + dx * (1 + out / size), 0.05, z + dz * (1 + out / size));
    const [p, q] = [i * 2, ((i + 1) % around) * 2];
    faces.push(p, q, p + 1, q, q + 1, p + 1);
  }
  const white = new THREE.Color("#e9fff8").toArray();
  return join(g, shape(surf, null, surf.map((_, i) => white[i % 3]), faces));
}

/** The umbrella pine of the south: a bare leaning trunk, and all its needles on top. */
export function parasol(seed: number, height = 3.4, wide = 1.7, { detail = 2, dabs = 16 } = {}) {
  const random = seeded(seed);
  const lean = (random() - 0.5) * 1.1;
  const b = new Build().add(pipe([[0, -0.3, 0], [lean * 0.1, height * 0.35, 0], [lean * 0.55, height * 0.7, 0.05], [lean, height, 0]], 0.13, 5, 6), "#8d5c44", { to: "#b98057" });
  for (const [x, z] of [[0.8, 0.2], [-0.75, 0.3], [0.05, -0.8]]) b.add(pipe([[lean * 0.6, height * 0.72, 0], [lean * 0.8 + x * 0.6, height * 0.9, z * 0.6], [lean + x, height * 1.05, z]], 0.065, 3, 4), "#a56f4e");
  const blobs = Array.from({ length: 6 }, (_, i) => {
    const a = i * 1.047 + random();
    return [Math.cos(a) * 0.62, 0.1 + random() * 0.2, Math.sin(a) * 0.62, 0.52 + random() * 0.16] as [number, number, number, number];
  });
  const crown = clump([[0, 0.34, 0, 0.66], ...blobs], { detail: detail + 1, low: "#3f8f5a", high: "#a3d873", dark: "#2c6f56", core: [0, 0.18, 0], flat: -0.02, soft: 0.2 });
  const needles = leaves(crown, dabs, 0.17, ["#b9e27f", "#86c766", "#5fae5c"], random);
  return join(b.merge(), join(crown, needles).scale(wide, wide * 0.62, wide).translate(lean, height * 0.95, 0));
}

/** Two slopes of tiles and the wall that fills the gable. The ridge runs from side to side. */
export const gable = (w: number, h: number, d: number) => {
  const [x, z] = [w / 2, d / 2];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-x, 0, z, -x, h, 0, -x, 0, -z, x, 0, z, x, 0, -z, x, h, 0], 3));
  g.setIndex([0, 1, 2, 3, 4, 5]);
  g.computeVertexNormals();
  return g;
};
export type House = { w: number; h: number; d: number; wall: string; to?: string; roof?: string; ridge?: string; shutter?: string; floors?: number; cols?: number; pitch?: number; door?: string | null; sides?: boolean; chimney?: boolean; lit?: number };
/** A house of the south, its front towards +z. A little over 100 triangles. */
export function house(put: Add, { w, h, d, wall, to = "#fff1d8", roof = "#d9744c", ridge = "#f0a070", shutter = "#5fa8b8", floors = 2, cols = 2, pitch = 0.22, door = "#8a5b3c", sides = true, chimney = true, lit = -1 }: House) {
  put(block, wall, { p: [0, h / 2 - 0.4, 0], s: [w, h + 0.8, d], to });
  const rise = d * pitch;
  put(gable(w, rise, d), to, { p: [0, h, 0] });
  const slope = Math.atan2(rise, d / 2);
  const long = Math.hypot(rise, d / 2) + 0.28;
  for (const side of [-1, 1]) put(block, side > 0 ? roof : ridge, { p: [0, h + rise / 2 + 0.02 - 0.06, side * (d / 4 + 0.09)], r: [side * slope, 0, 0], s: [w + 0.34, 0.17, long], to: ridge });
  if (chimney) {
    put(block, to, { p: [w * 0.28, h + rise + 0.12, -d * 0.12], s: [0.34, 0.8, 0.34] });
    put(block, roof, { p: [w * 0.28, h + rise + 0.55, -d * 0.12], s: [0.46, 0.12, 0.46] });
  }
  const tall = h / floors;
  const size = Math.min(tall * 0.5, 1);
  const windows = (count: number, width: number, face: (x: number, y: number, out: number) => Pick<Place, "p" | "r">, ground: boolean) => {
    for (let f = 0; f < floors; f++) {
      for (let c = 0; c < count; c++) {
        const [x, y] = [(c - (count - 1) / 2) * (width / count), tall * (f + 0.56)];
        if (ground && !f && door && c === Math.floor(count / 2)) {
          put(pane, door, { ...face(x, tall * 0.4, 0.03), s: [size * 0.8, tall * 0.8, 1] });
          put(pane, "#fff6e4", { ...face(x, tall * 0.83, 0.035), s: [size, tall * 0.08, 1] });
          continue;
        }
        put(pane, f * 7 + c === lit ? "#ffe59a" : "#56758f", { ...face(x, y, 0.03), s: [size * 0.62, size, 1], to: f * 7 + c === lit ? "#fff4c4" : "#8db4c4" });
        for (const side of [-1, 1]) put(pane, shutter, { ...face(x + side * size * 0.48, y, 0.05), s: [size * 0.34, size * 1.06, 1] });
        put(block, "#fff6e4", { ...face(x, y - size * 0.56, 0.06), s: [size * 0.8, 0.08, 0.12] });
      }
    }
  };
  windows(cols, w, (x, y, out) => ({ p: [x, y, d / 2 + out] }), true);
  if (sides) for (const side of [-1, 1]) windows(Math.max(1, Math.round(d / 2.6)), d, (x, y, out) => ({ p: [side * (w / 2 + out), y, -side * x], r: [0, (side * Math.PI) / 2, 0] }), false);
}

/** A wooden hull, bow towards +z, floating with its waterline at 0. */
export function hull(w: number, h: number, l: number, colour: string, trim = "#fff6e4", deck = "#c98f5c") {
  const [stations, ribs] = [9, 6];
  const side: number[] = [];
  const paint: number[] = [];
  const index: number[] = [];
  const top: number[] = [];
  const [body, edge, low] = [colour, trim, "#7d5a4a"].map((c) => new THREE.Color(c));
  const c = new THREE.Color();
  for (let i = 0; i <= stations; i++) {
    const t = i / stations;
    const wide = (w / 2) * (t < 0.45 ? 0.74 + 0.26 * smooth(0, 0.45, t) : Math.sqrt(Math.max(0.0004, 1 - ((t - 0.45) / 0.55) ** 2.4)));
    const rim = h * (0.72 + 0.5 * (t - 0.35) ** 2 * 2);
    for (let k = 0; k <= ribs; k++) {
      const a = (k / ribs) * Math.PI;
      const y = rim - (rim + h * 0.4) * Math.sin(a) ** 0.7;
      side.push(-Math.cos(a) * wide * (k && k < ribs ? 0.94 : 1), y, (t - 0.5) * l);
      c.copy(k === 0 || k === ribs ? edge : body).lerp(low, y < 0.05 ? 0.5 : 0).toArray(paint, paint.length);
      if (i && k) {
        const v = i * (ribs + 1) + k;
        index.push(v, v - ribs - 2, v - 1, v, v - ribs - 1, v - ribs - 2);
      }
    }
    top.push(-wide * 0.9, rim - 0.12, (t - 0.5) * l, wide * 0.9, rim - 0.12, (t - 0.5) * l);
  }
  const flat: number[] = [];
  for (let i = 0; i < stations; i++) flat.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  const wood = new THREE.Color(deck).toArray();
  // The stern is a flat board.
  const stern = Array.from({ length: ribs + 1 }, (_, k) => side.slice(k * 3, k * 3 + 3)).flat();
  const fan = Array.from({ length: ribs - 1 }, (_, k) => [0, k + 1, k + 2]).flat();
  return join(shape(side, null, paint, index), shape(top, null, top.map((_, i) => wood[i % 3]), flat), shape(stern, null, stern.map((_, i) => body.toArray()[i % 3]), fan));
}

export type Board = { rows: [text: string, size: number][]; paper: string; ink: string; edge?: string };
/** Painted lettering: every board of a region shares one picture and one material. */
export function boards<K extends string>(list: Record<K, Board>) {
  const keys = Object.keys(list) as K[];
  const [cw, ch] = [512, 352];
  const lines = Math.ceil(keys.length / 2);
  let material: THREE.MeshBasicMaterial | undefined;
  const paint = () => {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = [cw * 2, ch * lines];
    const g = canvas.getContext("2d")!;
    const font = getComputedStyle(document.querySelector("canvas") ?? document.body).fontFamily;
    g.textAlign = "center";
    g.textBaseline = "middle";
    keys.forEach((key, i) => {
      const { rows, paper, ink, edge = ink } = list[key];
      const [x, y] = [(i % 2) * cw, Math.floor(i / 2) * ch];
      g.fillStyle = edge;
      g.fillRect(x, y, cw, ch);
      g.fillStyle = paper;
      g.beginPath();
      g.roundRect(x + 16, y + 16, cw - 32, ch - 32, 34);
      g.fill();
      g.fillStyle = ink;
      const total = rows.reduce((sum, [, size]) => sum + size * 1.14, 0);
      let at = y + (ch - total) / 2;
      for (const [text, size] of rows) {
        g.font = `700 ${size}px ${font}`;
        g.fillText(text, x + cw / 2, at + size * 0.6, cw - 70);
        at += size * 1.14;
      }
    });
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    return bent(new THREE.MeshBasicMaterial({ map }));
  };
  /** Several boards in one mesh. `round` bends one around a bottle. */
  return (faces: { key: K; w: number; h?: number; p: THREE.Vector3Tuple; r?: THREE.Vector3Tuple; round?: number }[]) => {
    material ??= paint();
    const parts = faces.map(({ key, w, h = (w * ch) / cw, p, r = [0, 0, 0], round }) => {
      const g = round ? new THREE.CylinderGeometry(round, round, h, 16, 1, true, -w / round / 2, w / round) : new THREE.PlaneGeometry(w, h);
      const i = keys.indexOf(key);
      const uv = g.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % 2) + uv.getX(k)) / 2, 1 - (Math.floor(i / 2) + 1 - uv.getY(k)) / lines);
      return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(1, 1, 1)));
    });
    return new THREE.Mesh(join(...parts), material);
  };
}

/** A wooden board on two posts, for the edge of the way. The lettering is a `boards` mesh on top. */
export function posts(b: Build, w: number, h: number, y: number, foot = -1.5) {
  for (const x of [-w * 0.32, w * 0.32]) b.add(tube(0.13, 0.17, y - foot + h * 0.4, 7), "#7d5138", { p: [x, (y + h * 0.4 + foot) / 2, -0.32], to: "#b27a50" });
  b.add(block, "#9a6642", { p: [0, y, -0.07], s: [w + 0.22, h + 0.22, 0.1], to: "#c08a5c" });
  return b;
}

/** A guest who came to dance and stayed for the morning: big head, small body, looking towards +z. */
export function guest(put: Add, fur: string, ears: "long" | "sharp" | "round", { suit, shades = true, arms = 0.55 }: { suit?: string; shades?: boolean; arms?: number } = {}) {
  put(ball, suit ?? fur, { p: [0, 0.4, 0], s: [0.36, 0.44, 0.32] });
  put(ball, fur, { p: [0, 1.1, 0], s: [0.56, 0.5, 0.5] });
  for (const x of [-1, 1]) {
    if (shades) put(small, "#3b3452", { p: [x * 0.21, 1.15, 0.43], s: [0.19, 0.13, 0.1] });
    else put(small, "#3a2c28", { p: [x * 0.2, 1.14, 0.46], s: [0.06, 0.09, 0.05] });
    put(tube(0.1, 0.08, 0.6, 6), suit ?? fur, { p: [x * 0.52, 0.72 + arms * 0.4, 0], r: [0, 0, -x * arms] });
    if (ears === "long") put(small, fur, { p: [x * 0.2, 1.78, 0], s: [0.12, 0.42, 0.1], r: [0, 0, -x * 0.12] });
    if (ears === "sharp") put(cone, fur, { p: [x * 0.32, 1.6, 0], s: [0.18, 0.36, 0.12], r: [0, 0, -x * 0.25] });
    if (ears === "round") put(small, fur, { p: [x * 0.4, 1.5, 0], s: [0.18, 0.18, 0.12] });
  }
  put(small, "#e8606a", { p: [0, 0.96, 0.49], s: [0.1, 0.05, 0.05] });
}

/** A mesh that never throws a shadow, for things too far off for anyone to miss it. */
export const far = (g: THREE.BufferGeometry, material: THREE.Material) => {
  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = true;
  return mesh;
};
