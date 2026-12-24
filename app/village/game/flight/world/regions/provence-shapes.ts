import * as THREE from "three";
import { bent, Build } from "../../../kit";
import { join, orb, shape } from "../../../shapes";

/** Shapes shared by the Provence and the Alps. */

type Vec = [number, number, number];
const { sin, cos, max, min, PI, hypot } = Math;
export const mix = THREE.MathUtils.lerp;
export const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const tube = (top: number, low: number, h: number, n = 8, open = false) => new THREE.CylinderGeometry(top, low, h, n, 1, open);
export const box = new THREE.BoxGeometry(1, 1, 1);
export const ball = new THREE.SphereGeometry(1, 10, 7);
export const pea = orb(0);
export const egg = orb(1);
export const cone = new THREE.ConeGeometry(1, 1, 8);

/** A finished shape, moved. */
export function placed(g: THREE.BufferGeometry, { p = [0, 0, 0], r = [0, 0, 0], s = 1 }: { p?: Vec; r?: Vec; s?: number | Vec } = {}) {
  const at = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
  return g.clone().applyMatrix4(at);
}

/** Flat faces, each in one colour: corners are not shared, so every edge stays crisp. */
export class Facets {
  private readonly at: number[] = [];
  private readonly out: number[] = [];
  private readonly shade: number[] = [];

  tri(a: Vec, b: Vec, c: Vec, colour: (up: number, y: number) => THREE.Color) {
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const size = hypot(nx, ny, nz) || 1;
    const tint = colour(ny / size, (a[1] + b[1] + c[1]) / 3);
    for (const p of [a, b, c]) {
      this.at.push(...p);
      this.out.push(nx / size, ny / size, nz / size);
      this.shade.push(tint.r, tint.g, tint.b);
    }
    return this;
  }

  quad(a: Vec, b: Vec, c: Vec, d: Vec, colour: (up: number, y: number) => THREE.Color) {
    return this.tri(a, b, c, colour).tri(a, c, d, colour);
  }

  merge() {
    return shape(this.at, this.out, this.shade, Array.from({ length: this.at.length / 3 }, (_, i) => i));
  }
}

export type Crag = {
  radius: number;
  height: number;
  seed: number;
  /** How many great ridges come down from the top. */
  spurs: number;
  /** Below 1 the sides hollow out towards a needle, above 1 they bulge. */
  bulge?: number;
  /** How far the top leans over. */
  lean?: [number, number];
  around?: number;
  rings?: number;
  /** Colours from the light rock to the dark, then snow, then what grows at the foot. */
  rock: string[];
  snow?: string;
  foot?: string;
  /** Share of the height above which snow lies, and below which the foot is green. */
  snowline?: number;
  meadow?: number;
};
/** A mountain folded out of paper: ridges, gullies between them, and snow wherever it can hold. */
export function crag({ radius, height, seed, spurs, bulge = 1, lean = [0, 0], around = 22, rings = 8, rock, snow = "#ffffff", foot = rock[0], snowline = 2, meadow = 0 }: Crag) {
  const random = seeded(seed);
  const turn = random() * PI;
  const tones = rock.map((hex) => new THREE.Color(hex));
  const [white, blue, green] = [new THREE.Color(snow), new THREE.Color("#d3e4f7"), new THREE.Color(foot)];
  const ribs = Array.from({ length: around }, (_, i) => {
    const great = Math.abs(cos((spurs * i * PI) / around + turn)) ** 2.2;
    return min(1, great * 0.8 + (i % 2) * 0.22 + random() * 0.16);
  });
  const at: Vec[][] = Array.from({ length: rings + 1 }, (_, r) => {
    const t = (r / rings) ** 1.1;
    return ribs.map((rib, i) => {
      const a = ((i + (r % 2 ? 0.28 : -0.1) + (random() - 0.5) * 0.45) / around) * PI * 2;
      const wide = radius * t * (0.86 + rib * 0.24);
      const y = height * (1 - t) ** (mix(1.95, 1.02, rib) / bulge) + (r && r < rings ? (random() - 0.5) * height * 0.07 * (1 - t) : 0);
      const over = (y / height) ** 2;
      return [cos(a) * wide + lean[0] * over, r === rings ? -height * 0.12 : y, sin(a) * wide + lean[1] * over];
    });
  });
  const f = new Facets();
  for (let r = 0; r < rings; r++) {
    for (let i = 0; i < around; i++) {
      const j = (i + 1) % around;
      const gully = (ribs[i] + ribs[j]) / 2 < 0.3;
      const colour = (up: number, y: number) => {
        const h = y / height;
        const luck = random();
        if (h > snowline * (0.86 + luck * 0.3) && (up > mix(0.56, 0.2, h) || (gully && luck < 0.8) || (h > 0.62 && luck < 0.45) || h > 0.88)) return white.clone().lerp(blue, luck * 0.55);
        if (h < meadow * (0.75 + luck * 0.5) && up > 0.42) return green.clone().lerp(tones[0], luck * 0.25);
        return tones[Math.floor(luck * tones.length)].clone().lerp(tones[(Math.floor(luck * 7) + 1) % tones.length], random() * 0.6);
      };
      const [a, b, c, d] = [at[r][i], at[r][j], at[r + 1][j], at[r + 1][i]];
      if (!r) f.tri(a, c, d, colour);
      else if ((r + i) % 2) f.tri(a, b, c, colour).tri(a, c, d, colour);
      else f.tri(a, b, d, colour).tri(b, c, d, colour);
    }
  }
  return f.merge();
}

