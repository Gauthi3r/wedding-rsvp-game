import * as THREE from "three";
import { bent } from "../../../kit";
import { clump, join, shape } from "../../../shapes";
import { noise, smooth } from "../noise";
import { ball, board, guest, heart, Mason, pair, pipe, placed, seeded, tinted } from "./clouds-tools";

const LIGHT = { low: "#ffa99c", high: "#fffaf0", dark: "#a67fd0" };

/** A cauliflower: a heap of balls with a flat foot. */
export function cumulus(seed: number, { wide = 2.6, tall = 1.6, balls = 11, detail = 5, r = 1, colours = LIGHT } = {}) {
  const random = seeded(seed);
  const blobs = Array.from({ length: balls }, (_, i): [number, number, number, number] => {
    const t = i / (balls - 1);
    const a = i * 2.4 + random();
    const out = wide * (1 - t * 0.82) * (0.55 + random() * 0.45);
    return [Math.cos(a) * out, t * tall + random() * 0.3, Math.sin(a) * out * 0.8, r * (1.05 - t * 0.3) * (0.85 + random() * 0.4)];
  });
  return clump(blobs, { detail, ...colours, core: [0, tall * 0.3, 0], flat: -0.5, soft: 0.22 });
}

/** Length of one piece of quilt along the way. */
export const PIECE = 16;
/** Low bumps over the flat middle of the way. Pieces fit together: the bumps at both ends are the same in all. */
export function quilt(seed: number) {
  const [half, wide, nz, nx] = [PIECE / 2 + 0.7, 14, 24, 36];
  const bump = (random: () => number, z: number) => {
    const r = 1.1 + random() * 1.5;
    return [(random() - 0.5) * 2 * wide, z, r, 0.2 + random() * 0.24 - r];
  };
  const ends = seeded(5);
  const inside = seeded(seed);
  const bumps = [
    ...Array.from({ length: 34 }, () => bump(ends, (ends() - 0.5) * 3)).flatMap(([x, z, r, y]) => [[x, z - PIECE / 2, r, y], [x, z + PIECE / 2, r, y]]),
    ...Array.from({ length: 104 }, () => bump(inside, (inside() - 0.5) * (PIECE - 5.4))),
  ];
  const [position, colour, normal, index, heights]: number[][] = [[], [], [], [], []];
  const [high, low, dark, c] = [new THREE.Color("#fff6e6"), new THREE.Color("#ffcbbb"), new THREE.Color("#dca0cc"), new THREE.Color()];
  const row = nx + 1;
  for (let i = 0; i <= nz; i++) {
    for (let j = 0; j <= nx; j++) {
      const [x, z] = [(j / nx - 0.5) * 2 * wide, (i / nz - 0.5) * 2 * half];
      let [first, second] = [0.02, 0.02];
      for (const [bx, bz, r, y] of bumps) {
        const d = r * r - (x - bx) ** 2 - (z - bz) ** 2;
        if (d <= 0) continue;
        const h = Math.sqrt(d) + y;
        if (h > first) [first, second] = [h, first];
        else if (h > second) second = h;
      }
      const near = Math.max(0, 1 - (first - second) / 0.16);
      const h = first - smooth(wide - 3, wide, Math.abs(x)) * 1.2;
      heights.push(h);
      position.push(x, h, z);
      c.copy(low).lerp(high, smooth(0.04, 0.34, first)).lerp(dark, Math.min(1, near * 0.22 + smooth(0.14, 0, first) * 0.62)).toArray(colour, colour.length);
      if (i < nz && j < nx) {
        const k = i * row + j;
        index.push(k, k + row, k + 1, k + 1, k + row, k + row + 1);
      }
    }
  }
  // Lit as if the bumps were rounder than they are
  const relief = 1.7;
  for (let i = 0; i <= nz; i++) {
    for (let j = 0; j <= nx; j++) {
      const at = (a: number, b: number) => heights[Math.max(0, Math.min(nz, a)) * row + Math.max(0, Math.min(nx, b))];
      const [dx, dz] = [((at(i, j + 1) - at(i, j - 1)) / ((4 * wide) / nx)) * relief, ((at(i + 1, j) - at(i - 1, j)) / ((4 * half) / nz)) * relief];
      const size = Math.hypot(dx, dz, 1);
      normal.push(-dx / size, 1 / size, -dz / size);
    }
  }
  return shape(position, normal, colour, index);
}

