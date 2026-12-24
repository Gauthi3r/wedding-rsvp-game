import * as THREE from "three";
import { bent, seeded, solid } from "../../../kit";
import { shape } from "../../../shapes";
import { course, SEA, spot, stageStart } from "../../course";
import { hills, noise, smooth } from "../noise";
import type { Ground } from "../types";

/** The map of the vineyards: where the road, the river and the fields are. Everything else is placed from it. */

export const VILLAGE = [160, -25];
export const CHATEAU = [338, -29];
export const BRIDGE = 262;

/** A smooth line through [distance, side] points. */
const line = (points: [number, number][]) => (d: number) => {
  let i = 0;
  while (i < points.length - 2 && d >= points[i + 1][0]) i++;
  const [[a, ua], [b, ub]] = [points[i], points[i + 1]];
  return ua + (ub - ua) * smooth(a, b, d);
};
export const road = line([[14, -9], [40, 2.5], [66, 3], [92, -8.6], [116, -8.8], [146, 1.5], [186, 5], [228, -8.6], [272, -8.8], [312, 3.5], [348, -2], [376, -7.6]]);
export const river = line([[205, -100], [234, -20], [286, -20], [306, -100]]);
/** How far a place is from the middle of the river. */
export const wet = (d: number, u: number) => {
  if (d < 204 || d > 307) return 99;
  const slope = river(d + 0.5) - river(d - 0.5);
  return Math.abs(u - river(d)) / Math.hypot(1, slope);
};
const near = (d: number, u: number, [D, U]: number[]) => Math.hypot(d - D, u - U);

export type Field = "vines" | "poppies" | "meadow" | "wheat";
const WEST: [number, Field][] = [[52, "vines"], [96, "poppies"], [142, "vines"], [196, "vines"], [246, "meadow"], [308, "meadow"], [500, "vines"]];
const EAST: [number, Field][] = [[52, "vines"], [96, "poppies"], [142, "vines"], [196, "vines"], [246, "meadow"], [308, "wheat"], [500, "vines"]];
/** What grows here, and how far it is to the edge of the field. */
export function field(d: number, u: number): { kind: Field; edge: number } {
  const list = u < road(d) ? WEST : EAST;
  const i = Math.max(0, list.findIndex(([end]) => d < end));
  const from = i ? list[i - 1][0] : 14;
  return { kind: list[i][1], edge: Math.min(d - from, list[i][0] - d) };
}
export const planted = (d: number, u: number) => {
  const { kind, edge } = field(d, u);
  return kind === "vines" && edge > 2.4 && wet(d, u) > 9 && Math.abs(u - road(d)) > 2.6 && near(d, u, VILLAGE) > 16 && near(d, u, CHATEAU) > 17 && (d < 361 || Math.abs(u + 10.8) > 4);
};

export const land = ({ d, u, x, z, floor }: Ground) => {
  const out = Math.abs(u);
  let h = floor + hills(x * 0.018, z * 0.018, 2) * 9 * smooth(12, 50, out) + smooth(16, 95, out) * 9 + noise(x * 0.1, z * 0.1) * 0.35;
  // The village stands on a hill of its own; the château has had its ground levelled.
  const hill = near(d, u, VILLAGE);
  if (hill < 40) h += (floor + 6.2 - h) * (1 - smooth(9, 32, hill));
  const court = near(d, u, CHATEAU);
  if (court < 34) h += (floor + 2.2 - h) * (1 - smooth(16, 32, court));
  const water = wet(d, u);
  if (water < 26) h += (Math.min(h, floor + 0.3) - h) * (1 - smooth(10, 26, water));
  if (water < 9) h += (SEA - 1.3 - h) * (1 - smooth(3.4, 8.4, water));
  return h;
};

const START = stageStart(1);
const here = spot();
/** The place as the world will make it, away from the borders of the region. */
export function place(d: number, u: number) {
  course(START + d, here);
  const at: Ground = { d, u, x: here.x - here.tz * u, z: here.z + here.tx * u, floor: here.floor, length: 384 };
  const y = here.floor + (land(at) - here.floor) * smooth(5.5, 15, Math.abs(u));
  return { x: at.x, y, z: at.z, turn: Math.atan2(-here.tx, -here.tz) };
}