/** A house with a pitched roof along x, `w` × `h` × `d`. White walls take the tint of a stamp. */
export function house({ w, h, d, pitch, over, walls = "#ffffff", roof, roofTop = roof, shutter, door, floors = 1, chimney = roof }: { w: number; h: number; d: number; pitch: number; over: number; walls?: string; roof: string; roofTop?: string; shutter: string; door: string; floors?: number; chimney?: string }) {
  const b = new Build();
  b.add(box, walls, { p: [0, h / 2 - 1, 0], s: [w, h + 2, d] });
  const gable = new THREE.BufferGeometry();
  const [x, z] = [w / 2, d / 2];
  gable.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-x, h, z, -x, h + pitch, 0, -x, h, -z, x, h, -z, x, h + pitch, 0, x, h, z]), 3));
  gable.computeVertexNormals();
  b.add(gable, walls);
  // Two slabs that meet at the top.
  const long = hypot(z + over, (pitch * (z + over)) / z);
  const lean = Math.atan2(pitch, z);
  for (const side of [-1, 1]) b.add(box, roof, { p: [0, h + pitch - (sin(lean) * long) / 2 + 0.08, (side * cos(lean) * long) / 2], r: [side * lean, 0, 0], s: [w + over * 1.6, 0.16, long], to: roofTop });
  b.add(box, chimney, { p: [w * 0.27, h + pitch * 0.9, -d * 0.12], s: [0.4, 1, 0.4] });
  const wide = max(2, Math.round(w / 1.5));
  for (let floor = 0; floor < floors; floor++) {
    for (let i = 0; i < wide; i++) {
      const px = ((i + 0.5) / wide - 0.5) * w * 0.9;
      const py = (h / floors) * (floor + 0.55);
      if (!floor && i === wide >> 1) {
        b.add(box, door, { p: [px, h / floors / 2 - 0.1, z], s: [0.62, h / floors - 0.35, 0.1] });
        continue;
      }
      b.add(box, "#5f7389", { p: [px, py, z], s: [0.42, 0.62, 0.07] });
      for (const side of [-1, 1]) b.add(box, shutter, { p: [px + side * 0.36, py, z + 0.03], s: [0.26, 0.68, 0.08] });
    }
  }
  return b.merge();
}