/** The last of the Alps: a sharp top with evening light on one side. */
export function peak(seed: number) {
  const g = new THREE.CylinderGeometry(0.02, 1, 1, 22, 13);
  g.deleteAttribute("uv");
  const at = g.attributes.position;
  const [snow, rose, rock, shade, c] = ["#fff6ea", "#ffc0a4", "#a9748f", "#7b5fa6"].map((hex) => new THREE.Color(hex)).concat(new THREE.Color());
  const colour: number[] = [];
  for (let i = 0; i < at.count; i++) {
    let [x, y, z] = [at.getX(i), at.getY(i) + 0.5, at.getZ(i)];
    const a = Math.atan2(z, x);
    const spur = 1 - Math.abs(noise(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7 + y * 0.9)) * 1.5;
    const k = 0.5 + spur * 0.62 + noise(x * 4 + seed, y * 6 + z * 4) * 0.16;
    // Steeper towards the top
    const r = Math.pow(1 - y, 1.1) * k + 0.02 * (1 - y);
    [x, z] = [Math.cos(a) * r + noise(y * 2.4, seed) * 0.08 * y, Math.sin(a) * r];
    y += noise(x * 5, z * 5 + seed) * 0.03 * (1 - y);
    at.setXYZ(i, x, y, z);
    const line = 0.4 + noise(a * 1.6, seed) * 0.16;
    c.copy(rock).lerp(shade, smooth(0.3, -0.7, Math.cos(a - 0.4))).lerp(Math.cos(a - 0.4) > 0 ? snow : rose, smooth(line - 0.03, line + 0.05, y + (spur - 0.75) * 0.3)).toArray(colour, colour.length);
  }
  return shape(at.array as Float32Array, null, colour, g.index!.array);
}

/** Heart-shaped arch: puffs along the outline of a heart, wide enough for a wedding party. */
export function heartGate() {
  const random = seeded(77);
  const parts: THREE.BufferGeometry[] = [];
  const kinds = [1, 2, 3].map((k) => cumulus(400 + k * 31, { wide: 1.7, tall: 1.5, balls: 9, detail: 4, colours: { low: "#ffa6a6", high: "#fffaf2", dark: "#e488b8" } }));
  const n = 33;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    // The classic curve, 32 wide; its point sinks into the clouds.
    const [x, y] = [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)];
    if (y < -10.5) continue;
    const s = 1.85 + (i % 2) * 0.35 + random() * 0.35;
    parts.push(placed(kinds[i % 3], [x * 1.02, y * 0.98 + 13.5 - 0.6 * s, random() * 0.8], [0, random() * 6, 0], s));
  }
  return pair(join(...parts));
}

