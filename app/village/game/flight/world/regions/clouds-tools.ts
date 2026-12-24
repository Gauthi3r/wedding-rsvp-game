import * as THREE from "three";
import { bent, glow, solid, uniforms } from "../../../kit";
import { join, meshOf, orb, shape } from "../../../shapes";
import { course, SEA, spot, stageStart } from "../../course";

/** Tools shared by the clouds and Paris. */

type Vec = THREE.Vector3Tuple;
export const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A finished shape, moved. */
export const placed = (g: THREE.BufferGeometry, p: Vec = [0, 0, 0], r: Vec = [0, 0, 0], s: number | Vec = 1) =>
  g.clone().applyMatrix4(
    new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)),
  );

type Tone = string | THREE.Color;
const tones = new Map<string, THREE.Color>();
const tone = (c: Tone) => {
  if (typeof c !== "string") return c;
  let ready = tones.get(c);
  if (!ready) tones.set(c, (ready = new THREE.Color(c)));
  return ready;
};

/** Boxes, beams and panes by plain arithmetic: a house with sixty windows in a fraction of a millisecond. */
export class Mason {
  private p: number[] = [];
  private n: number[] = [];
  private c: number[] = [];
  private i: number[] = [];
  private extra: THREE.BufferGeometry[] = [];

  /** Four corners, anticlockwise seen from outside; `low` colours the first two and `high` the others. */
  quad(a: Vec, b: Vec, c: Vec, d: Vec, low: Tone, high: Tone = low, shade = 1) {
    // The two diagonals, so that a corner used twice (a triangle) still faces somewhere.
    const [ux, uy, uz, vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2], d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    const [x, y, z] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    const size = Math.hypot(x, y, z) || 1;
    const k = this.p.length / 3;
    const [l, h] = [tone(low), tone(high)];
    this.p.push(...a, ...b, ...c, ...d);
    for (let j = 0; j < 4; j++) {
      this.n.push(x / size, y / size, z / size);
      const t = j < 2 ? l : h;
      this.c.push(t.r * shade, t.g * shade, t.b * shade);
    }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    return this;
  }

  /** `p` is the middle of the foot. The top may be narrower. */
  box([x, y, z]: Vec, [w, h, d]: Vec, low: Tone, high: Tone = low, { tx = 1, tz = 1, top = high, open = false }: { tx?: number; tz?: number; top?: Tone; open?: boolean } = {}) {
    const [a, b, t] = [w / 2, d / 2, y + h];
    const [e, f] = [a * tx, b * tz];
    this.quad([x - a, y, z + b], [x + a, y, z + b], [x + e, t, z + f], [x - e, t, z + f], low, high);
    this.quad([x + a, y, z - b], [x - a, y, z - b], [x - e, t, z - f], [x + e, t, z - f], low, high);
    this.quad([x + a, y, z + b], [x + a, y, z - b], [x + e, t, z - f], [x + e, t, z + f], low, high);
    this.quad([x - a, y, z - b], [x - a, y, z + b], [x - e, t, z + f], [x - e, t, z - f], low, high);
    if (!open) this.quad([x - e, t, z + f], [x + e, t, z + f], [x + e, t, z - f], [x - e, t, z - f], top);
    return this;
  }

  /** A square bar from `a` to `b`. `lit` darkens the sides that look away, for things that shine by themselves. */
  beam(a: Vec, b: Vec, thick: number, low: Tone, high: Tone = low, lit = false) {
    const along = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const side = new THREE.Vector3(0, 0, 1).cross(along);
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    side.normalize();
    const up = along.clone().cross(side);
    const at = (o: Vec, s: number, u: number): Vec => [o[0] + (side.x * s + up.x * u) * thick, o[1] + (side.y * s + up.y * u) * thick, o[2] + (side.z * s + up.z * u) * thick];
    for (const [s0, u0, s1, u1] of [[-0.5, -0.5, 0.5, -0.5], [0.5, -0.5, 0.5, 0.5], [0.5, 0.5, -0.5, 0.5], [-0.5, 0.5, -0.5, -0.5]]) {
      const back = side.z * (s0 + s1) + up.z * (u0 + u1);
      const across = side.x * (s0 + s1) + up.x * (u0 + u1);
      this.quad(at(a, s1, u1), at(a, s0, u0), at(b, s0, u0), at(b, s1, u1), low, high, lit ? 0.78 + 0.22 * back + 0.08 * across : 1);
    }
    return this;
  }

