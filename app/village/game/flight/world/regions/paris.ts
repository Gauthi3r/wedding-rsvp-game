import * as THREE from "three";
import { SEA } from "../../course";
import { hills, lerp, noise, smooth } from "../noise";
import type { Region } from "../types";
import { veil } from "./clouds-shapes";
import { along, rooted, seeded, shared } from "./clouds-tools";
import { basilica, bridge, bridgeLamps, cottage, cottageLamps, cruise, flatLamps, flats, lamp, lantern, liberty, lighthouse, moulin, plane, pyramid, quay, sail, sparks, tower, turnWheel, wheel } from "./paris-shapes";
import { halos, mirrored, type Light } from "./paris-lights";

const c = (hex: string, k = 1) => new THREE.Color(hex).multiplyScalar(k);
const [street, spark, stone, pale, park, leaf, shore, reed] = [c("#ff8f4a", 1.5), c("#ffd08a", 2), c("#d99a7e", 1.1), c("#ffcf9a", 1.2), c("#3f8a78"), c("#5fae8c"), c("#6a9a9a"), c("#8fb8a0")];

const here = along(5);
const LENGTH = 608;
/** Where the great sights stand. */
const TOWER = 280;
const HILL = { d: 332, u: -58 };
const BRIDGES = [{ d: 194, name: "arts" }, { d: 376, name: "alexandre" }];
const [LOUVRE, MILL, WHEEL, STATUE, LIGHT] = [226, 346, 412, 452, 552];
/** The river leaves its walls and becomes the sea. */
const MOUTH = 482;
const bank = (d: number) => 11.6 + smooth(MOUTH, LENGTH + 20, d) * 26;
/** Stretches without houses by the water, for the left and the right. */
const OPEN: [side: number, from: number, to: number][] = [[-1, 208, 324], [1, 254, 306], [-1, 335, 357], [-1, 396, 428], ...BRIDGES.flatMap(({ d }): [number, number, number][] => [[-1, d - 3, d + 3], [1, d - 3, d + 3]])];
const open = (d: number, side: number) => OPEN.some(([s, a, b]) => s === side && d + 5.2 > a && d - 5.2 < b);
const upHill = (d: number, u: number) => 1 - smooth(9, 36, Math.hypot(d - HILL.d, u - HILL.u));

/** Paper lanterns that the guests have let go on the water: they lead the way to the sea. */
const LANTERNS = (() => {
  const random = seeded(64);
  return Array.from({ length: 74 }, (_, i) => [MOUTH - 34 + i * 2.1, (i % 2 ? 1 : -1) * (7.3 + random() ** 1.5 * 15)] as const).filter(([d, u]) => Math.abs(u) < bank(d) - 1.5 && Math.hypot(d - LIGHT, u + 17) > 5 && Math.hypot(d - STATUE, u - 9.6) > 4);
})();
/** Lamps on both quays, the same for the posts, their light and the water. */
const POSTS = Array.from({ length: 46 }, (_, i) => 26 + i * 10).flatMap((d) => [-1, 1].map((side) => [d + (side > 0 ? 0 : 5), side] as const)).filter(([d]) => d < MOUTH - 4 && BRIDGES.every((b) => Math.abs(b.d - d) > 3) && Math.abs(d - TOWER) > 16);