/** Seven soft bands, see-through, from cloud to cloud. */
export function rainbow() {
  const g = new THREE.RingGeometry(35, 43, 56, 1, -0.12, Math.PI + 0.24);
  const material = bent(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), {
    vertexHead: "varying float vBand;",
    vertex: "vBand = (length(position.xy) - 35.) / 8.;",
    fragmentHead: "varying float vBand;",
    colour: /* glsl */ `
      vec3 hue = clamp(abs(fract((1. - vBand) * .8 + vec3(0., .667, .333)) * 6. - 3.) - 1., 0., 1.);
      diffuseColor.rgb = mix(vec3(1., .94, .86), hue * vec3(1., .86, 1.), .62);
      diffuseColor.a = smoothstep(0., .22, vBand) * smoothstep(1., .78, vBand) * .5;`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}

/** Hot-air balloon in stripes. White parts take the tint of the copy. */
export function montgolfiere() {
  const g = new THREE.SphereGeometry(1, 16, 9);
  const at = g.attributes.position;
  const colour: number[] = [];
  const [a, b, c] = [new THREE.Color("#ffffff"), new THREE.Color("#fff0d0"), new THREE.Color()];
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i);
    if (y < 0) {
      const k = 1 - 0.62 * y * y;
      at.setXYZ(i, at.getX(i) * k + 0, y * 1.35, at.getZ(i) * k);
    }
    const stripe = Math.floor(((Math.atan2(at.getZ(i), at.getX(i)) / Math.PI / 2 + 1) * 16 + 0.5) % 16) % 4 < 2;
    c.copy(stripe ? a : b).multiplyScalar(0.72 + 0.28 * smooth(-1, 0.6, y)).toArray(colour, colour.length);
  }
  const envelope = placed(shape(at.array as Float32Array, null, colour, g.index!.array), [0, 6.4, 0], [0, 0, 0], 3.1);
  const m = new Mason().add(envelope);
  m.box([0, 0, 0], [1.3, 1, 1.3], "#a56a3c", "#c98d50");
  for (const x of [-0.6, 0.6]) for (const z of [-0.6, 0.6]) m.beam([x, 1, z], [x * 1.5, 2.6, z * 1.5], 0.06, "#8a5b3c");
  m.add(placed(guest({ fur: "#f5e3c8", ears: "long", arms: [2.5, 0.5] }), [-0.28, 0.75, 0.1], [0, 0, 0], 0.62), placed(guest({ fur: "#a9774f", dress: "#ffffff", veil: true, arms: [0.5, 2.5] }), [0.3, 0.75, 0.1], [0, 0, 0], 0.62));
  return m.merge();
}

/** A cupid, off duty. */
function cupid(arms: [number, number], extra: Partial<Parameters<typeof guest>[0]> = {}) {
  const parts = [guest({ fur: "#ffd2b0", ears: "none", dress: "#ffffff", hair: "#ffcf5a", arms, ...extra })];
  for (const x of [-1, 1]) parts.push(ball("#ffe9f0", "#ffffff", [x * 0.5, 0.72, -0.3], [0.34, 0.2, 0.06], [0, x * 0.5, x * 0.55]), ball("#ffe9f0", "#ffffff", [x * 0.42, 0.5, -0.3], [0.22, 0.13, 0.05], [0, x * 0.5, x * 0.2]));
  return join(...parts);
}
const coupe = (p: THREE.Vector3Tuple, s = 1) => join(pipe(0.16, 0.05, 0.16, "#ffc545", "#fff3b0", [p[0], p[1] + 0.22 * s, p[2]]), pipe(0.02, 0.02, 0.2, "#fff8e4", "#fff8e4", p, [0, 0, 0], 5));

/** What is left of the clouds over the town. */
export const veil = (seed: number) => cumulus(seed, { wide: 2.3, tall: 1.7, balls: 13, detail: 4, colours: { low: "#f59aa6", high: "#ecd6ff", dark: "#8a68c8" } });

/** Three cupids whose day is over: one sunbathes, one fishes, one has run out of arrows. */
export function cupids() {
  const cloud = placed(cumulus(51, { wide: 4.4, tall: 0.9, balls: 13, r: 1.5, detail: 6 }), [0, 0, 0], [0, 0, 0], [1.1, 1, 1]);
  const m = new Mason().add(
    cloud,
    // Lying back with sunglasses and a glass
    placed(cupid([0.9, 2.2], { shades: true }), [-2.6, 2.1, 1.2], [-0.75, 0.35, 0], 1.7),
    coupe([-0.95, 3.75, 1.7], 1.6),
    // Fishing for single guests
    placed(cupid([1.2, 1.2]), [2.9, 1.9, 1.3], [0, -0.45, 0], 1.6),
    placed(cupid([2.6, 2.6]), [0.4, 2.5, -0.6], [0, 0.1, 0.1], 1.55),
    // Empty quiver and the bow, put away
    pipe(0.34, 0.26, 1.1, "#c1553f", "#ef8a5a", [0.2, 2.35, 1.9], [0, 0, 1.3]),
  );
  m.beam([3.1, 2.9, 2], [5.4, 4.6, 3.6], 0.1, "#a5683c").beam([5.4, 4.6, 3.6], [5.5, 0.2, 3.8], 0.04, "#fff8e4");
  const lure = tinted(heart(0.16), "#ef4a5a", "#ff8a8f", [5.5, 0.1, 3.7], [0, 0, 0], 1.5);
  return pair(m, lure);
}