type Look = {
  fur: string;
  ears?: "long" | "sharp" | "round";
  top: string;
  legs?: string;
  /** Arms, in radians away from the body: [left, right]. */
  arms?: [number, number];
  sit?: boolean;
  dress?: boolean;
  veil?: boolean;
  bow?: string;
  straw?: boolean;
  topHat?: boolean;
  /** Eyes closed. */
  asleep?: boolean;
};
const INK = "#2d2320";
/** A guest seen from the air: big head, few triangles. About 1.7 tall, facing +z. */
export function folk({ fur, ears, top, legs = top, arms = [0.35, 0.35], sit, dress, veil, bow, straw, topHat, asleep }: Look) {
  const b = new Build();
  const y = sit ? -0.18 : 0;
  if (dress) b.add(tube(0.17, 0.52, 0.8), top, { p: [0, 0.4 + y, 0] });
  else for (const x of [-0.13, 0.13]) b.add(tube(0.1, 0.11, 0.42, 6), legs, sit ? { p: [x, 0.3, 0.2], r: [PI / 2, 0, 0] } : { p: [x, 0.2, 0] });
  b.add(egg, top, { p: [0, 0.64 + y, 0], s: [0.27, 0.34, 0.24] });
  arms.forEach((a, i) => {
    const x = i ? 1 : -1;
    b.add(tube(0.075, 0.09, 0.5, 6), top, { p: [x * (0.24 + sin(a) * 0.22), 0.8 + y - cos(a) * 0.22, 0.03], r: [0, 0, x * a] });
    b.add(pea, fur, { p: [x * (0.24 + sin(a) * 0.48), 0.8 + y - cos(a) * 0.48, 0.03], s: 0.1 });
  });
  const h = 1.26 + y;
  b.add(ball, fur, { p: [0, h, 0], s: [0.44, 0.4, 0.4] });
  for (const x of [-1, 1]) {
    b.add(pea, INK, { p: [x * 0.17, h + 0.03, 0.375], s: asleep ? [0.07, 0.018, 0.03] : [0.05, 0.075, 0.03] });
    b.add(pea, "#f59a92", { p: [x * 0.28, h - 0.09, 0.3], s: [0.07, 0.045, 0.04] });
    if (ears === "long") b.add(egg, fur, { p: [x * 0.16, h + 0.6, -0.02], s: [0.1, 0.34, 0.08], r: [0, 0, -x * 0.14] });
    if (ears === "sharp") b.add(cone, fur, { p: [x * 0.26, h + 0.42, 0], s: [0.15, 0.3, 0.1], r: [0, 0, -x * 0.25] });
    if (ears === "round") b.add(pea, fur, { p: [x * 0.32, h + 0.3, 0], s: [0.15, 0.15, 0.1] });
    if (bow) b.add(cone, bow, { p: [x * 0.09, 0.9 + y, 0.23], s: [0.08, 0.16, 0.05], r: [0, 0, (x * PI) / 2] });
  }
  if (veil) {
    b.add(tube(0.2, 0.62, 1.35, 9), "#ffffff", { p: [0, 0.78 + y, -0.32], r: [0.12, 0, 0], s: [1, 1, 0.42], to: "#fff6f2" });
    for (let i = 0; i < 5; i++) b.add(pea, i % 2 ? "#ffffff" : "#ff9db4", { p: [cos((i / 4) * PI) * 0.32, h + 0.3 + sin((i / 4) * PI) * 0.12, 0.08], s: 0.1 });
  }
  if (straw) b.add(tube(0.62, 0.66, 0.06, 12), "#f6d98c", { p: [0, h + 0.27, 0] }).add(tube(0.28, 0.36, 0.28, 10), "#fbe7ae", { p: [0, h + 0.42, 0] }).add(tube(0.355, 0.37, 0.09, 10), "#ef5a48", { p: [0, h + 0.33, 0] });
  if (topHat) b.add(tube(0.42, 0.42, 0.05, 12), "#3c3550", { p: [0, h + 0.33, 0] }).add(tube(0.29, 0.26, 0.48, 10), "#4b4364", { p: [0, h + 0.58, 0] }).add(tube(0.275, 0.27, 0.09, 10), "#ef5a48", { p: [0, h + 0.4, 0] });
  return b.merge();
}

/** Words painted on a board. The only pictures in the country, drawn when they are needed. */
export function lettering(w: number, h: number, draw: (g: CanvasRenderingContext2D, font: string, w: number, h: number) => void, clear = false) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [512, Math.round((512 * h) / w)];
  const page = document.querySelector("canvas");
  draw(canvas.getContext("2d")!, page ? getComputedStyle(page).fontFamily : "sans-serif", canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 6, 1), bent(new THREE.MeshBasicMaterial({ map, transparent: clear })));
  mesh.frustumCulled = false;
  return mesh;
}

export { join };