function nightLights() {
  const list: Light[] = [];
  const water: Light[] = [];
  const random = seeded(31);
  for (const [d, side] of POSTS) {
    list.push({ p: here.point(d, side * 14.3, 6.9), colour: "#ff9a3c", size: 2.9, power: 0.78 });
    water.push({ p: here.point(d, side * 14.3, 7.2), colour: "#ff9434", size: 1.1, power: 0.95, forward: 1 });
  }
  // Lit windows behind the lamps, softer and longer in the water
  for (let d = 30; d < MOUTH; d += 6.5) for (const side of [-1, 1]) if (!open(d, side)) water.push({ p: here.point(d, side * (15 + random() * 3), 10 + random() * 6), colour: random() < 0.3 ? "#ff6f4a" : "#ff9f3a", size: 0.8 + random() * 0.8, power: 0.5, forward: 1.3 });
  for (const { d } of BRIDGES) for (const [u, y] of bridgeLamps) {
    list.push({ p: here.point(d, u, y + 3.4), colour: "#ff9c40", size: 2.8, power: 0.75 });
    water.push({ p: here.point(d, u, y + 3.4), colour: "#ff9a3a", size: 1.2, power: 0.7, forward: 1 });
  }
  // The tower: a glow around it, sparks on it, gold in the river
  for (const [y, size, power] of [[8, 27, 0.4], [24, 22, 0.4], [44, 16, 0.4], [64, 9, 0.7]]) list.push({ p: here.point(TOWER, 0, y), colour: "#ff9a3a", size, power, forward: -9 });
  sparks.forEach(([x, y, z]) => list.push({ p: here.point(TOWER, x, y, z), colour: "#fff4d0", size: 1.15, power: 1.6, twinkle: 0.05 + random() * 0.95, forward: 0.6 }));
  for (const [u, y, size, power] of [[-13, 7, 4, 0.6], [13, 7, 4, 0.6], [-8, 15, 4, 0.55], [8, 15, 4, 0.55], [0, 30, 4.4, 0.7], [0, 48, 3, 0.7], [0, 64, 2.2, 0.8]]) water.push({ p: here.point(TOWER, u, y), colour: "#ff9f3a", size, power, forward: 1.6 });
  list.push({ p: here.point(HILL.d, HILL.u, 34), colour: "#ffd9a8", size: 20, power: 0.3, forward: -8 });
  list.push({ p: here.point(LOUVRE, -23, 5), colour: "#ffb95a", size: 9, power: 0.45, forward: 2 }, { p: here.point(MILL, -21, 9), colour: "#ff3a4a", size: 11, power: 0.3, forward: 1 }, { p: here.point(WHEEL, -25, 17), colour: "#ff7fb0", size: 19, power: 0.24, forward: -2 });
  water.push({ p: here.point(MILL, -17, 8), colour: "#ff4a55", size: 3, power: 0.8, forward: 1.4 }, { p: here.point(WHEEL, -20, 16), colour: "#ff8fc0", size: 3.4, power: 0.7, forward: 1.5 }, { p: here.point(LOUVRE, -17, 5), colour: "#ffc060", size: 2.6, power: 0.7, forward: 1.2 });
  for (const [d, u] of LANTERNS) {
    list.push({ p: here.point(d, u, 0.7), colour: "#ff9a45", size: 1.7, power: 0.7, forward: 0.4 });
    water.push({ p: here.point(d, u, 1.6), colour: "#ff9a3a", size: 0.8, power: 0.7, forward: 0.8 });
  }
  list.push({ p: here.point(LIGHT, -17, 13), colour: "#ffd890", size: 5, power: 0.8, forward: 1 });
  water.push({ p: here.point(LIGHT, -17, 13), colour: "#ffd080", size: 1.6, power: 0.8, forward: 1.4 });
  return rooted(halos(list), mirrored(water));
}