/** The bride's airline: chubby, spotless, with tin cans on a string. Its nose is towards -z. */
export function airliner() {
  const skin = new THREE.LatheGeometry([[0.02, -8.6], [0.75, -8.2], [1.4, -7.3], [1.82, -5.6], [1.95, -3], [1.95, 2.6], [1.7, 5], [1.15, 7.2], [0.5, 8.9], [0.02, 9.3]].map(([r, y]) => new THREE.Vector2(r, y)), 22);
  skin.deleteAttribute("uv");
  skin.rotateX(Math.PI / 2);
  const at = skin.attributes.position;
  const [white, belly, coral, c] = ["#ffffff", "#ffd9cc", "#ff7a6b", "#000000"].map((hex) => new THREE.Color(hex));
  const colour: number[] = [];
  for (let i = 0; i < at.count; i++) {
    // The tail end sweeps up.
    const [y, z] = [at.getY(i), at.getZ(i)];
    at.setY(i, y + Math.max(0, z - 3) ** 2 * 0.032);
    c.copy(white).lerp(belly, smooth(0.2, -1.6, y)).lerp(coral, smooth(5.2, 5.6, z + y * 0.6)).toArray(colour, colour.length);
  }
  const m = new Mason().add(shape(at.array as Float32Array, null, colour, skin.index!.array));
  const plate = (points: [number, number][], thick: number, low: string, high: string) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: thick, bevelEnabled: true, bevelSize: 0.1, bevelThickness: 0.08, bevelSegments: 2 });
    g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
    return tinted(g, low, high);
  };
  const fin = plate([[-4.4, 0], [-8.4, 0.2], [-9.4, 4.3], [-7.7, 4.3]], 0.18, "#ff5f63", "#ff9a7a");
  m.add(placed(fin, [0.1, 1.9, 0], [0, Math.PI / 2, 0]));
  for (const x of [-1, 1]) {
    const wing = plate([[0, -2.2], [0, 1.6], [6.9, 3.4], [6.9, 2.2]], 0.2, "#f7e9f0", "#ffffff");
    m.add(placed(wing, [x * 1.4, -0.5, 0], [Math.PI / 2, x < 0 ? Math.PI : 0, 0]));
    m.add(placed(plate([[0, -1], [0, 0.7], [2.9, 1.7], [2.9, 0.9]], 0.14, "#ff7a6b", "#ff9a7a"), [x * 0.4, 1.75, 7.2], [Math.PI / 2, x < 0 ? Math.PI : 0, 0]));
    m.add(pipe(0.78, 0.66, 2.3, "#ff7a6b", "#ff9a7a", [x * 3.4, -0.95, -0.5], [Math.PI / 2, 0, 0], 14), pipe(0.6, 0.6, 0.05, "#5a4a78", "#5a4a78", [x * 3.4, -0.95, -1.7], [Math.PI / 2, 0, 0], 14), ball("#ffe3b0", "#ffe3b0", [x * 3.4, -0.95, 0.7], [0.5, 0.5, 0.3]));
  }
  // Tin cans, as on any wedding car
  const random = seeded(9);
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = [(i - 2.5) * 0.7, -1.5 - random() * 1.1, 11 + random() * 2.6];
    m.beam([x * 0.2, 0.2, 8.4], [x, y, z], 0.05, "#fff8e4").add(pipe(0.24, 0.24, 0.52, "#c9c2dc", "#ffffff", [x, y, z + 0.2], [1.3, 0, i], 9));
  }
  const g = new Mason();
  for (let i = 0; i < 11; i++) {
    const z = -5 + i * 0.98;
    for (const x of [-1, 1]) if (x > 0 || i !== 1) g.add(ball("#ffd36a", "#fff3c0", [x * 1.9, 0.5, z], [0.12, 0.27, 0.22]));
  }
  // Cockpit, and the lit doorway
  for (const x of [-0.5, 0.5]) g.add(ball("#8fdcf0", "#dff8ff", [x, 0.85, -7.2], [0.5, 0.36, 0.42]));
  m.box([-2.02, -0.75, -4.02], [0.12, 2.3, 1.7], "#ff7a6b");
  g.quad([-2.1, -0.65, -4.74], [-2.1, -0.65, -3.3], [-2.1, 1.45, -3.3], [-2.1, 1.45, -4.74], "#ffd36a", "#fff3c0");
  const group = pair(m, g);
  // The hostess waves with one arm and holds the life jacket in the other.
  const hostess = new Mason().add(
    guest({ fur: "#ffd8bd", ears: "none", dress: "#ff7a6b", hair: "#8a5236", arms: [0.9, 0.15] }),
    pipe(0.2, 0.24, 0.16, "#ff5f63", "#ff7a6b", [0, 1.52, 0.06]),
    ball("#ffd23a", "#ffe77a", [-0.52, 0.42, 0.22], [0.2, 0.3, 0.12]),
  );
  const arm = placed(ball("#ff7a6b", "#ffd8bd", [0, 0.3, 0], [0.1, 0.36, 0.1]), [0, 0, 0]);
  const crew = pair(hostess);
  const waving = pair(arm);
  waving.name = "arm";
  waving.position.set(0.32, 0.72, 0.1);
  crew.add(waving);
  crew.position.set(-2.5, -0.6, -4);
  crew.rotation.y = -0.85;
  crew.scale.setScalar(1.35);
  group.add(crew);
  const name = board(8.2, 1.25, (c2, font, w, h) => {
    c2.fillStyle = "#ef4a5a";
    c2.font = `700 ${h * 0.86}px ${font}`;
    c2.fillText("Bride Airlines", w / 2, h * 0.54, w * 0.98);
  }, 640);
  (name.material as THREE.MeshBasicMaterial).transparent = true;
  name.position.set(-1.88, 1.36, 0.6);
  name.rotation.set(0, -Math.PI / 2, 0);
  name.rotation.x = -0.42;
  name.rotation.order = "YXZ";
  group.add(name);
  const tail = board(3.6, 1.5, (c2, font, w, h) => {
    c2.fillStyle = "#fff8ec";
    c2.beginPath();
    c2.roundRect(4, 4, w - 8, h - 8, 40);
    c2.fill();
    c2.strokeStyle = "#ef5a48";
    c2.lineWidth = 12;
    c2.stroke();
    c2.fillStyle = "#ef5a48";
    c2.font = `700 ${h * 0.36}px ${font}`;
    c2.fillText("Just", w / 2, h * 0.32);
    c2.fillText("married!", w / 2, h * 0.7);
  }, 360);
  tail.position.set(0, 1.5, 9.9);
  (tail.material as THREE.MeshBasicMaterial).transparent = true;
  group.add(tail);
  return group;
}