  add(...parts: THREE.BufferGeometry[]) {
    this.extra.push(...parts);
    return this;
  }

  merge() {
    const own = this.p.length ? [shape(this.p, this.n, this.c, this.i)] : [];
    const all = [...own, ...this.extra];
    return all.length === 1 ? all[0] : join(...all);
  }
}

/** One coloured ball, bottom to top. Cheap at detail 1 (80 triangles), smooth at 2 (180). */
export function ball(low: string, high: string, p: Vec, s: number | Vec, r: Vec = [0, 0, 0], detail = 1) {
  const g = orb(detail);
  const at = g.attributes.position;
  const [a, b, c] = [tone(low), tone(high), new THREE.Color()];
  const colour = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) c.copy(a).lerp(b, at.getY(i) / 2 + 0.5).toArray(colour, i * 3);
  return placed(shape(at.array as Float32Array, g.attributes.normal.array as Float32Array, colour, g.index!.array), p, r, s);
}
/** Any three.js shape in two colours, foot to top. */
export function tinted(g: THREE.BufferGeometry, low: string, high = low, p: Vec = [0, 0, 0], r: Vec = [0, 0, 0], s: number | Vec = 1) {
  const at = g.attributes.position;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const [a, b, c] = [tone(low), tone(high), new THREE.Color()];
  const colour = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) c.copy(a).lerp(b, (at.getY(i) - min.y) / (max.y - min.y || 1)).toArray(colour, i * 3);
  return placed(shape(at.array as Float32Array, g.attributes.normal.array as Float32Array, colour, g.index!.array), p, r, s);
}
export const pipe = (a: number, b: number, h: number, low: string, high = low, p: Vec = [0, 0, 0], r: Vec = [0, 0, 0], n = 10) => tinted(new THREE.CylinderGeometry(a, b, h, n), low, high, p, r);

type Look = { fur: string; ears?: "long" | "sharp" | "round" | "none"; dress?: string; arms?: [number, number]; hat?: string; veil?: boolean; shades?: boolean; hair?: string };
/** A guest, 1.5 high, looking towards +z. Without ears it is a person, and gets a face of its own. The arms are angles: 0 hangs down, 2.6 is up in the air. */
export function guest({ fur, ears = "round", dress = "#7eb7dd", arms = [0.5, 0.5], hat, veil, shades, hair }: Look) {
  const parts = [ball(dress, dress, [0, 0.36, 0], [0.32, 0.42, 0.28]), ball(fur, fur, [0, 1, 0], [0.46, 0.42, 0.42], [0, 0, 0], 2), ...(ears === "none" ? [ball("#e8606a", "#e8606a", [0, 0.85, 0.385], [0.09, 0.035, 0.03]), ball("#ffb898", "#ffb898", [0, 0.97, 0.43], 0.045, [0, 0, 0], 0)] : [ball("#ffffff", "#ffffff", [0, 0.9, 0.36], [0.17, 0.12, 0.1]), ball("#d2566a", "#d2566a", [0, 0.96, 0.45], [0.05, 0.04, 0.04], [0, 0, 0], 0)])];
  [-1, 1].forEach((x, i) => {
    const a = arms[i];
    parts.push(
      ball("#2d2320", "#2d2320", [x * 0.17, 1.06, 0.38], [0.05, 0.075, 0.04], [0, 0, 0], 0),
      ball(fur, fur, [x * (0.3 + Math.sin(a) * 0.2), 0.62 - Math.cos(a) * 0.22, 0.06], [0.09, 0.26, 0.09], [0, 0, x * a]),
      ball("#ff9d8c", "#ff9d8c", [x * 0.3, 0.92, 0.32], [0.07, 0.045, 0.04], [0, 0, 0], 0),
    );
    if (ears === "long") parts.push(ball(fur, fur, [x * 0.17, 1.62, 0], [0.1, 0.34, 0.08], [0, 0, -x * 0.14]));
    if (ears === "sharp") parts.push(ball(fur, fur, [x * 0.28, 1.4, 0], [0.13, 0.22, 0.08], [0, 0, -x * 0.35]));
    if (ears === "round") parts.push(ball(fur, fur, [x * 0.34, 1.34, 0], [0.15, 0.15, 0.09]));
  });
  // Curls all round the head
  if (hair) for (let i = 0; i < 11; i++) {
    const a = (i / 10 - 0.5) * 3.7;
    parts.push(ball(hair, hair, [Math.sin(a) * 0.42, 1.04 + Math.cos(a) * 0.38, 0.1 - (i % 2) * 0.1], 0.17));
    if (i === 5) parts.push(ball(hair, hair, [0, 1.12, -0.14], [0.46, 0.42, 0.4], [0, 0, 0], 2));
  }
  if (hat) parts.push(pipe(0.24, 0.26, 0.3, hat, hat, [0, 1.52, 0]), pipe(0.4, 0.4, 0.05, hat, hat, [0, 1.38, 0]));
  if (veil) parts.push(ball("#ffffff", "#ffffff", [0, 0.95, -0.24], [0.42, 0.6, 0.22]));
  if (shades) parts.push(ball("#2d2348", "#4a3a78", [-0.17, 1.07, 0.4], [0.14, 0.1, 0.05]), ball("#2d2348", "#4a3a78", [0.17, 1.07, 0.4], [0.14, 0.1, 0.05]));
  return join(...parts);
}

