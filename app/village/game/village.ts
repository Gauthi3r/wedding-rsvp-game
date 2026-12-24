import * as THREE from "three";
import { buildCottage, buildDecor, garland } from "./cottage";
import { buildGlimmer } from "./glimmer";
import { buildHorizon, SKY } from "./horizon";
import { bent, BEND_GLSL, Build, disco, glow, glslColour, leafy, seeded, solid, uniforms, WATER_GLSL } from "./kit";
import { plants, type Plants } from "./nature";
import { clump, join, meshOf, orb, shadowed, slab, Stamps } from "./shapes";
import { createSigns } from "./signs";

export const DOOR = { x: -4.5, z: -6.9 };
export const JETTY = { x: 4.5, z: -7.6 };
const HOUSE = { x: -4.5, z: -9.4 };

const LAND = [
  { x: 0, z: 5, r: 8.6 },
  { x: -4.6, z: -6.5, r: 8 },
  { x: 3, z: -2.4, r: 6.4 },
];

/** Distance to the shore: negative on land. The same formula runs in the shaders. */
export function shore(x: number, z: number) {
  const smin = (a: number, b: number) => {
    const h = Math.max(2.5 - Math.abs(a - b), 0) / 2.5;
    return Math.min(a, b) - h * h * 0.625;
  };
  return LAND.map((c) => Math.hypot(x - c.x, z - c.z) - c.r).reduce(smin) + Math.sin(x * 1.1) * 0.16 + Math.cos(z * 0.9 + x * 0.3) * 0.18;
}

const circle = (i: number) => `length(p - vec2(${LAND[i].x.toFixed(2)}, ${LAND[i].z.toFixed(2)})) - ${LAND[i].r.toFixed(2)}`;
const SHORE_GLSL = /* glsl */ `
float smin(float a, float b) { float h = max(2.5 - abs(a - b), 0.) / 2.5; return min(a, b) - h * h * .625; }
float shore(vec2 p) {
  float d = smin(smin(${circle(0)}, ${circle(1)}), ${circle(2)});
  return d + sin(p.x * 1.1) * .16 + cos(p.y * .9 + p.x * .3) * .18;
}`;

const bezier = (a: number[], b: number[], c: number[], n = 5) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [0, 1].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]);
  });
const PATHS = [
  [[0, 12], [0, 1.4]],
  bezier([0, 1.4], [-0.6, -2.6], [-3.6, -3.8]),
  bezier([-3.6, -3.8], [-4.6, -4.4], [DOOR.x, DOOR.z - 0.4], 3),
  bezier([0, 1.4], [0.6, -2.6], [3.6, -3.8]),
  bezier([3.6, -3.8], [4.6, -4.4], [JETTY.x, JETTY.z - 0.6], 3),
];

const segmentDistance = (px: number, pz: number, [ax, az]: number[], [bx, bz]: number[]) => {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};
const segments = PATHS.flatMap((path) => path.slice(1).map((end, i) => [path[i], end]));
const pathDistance = (x: number, z: number) => Math.min(...segments.map(([a, b]) => segmentDistance(x, z, a, b)));
/** The same, with the round clearing in front of the arch. */
const dirtDistance = (x: number, z: number) => Math.min(pathDistance(x, z), Math.hypot(x, z + 0.6) - 1.1);

/** Height of the ground: flat grass, then a gentle slope into the water. */
export const groundY = (x: number, z: number) => -0.62 * THREE.MathUtils.smoothstep(shore(x, z), -1.5, 1);
/** Sand or dirt underfoot, rather than grass. */
export const paved = (x: number, z: number) => shore(x, z) > -1.6 || dirtDistance(x, z) < 0.76;

/** Something that darkens the grass at its foot, or a lamp that lights it: where, how wide, how strong. */
type Spot = [x: number, z: number, r: number, strength: number];

// The shore, the paths, the shade under things and the light of the lamps never move, so they are
// worked out once and stored in a small texture. Phones read it back with a single lookup.
const FIELD = { x: -18, z: -21, w: 34, d: 39, n: 256 };
function buildField(shade: Spot[], lamps: Spot[]) {
  const { x, z, w, d, n } = FIELD;
  const field = new Float32Array(n * n * 4);
  const px = (i: number) => x + ((i + 0.5) / n) * w;
  const pz = (j: number) => z + ((j + 0.5) / n) * d;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    field[(j * n + i) * 4] = shore(px(i), pz(j));
    field[(j * n + i) * 4 + 1] = 9;
  }
  const around = (x0: number, z0: number, x1: number, z1: number, paint: (k: number, x: number, z: number) => void) => {
    const clampTo = (v: number) => Math.max(0, Math.min(n - 1, Math.floor(v)));
    for (let j = clampTo(((z0 - z) / d) * n); j <= clampTo(((z1 - z) / d) * n); j++) for (let i = clampTo(((x0 - x) / w) * n); i <= clampTo(((x1 - x) / w) * n); i++) paint((j * n + i) * 4, px(i), pz(j));
  };
  const near = 1.7;
  for (const [a, b] of segments) around(Math.min(a[0], b[0]) - near, Math.min(a[1], b[1]) - near, Math.max(a[0], b[0]) + near, Math.max(a[1], b[1]) + near, (k, u, v) => (field[k + 1] = Math.min(field[k + 1], segmentDistance(u, v, a, b))));
  around(-3, -3.6, 3, 2.4, (k, u, v) => (field[k + 1] = Math.min(field[k + 1], Math.hypot(u, v + 0.6) - 1.1)));
  [shade, lamps].forEach((spots, c) => {
    for (const [cx, cz, r, strength] of spots) around(cx - r, cz - r, cx + r, cz + r, (k, u, v) => {
      const t = Math.max(0, 1 - Math.hypot(u - cx, v - cz) / r);
      field[k + 2 + c] = Math.min(1.4, field[k + 2 + c] + strength * t * t * (3 - 2 * t));
    });
  });
  const data = new Uint16Array(field.length);
  for (let i = 0; i < field.length; i++) data[i] = THREE.DataUtils.toHalfFloat(field[i]);
  const texture = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