/** A stairway to nowhere, with the exit sign the regulations ask for. */
export function stairs() {
  const m = new Mason();
  for (let i = 0; i < 15; i++) {
    const a = i * 0.13;
    m.add(placed(new Mason().box([0, 0, 0], [4.6, 0.42, 1.25], "#e6a3b8", "#fff4e2").merge(), [Math.sin(a) * 3.4 - 1, 0.6 + i * 0.72, 3 - i * 1.02], [0, a * 0.5, 0]));
  }
  const [x, y, z] = [2.2, 11.1, -12.6];
  // The door at the top, wide open on the sky
  m.box([x - 1.75, y, z], [0.36, 4.2, 0.5], "#ffd9c4", "#fff4e2").box([x + 1.75, y, z], [0.36, 4.2, 0.5], "#ffd9c4", "#fff4e2").box([x, y + 4.2, z], [4.2, 0.45, 0.7], "#ffd9c4", "#fff4e2");
  m.add(placed(new Mason().box([1.5, 0, 0], [3, 4, 0.16], "#6a5fb0", "#9a8ade").merge(), [x + 1.6, y, z], [0, -0.75, 0]));
  m.add(cumulus(88, { wide: 3.6, tall: 0.8, balls: 9 }), placed(cumulus(89, { wide: 3, tall: 0.6, balls: 8, detail: 4 }), [x, y - 1.6, z - 0.4]));
  m.add(placed(cupid([0.4, 2.7]), [0.3, 7, -5.4], [0, 0.2, 0], 1.5));
  const group = pair(m);
  const sign = board(4.8, 1.7, (g, font, w, h) => {
    g.fillStyle = "#1f9a6a";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#eafff2";
    g.lineWidth = 9;
    g.strokeRect(13, 13, w - 26, h - 26);
    g.fillStyle = "#ffffff";
    g.font = `700 ${h * 0.3}px ${font}`;
    g.fillText("Emergency exit", w / 2, h * 0.36, w * 0.88);
    g.font = `600 ${h * 0.21}px ${font}`;
    g.fillText("Exes only", w / 2, h * 0.7);
  }, 512);
  sign.position.set(x, y + 5.7, z + 0.4);
  group.add(sign);
  return group;
}

