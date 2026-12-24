import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** A shape ready to merge: position, normal, colour and index, nothing else. */
export function shape(position: number[] | Float32Array, normal: number[] | Float32Array | null, colour: number[] | Float32Array, index: number[] | ArrayLike<number>) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(position), 3));
  g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(colour), 3));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(index), 1));
  if (normal) g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(normal), 3));
  else g.computeVertexNormals();
  return g;
}

export const join = (...parts: THREE.BufferGeometry[]) => mergeGeometries(parts)!;

/** A mesh the way `Build` makes them, from a finished shape. */
export function meshOf(geometry: THREE.BufferGeometry, material: THREE.Material, shadow = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = shadow;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Shadows are soft and small on a phone: a rough stand-in throws the same one for a tenth of the
 * work. The stand-in sits at the front of the shape, where only the shadow pass draws it.
 */
export function shadowed<M extends THREE.Mesh>(mesh: M, rough: number) {
  const { geometry } = mesh;
  const all = geometry.index!.count;
  geometry.setDrawRange(rough, all - rough);
  mesh.onBeforeShadow = () => geometry.setDrawRange(0, rough);
  mesh.onAfterShadow = () => geometry.setDrawRange(rough, all - rough);
  return mesh;
}

const slabs = new Map<string, THREE.BufferGeometry>();
/** A box with softened edges. 44 triangles, where a RoundedBoxGeometry needs 300. */
export function slab(w: number, h: number, d: number, soft = 0.04) {
  const key = `${w} ${h} ${d} ${soft}`;
  const ready = slabs.get(key);
  if (ready) return ready;
  const half = [w / 2, h / 2, d / 2];
  const c = Math.min(soft, ...half.map((v) => v * 0.98));
  const position: number[] = [];
  const normal: number[] = [];
  const index: number[] = [];
  // Every corner is three points, one on each face it touches: the light rounds off what lies between.
  for (let i = 0; i < 8; i++) {
    const sign = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
    for (let face = 0; face < 3; face++) for (let k = 0; k < 3; k++) {
      position.push(sign[k] * (k === face ? half[k] : half[k] - c));
      normal.push(k === face ? sign[k] : 0);
    }
  }
  const at = (i: number) => new THREE.Vector3().fromArray(position, i * 3);
  const triangle = (a: number, b: number, e: number) => {
    const [p, q, r] = [at(a), at(b), at(e)];
    const out = q.clone().sub(p).cross(r.clone().sub(p)).dot(p.clone().add(q).add(r)) > 0;
    index.push(a, out ? b : e, out ? e : b);
  };
  for (let k = 0; k < 3; k++) {
    const [u, v] = [1 << ((k + 1) % 3), 1 << ((k + 2) % 3)];
    for (const s of [0, 1 << k]) {
      const q = [s, s + u, s + u + v, s + v].map((i) => i * 3 + k);
      triangle(q[0], q[1], q[2]);
      triangle(q[0], q[2], q[3]);
    }
    // The four edges that run along this axis
    for (const s of [0, u, v, u + v]) {
      const [a, b] = [(k + 1) % 3, (k + 2) % 3];
      const q = [s * 3 + a, (s + (1 << k)) * 3 + a, (s + (1 << k)) * 3 + b, s * 3 + b];
      triangle(q[0], q[1], q[2]);
      triangle(q[0], q[2], q[3]);
    }
  }
  for (let i = 0; i < 8; i++) triangle(i * 3, i * 3 + 1, i * 3 + 2);
  const g = shape(position, normal, position, index);
  slabs.set(key, g);
  return g;
}

const balls = new Map<number, THREE.BufferGeometry>();
/** An even ball with shared corners, 20 × (detail + 1)² triangles. */
export function orb(detail: number) {
  const ready = balls.get(detail);
  if (ready) return ready;
  const raw = new THREE.IcosahedronGeometry(1, detail);
  raw.deleteAttribute("uv");
  raw.deleteAttribute("normal");
  const g = mergeVertices(raw, 1e-3);
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(g.attributes.position.array), 3));
  balls.set(detail, g);
  return g;
}

type Blob = [x: number, y: number, z: number, r: number];
/**
 * One skin stretched over a heap of balls, like modelling clay: foliage, bushes, clouds. Creases
 * and undersides are darkened once here, which is most of what makes them look finished.
 */