/** Night over the Seine. */
export const region: Region = {
  id: "paris",
  sky: {
    top: "#0e1350", mid: "#2f3292", low: "#93559f", glow: "#6f78d8",
    sun: { bearing: -36, height: 10, size: 2.8, colour: "#fff6dc" },
    stars: 1, veil: 0.22,
    light: { colour: "#c4ccff", power: 1.7, bearing: 212, height: 48 },
    fill: { sky: "#98a2f4", ground: "#ff9f78", power: 1.7 },
    haze: [88, 196],
    water: { shallow: "#4253ae", deep: "#26348c", foam: "#8f9cf0" },
    skyline: {
      // Roofs and a few hills
      far: (t) => 0.4 + hills(t * 12, 5) * 1.6 + Math.round(noise(t * 90, 2) * 2) * 0.35,
      near: (t) => -1.6 + Math.round(noise(t * 140, 7) * 3) * 0.45,
      farColour: "#6a4a9a",
      nearColour: "#54408e",
    },
  },
  land: ({ d, u, x, z }) => {
    const out = Math.abs(u);
    const side = bank(d);
    const natural = smooth(MOUTH - 14, MOUTH + 14, d);
    if (d < MOUTH + 14 && out < 16) {
      // Stairs of stone down to the river. The world levels the middle: that is taken out again here.
      const want = out < 12.4 ? -1.7 : out < 14.4 ? 0.7 : 2.9;
      const k = Math.max(0.2, smooth(5.5, 15, out));
      const h = (want + 1.7 * (1 - k)) / k;
      if (!natural) return h;
      return lerp(h, -3, natural);
    }
    const town = 2.9 + upHill(d, u) * 22 + smooth(60, 110, out) * 3;
    const wild = Math.min(2.2, (out - side) * 0.22) + hills(x * 0.05, z * 0.05) * 1.1 + smooth(side + 10, side + 50, out) * 7;
    return lerp(town, wild, natural);
  },
  paint: ({ d, u }, _, __, out) => {
    const far = Math.abs(u);
    const wild = smooth(MOUTH - 16, MOUTH + 6, d);
    const green = Math.max(smooth(0.03, 0.3, upHill(d, u)), 1 - smooth(20, 34, Math.hypot((d - TOWER) * 0.8, Math.max(0, far - 24))));
    if (far < 17.5) out.a.copy(stone), out.b.copy(pale);
    else out.a.copy(street).lerp(park, green), out.b.copy(spark).lerp(leaf, green);
    out.specks = far < 17.5 ? 0.5 : 0.8 * (1 - green);
    out.tufts = green > 0.5 ? 0.6 : 0;
    if (wild) {
      out.a.lerp(shore, wild);
      out.b.lerp(reed, wild);
      out.specks *= 1 - wild;
      out.tufts = Math.max(out.tufts, wild * 0.6);
    }
  },
  props: {
    ...Object.fromEntries(["flats1", "flats2", "flats3"].flatMap((name) => [[name, { build: flats(name), most: 30, shadow: false }], [`${name}Lamps`, { build: flatLamps(name), most: 30, material: "glow" as const }]])),
    back: { build: flats("back1"), most: 230, shadow: false },
    backLamps: { build: flatLamps("back1"), most: 230, material: "glow" },
    cottage: { build: cottage, most: 90, shadow: false },
    cottageLamps: { build: cottageLamps, most: 90, material: "glow" },
    quay: { build: quay, most: 70, shadow: false },
    lamp: { build: lamp, most: 70, material: "glow" },
    tree: { build: plane, most: 130, material: "leafy", shadow: false },
    veil1: { build: () => veil(4), most: 90, shadow: false },
    veil2: { build: () => veil(9), most: 90, shadow: false },
    sail: { build: sail, most: 12, shadow: false },
    lantern: { build: lantern, most: 80, material: "glow" },
  },
  sights: {
    tower: () => shared(tower()),
    // After the tower, whose sparks it needs
    lights: nightLights,
    basilica: () => shared(basilica()),
    pyramid,
    moulin,
    wheel,
    arts: () => bridge(false),
    alexandre: () => bridge(true),
    cruise1: cruise,
    cruise2: cruise,
    liberty,
    lighthouse,
  },
  furnish: (tile) => {
    const { from, to, between, random, put, at, here: on, sight } = tile;
    sight("lights", from, 0);
    if (from < TOWER + 20) sight("tower", TOWER, 0, { y: 0 }, (o, t) => (o.getObjectByName("beacon")!.rotation.y = t * 0.55));
    if (from > 60 && from < HILL.d + 30) sight("basilica", HILL.d, HILL.u, { y: 26.5, turn: 0.28, size: 1.1 });

    // The clouds the plane falls through: a ragged ceiling with a hole in it
    if (from < 96) {
      for (let i = 0; i < 26; i++) {
        const d = between(from - 6, to);
        const thin = smooth(10, 90, d);
        if (random() < thin) continue;
        const size = between(1.6, 3.4) * (1 - thin * 0.4);
        const u = between(9 + size * 3.2, 78) * (random() < 0.5 ? -1 : 1);
        put(random() < 0.5 ? "veil1" : "veil2", d, u, { size, stretch: between(0.75, 1), y: between(23, 28) - thin * 4 });
      }
      // The brink goes on tumbling on this side of the border.
      for (let d = from; d < Math.min(to, 22); d += 3.2) for (let u = -13; u <= 13; u += 4.6) {
        const [a, b] = [d + between(-1, 1), u + between(-1.6, 1.6)];
        if (at(a, b).y > 1.5) put(random() < 0.5 ? "veil1" : "veil2", a, b, { size: between(1, 1.4), y: at(a, b).y - 0.3, stretch: 0.9 });
      }
    }
    // Wisps right beside the plane, for the speed
    for (const [d, u, y, size] of [[44, -10.5, 29, 1.5], [52, 11.5, 27, 1.8], [62, -12.5, 25.5, 2], [70, 11, 22, 1.4], [82, -12, 19, 1.3], [92, 13, 17, 1.1]]) if (on(d)) put("veil1", d, u, { size, y, stretch: 0.7 });

    if (from < MOUTH) {
      for (let d = from + 4; d < Math.min(to, MOUTH); d += 8) for (const turn of [0, Math.PI]) put("quay", d, 0, { turn, y: 0 });
      for (const [d, side] of POSTS) if (on(d)) put("lamp", d, side * 14.3, { y: 3.6, turn: 0 });
      for (let i = 0; i < 3; i++) {
        for (const side of [-1, 1]) {
          const d = from + 5.33 + i * 10.67;
          if (d > MOUTH - 6) continue;
          if (random() < 0.65 && BRIDGES.every((b) => Math.abs(b.d - d) > 4) && Math.abs(d - TOWER) > 18 && (side > 0 || Math.abs(d + 2 - MILL) > 10)) put("tree", d + 2, side * 12.9, { size: between(0.75, 1), y: 0.85 });
          if (!open(d, side)) {
            const name = `flats${1 + Math.floor(random() * 3)}`;
            const options = { turn: (-side * Math.PI) / 2, stretch: between(0.92, 1.16), y: 2.9 };
            put(name, d, side * 21.6, { ...options, tint: ["#ffffff", "#ffe6e2", "#f2ecff", "#fff2d8"][Math.floor(random() * 4)] });
            put(`${name}Lamps`, d, side * 21.6, options);
          }
          // The town behind, for whoever falls out of the sky
          [35, 50, 68].forEach((u, row) => {
            const place = side * (u + between(-1, 1));
            if (Math.abs(d - TOWER) < 24 && row < 1) return;
            if (upHill(d, place) > 0.02 || (side < 0 && d > LOUVRE - 14 && d < LOUVRE + 14 && row === 0 && i === 1)) return;
            const options = { turn: (-side * Math.PI) / 2 + between(-0.12, 0.12), stretch: between(0.8, 1.1) };
            put("back", d, place, { ...options, tint: ["#ffffff", "#ffe2dc", "#e6e2ff"][Math.floor(random() * 3)] });
            put("backLamps", d, place, options);
          });
        }
      }
      // Montmartre
      for (let i = 0; i < 30; i++) {
        const [d, u] = [between(from, to), between(-94, -24)];
        const up = upHill(d, u);
        if (up < 0.06 || up > 0.9) continue;
        if (random() < 0.62) {
          const options = { size: between(0.9, 1.3), turn: 0.6 + between(-0.4, 0.4) };
          put("cottage", d, u, { ...options, tint: ["#ffffff", "#ffe0d0", "#e8e2ff"][i % 3] });
          put("cottageLamps", d, u, options);
        } else put("tree", d, u, { size: between(0.9, 1.4) });
      }
      // The gardens at the feet of the tower
      for (let i = 0; i < 16; i++) {
        const [d, u] = [between(from, to), between(19, 44) * (random() < 0.5 ? -1 : 1)];
        if (Math.abs(d - TOWER) < 30 && Math.hypot(d - TOWER, Math.abs(u) - 13.5) > 9 && Math.abs(u) < 31) put("tree", d, u, { size: between(0.9, 1.35) });
      }
    } else {
      for (let i = 0; i < 18; i++) {
        const d = between(from, to);
        const u = (bank(d) + 3 + random() ** 1.8 * 40) * (random() < 0.5 ? -1 : 1);
        if (at(d, u).y < SEA + 0.7) continue;
        if (random() < 0.3) {
          const options = { size: between(0.9, 1.2), turn: between(-0.6, 0.6) };
          put("cottage", d, u, options);
          put("cottageLamps", d, u, options);
        } else put("tree", d, u, { size: between(0.8, 1.3), stretch: between(1, 1.4) });
      }
      for (let i = 0; i < 3; i++) put("sail", between(from, to), between(9, 30) * (random() < 0.5 ? -1 : 1), { y: SEA, size: between(0.9, 1.2), turn: between(-0.9, 0.9) });
    }

    for (const [d, u] of LANTERNS) if (on(d)) put("lantern", d, u, { y: SEA, size: between(0.9, 1.2) });

    for (const { d, name } of BRIDGES) if (on(d)) {
      sight(name, d, 0, { y: 0 });
      for (const [u, y] of bridgeLamps) put("lamp", d, u, { y, turn: 0 });
    }
    if (on(LOUVRE)) sight("pyramid", LOUVRE, -23, { y: 2.9, turn: 0.35 });
    if (on(MILL)) sight("moulin", MILL, -23.5, { y: 2.9, turn: 0.75 }, (o, t) => {
      o.getObjectByName("sails")!.rotation.z = t * 0.7;
      o.getObjectByName("dancers")!.position.y = Math.abs(Math.sin(t * 5)) * 0.35;
    });
    if (on(WHEEL)) sight("wheel", WHEEL, -25, { y: 2.9, turn: 0.25 }, turnWheel);
    if (on(STATUE)) sight("liberty", STATUE, 9.6, { y: 0, turn: -0.25 });
    if (on(LIGHT)) sight("lighthouse", LIGHT, -17, { y: SEA }, (o, t) => (o.getObjectByName("beacon")!.rotation.y = -t * 0.8));
    // Two dinner cruises on their way up and down the river
    for (const [name, d0, side, way] of [["cruise1", 176, -1, 1], ["cruise2", 338, 1, -1]] as const) if (on(d0)) sight(name, d0, side * 8.3, { y: SEA }, (o, t) => {
      here.set(o, d0 + way * (((t * 1.4) % 30) - 15), side * 8.3, SEA + Math.sin(t * 1.3) * 0.05, way > 0 ? 0 : Math.PI);
      o.rotation.z = Math.sin(t * 0.9) * 0.025;
      o.getObjectByName("dance")!.position.y = Math.abs(Math.sin(t * 4.2)) * 0.28;
    });
  },
};