const screen = (w: number, h: number, draw: Parameters<typeof board>[2], legs = true) => {
  const m = new Mason();
  m.box([0, 3.2, -0.25], [w + 0.7, h + 0.7, 0.4], "#4a3f86", "#6f62b8");
  if (legs) for (const x of [-w * 0.34, w * 0.34]) m.box([x, -1, -0.25], [0.4, 4.4, 0.4], "#ffc9a8", "#fff4e2");
  m.add(placed(cumulus(140, { wide: 2.6, tall: 0.7, balls: 8, detail: 4 }), [-w * 0.34, -0.2, 0]), placed(cumulus(141, { wide: 2.8, tall: 0.8, balls: 8, detail: 4 }), [w * 0.32, -0.3, 0.2]));
  const group = pair(m);
  const face = board(w, h, draw, 760);
  face.position.set(0, 3.55 + h / 2, 0);
  group.add(face);
  return group;
};
/** Departures. */
export const departures = () =>
  screen(10.5, 6.6, (g, font, w, h) => {
    g.fillStyle = "#2b2560";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffd76a";
    g.font = `700 ${h * 0.14}px ${font}`;
    g.fillText("DEPARTURES", w / 2, h * 0.11);
    const rows = [["Wedding", "On time", "#9ff0b8"], ["Single life", "Cancelled", "#ff9a9a"], ["In-laws", "Early", "#ffd76a"], ["Honeymoon", "Last call", "#9ff0b8"]];
    rows.forEach(([to, state, colour], i) => {
      const y = h * (0.31 + i * 0.185);
      g.fillStyle = i % 2 ? "#352e74" : "#3d3684";
      g.fillRect(w * 0.025, y - h * 0.08, w * 0.95, h * 0.16);
      g.font = `700 ${h * 0.112}px ${font}`;
      g.textAlign = "left";
      g.fillStyle = "#ffffff";
      g.fillText(to, w * 0.05, y);
      g.textAlign = "right";
      g.fillStyle = colour;
      g.fillText(state, w * 0.95, y);
    });
  });
/** What the captain has to say before the dive. */
export const landing = () =>
  screen(9.4, 5, (g, font, w, h) => {
    g.fillStyle = "#fff6e4";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ef5a48";
    g.font = `700 ${h * 0.21}px ${font}`;
    g.fillText("Now landing in Paris", w / 2, h * 0.21, w * 0.92);
    g.fillStyle = "#4a3f86";
    g.font = `600 ${h * 0.145}px ${font}`;
    ["Stow your tray table.", "Fasten your best man."].forEach((text, i) => g.fillText(text, w / 2, h * (0.53 + i * 0.23)));
  });