export function clump(blobs: Blob[], { detail = 5, low, high, dark, core = [0, 0, 0], flat = -1e3, soft = 0.12 }: { detail?: number; low: string; high: string; dark: string; core?: number[]; flat?: number; soft?: number }) {
  const ball = orb(detail);
  const n = ball.attributes.position.count;
  const position = new Float32Array(n * 3);
  const crease = new Float32Array(n);
  let [bottom, top] = [1e3, -1e3];
  for (let i = 0; i < n; i++) {
    const [dx, dy, dz] = [ball.attributes.position.getX(i), ball.attributes.position.getY(i), ball.attributes.position.getZ(i)];
    let first = 0.05;
    let second = 0;
    for (const [x, y, z, r] of blobs) {
      const [ox, oy, oz] = [core[0] - x, core[1] - y, core[2] - z];
      const b = ox * dx + oy * dy + oz * dz;
      const inside = b * b - (ox * ox + oy * oy + oz * oz - r * r);
      if (inside <= 0) continue;
      const t = Math.sqrt(inside) - b;
      if (t > first) [first, second] = [t, first];
      else if (t > second) second = t;
    }
    // Rounds the valley between two balls instead of leaving a sharp cut.
    const near = Math.max(0, 1 - (first - second) / soft);
    const t = first + near * near * soft * 0.25;
    crease[i] = near;
    position[i * 3] = core[0] + dx * t;
    position[i * 3 + 1] = Math.max(flat, core[1] + dy * t);
    position[i * 3 + 2] = core[2] + dz * t;
    bottom = Math.min(bottom, position[i * 3 + 1]);
    top = Math.max(top, position[i * 3 + 1]);
  }
  const [a, b, c] = [low, high, dark].map((hex) => new THREE.Color(hex));
  const colour = new Float32Array(n * 3);
  const mixed = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const h = (position[i * 3 + 1] - bottom) / (top - bottom);
    mixed.copy(a).lerp(b, Math.min(1, h * 1.15)).lerp(c, Math.min(1, crease[i] * 0.55 + Math.max(0, 0.3 - h) * 1.4)).toArray(colour, i * 3);
  }
  return shape(position, null, colour, ball.index!.array);
}

/** Little leaves standing off a clump, so that its outline is not a balloon's. */
export function leaves(on: THREE.BufferGeometry, count: number, size: number, colours: string[], random: () => number) {
  const p = on.attributes.position;
  const nn = on.attributes.normal;
  const position: number[] = [];
  const normal: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const at = new THREE.Vector3();
  const out = new THREE.Vector3();
  const along = new THREE.Vector3();
  const across = new THREE.Vector3();
  for (let i = 0, tries = 0; i < count && tries < count * 6; tries++) {
    const k = Math.floor(random() * p.count);
    out.fromBufferAttribute(nn, k);
    if (out.y < -0.25) continue;
    i++;
    at.fromBufferAttribute(p, k);
    along.set(random() - 0.5, random() * 0.6, random() - 0.5).cross(out).normalize();
    across.copy(out).cross(along);
    const s = size * (0.75 + random() * 0.5);
    const tint = new THREE.Color(colours[Math.floor(random() * colours.length)]);
    const start = position.length / 3;
    // A folded diamond: root, two sides, a tip that lifts.
    for (const [u, v, w] of [[-0.6, 0, -0.1], [0.1, 0.42, 0.16], [0.95, 0, 0.42], [0.1, -0.42, 0.16]]) {
      for (const axis of ["x", "y", "z"] as const) position.push(at[axis] + (along[axis] * u + across[axis] * v + out[axis] * w) * s);
      normal.push(out.x, out.y, out.z);
      colour.push(tint.r, tint.g, tint.b);
    }
    index.push(start, start + 2, start + 1, start, start + 3, start + 2, start, start + 1, start + 2, start, start + 2, start + 3);
  }
  return shape(position, normal, colour, index);
}

type Stamped = { g: THREE.BufferGeometry; x: number; y: number; z: number; yaw: number; s: number; sy: number; tint?: THREE.Color; shade: number };
/**
 * Copies a few shapes many times into one mesh, by plain arithmetic: hundreds of flowers cost less
 * time than ten separate objects. Pure white parts take the tint of the copy.
 */
export class Stamps {
  private readonly list: Stamped[] = [];

  add(g: THREE.BufferGeometry, x: number, y: number, z: number, { yaw = 0, s = 1, sy = s, tint, shade = 1 }: { yaw?: number; s?: number; sy?: number; tint?: string; shade?: number } = {}) {
    this.list.push({ g, x, y, z, yaw, s, sy, tint: tint ? new THREE.Color(tint) : undefined, shade });
    return this;
  }