const GROUND_HEAD = "uniform sampler2D uField; uniform float uDisco; uniform float uNight;";
const GROUND_COLOUR = /* glsl */ `
vec2 p = vWorld.xz;
vec4 field = texture2D(uField, (p - vec2(${FIELD.x}., ${FIELD.z}.)) / vec2(${FIELD.w}., ${FIELD.d}.));
vec4 soft = texture2D(uNoise, p * .055);
float fine = texture2D(uNoise, p * .19).b;
float wob = (soft.a - .5) * .22;
float s = field.x + wob * 1.3;
float d = field.y + wob;
// A lawn in wide, quiet washes of colour, lighter where it opens and deeper towards its edges.
vec3 grass = mix(${glslColour("#6fbf62")}, ${glslColour("#a9da74")}, smoothstep(.28, .78, soft.b * .75 + fine * .25));
vec3 sand = mix(${glslColour("#fbe7b6")}, ${glslColour("#d3ac74")}, smoothstep(-.55, .1, s)) * (.965 + fine * .07);
vec3 dirt = mix(${glslColour("#f8e4b4")}, ${glslColour("#ecca8f")}, smoothstep(.15, .85, d)) * (.96 + fine * .08);
float onSand = smoothstep(-1.7, -1.67, s);
float onDirt = 1. - smoothstep(.785, .81, d);
float open = min(-1.69 - s, d - .8);
grass *= mix(vec3(.72, .86, .74), vec3(1.), smoothstep(-.02, .34, open));
// The lawn stands a little higher than the path, and shades it.
dirt *= 1. - smoothstep(.6, .8, d) * .2;
sand *= 1. - (1. - smoothstep(-1.7, -1.45, s)) * .18;
vec3 col = mix(mix(grass, sand, onSand), dirt, onDirt);
// What stands on the ground keeps the light from it.
col *= mix(vec3(1.), vec3(.4, .52, .62), min(1., field.z) * .9);
col = mix(col, dot(col, vec3(.3, .55, .15)) * vec3(.22, .36, .62) + col * vec3(.42, .62, .62), uNight * .65);
float dusk = smoothstep(.1, .35, uNight) * (1. - smoothstep(.5, .95, uNight));
col *= mix(vec3(1.), vec3(1.22, .92, .84), dusk);
totalEmissiveRadiance += mix(col, vec3(dot(col, vec3(.4))), .35) * ${glslColour("#ff9c42")} * min(1., field.w) * uNight * 1.15;
if (uDisco > 0.) {
  // Spots thrown by the mirror ball, drifting round the dance floor.
  float a = uTime * .16; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p * .95; vec2 cell = floor(q);
  float spot = 1. - smoothstep(.2, .3, length(fract(q) - .5));
  vec3 tint = .55 + .45 * cos(6.283 * (fract(sin(dot(cell, vec2(12.99, 78.23))) * 437.5) + vec3(0., .33, .67)));
  col += tint * spot * uDisco * (1. - smoothstep(2.4, 5.2, length(p))) * 1.1;
}
diffuseColor.rgb = col;`;

export type Solid = { x: number; z: number; r: number } | { x: number; z: number; w: number; d: number };