/** A flat heart, one unit wide or so. */
export function heart(depth = 0.1) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(0, -0.3).bezierCurveTo(-0.5, 0.05, -0.32, 0.4, 0, 0.17).bezierCurveTo(0.32, 0.4, 0.5, 0.05, 0, -0.3), { depth, bevelEnabled: false, curveSegments: 6 });
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  return g;
}

/** Lettering on a board, drawn once. It is let go with the shape it is on. */
export function board(w: number, h: number, draw: (g: CanvasRenderingContext2D, font: string, w: number, h: number) => void, pixels = 640) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [pixels, Math.round((pixels * h) / w)];
  const g = canvas.getContext("2d")!;
  g.textAlign = "center";
  g.textBaseline = "middle";
  draw(g, getComputedStyle(document.querySelector("canvas") ?? document.body).fontFamily, canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const geometry = new THREE.PlaneGeometry(w, h);
  geometry.addEventListener("dispose", () => map.dispose());
  const mesh = new THREE.Mesh(geometry, bent(new THREE.MeshBasicMaterial({ map })));
  mesh.frustumCulled = false;
  return mesh;
}

/** Lit parts and shining parts of one sight. */
export function pair(lit: Mason | THREE.BufferGeometry, shining?: Mason | THREE.BufferGeometry, shadow = false) {
  const group = new THREE.Group();
  const done = (m: Mason | THREE.BufferGeometry) => (m instanceof Mason ? m.merge() : m);
  group.add(meshOf(done(lit), solid, shadow));
  if (shining) group.add(meshOf(done(shining), glow, false));
  return group;
}

/**
 * For a sight that several tiles ask for: it stays until the last of them is gone, so it can be
 * seen from much further away than its own tile, or run along the whole region.
 */