  merge() {
    let vertices = 0;
    let corners = 0;
    for (const { g } of this.list) {
      vertices += g.attributes.position.count;
      corners += g.index!.count;
    }
    const position = new Float32Array(vertices * 3);
    const normal = new Float32Array(vertices * 3);
    const colour = new Float32Array(vertices * 3);
    const index = new Uint32Array(corners);
    let v = 0;
    let c = 0;
    for (const { g, x, y, z, yaw, s, sy, tint, shade } of this.list) {
      const from = g.attributes.position.array;
      const facing = g.attributes.normal.array;
      const paint = g.attributes.color.array;
      const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
      for (let i = 0; i < g.index!.count; i++) index[c++] = v / 3 + g.index!.array[i];
      for (let i = 0; i < from.length; i += 3, v += 3) {
        position[v] = x + (from[i] * cos + from[i + 2] * sin) * s;
        position[v + 1] = y + from[i + 1] * sy;
        position[v + 2] = z + (from[i + 2] * cos - from[i] * sin) * s;
        normal[v] = facing[i] * cos + facing[i + 2] * sin;
        normal[v + 1] = (facing[i + 1] * s) / sy;
        normal[v + 2] = facing[i + 2] * cos - facing[i] * sin;
        const white = tint && paint[i] + paint[i + 1] + paint[i + 2] > 2.999;
        colour[v] = (white ? tint.r : paint[i]) * shade;
        colour[v + 1] = (white ? tint.g : paint[i + 1]) * shade;
        colour[v + 2] = (white ? tint.b : paint[i + 2]) * shade;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(position, 3));
    g.setAttribute("color", new THREE.BufferAttribute(colour, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    return g;
  }
}

/** Points of a wing seen from its tip, leading edge first. */
const FOIL = [[0.5, 0], [0.38, 0.5], [0.08, 0.62], [-0.26, 0.34], [-0.5, 0.04], [-0.24, -0.2], [0.1, -0.32], [0.38, -0.26]];
/** A real wing: thick in front, thin behind, narrowing to a round tip. It grows along +x. */
export function wing(span: number, root: number, tip: number, thick: number, { lift = 0, sweep = 0, paint, end, from = 0.7 }: { lift?: number; sweep?: number; paint: string; end: string; from?: number }) {
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const [body, edge] = [new THREE.Color(paint), new THREE.Color(end)];
  const cuts = [0, 0.35, from, from, 0.86, 0.94, 0.985, 1];
  cuts.forEach((u, j) => {
    const round = Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.8) / 0.2) ** 2.4)) || 0.03;
    const chord = (root + (tip - root) * u) * (0.35 + 0.65 * round);
    for (const [a, b] of FOIL) {
      position.push(u * span, u * span * lift + b * thick * (1 - u * 0.45) * round, a * chord - u * sweep);
      (j < 3 ? body : edge).toArray(colour, colour.length);
    }
    if (j && j !== 3) for (let i = 0; i < 8; i++) {
      const [p, q] = [(j - 1) * 8 + i, (j - 1) * 8 + ((i + 1) % 8)];
      index.push(p, q, p + 8, q, q + 8, p + 8);
    }
  });
  const g = shape(position, null, colour, index);
  const facing = g.attributes.normal;
  // The change of colour is not an edge.
  for (let i = 0; i < 8; i++) {
    const n = new THREE.Vector3().fromBufferAttribute(facing, 16 + i).add(new THREE.Vector3().fromBufferAttribute(facing, 24 + i)).normalize();
    for (const k of [16, 24]) facing.setXYZ(k + i, n.x, n.y, n.z);
  }
  return g;
}
/** The other side of something, facing the right way. */
export function mirrored(g: THREE.BufferGeometry) {
  const m = g.clone().scale(-1, 1, 1);
  const { array } = m.index!;
  for (let i = 0; i < array.length; i += 3) [array[i], array[i + 1]] = [array[i + 1], array[i]];
  return m;
}

/** Where a string hung between two points passes, sagging in the middle. */
export function hang(a: THREE.Vector3Tuple, b: THREE.Vector3Tuple, sag: number, n: number) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * sag, a[2] + (b[2] - a[2]) * t] as THREE.Vector3Tuple;
  });
}

/** A thin three-sided rope through these points. */
export function rope(points: THREE.Vector3Tuple[], radius: number, colour: string) {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), points.length * 2, radius, 3);
  const c = new THREE.Color(colour).toArray();
  return shape(g.attributes.position.array as Float32Array, g.attributes.normal.array as Float32Array, Array.from(g.attributes.position.array, (_, i) => c[i % 3]), g.index!.array);
}