function buildSea(night: THREE.IUniform) {
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(130, 110, 26, 60).rotateX(-Math.PI / 2).translate(0, -0.3, -22),
    new THREE.ShaderMaterial({
      uniforms: { ...uniforms, uNight: night },
      vertexShader: `${BEND_GLSL}\nvarying vec2 vP; varying vec3 vP3; void main() { vec3 w = (modelMatrix * vec4(position, 1.)).xyz; vP = w.xz; vP3 = bendWorld(w); gl_Position = projectionMatrix * viewMatrix * vec4(vP3, 1.); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform sampler2D uNoise; varying vec2 vP; varying vec3 vP3;
        ${WATER_GLSL}
        ${SKY}
        ${SHORE_GLSL}
        void main() {
          float s = shore(vP);
          float away = distance(vP, cameraPosition.xz);
          vec3 col = mix(${glslColour("#a8f0dc")}, ${glslColour("#45c2d0")}, smoothstep(-.2, 3.6, s));
          col = mix(col, ${glslColour("#2a93c0")}, smoothstep(3.5, 17., s));
          vec2 lean = slope(vP, uTime);
          float tide = sin(uTime * .9) * .12 + lean.x * .1;
          vec3 look = normalize(vP3 - cameraPosition);
          vec3 back = reflect(look, normalize(vec3(lean.x * .32, 1., lean.y * .32)));
          float skyward = pow(1. - max(0., -look.y), 4.);
          // Light gathered by the waves on a shallow bottom
          float net = smoothstep(.62, .95, texture2D(uNoise, vP * .16 + lean * .07 + uTime * .006).a) * (1. - smoothstep(.4, 4.5, s));
          // Two soft lines of foam that come and go with the tide
          float foam = 1. - smoothstep(.05, .13, abs(s - .36 - tide));
          foam += (1. - smoothstep(.02, .2, abs(s - 1.05 - tide * 2.2))) * .35 * smoothstep(.3, .6, texture2D(uNoise, vP * .09).b);
          // The road the sun, and later the moon, draws towards whoever is looking
          float road = pow(max(0., dot(back, vec3(.07, .172, -.982))), 160.) * smoothstep(.6, 3.5, s);
          col *= 1. + (lean.x + lean.y) * .09;
          vec3 above = heaven(max(.02, back.y * .8));
          vec3 day = mix(col, above, skyward * .55) + ${glslColour("#fff1c9")} * net * .16 + ${glslColour("#ffe9b8")} * road * .5;
          vec3 dark = mix(${glslColour("#2a5c92")}, ${glslColour("#152a63")}, smoothstep(0., 9., s)) * (1. + (lean.x + lean.y) * .2);
          vec3 late = mix(dark, above, skyward * .5) + ${glslColour("#ffb35c")} * exp(-max(0., s) * .8) * (.22 + max(0., lean.y) * .5) + ${glslColour("#ffe9c4")} * road * .9;
          day = mix(day, vec3(1.), min(1., foam) * .8);
          late += ${glslColour("#9db4e8")} * min(1., foam) * .35;
          col = mix(day, late, uNight);
          float dusk = smoothstep(.1, .35, uNight) * (1. - smoothstep(.5, .95, uNight));
          col = mix(col, col * vec3(1.35, .85, .95) + vec3(.05, .01, .02), dusk * .6);
          // Far water takes the colour of the sky above it.
          col = mix(col, heaven(.02), smoothstep(26., 62., away) * .5);
          gl_FragColor = vec4(col, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sea.frustumCulled = false;
  return sea;
}

type Tree = [x: number, z: number, size: number, kind: "fruit" | "blossom" | "pine"];
const GROVES: Tree[] = [
  [-6, 7, 1, "fruit"], [3.7, 6.1, 0.95, "blossom"], [-6.9, 3.4, 0.95, "blossom"], [5.8, 2.7, 0.95, "fruit"], [-7, 5.3, 0.85, "pine"], [6.2, 5.2, 0.85, "pine"],
  [-8.6, -3.6, 1.05, "fruit"], [-9.8, -6.8, 1.15, "pine"], [-8.6, -10.6, 1.2, "pine"], [-1.1, -9.6, 1.05, "blossom"], [-0.3, -11.5, 1.1, "pine"],
  [-6.8, -12.2, 1.1, "blossom"], [7.5, -2.6, 0.95, "blossom"], [-3.2, -12.6, 1.15, "pine"], [-10, -9, 0.9, "blossom"], [1.75, -5.1, 0.75, "fruit"],
];

/** A few beds of one flower each, with quiet lawn between them: where, how wide, how many. */
const DRIFTS: [x: number, z: number, r: number, n: number, kind: "daisy" | "tulip" | "cluster", colours: string[]][] = [
  [-1.85, 5.3, 0.55, 9, "tulip", ["#ff6f7d", "#ff9ec4"]], [1.8, 3.2, 0.5, 8, "daisy", ["#ffffff"]], [4.7, 4.3, 0.7, 8, "tulip", ["#ffd24a", "#ffb25c"]],
  [-1.7, -4.4, 0.4, 7, "tulip", ["#ff8fb3", "#ffffff"]], [1.25, -4.7, 0.35, 6, "tulip", ["#ff8fb3", "#ffffff"]], [-6.6, -1.4, 0.7, 8, "daisy", ["#ffffff", "#ffd3e2"]],
  [-5.9, -5.7, 0.45, 6, "tulip", ["#ffd24a", "#ff8f6b"]], [2.4, 8.4, 0.5, 6, "cluster", ["#c58bf0", "#a99bf5"]],
];

function plantGarden(green: Plants, solids: Solid[]) {
  const random = seeded(77);
  const tall = new Stamps();
  const turf = new Stamps();
  const rough = new Stamps();
  const shade: Spot[] = [];
  let odd = 0;
  for (const [x, z, s, kind] of GROVES) {
    solids.push({ x, z, r: 0.42 * s });
    const shape = kind === "pine" ? green.pine : green[kind][odd++ % 2];
    const how = { s, yaw: x * 2.1 + z, sy: s * (0.94 + random() * 0.14) };
    tall.add(shape, x, 0, z, { ...how, shade: 0.94 + random() * 0.1 });
    rough.add(kind === "pine" ? green.rough.pine : green.rough.fruit[(odd - 1) % 2], x, 0, z, how);
    shade.push([x, z, 1.35 * s, 0.75]);
    // What has fallen off it
    if (kind === "blossom") for (let i = 0; i < 7; i++) {
      const [a, r] = [random() * 6.283, 0.5 + random() * 1.1];
      const [px, pz] = [x + Math.cos(a) * r * s, z + Math.sin(a) * r * s];
      turf.add(green.petal, px, groundY(px, pz) + 0.005, pz, { yaw: random() * 6, s: 0.8 + random() * 0.6, tint: random() < 0.5 ? "#ffc3d5" : "#ffe4ec" });
    }
  }
  // Bushes that close the view behind the arch and round the shore
  for (const [x, z, s, kind] of [[-2.05, -8.3, 1, "hydrangea"], [0.55, -8.7, 1.05, "bush"], [2.4, -7.3, 0.75, "roses"], [-5.5, 8.4, 0.9, "roses"], [5.2, 7.1, 0.95, "hydrangea"], [-8.2, -1.7, 1.05, "roses"], [7.7, 0.1, 0.9, "bush"], [-7.5, 1.7, 0.95, "bush"], [6.9, 3.9, 0.8, "roses"], [-3.6, 9.3, 0.7, "bush"]] as [number, number, number, "bush" | "roses" | "hydrangea"][]) {
    tall.add(green[kind], x, 0, z, { s, yaw: x + z });
    rough.add(green.rough.bush, x, 0, z, { s, yaw: x + z });
    solids.push({ x, z, r: 0.4 * s });
    shade.push([x, z, 0.85 * s, 0.6]);
  }
  const free = (x: number, z: number, gap: number) => shore(x, z) < -2 && dirtDistance(x, z) > gap && !solids.some((o) => ("r" in o ? Math.hypot(o.x - x, o.z - z) < o.r + 0.1 : Math.abs(x - o.x) < o.w / 2 + 0.1 && Math.abs(z - o.z) < o.d / 2 + 0.1));
  for (const [x, z, r, n, kind, colours] of DRIFTS) {
    for (let i = 0; i < n; i++) {
      // A golden-angle spiral: thick in the middle, loose at the rim, never two on one spot
      const [a, k] = [i * 2.4 + x, Math.sqrt((i + 0.4) / n) * r * (0.9 + random() * 0.3)];
      const [px, pz] = [x + Math.cos(a) * k * 1.25, z + Math.sin(a) * k];
      if (free(px, pz, 0.98)) turf.add(green[kind], px, 0, pz, { yaw: random() * 6, s: 0.9 + random() * 0.45, tint: colours[Math.floor(random() * colours.length)] });
    }
    shade.push([x, z, r * 1.5, 0.22]);
  }
  // Long grass where nobody walks: along the paths, and around whatever stands in the lawn
  for (const [a, b] of segments) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uz] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    for (let t = 0; t < length; t += 0.36) for (const side of [-1, 1]) {
      if (random() < 0.86) continue;
      const off = side * (0.93 + random() * 0.24);
      const [x, z] = [a[0] + ux * t + uz * off, a[1] + uz * t - ux * off];
      if (free(x, z, 0.88)) turf.add(green.tuft, x, 0, z, { yaw: random() * 6, s: 0.62 + random() * 0.42, shade: 0.92 + random() * 0.14 });
    }
  }
  for (const [x, z, s] of GROVES) for (let i = 0; i < 2; i++) {
    const a = random() * 6.283;
    turf.add(green.tuft, x + Math.cos(a) * 0.52 * s, groundY(x, z), z + Math.sin(a) * 0.52 * s, { yaw: a, s: 0.7 + random() * 0.4 });
  }
  for (let i = 0; i < 26; i++) {
    const [x, z] = [-10 + random() * 18, -12 + random() * 24];
    if (free(x, z, 1.4)) turf.add(green.tuft, x, 0, z, { yaw: random() * 6, s: 0.6 + random() * 0.5, shade: 0.95 });
  }
  // Reeds in the dunes
  for (let i = 0; i < 26; i++) {
    const [x, z] = [-13 + random() * 24, -15 + random() * 29];
    const s = shore(x, z);
    if (s > -1.65 && s < -0.75 && Math.abs(x) > 2.4 && Math.abs(x - JETTY.x) > 2.2 && !(z > 9 && x > 0)) turf.add(green.reed, x, groundY(x, z), z, { yaw: random() * 6, s: 0.6 + random() * 0.45 });
  }
  for (const [x, z, s] of [[-2.75, 2.5, 0.9], [2.55, 3.95, 0.7], [6.5, -5.2, 1.1], [-7.2, 0.4, 1], [1.5, -1.05, 0.42], [-1.65, 6.6, 0.5], [-5.3, -4.6, 0.6], [2.3, -5.7, 0.55]]) {
    tall.add(green.stone, x, groundY(x, z), z, { s: s, yaw: x * 5 });
    shade.push([x, z, 0.6 * s, 0.5]);
  }
  // Rocks with their feet in the water
  for (const [x, z, s] of [[7.3, -9.4, 1.9], [8.2, -8.7, 1.2], [-1.5, -14.3, 1.8], [1.4, -13.2, 1.3], [-12.6, -5.2, 2], [9.4, -1.2, 1.7], [-8.6, 8.6, 1.6], [-11.6, -12, 1.6]]) tall.add(green.stone, x, -0.42, z, { s, sy: s * 1.3, yaw: x * 3, shade: 0.92 });
  return { tall, turf, rough, shade };
}

const tube = (a: number, b: number, h: number, n = 9) => new THREE.CylinderGeometry(a, b, h, n);

/** The flower arch: roses thick as a hedge at the shoulders, and a veil tied back on each side. */
function buildArch(green: Plants, z: number) {
  const random = seeded(12);
  const b = new Build();
  const s = new Stamps();
  for (const x of [-1.35, 1.35]) b.add(tube(0.07, 0.08, 2.1), "#fff6e6", { p: [x, 1.05, z] }).add(slab(0.34, 0.12, 0.34, 0.04), "#e4d8c6", { p: [x, 0.05, z] });
  b.add(new THREE.TorusGeometry(1.35, 0.07, 6, 22, Math.PI), "#fff6e6", { p: [0, 2.1, z] });
  const leaf = clump([[0, 0, 0, 0.16], [0.12, 0.03, 0.02, 0.11], [-0.1, 0.05, 0.05, 0.11]], { detail: 1, low: "#3f9350", high: "#8fd46a", dark: "#2b7a49" });
  const rose = new Build().add(orb(1), "#ffffff").merge();
  const heart = new Build().add(orb(0), "#ffe08a", { p: [0, 0.02, 0.085], s: 0.045 }).merge();
  for (let i = 0; i <= 58; i++) {
    const t = i / 58;
    const angle = (t - 0.15) / 0.7;
    const onArc = angle >= 0 && angle <= 1;
    const x = onArc ? -Math.cos(angle * Math.PI) * 1.35 : t < 0.5 ? -1.35 : 1.35;
    const y = onArc ? 2.1 + Math.sin(angle * Math.PI) * 1.35 : t < 0.5 ? 0.25 + (t / 0.15) * 1.85 : 0.25 + ((1 - t) / 0.15) * 1.85;
    // Fuller towards the top left, like something arranged and not extruded
    const full = 0.75 + 0.5 * Math.max(0, Math.sin(t * Math.PI)) * (0.8 + 0.4 * Math.sin(t * 9));
    const j = () => (random() - 0.5) * 0.22 * full;
    s.add(leaf, x + j(), y + j(), z + j(), { yaw: random() * 6, s: 0.95 * full });
    if (i % 2) s.add(leaf, x + j() * 1.6, y + j() * 1.6, z - 0.06, { yaw: random() * 6, s: 0.8 * full });
    const big = i % 3 === 0;
    const [fx, fy, fz] = [x + j() * 1.3, y + j() * 1.3, z + 0.12 + random() * 0.08];
    s.add(rose, fx, fy, fz, { s: (big ? 0.135 : 0.09) * (0.8 + full * 0.25), tint: ["#ff9ec4", "#fffaf4", "#ff7f8f", "#ffd9a0", "#ffc3d5"][i % 5] });
    if (big) s.add(heart, fx, fy, fz + 0.05, { s: 1 });
  }
  // The veil: two falls of cloth caught halfway down
  for (const side of [-1, 1]) {
    const position: number[] = [];
    const colour: number[] = [];
    const index: number[] = [];
    const [light, fold] = [new THREE.Color("#ffffff"), new THREE.Color("#e6d5dd")];
    const [rows, columns] = [9, 8];
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= columns; c++) {
      const [v, u] = [r / rows, c / columns];
      const waist = v < 0.55 ? 1 - (v / 0.55) ** 1.5 * 0.82 : 0.18 + ((v - 0.55) / 0.45) * 0.24;
      const ripple = Math.sin(u * Math.PI * 5);
      position.push(side * (1.28 - u * 1.28 * waist), 3.36 - v * 3.2 - (1 - u) * (v < 0.55 ? 0.55 * (1 - v) : 0.1) - Math.sin(u * Math.PI) * 0.18 * (1 - v), z - 0.14 + ripple * 0.045);
      light.clone().lerp(fold, 0.5 - ripple * 0.5).toArray(colour, colour.length);
      if (r && c) {
        const k = r * (columns + 1) + c;
        index.push(k, k - 1, k - columns - 1, k - 1, k - columns - 2, k - columns - 1, k, k - columns - 1, k - 1, k - 1, k - columns - 1, k - columns - 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(position.map((_, i) => (i % 3 === 2 ? 0.8 : i % 3 === 1 ? 0.6 : 0)), 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(colour, 3));
    g.setIndex(index);
    s.add(g, 0, 0, 0);
    b.add(orb(1), "#ff9ec4", { p: [side * 1.17, 1.55, z - 0.05], s: [0.13, 0.1, 0.1] });
  }
  return { solid: b.merge(), leafy: s.merge() };
}

export function buildVillage() {
  const group = new THREE.Group();
  const solids: Solid[] = [];
  const night = { value: 0 };
  const green = plants();
  const ARCH = -3.7;

  const cottage = buildCottage(green);
  const decor = buildDecor(green);
  const { bar, cake } = decor;
  solids.push({ x: HOUSE.x, z: HOUSE.z, w: 4.3, d: 3.2 }, { x: -1.35, z: ARCH, r: 0.35 }, { x: 1.35, z: ARCH, r: 0.35 }, { x: 0, z: ARCH + 0.5, w: 2.4, d: 1.1 });
  solids.push({ ...cake, r: 0.66 }, { x: bar.x, z: bar.z, w: 2.2, d: 1.3 }, { x: -3.05, z: -6.3, r: 0.48 });
  for (const [x, z] of [[3.15, 0.5], [3.85, 0.72], [4.55, 0.95], [3.45, 1.45], [4.15, 1.68]]) solids.push({ x, z, r: 0.28 });
  // Fence, letterbox
  solids.push({ x: -6.5, z: -7, w: 1.5, d: 0.2 }, { x: JETTY.x + 1.25, z: -7.4, r: 0.4 });

  const fixed = new Build();
  const lights = new Build();
  for (const x of [-7.1, -6.78, -6.46, -6.14, -5.82]) fixed.add(slab(0.15, 0.6, 0.07, 0.03), "#efe2cc", { p: [x, 0.31, -7], to: "#fffaf0" }).add(new THREE.ConeGeometry(0.105, 0.12, 4), "#fffaf0", { p: [x, 0.66, -7], r: [0, 0.785, 0], s: [1, 1, 0.5] });
  for (const y of [0.2, 0.45]) fixed.add(slab(1.5, 0.07, 0.05, 0.015), "#fffaf0", { p: [-6.46, y, -7.03] });

  // Jetty: worn planks, posts tied with rope, two tall lamps
  for (let i = 0; i < 12; i++) fixed.add(slab(1.5 + ((i * 7) % 3) * 0.05, 0.1, 0.31, 0.03), ["#cf9c69", "#dcae7a", "#c48f5c"][(i * 5) % 3], { p: [JETTY.x + (((i * 3) % 4) - 1.5) * 0.02, 0.03, -8.05 - i * 0.345], r: [0, (((i * 5) % 3) - 1) * 0.015, 0] });
  for (const x of [-0.6, 0.6]) fixed.add(slab(0.12, 0.14, 4.1, 0.03), "#8a5b3c", { p: [JETTY.x + x, -0.09, -9.95] });
  for (const z of [-8.5, -10.1, -11.75]) for (const x of [-0.82, 0.82]) {
    const lampPost = z === -8.5;
    fixed.add(tube(0.075, 0.095, lampPost ? 3.2 : 1.1), "#7a4f33", { p: [JETTY.x + x, lampPost ? 1.15 : 0.1, z], to: "#a5744b" }).add(new THREE.TorusGeometry(0.1, 0.03, 5, 9), "#f0e2c4", { p: [JETTY.x + x, 0.34, z], r: [Math.PI / 2, 0, 0] });
    if (!lampPost) fixed.add(orb(1), "#a5744b", { p: [JETTY.x + x, 0.66, z], s: [0.1, 0.06, 0.1] });
  }
  // Lifebuoy, letterbox, and luggage that says somebody meant to stay longer
  const buoy = new THREE.TorusGeometry(0.2, 0.07, 7, 16);
  fixed.add(buoy, "#fffaf0", { p: [JETTY.x + 0.82, 0.95, -8.38] });
  for (let i = 0; i < 4; i++) fixed.add(new THREE.TorusGeometry(0.2, 0.074, 7, 3, 0.55), "#ef5a48", { p: [JETTY.x + 0.82, 0.95, -8.38], r: [0, 0, i * 1.571] });
  fixed.add(tube(0.06, 0.075, 1.05), "#8a5b3c", { p: [JETTY.x + 1.25, 0.5, -7.4] }).add(slab(0.5, 0.34, 0.4, 0.07), "#e8604c", { p: [JETTY.x + 1.25, 1.12, -7.4], to: "#ff8468" }).add(slab(0.28, 0.05, 0.04, 0.01), "#7c2b24", { p: [JETTY.x + 1.25, 1.16, -7.19] }).add(slab(0.03, 0.26, 0.05, 0.01), "#ffd24a", { p: [JETTY.x + 1.53, 1.28, -7.4] }).add(slab(0.05, 0.1, 0.14, 0.01), "#ffd24a", { p: [JETTY.x + 1.53, 1.38, -7.34] });
  for (const [x, y, z, w, h, c, a] of [[6.45, 0.2, -7.15, 0.62, 0.4, "#9a6238", 0.3], [6.5, 0.52, -7.15, 0.5, 0.24, "#64b3a7", 0.1]] as [number, number, number, number, number, string, number][]) fixed.add(slab(w, h, 0.3, 0.05), c, { p: [x, y, z], r: [0, a, 0] }).add(slab(w * 0.12, h * 1.02, 0.31, 0.01), "#f5cf52", { p: [x - w * 0.22, y, z], r: [0, a, 0] }).add(new THREE.TorusGeometry(0.07, 0.018, 4, 8, Math.PI), "#4b3527", { p: [x, y + h / 2, z], r: [0, a, 0] });
  solids.push({ x: 6.45, z: -7.15, r: 0.36 });

  // On the front beach: a castle with better foundations than most, and the shade nobody is using
  const castle = [-1.95, 12.05] as const;
  const cy = groundY(...castle);
  fixed.add(tube(0.5, 0.62, 0.2, 14), "#e3bf80", { p: [castle[0], cy + 0.08, castle[1]], to: "#f3d9a0" });
  for (const [x, z, h] of [[-0.26, 0.1, 0.34], [0.26, 0.12, 0.3], [0, -0.16, 0.52]]) fixed.add(tube(0.12, 0.145, h, 10), "#e8c78a", { p: [castle[0] + x, cy + 0.17 + h / 2, castle[1] + z], to: "#fae7b6" }).add(tube(0, 0.15, 0.16, 10), "#e3bf80", { p: [castle[0] + x, cy + 0.25 + h, castle[1] + z], to: "#fae7b6" });
  fixed.add(tube(0.01, 0.01, 0.26, 4), "#8a5b3c", { p: [castle[0], cy + 0.95, castle[1] - 0.16] }).add(slab(0.17, 0.1, 0.015, 0.005), "#ef5a48", { p: [castle[0] + 0.09, cy + 1.02, castle[1] - 0.16] });
  const [px, pz] = [6, 9.7];
  const py = groundY(px, pz);
  fixed.add(tube(0.03, 0.035, 1.9, 6), "#fff6e6", { p: [px, py + 0.9, pz], r: [0, 0, 0.16] });
  for (let i = 0; i < 10; i++) fixed.add(new THREE.ConeGeometry(1.05, 0.5, 1, 1, true, (i / 10) * 6.2832, 0.6284), i % 2 ? "#fffaf0" : "#ef6a55", { p: [px - 0.17, py + 1.8, pz], r: [0, 0, 0.16] });
  fixed.add(slab(0.75, 0.04, 1.5, 0.015), "#64b3a7", { p: [px + 0.95, py + 0.04, pz + 0.1], r: [0.04, 0.35, 0] }).add(slab(0.76, 0.045, 0.16, 0.015), "#fffaf0", { p: [px + 0.8, py + 0.045, pz - 0.3], r: [0.04, 0.35, 0] });
  solids.push({ x: castle[0], z: castle[1], r: 0.5 }, { x: px, z: pz, r: 0.2 });

  const garden = plantGarden(green, solids);
  const { tall, turf, shade } = garden;
  const leafRough = garden.rough.merge();
  const arch = buildArch(green, ARCH);

  // Strings of flags and bulbs go behind people, from the arch to the house and to the jetty: a
  // pole in the lawn always ends up in front of somebody's face.
  const strings = [
    garland(lights, [-1.4, 2.75, ARCH], [HOUSE.x + 2, 2.5, HOUSE.z + 1.62], 0.3, 12),
    garland(lights, [1.4, 2.75, ARCH], [JETTY.x - 0.82, 2.7, -8.5], 0.42, 14),
    garland(lights, [JETTY.x - 0.82, 2.7, -8.5], [JETTY.x + 0.82, 2.7, -8.5], 0.18, 6, false),
  ];

  // Light: where it shows (bulbs), how it spreads (glimmer) and where it falls (the ground)
  const place = new THREE.Matrix4().makeTranslation(HOUSE.x, 0, HOUSE.z);
  const windows: THREE.Vector3Tuple[] = [[-5.86, 1.36, -7.8], [-3.14, 1.36, -7.8], [-5.42, 1.6, -7.65], [-3.58, 1.6, -7.65]];
  const sparks = [
    ...strings.flatMap((s) => s.bulbs).map((at) => ({ at, size: 0.34, colour: "#a8611c" })),
    ...decor.lanterns.map((at) => ({ at, size: 1.15, colour: "#b05a16" })),
    ...windows.map((at, i) => ({ at, size: i < 2 ? 1.9 : 0.8, colour: "#6e3610" })),
    ...Array.from({ length: 16 }, (_, i) => {
      const a = i * 2.4;
      const r = 2.6 + (i % 9) * 0.75;
      return { at: [Math.cos(a) * r * 0.95 - 0.8, 0.6 + (i % 5) * 0.32, Math.sin(a) * r - 0.5] as THREE.Vector3Tuple, size: 0.16, colour: "#d8ff7a", roam: 0.7 };
    }),
  ];
  const lamps: Spot[] = [
    ...decor.lanterns.map(([x, , z]): Spot => [x, z, 1.9, 0.85]),
    [-5.8, -6.9, 1.9, 0.6], [-3.2, -6.9, 1.9, 0.6], [-4.5, -6.6, 1.7, 0.45],
    [JETTY.x, -7.9, 2.6, 0.7], [bar.x - 0.2, bar.z + 0.6, 2.2, 0.8], [cake.x, cake.z + 0.3, 1.6, 0.5], [0, -2.9, 2.6, 0.55], [-1.9, -5.8, 1.8, 0.35], [2.4, -6, 1.8, 0.35],
  ];
  shade.push(
    [HOUSE.x - 1.2, HOUSE.z + 1.5, 1.5, 0.7], [HOUSE.x + 1.2, HOUSE.z + 1.5, 1.5, 0.7], [HOUSE.x, HOUSE.z + 1.4, 1.2, 0.4], [HOUSE.x + 2.1, HOUSE.z, 1.4, 0.6], [HOUSE.x - 2.1, HOUSE.z, 1.4, 0.6],
    [-1.35, ARCH, 0.6, 0.6], [1.35, ARCH, 0.6, 0.6], [cake.x, cake.z, 1.05, 0.8], [bar.x - 0.5, bar.z + 0.05, 1.15, 0.7], [bar.x + 0.5, bar.z - 0.2, 1.15, 0.7], [-3, -6.3, 0.9, 0.6],
    ...[[3.15, 0.5], [3.85, 0.72], [4.55, 0.95], [3.45, 1.45], [4.15, 1.68]].map(([x, z]): Spot => [x, z, 0.5, 0.45]), ...decor.lanterns.map(([x, , z]): Spot => [x, z, 0.25, 0.4]), [castle[0], castle[1], 0.85, 0.4], [px, pz, 1.1, 0.4],
  );

  // Land
  const ground = new THREE.PlaneGeometry(34, 38, 51, 57).rotateX(-Math.PI / 2).translate(-1, 0, -1.5);
  const at = ground.attributes.position;
  for (let i = 0; i < at.count; i++) at.setY(i, groundY(at.getX(i), at.getZ(i)));
  ground.computeVertexNormals();
  const land = new THREE.Mesh(ground, bent(new THREE.MeshLambertMaterial(), { fragmentHead: GROUND_HEAD, colour: GROUND_COLOUR, uniforms: { uField: { value: buildField(shade, lamps) }, uDisco: disco, uNight: night } }));
  land.receiveShadow = true;
  land.frustumCulled = false;
  const sea = buildSea(night);
  const horizon = buildHorizon(night);
  const glimmer = buildGlimmer(sparks, night);

  const still = join(fixed.merge(), arch.solid, cottage.solid.applyMatrix4(place), decor.solid, ...strings.map((s) => s.cloth));
  const shine = join(lights.merge(), cottage.lights.merge().applyMatrix4(place), decor.lights.merge());
  const lawn = meshOf(turf.merge(), leafy, false);
  lawn.receiveShadow = true;
  const rough = new Build().add(new THREE.TorusGeometry(1.35, 0.17, 5, 14, Math.PI), "#fff", { p: [0, 2.1, ARCH] }).add(slab(1.5, 0.1, 4.1, 0.02), "#fff", { p: [JETTY.x, 0, -9.95] }).add(slab(1.5, 0.4, 0.05, 0.01), "#fff", { p: [-6.46, 0.32, -7] });
  for (const x of [-1.35, 1.35]) rough.add(tube(0.17, 0.17, 2.1, 6), "#fff", { p: [x, 1.05, ARCH] }).add(tube(0.08, 0.08, 2.7, 4), "#fff", { p: [JETTY.x + (x * 0.82) / 1.35, 1.35, -8.5] });
  rough.add(slab(0.45, 1.3, 0.36, 0.02), "#fff", { p: [JETTY.x + 1.25, 0.65, -7.4] }).add(orb(1), "#fff", { p: [castle[0], cy + 0.3, castle[1]], s: [0.4, 0.4, 0.4] }).add(new THREE.ConeGeometry(1, 0.4, 8), "#fff", { p: [px, py + 1.8, pz] });
  const roughSolid = join(rough.merge(), cottage.rough.merge().applyMatrix4(place), decor.rough.merge());
  const [throwsFirst, throwsLeaves] = [roughSolid.index!.count, leafRough.index!.count];
  group.add(land, sea, horizon, shadowed(meshOf(join(roughSolid, still), solid), throwsFirst), shadowed(meshOf(join(leafRough, tall.merge(), arch.leafy), leafy), throwsLeaves), lawn, meshOf(shine, glow, false), glimmer);

  // Words
  const signs = createSigns([{ text: "BAR", ink: "#fff9e8", paper: "#2fa59a" }, { text: "PLAN B", ink: "#fff9e8", paper: "#2f5d8a" }]);
  const board = signs.sign(0, 0.95, 0.42);
  board.position.set(bar.x - 0.29, 2.5, bar.z + 0.62);
  board.rotation.y = -0.42;
  group.add(board);

  // Boat, separate so it can sail away
  const boat = new THREE.Group();
  const hull = new THREE.Shape().moveTo(-0.5, -0.9).lineTo(0.5, -0.9).quadraticCurveTo(0.62, -0.2, 0.55, 0.4).quadraticCurveTo(0.45, 1.05, 0, 1.45).quadraticCurveTo(-0.45, 1.05, -0.55, 0.4).quadraticCurveTo(-0.62, -0.2, -0.5, -0.9);
  const sail = (points: number[][]) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.03, bevelEnabled: false });
  boat.add(
    new Build()
      .add(new THREE.ExtrudeGeometry(hull, { depth: 0.4, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 6 }), "#2f5d8a", { r: [-Math.PI / 2, 0, 0], p: [0, -0.32, 0] })
      .add(new THREE.ExtrudeGeometry(hull, { depth: 0.07, bevelEnabled: false, curveSegments: 6 }), "#fff6e6", { r: [-Math.PI / 2, 0, 0], p: [0, 0.13, 0], s: [1.13, 1.09, 1] })
      .add(new THREE.ExtrudeGeometry(hull, { depth: 0.03, bevelEnabled: false, curveSegments: 6 }), "#d9ab72", { r: [-Math.PI / 2, 0, 0], p: [0, 0.18, 0], s: [0.9, 0.9, 1] })
      .add(slab(0.95, 0.07, 0.24, 0.02), "#b98050", { p: [0, 0.27, -0.5] }).add(slab(0.95, 0.07, 0.24, 0.02), "#b98050", { p: [0, 0.27, 0.35] })
      .add(tube(0.035, 0.05, 2.3, 7), "#8a5b3c", { p: [0, 1.3, -0.1] })
      .add(tube(0.025, 0.025, 1.2, 5), "#8a5b3c", { p: [0.5, 0.62, -0.1], r: [0, 0, Math.PI / 2 + 0.06] })
      .add(sail([[0, 0], [1.05, 0.05], [0.7, 0.75], [0, 1.65]]), "#f3e6cf", { p: [0.06, 0.7, -0.1], to: "#fffdf6" })
      .add(sail([[0, 0], [-0.62, 0.05], [0, 1.35]]), "#ffd9a8", { p: [-0.06, 0.72, -0.06], to: "#fff0d8" })
      .add(slab(0.3, 0.17, 0.015, 0.005), "#ef5a48", { p: [0.17, 2.38, -0.1] })
      .mesh(),
  );
  const name = signs.sign(1, 0.86, 0.3);
  name.position.set(0, -0.06, -0.975);
  name.rotation.y = Math.PI;
  boat.add(name);
  boat.position.set(JETTY.x - 1.75, -0.12, -11);
  group.add(boat);

  // Clouds, chimney smoke and butterflies
  const vapour = bent(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const puff = clump([[0, 0, 0, 1], [0.6, 0.3, 0.1, 0.6], [-0.5, 0.25, 0.2, 0.6]], { detail: 2, low: "#dfe9f0", high: "#ffffff", dark: "#ccdbe6" });
  const smoke = new THREE.InstancedMesh(puff, vapour, 4);
  smoke.frustumCulled = false;
  const sky = new Stamps();
  const shapes = [
    [[0, 0.3, 0, 1], [-1.15, 0, 0.1, 0.72], [1.05, 0.08, 0, 0.8], [-2, -0.12, 0, 0.42], [1.95, -0.1, 0, 0.5], [0.45, 0.62, 0, 0.62]],
    [[0, 0.2, 0, 0.75], [-0.9, 0, 0, 0.52], [0.95, 0.02, 0, 0.6], [1.6, -0.1, 0, 0.36]],
  ].map((blobs) => clump(blobs as [number, number, number, number][], { detail: 6, low: "#e6f3f9", high: "#ffffff", dark: "#cfe5f1", flat: -0.28, soft: 0.2 }));
  for (const [x, y, z, s, k] of [[-13, 13, -34, 2, 0], [3, 16.5, -40, 1.9, 0], [15, 11.5, -34, 1.7, 1], [-4.5, 10.5, -32, 1.05, 1], [11, 18, -44, 1.6, 1], [-24, 15, -42, 2.1, 0], [26, 14, -42, 2.2, 0]]) sky.add(shapes[k], x, y, z, { s, sy: s * 0.86, yaw: k ? 0.1 : -0.12 });
  const clouds = new THREE.Group();
  clouds.add(meshOf(sky.merge(), vapour, false));
  group.add(clouds, smoke);
  const wing = new THREE.CircleGeometry(0.11, 6).rotateX(-Math.PI / 2).scale(1, 1, 1.25).translate(0.09, 0, 0);
  const haunts = [["#ffffff", -2.4, 5], ["#ffd24a", 2.6, 2.4], ["#ff9ec4", -6, -4.6], ["#a9c4ff", 1.9, 7.2]] as const;
  const butterflies = new THREE.InstancedMesh(wing, bent(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), haunts.length * 2);
  butterflies.frustumCulled = false;
  haunts.forEach(([colour], i) => [0, 1].forEach((k) => butterflies.setColorAt(i * 2 + k, new THREE.Color(colour))));
  group.add(butterflies);

  const daylight = new THREE.Color("#ffffff");
  const moonlight = new THREE.Color("#5a5f9e");
  const body = new THREE.Object3D();
  const flap = new THREE.Object3D();
  body.rotation.order = "YXZ";
  body.add(flap);
  const mote = new THREE.Matrix4();
  const update = (time: number) => {
    signs.night.value = night.value;
    glimmer.visible = night.value > 0.15;
    vapour.color.copy(daylight).lerp(moonlight, night.value);
    for (let i = 0; i < 4; i++) {
      const t = (time * 0.2 + i / 4) % 1;
      const s = Math.sin(Math.min(1, t * 1.2) * Math.PI) * 0.3 + 0.001;
      mote.makeScale(s, s, s).setPosition(HOUSE.x + 1.15 + Math.sin(t * 5 + i) * 0.16 + t * 0.7, 4.9 + t * 1.8, HOUSE.z - 0.5);
      smoke.setMatrixAt(i, mote);
    }
    smoke.instanceMatrix.needsUpdate = true;
    clouds.position.x = Math.sin(time * 0.03) * 4;
    boat.rotation.z = Math.sin(time * 1.3) * 0.05;
    boat.position.y = -0.12 + Math.sin(time * 1.6) * 0.04;
    haunts.forEach(([, x, z], i) => {
      const t = time * 0.6 + i * 2;
      body.position.set(x + Math.sin(t) * 1.1, 0.9 + Math.sin(t * 2.3) * 0.25, z + Math.cos(t * 0.8) * 0.9);
      body.rotation.y = t;
      const beat = Math.sin(time * 17 + i) * 0.9;
      [0, 1].forEach((k) => {
        flap.rotation.set(0, k * Math.PI, beat);
        body.updateMatrixWorld(true);
        butterflies.setMatrixAt(i * 2 + k, flap.matrixWorld);
      });
    });
    butterflies.instanceMatrix.needsUpdate = true;
  };

  return { group, solids, boat, night, sea, clouds, horizon, update };
}