/** The trolley nobody could stop. It hangs from a parachute, still serving. */
export function trolley() {
  const m = new Mason();
  m.box([0, 0, 0], [1.5, 2.2, 2.4], "#b9b0d8", "#efeaf8").box([0, 2.2, 0], [1.65, 0.18, 2.55], "#ff7a6b", "#ff9a7a");
  for (const x of [-0.6, 0.6]) for (const z of [-0.95, 0.95]) m.add(ball("#4a3f66", "#4a3f66", [x, -0.12, z], 0.2)).beam([x, 2.3, z], [x * 3.4, 7, z * 2], 0.05, "#fff8e4");
  for (let i = 0; i < 4; i++) m.add(pipe(0.12, 0.16, 0.7, "#2f7a4f", "#3f9a62", [(i % 2) * 0.6 - 0.3, 2.7, i * 0.5 - 0.7]));
  const dome = new THREE.SphereGeometry(3.4, 14, 5, 0, Math.PI * 2, 0, 1.35);
  dome.deleteAttribute("uv");
  dome.computeBoundingBox();
  const parts = [tinted(dome, "#ff9a7a", "#fff4e2", [0, 6.4, 0], [0, 0, 0], [1, 0.85, 1])];
  const under = new THREE.SphereGeometry(3.3, 14, 5, 0, Math.PI * 2, 0, 1.35);
  const index = Array.from(under.index!.array).reverse();
  under.setIndex(index);
  under.computeVertexNormals();
  parts.push(tinted(under, "#c97aa8", "#e6a3b8", [0, 6.4, 0], [0, 0, 0], [1, 0.85, 1]));
  return pair(m.add(...parts));
}

/** Six paper planes made out of the seating plan. */
export function paperPlanes() {
  const group = new THREE.Group();
  const m = new Mason();
  const spots = [[0, 0, 0], [-2.2, 0.7, 1.8], [2, 1.1, 2.4], [-3.8, 1.9, 4.2], [4.1, 0.4, 4.8], [0.6, 2.5, 5.2]];
  for (const [x, y, z] of spots) {
    const one = new Mason();
    const [nose, left, right, keel] = [[0, 0, -1.3], [-0.85, 0.22, 0.9], [0.85, 0.22, 0.9], [0, -0.32, 0.9]] as THREE.Vector3Tuple[];
    const l: THREE.Vector3Tuple = [-0.1, 0.12, 0.9];
    const r: THREE.Vector3Tuple = [0.1, 0.12, 0.9];
    one.quad(nose, left, l, nose, "#ffffff", "#ffffff").quad(nose, r, right, nose, "#ffffff", "#fff3da").quad(nose, l, left, nose, "#fff0e4").quad(nose, right, r, nose, "#fff0e4");
    one.quad(nose, l, keel, nose, "#ffd9d0").quad(nose, keel, r, nose, "#fff0e4").quad(nose, keel, l, nose, "#e6b3c8").quad(nose, r, keel, nose, "#f7cdd2");
    m.add(placed(one.merge(), [x, y, z], [0, 0, x * 0.06], 1.1));
  }
  const g = m.merge();
  // Paper lets the light through.
  for (let i = 0; i < g.attributes.color.array.length; i++) g.attributes.color.array[i] *= 1.6;
  group.add(...pair(g).children);
  return group;
}

/** Somebody made it to the last summit, and brought the flag. */
export function flag() {
  const m = new Mason().add(pipe(0.07, 0.09, 4.4, "#8a5b7c", "#ffe9d0", [0, 2.2, 0]), placed(guest({ fur: "#9a6a48", dress: "#ef5a48", arms: [2.6, 1.9] }), [-0.8, 0, 0.3], [0, 0.2, 0], 1.5));
  m.quad([0.05, 3, 0], [2.7, 2.8, 0.3], [2.7, 4.3, 0.3], [0.05, 4.4, 0], "#fff4e2").quad([2.7, 2.8, 0.3], [0.05, 3, 0], [0.05, 4.4, 0], [2.7, 4.3, 0.3], "#fff4e2");
  return pair(m, tinted(heart(0.05), "#ef4a5a", "#ff7a6b", [1.35, 3.6, 0.22], [0, 0.1, 0], 1.3));
}