export function shared<T extends THREE.Object3D>(object: T): T {
  let holders = 0;
  Object.defineProperty(object, "visible", { get: () => holders > 0, set: (yes: boolean) => (holders = Math.max(0, holders + (yes ? 1 : -1))) });
  return object;
}
/** For shapes made in place in the world, wherever the tile puts them. */
export function rooted(...meshes: THREE.Object3D[]) {
  const group = shared(new THREE.Group());
  for (const mesh of meshes) {
    mesh.matrixWorldAutoUpdate = false;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}

/** Places along one stage of the way. */
export function along(stage: number) {
  const base = stageStart(stage);
  const c = spot();
  return {
    /** A point in the world: `u` right of the way, and `back` towards the plane, square to the way at `d`. */
    point(d: number, u: number, y: number, back = 0): Vec {
      course(base + d, c);
      return [c.x - c.tz * u - c.tx * back, y, c.z + c.tx * u - c.tz * back];
    },
    /** Puts an object beside the way. A turn of 0 looks back at the plane, PI looks ahead. */
    set(object: THREE.Object3D, d: number, u: number, y: number, turn = 0) {
      course(base + d, c);
      object.position.set(c.x - c.tz * u, y, c.z + c.tx * u);
      object.rotation.set(0, Math.atan2(-c.tx, -c.tz) + turn, 0, "YXZ");
    },
  };
}

/** How far into a stage the plane is, found from where the world bends. `d` is the first guess. */
export function plane(stage: number) {
  const base = stageStart(stage);
  const c = spot();
  let last = -1e9;
  return (guess: number) => {
    if (Math.abs(last - guess) > 260) last = guess;
    const { x, y } = uniforms.uEye.value;
    for (let i = 0; i < 4; i++) {
      course(base + last, c);
      last += (x - c.x) * c.tx + (y - c.z) * c.tz;
    }
    return last;
  };
}

const HALO_VERTEX = (bend: string, near: string, place: string) => /* glsl */ `
${bend}
attribute vec2 corner; attribute vec4 lamp; attribute vec3 tone; varying vec2 vC; varying vec3 vT; varying float vP; varying float vFade; varying float vPower;
uniform vec2 uHaze;
void main() {
  vC = corner; vT = tone; vP = lamp.w; vPower = lamp.z;
  ${place}
  float away = length(w - cameraPosition);
  // Gone at the horizon, and close by, where a big glow would fill the picture.
  vFade = (1. - smoothstep(uHaze.x + 20., uHaze.y + 30., away)) * (NEAR);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
}`.replace("NEAR", near);
export const HALO = {
  /** A soft ball of light that always looks at the camera. `lamp` is size, and how it twinkles. */
  vertex: (bend: string) => HALO_VERTEX(bend, "smoothstep(lamp.x * .8, lamp.x * 3.6, away)", /* glsl */ `
    vec3 w = bendWorld(position);
    vec4 view = viewMatrix * vec4(w, 1.);
    w += (vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]) * corner.x + vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) * corner.y) * lamp.x;
    w += normalize(cameraPosition - w) * lamp.y;`),
  fragment: /* glsl */ `
    uniform float uTime; varying vec2 vC; varying vec3 vT; varying float vP; varying float vFade; varying float vPower;
    void main() {
      float r = length(vC);
      float soft = pow(max(0., 1. - r), 2.2);
      if (vP > 0.) {
        vec2 q = abs(vC);
        float beat = fract(sin(floor(uTime * 5. + vP * 37.) * 12.99 + vP * 78.2) * 43758.5);
        float star = max(0., 1. - (q.x + q.y + 14. * q.x * q.y) * 1.25);
        soft = (star * star * 2. + soft * .4) * smoothstep(.72, .95, beat);
      }
      gl_FragColor = vec4(mix(vT, vec3(1., .96, .84), min(1., soft * soft * .8)), min(1., soft * vPower * vFade));
      #include <colorspace_fragment>
      // Half light, half paint: warm on a violet night, where pure light would turn pink.
      gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a * .45);
    }`,
  /** The same lights in the water: long, broken strokes that come towards the camera. */
  water: (bend: string) => HALO_VERTEX(bend, "smoothstep(5., 16., away)", /* glsl */ `
    vec2 way = cameraPosition.xz - position.xz; float far = length(way); way /= far;
    float high = cameraPosition.y - (${(SEA).toFixed(2)});
    vec2 mid = position.xz + way * far * position.y / (position.y + high);
    float len = min(lamp.x * 2.2 + far * .07 * lamp.y, far * .3);
    vec2 foot = mid + way * corner.y * len + vec2(-way.y, way.x) * corner.x * lamp.x * .55;
    vec3 w = bendWorld(vec3(foot.x, ${(SEA + 0.16).toFixed(2)}, foot.y));`),
  ripple: /* glsl */ `
    uniform float uTime; varying vec2 vC; varying vec3 vT; varying float vP; varying float vFade; varying float vPower;
    void main() {
      float run = vC.y * 15. + sin(vC.x * 2. + vC.y * 9.) * .35 + uTime * .9;
      float row = floor(run);
      float dice = fract(sin(row * 91.7) * 4375.5);
      float cut = fract(run);
      float line = 1. - smoothstep(.1, .3 + dice * .6, abs(vC.x + (dice - .5) * (.3 + abs(vC.y))));
      float k = line * smoothstep(0., .35, cut) * smoothstep(1., .5, cut) * (1. - vC.y * vC.y) * (.55 + dice * .6);
      gl_FragColor = vec4(mix(vT, vec3(1., .9, .66), k * .2), min(1., k * vPower * vFade));
      #include <colorspace_fragment>
      // Half light, half paint: warm on a violet night, where pure light would turn pink.
      gl_FragColor = vec4(gl_FragColor.rgb * gl_FragColor.a, gl_FragColor.a * .85);
    }`,
};