const mist = bent(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
export const STRETCH = 64;
/** One stretch of the white road and of the mist beside it, made to be put down at its middle. */
export function stretch(n: number) {
  const [from, to] = [Math.max(16, n * STRETCH - 0.5), Math.min(382, (n + 1) * STRETCH + 0.5)];
  const middle = place((n + 0.5) * STRETCH, 0);
  const home = new THREE.Matrix4().compose(new THREE.Vector3(middle.x, 0, middle.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, middle.turn, 0)), new THREE.Vector3(1, 1, 1)).invert();

  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const [chalk, rut, verge] = ["#f9e9c6", "#ecd3a0", "#cfcf88"].map((c) => new THREE.Color(c));
  const steps = Math.ceil((to - from) / 1.6);
  for (let i = 0; i <= steps; i++) {
    const d = from + ((to - from) * i) / steps;
    const slope = Math.hypot(1, road(d + 0.5) - road(d - 0.5));
    [[-1.6, 0.3, verge], [-1.3, 1, chalk], [-0.6, 1, rut], [0, 1, chalk], [0.6, 1, rut], [1.3, 1, chalk], [1.6, 0.3, verge]].forEach(([off, up, c], k) => {
      // It ends at the lunch table, as all roads should.
      const { x, y, z } = place(d, road(d) + (off as number) * (1 - smooth(362, 381, d)) * slope * (1 + noise(d * 0.4, k) * 0.06));
      // Under the shadow of the plane, which lies a tenth above the ground.
      position.push(x, y + (up as number) * (0.065 + 0.08 * smooth(5, 9, Math.abs(road(d)))), z);
      colour.push(...(c as THREE.Color).toArray());
      if (i && k) {
        const v = i * 7 + k;
        index.push(v, v - 1, v - 7, v - 1, v - 8, v - 7);
      }
    });
  }
  const way = new THREE.Mesh(shape(position, null, colour, index).applyMatrix4(home), solid);
  way.receiveShadow = true;

  // Mist lies in the hollows, thinner towards noon.
  const random = seeded(311 + n * 97);
  const fog: number[] = [];
  const shade: number[] = [];
  const faces: number[] = [];
  const strength = 0.7 * (1 - n * 0.13);
  for (let i = 0; i < 22 - n * 2; i++) {
    const [d, side] = [from + random() * (to - from), i % 2 ? 1 : -1];
    const u = side * (24 + random() * 36);
    const { x, y, z } = place(d, u);
    const [wide, long] = [9 + random() * 11, 4 + random() * 5];
    const start = fog.length / 3;
    for (let ring = 0; ring < 3; ring++) {
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        const r = [0, 0.55, 1][ring] * (1 + noise(k * 0.8, i) * 0.2);
        const [right, ahead] = [Math.cos(a) * r * wide, Math.sin(a) * r * long];
        fog.push(x + Math.cos(middle.turn) * right - Math.sin(middle.turn) * ahead, y + 1.5 - r * 0.9, z - Math.sin(middle.turn) * right - Math.cos(middle.turn) * ahead);
        shade.push(1, 0.965, 0.9, [strength, strength * 0.62, 0][ring]);
        if (!ring) continue;
        const [p, q] = [start + (ring - 1) * 14 + k, start + (ring - 1) * 14 + ((k + 1) % 14)];
        faces.push(p, q, p + 14, q, q + 14, p + 14, p, p + 14, q, q, p + 14, q + 14);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(fog, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(shade, 4));
  g.setIndex(faces);
  const veil = new THREE.Mesh(g.applyMatrix4(home), mist);
  veil.renderOrder = 2;
  return new THREE.Group().add(way, veil);
}

/** Drives along the road from `d`, starting when it first comes into view. */
export function drive(d: number, speed: number) {
  let [start, last] = [0, -9];
  return (object: THREE.Object3D, time: number) => {
    if (time - last > 0.6 || time < last) start = time;
    last = time;
    const now = d + (time - start) * speed;
    const { x, y, z } = place(now, road(now));
    const next = place(now + 1.5, road(now + 1.5));
    object.position.set(x, y + 0.14 + Math.abs(Math.sin(time * 7)) * 0.035, z);
    object.rotation.set(-Math.atan2(next.y - y, 1.5), Math.atan2(next.x - x, next.z - z), Math.sin(time * 5.3) * 0.014, "YXZ");
  };
}
