import * as THREE from "three";
import { noise, smooth } from "../noise";
import type { Region } from "../types";
import { airliner, cumulus, cupids, departures, flag, heartGate, landing, montgolfiere, paperPlanes, peak, PIECE, quilt, rainbow, stairs, trolley } from "./clouds-shapes";
import { along, plane } from "./clouds-tools";

const c = (hex: string) => new THREE.Color(hex);
const [cream, coral, violet, gold] = [c("#fff6e6"), c("#ffbaac"), c("#b98ad0"), c("#ffdca0")];
/** Round heaps with creases between them, 0 to 1. */
const billow = (x: number, z: number) => Math.abs(noise(x, z));
const heap = (x: number, z: number) => Math.min(1, billow(x * 0.055, z * 0.055) * 0.9 + billow(x * 0.13 + 7, z * 0.13) * 0.45);

const here = along(4);
const reached = plane(4);
/** The airliner comes from behind, keeps the plane company for a while, then climbs into the evening. */
const [MEET, LEAVE] = [352, 452];

/** Sunset above a sea of clouds. */
export const region: Region = {
  id: "clouds",
  sky: {
    top: "#4b46a8", mid: "#d97fae", low: "#ffcb8e", glow: "#ff9440",
    sun: { bearing: 5, height: 7, size: 4, colour: "#fff3c8" },
    stars: 0.4, veil: 0.35,
    light: { colour: "#ffe0ae", power: 2.5, bearing: 212, height: 40 },
    fill: { sky: "#ffe6e6", ground: "#a878dc", power: 1.95 },
    haze: [75, 188],
    water: { shallow: "#ffd9c8", deep: "#e0a0b8", foam: "#ffffff" },
    // Banks of cloud, far away
    skyline: {
      far: (t) => 1.2 + billow(t * 26, 3) * 3.4 + billow(t * 61, 8) * 1.2 + noise(t * 7, 1) * 1.4,
      near: (t) => -1.4 + billow(t * 33, 9) * 3 + billow(t * 80, 4) * 1,
      farColour: "#c98ac0",
      nearColour: "#ffb9ae",
    },
  },
  land: ({ d, u, x, z, floor, length }) => {
    const out = Math.abs(u);
    const h = Math.max(floor, 29.4) - 0.7 + heap(x, z) * (smooth(9, 24, out) * 1.8 + smooth(14, 50, out) * 7) + smooth(45, 100, out) * 5 * billow(x * 0.02, z * 0.02);
    // The clouds end in a cliff, with a gap where the way goes through. What the world mixes in is taken out again.
    if (d > length - 26) {
      const mine = Math.max(0.03, smooth(0, 1, 0.5 + (length - d) / 52));
      const edge = 1 + (h - 1) * (1 - smooth(length - 6, length + 9, d + noise(x * 0.07, z * 0.07) * 7));
      return (edge - 1.5 * (1 - mine)) / mine;
    }
    return h;
  },
  paint: ({ x, z }, _, slope, out) => {
    // Small billows are painted, the points of the ground are too far apart to model them.
    const k = heap(x, z) * 0.75 + billow(x * 0.31, z * 0.31) * 0.42;
    out.a.copy(violet).lerp(coral, smooth(0, 0.24, k)).lerp(cream, smooth(0.34, 0.86, k) * 0.9);
    out.a.lerp(violet, smooth(0.25, 0.7, slope) * 0.5);
    out.b.copy(gold);
  },
  props: {
    quilt1: { build: () => quilt(11), most: 16, shadow: false },
    quilt2: { build: () => quilt(29), most: 16, shadow: false },
    quilt3: { build: () => quilt(83), most: 16, shadow: false },
    puff1: { build: () => cumulus(3, { wide: 1.7, tall: 1, balls: 8, detail: 3 }), most: 280, shadow: false },
    puff2: { build: () => cumulus(8, { wide: 2.1, tall: 0.8, balls: 9, detail: 3 }), most: 280, shadow: false },
    cloud1: { build: () => cumulus(14, { wide: 3, tall: 2.4, balls: 14, detail: 4 }), most: 60, shadow: false },
    cloud2: { build: () => cumulus(21, { wide: 3.6, tall: 1.8, balls: 15, detail: 4 }), most: 60, shadow: false },
    tower1: { build: () => cumulus(33, { wide: 2.6, tall: 5.2, balls: 18, detail: 5, r: 1.25 }), most: 26, shadow: false },
    tower2: { build: () => cumulus(47, { wide: 3, tall: 4.2, balls: 18, detail: 5, r: 1.2 }), most: 26, shadow: false },
    peak1: { build: () => peak(2.3), most: 10, shadow: false },
    peak2: { build: () => peak(8.1), most: 10, shadow: false },
    balloon: { build: montgolfiere, most: 10, shadow: false },
  },
  sights: { flag, heartGate, rainbow, cupids, airliner, stairs, departures, landing, trolley, paperPlanes },
  furnish: (tile) => {
    const { from, to, between, random, put, at, here: on, sight } = tile;
    const length = 544;
    const side = () => (random() < 0.5 ? -1 : 1);

    // Low clouds right under the plane
    for (let d = from + PIECE / 2; d < Math.min(to, length - 20); d += PIECE) put(`quilt${1 + Math.floor(random() * 3)}`, d, 0, { turn: 0, y: 30.06 });
    // The brink: puffs that tumble down into the gap
    if (to > length - 34) for (let d = Math.max(from, length - 20); d < length; d += 2.2) for (let u = -13; u <= 13; u += 3.6) {
      const [a, b] = [d + between(-0.8, 0.8), u + between(-1.4, 1.4)];
      const y = at(a, b).y;
      const down = smooth(29.8, 24, y);
      put(random() < 0.5 ? "puff1" : "puff2", a, b, { size: between(0.7, 0.9) + down * 0.7, stretch: 0.5 + down * 0.4, y: y - 0.2 });
    }
    // Banks along the way, higher as they are further from it
    for (let i = 0; i < 15; i++) {
      const [d, u] = [between(from, to), (8.5 + random() ** 1.3 * 30) * side()];
      if (d > length - 14 && Math.abs(u) < 11) continue;
      put(random() < 0.5 ? "puff1" : "puff2", d, u, { size: between(0.8, 1.25) + Math.max(0, Math.abs(u) - 10) * 0.06, stretch: between(0.75, 1.05), lift: -0.1 });
    }
    for (let i = 0; i < 6; i++) {
      const [d, u] = [between(from, to), between(19, 62) * side()];
      put(random() < 0.5 ? "cloud1" : "cloud2", d, u, { size: between(1.2, 2.2), lift: -0.3 });
    }
    // Towers: a few at first, then a canyon that closes in before the dive.
    const canyon = smooth(410, 530, from + 16);
    for (let i = 0; i < 1 + Math.round(canyon * 3); i++) {
      const u = between(30 - canyon * 10, 62 - canyon * 26) * side();
      if (from > 60) put(random() < 0.5 ? "tower1" : "tower2", between(from, to), u, { size: between(1.5, 2.6) + canyon * 0.7, lift: -1 });
    }

    // The last peaks of the Alps
    for (const [d, u, size, tall, kind] of [[4, 26, 17, 1.35, 1], [22, -25, 16, 1.25, 2], [52, 32, 19, 1.3, 2], [70, -20, 12, 1.5, 1], [92, -38, 20, 1.25, 2], [104, 27, 13, 1.45, 1], [132, -34, 15, 1.2, 1], [172, 26, 9, 1.35, 2]]) {
      if (on(d)) put(`peak${kind}`, d, u, { size, stretch: tall, y: 27.5, turn: d });
    }
    if (on(70)) sight("flag", 70, -20, { y: 27.5 + 12 * 1.5 - 0.4, size: 1.2 });

    for (const [d, u, y, size, tint] of [[120, -26, 41, 1, "#6fc7c2"], [178, -44, 55, 1.1, "#ffc857"], [214, -46, 52, 1, "#b48cf0"], [246, 34, 49, 1.2, "#6fc7c2"], [372, 30, 47, 1, "#ffc857"], [400, -46, 52, 1.2, "#b48cf0"], [446, 25, 45, 0.8, "#7eb7f0"]] as const) {
      if (on(d)) put("balloon", d, u, { y, size, tint, turn: 0.3 });
    }
    if (on(142)) sight("departures", 142, -13.5, { lift: 0.2, turn: 0.12 });
    if (on(196)) sight("stairs", 196, -17, { lift: 0, turn: 0.35, size: 1.15 });
    if (on(232)) sight("trolley", 232, 12, { y: 38, size: 0.8 }, (o, t) => {
      o.position.y = 37 + Math.sin(t * 0.5) * 1.4;
      o.rotation.z = Math.sin(t * 1.1) * 0.12;
    });
    if (on(306)) sight("heartGate", 306, 0, { y: 28.6 });
    if (on(272)) sight("cupids", 272, -11.5, { y: 31.5, turn: 0.2, size: 1.35 }, (o, t) => (o.position.y = 31.6 + Math.sin(t * 0.8) * 0.35));
    if (on(420)) sight("rainbow", 420, 0, { y: 24 });
    if (on(484)) sight("landing", 484, -12.5, { lift: 0.2, turn: 0.1 });
    if (on(400)) sight("airliner", 400, -60, { y: 60 }, (o, t) => {
      const d = reached(MEET - 100);
      // Ahead of the plane: from behind the camera to forty units in front, and later away.
      const k = smooth(MEET - 62, MEET - 8, d);
      const gone = Math.max(0, d - LEAVE + 60) / 60;
      const ahead = -26 + k * 74 + gone * gone * 60;
      here.set(o, d + ahead, -20 + k * 15.5 + Math.sin(t * 0.5) * 0.5, 40 + (1 - k) * 3 + Math.sin(t * 0.8) * 0.35 + gone * gone * 26, 0.62 * smooth(0.6, 1, k) - gone * 0.2);
      o.rotation.x = gone ? Math.min(0.32, gone * 0.28) : 0.02;
      o.rotation.z = Math.sin(t * 0.5) * 0.05 - (1 - k) * 0.12;
      const arm = o.getObjectByName("arm");
      if (arm) arm.rotation.z = -0.5 + Math.sin(t * 7) * 0.45;
    });
    if (on(80)) sight("paperPlanes", 80, 0, { y: 40 }, (o, t) => {
      const d = reached(0);
      const go = ((t * 0.05) % 1) * 2 - 1;
      here.set(o, d + 34 + go * 10, go * 24, 38.5 + Math.sin(t * 1.3) * 0.9 + go * go * 3, -0.5);
      o.rotation.z = -0.15 + Math.sin(t * 1.7) * 0.12;
    });
  },
};
