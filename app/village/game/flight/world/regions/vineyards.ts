import * as THREE from "three";
import { Build, seeded } from "../../../kit";
import { clump, join, leaves } from "../../../shapes";
import { SEA } from "../../course";
import { hills, noise, smooth } from "../noise";
import type { Region } from "../types";
import { block, pearl, tube } from "./bay-kit";
import { BRIDGE, CHATEAU, drive, field, land, planted, road, stretch, STRETCH, VILLAGE, wet } from "./vineyards-map";
import { barrels, bridge, castle, castleSign, deuche, farm, lunch, montgolfier, poplar, rattle, sheep, tasting, townSign, tractor, village, vine } from "./vineyards-sights";

const c = (hex: string) => new THREE.Color(hex);
const FIELDS = {
  vines: [c("#d3dd8a"), c("#83b257")],
  poppies: [c("#a9d873"), c("#93c964")],
  meadow: [c("#abdb78"), c("#8bc866")],
  wheat: [c("#f0d27c"), c("#dfb85e")],
};
const [sand, damp, haze, straw, verge] = ["#ffe9bd", "#e6cc97", "#eef3e6", "#e8d08a", "#b9de82"].map(c);
const bloom = new THREE.SphereGeometry(1, 8, 4);
/** Rows stand this far apart, right on the dark lines painted by the ground. */
const ROW = 3.2;

/** Early morning in wine country: mist, gold stone and rows of vines as far as anyone can see. */
export const region: Region = {
  id: "vineyards",
  sky: {
    top: "#5aaeea", mid: "#c4e4f2", low: "#fff0d4", glow: "#ffe0a2",
    sun: { bearing: 38, height: 21, size: 2.8, colour: "#fffbe6" },
    stars: 0, veil: 0.55,
    light: { colour: "#fff0cf", power: 2.45, bearing: 212, height: 42 },
    fill: { sky: "#f8f6f0", ground: "#d9d49a", power: 1.85 },
    haze: [68, 185],
    water: { shallow: "#9fe8d6", deep: "#4bb4c4", foam: "#ffffff" },
    skyline: { far: (t) => 2.6 + hills(t * 15, 3) * 2.6, near: (t) => 0.4 + hills(t * 24, 9) * 2.4, farColour: "#a9c4d8", nearColour: "#b4cfae" },
  },
  land,
  paint: ({ d, u, x, z, floor }, h, _, out) => {
    const { kind, edge } = field(d, u);
    const [a, b] = FIELDS[kind];
    const away = Math.abs(u);
    // The two sides of the way meet in the middle, and a track runs between one field and the next.
    const inField = smooth(-0.5, 2, edge);
    const patch = hills(x * 0.05, z * 0.05, 2);
    out.a.copy(verge).lerp(a, inField);
    out.b.copy(FIELDS.meadow[1]).lerp(b, inField);
    if (kind === "vines") out.rows = inField * (0.55 + 0.35 * smooth(5, 9, away)) * (away > 44 && noise(x * 0.02 + 9, z * 0.02) > 0 ? -1 : 1);
    else if (kind === "wheat") out.rows = inField * 0.35;
    out.tufts = (1 - Math.min(1, Math.abs(out.rows) * 2 + out.specks)) * 0.7;
    out.a.multiplyScalar(1 + patch * 0.09);
    // Pale in the hollows, and dry towards Provence.
    const low = smooth(1.5, -4.5, h - floor) * (1 - d / 460);
    out.a.lerp(haze, low * 0.55);
    out.b.lerp(haze, low * 0.45);
    const dry = smooth(300, 384, d);
    out.a.lerp(straw, dry * 0.75);
    out.b.lerp(FIELDS.wheat[1], dry * 0.35);
    // Beaches: the bay at one end, the river in the middle.
    const shore = Math.max(1 - smooth(3, 13, d + noise(x * 0.2, z * 0.2) * 5), 1 - smooth(0.3, 1.5, h - SEA));
    out.a.lerp(sand, shore);
    out.b.lerp(damp, shore);
    out.rows *= 1 - shore;
    out.tufts *= 1 - shore;
    out.specks = Math.max(out.specks * (1 - shore), shore * 0.4);
  },
  props: {
    vine: { build: vine, most: 900, shadow: false },
    rose: {
      build: () => {
        const top = clump([[0, 0.5, 0, 0.42], [0.28, 0.34, 0.1, 0.3], [-0.28, 0.36, -0.05, 0.3]], { detail: 1, low: "#4a8f4c", high: "#9ccf68", dark: "#356f45", core: [0, 0.3, 0], flat: 0 });
        const b = new Build();
        for (const [x, y, z] of [[0.1, 0.9, 0.2], [-0.25, 0.7, 0.28], [0.35, 0.62, 0.3], [0, 0.6, 0.42], [-0.4, 0.55, 0]]) b.add(pearl, "#ff6f8c", { p: [x, y, z], s: 0.14, to: "#ffb0c0" });
        return join(top, b.merge());
      },
      most: 150, shadow: false,
    },
    poplar: { build: () => poplar(3), most: 90, material: "leafy" },
    tree: {
      build: () => {
        const crown = clump([[0, 2.6, 0, 1.1], [0.9, 2.1, 0.3, 0.85], [-0.9, 2.2, 0.1, 0.85], [0.1, 2, 0.9, 0.8], [0, 2.1, -0.9, 0.8], [0.4, 3.2, 0.2, 0.7]], { detail: 3, low: "#4a9a54", high: "#c0e276", dark: "#357a50", core: [0, 2.3, 0], soft: 0.25 });
        return join(new Build().add(tube(0.17, 0.3, 1.9, 7), "#7f573e", { p: [0, 0.8, 0], to: "#ad7d58" }).merge(), crown, leaves(crown, 16, 0.24, ["#d4ec8a", "#94cc62"], seeded(8)));
      },
      most: 100, material: "leafy",
    },
    cypress: { build: () => poplar(9).scale(0.62, 0.72, 0.62), most: 60, material: "leafy", shadow: false },
    poppy: {
      build: () => {
        const b = new Build();
        for (const [x, z, h] of [[0, 0, 0.6], [0.42, 0.24, 0.46], [-0.36, 0.3, 0.52], [-0.1, -0.42, 0.44]]) {
          b.add(tube(0.02, 0.03, h, 3), "#5f9f4a", { p: [x, h / 2, z] });
          b.add(bloom, "#f2553f", { p: [x, h, z], s: [0.2, 0.15, 0.2], to: "#ff9a7c" });
        }
        return b.merge();
      },
      most: 330, material: "leafy", shadow: false,
    },
    bale: { build: () => new Build().add(tube(0.95, 0.95, 1.3, 14), "#e2b65a", { p: [0, 0.9, 0], r: [0, 0, Math.PI / 2], to: "#ffe49a" }).add(tube(0.5, 0.5, 1.34, 10), "#f3cf7c", { p: [0, 0.9, 0], r: [0, 0, Math.PI / 2] }).merge(), most: 40, shadow: false },
    barrels: { build: barrels, most: 12, shadow: false },
    sheep: { build: sheep, most: 40 },
    farm: { build: farm, most: 8, shadow: false },
    wall: {
      build: () => {
        const b = new Build();
        for (let i = 0; i < 9; i++) b.add(block, i % 2 ? "#ecd0a0" : "#dcb988", { p: [0.05 * (i % 3), 0.3 + (i % 2) * 0.05, -1.8 + i * 0.45], r: [0, noise(i, 4) * 0.2, 0], s: [0.5, 0.85, 0.44], to: "#fff0d0" });
        return b.merge();
      },
      most: 60, shadow: false,
    },
    teal: { build: () => montgolfier(["#4fc3b8", "#fffaf0"]), most: 8, shadow: false },
    lilac: { build: () => montgolfier(["#b9a6f0", "#ffd878"]), most: 8, shadow: false },
    coral: { build: () => montgolfier(["#ffb35c", "#fffaf0", "#ff9fb6", "#fffaf0"]), most: 8, shadow: false },
  },
  sights: { ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`way${i}`, () => stretch(i)])), village, townSign, tasting, bridge, castle, castleSign, lunch, tractor, deuche },
  furnish: (tile) => {
    const { from, to, put, between, random, here, at } = tile;
    // Roads are two tiles long, and belong to the second.
    const n = Math.floor(from / STRETCH);
    if ((from + 32) % STRETCH === 0) tile.sight(`way${n}`, (n + 0.5) * STRETCH, 0, { y: 0 });

    const one = (name: string, d: number, u: number, turn = 0, y?: number) => here(d) && tile.sight(name, d, u, { turn, y });
    one("tasting", 74, 11.8, -0.12);
    one("townSign", 124, 11.4, -0.12);
    one("village", VILLAGE[0], VILLAGE[1], 0.5);
    one("bridge", BRIDGE, -19.8, 0, SEA + 0.1);
    one("castleSign", 292, -13.2, 0.14);
    if (here(CHATEAU[0])) tile.sight("castle", CHATEAU[0], CHATEAU[1], { turn: 0.36, size: 1.14 });
    one("lunch", 372, -10.8, 0.05);
    if (here(98)) tile.sight("tractor", 98, road(98), {}, drive(98, 0.9));
    if (here(238)) {
      const go = drive(238, 1.6);
      tile.sight("deuche", 238, road(238), {}, (o, time) => (go(o, time), rattle(o, time)));
    }

    // The rows
    for (const side of [-1, 1]) {
      for (let k = 0; k < 9; k++) {
        const u = side * (8 + k * ROW);
        let before = false;
        for (let d = from + 2; d < to; d += 4) {
          const now = planted(d, u) && planted(d - 2, u) && planted(d + 2, u);
          if (now) {
            const slope = Math.atan2(at(d + 2, u).y - at(d - 2, u).y, 4);
            put("vine", d, u, { turn: 0, tilt: [slope, 0], stretch: 1 + noise(d, u) * 0.12, tint: d > 330 ? "#fff0c0" : undefined });
          }
          if (now && !before && k < 2 && d > from + 3) put("rose", d - 2.6, u);
          before = now;
        }
      }
    }
    // Poplars: an avenue before the river, then a line along the right.
    for (let d = Math.ceil(from / 7) * 7; d < to; d += 7) {
      if (d > 196 && d < 228) for (const side of [-1, 1]) put("poplar", d, side * 13.4, { size: between(0.86, 1.05) });
      else if (d >= 228 && d < 306) put("poplar", d, 14.2, { size: between(0.86, 1.05) });
      if (d > 334 && (d < 356 || d % 2 === 0)) put("cypress", d + 2, (d % 2 ? -1 : 1) * between(11, 14), { size: between(0.85, 1.15) });
    }
    const some = (list: [name: string, d: number, u: number, size?: number, turn?: number][]) => list.forEach(([name, d, u, size = 1, turn]) => here(d) && put(name, d, u, { size, turn }));
    some([
      ["farm", 40, 40, 1.1, -0.4], ["farm", 84, -38, 1.1, 0.5], ["farm", 132, 44, 1.2, -0.4], ["farm", 228, 40, 1.1, -0.5], ["farm", 276, -42, 1.1, 0.5], ["farm", 372, 30, 1.1, -0.4],
      ["barrels", 52, -10.4, 1, 0.4], ["barrels", 96, 10.2, 1, -0.3], ["barrels", 142, 10.4, 1, -0.6], ["barrels", 196, 10.8, 1, 0.2], ["barrels", 308, -12.4, 1.1, 0.8], ["barrels", 308, 10.4, 1, -0.4],
    ]);
    // Up early, all three companies of them
    for (const [name, d, u, y, size] of [["coral", 70, -26, 24, 1], ["teal", 116, -44, 30, 1.1], ["lilac", 150, 26, 33, 1], ["coral", 206, 24, 27, 0.9], ["lilac", 226, -34, 25, 1], ["teal", 262, 20, 31, 1], ["coral", 300, -46, 33, 1.1], ["teal", 350, -14, 28, 0.9], ["lilac", 372, 28, 26, 1]] as const) if (here(d)) put(name, d, u, { y, size });

    for (let i = 0; i < 22; i++) {
      const [d, u] = [between(from, to), between(12, 88) * (random() < 0.5 ? -1 : 1)];
      if (d < 6 || wet(d, u) < 9 || Math.abs(u - road(d)) < 4 || Math.hypot(d - VILLAGE[0], u - VILLAGE[1]) < 18 || Math.hypot(d - CHATEAU[0], u - CHATEAU[1]) < 20) continue;
      const { kind, edge } = field(d, u);
      const away = Math.abs(u);
      if (away > 38 ? i % 2 : edge < 2.6 && away > 15) put(d > 330 && i % 3 ? "cypress" : "tree", d, u, { size: between(0.8, 1.4) });
      else if (kind === "meadow" && away < 44) put("sheep", d, u, { size: between(0.95, 1.2) });
      else if (kind === "wheat" && away < 44 && i % 2) put("bale", d, u);
    }
    // Poppies in drifts, right across the way
    if (to > 52 && from < 96) for (let i = 0; i < 110; i++) {
      const [d, u] = [between(from, to), between(-30, 30)];
      if (field(d, u).kind === "poppies" && field(d, u).edge > 1 && Math.abs(u - road(d)) > 2.2 && noise(d * 0.13, u * 0.13) > -0.25) put("poppy", d, u, { size: between(0.8, 1.35) });
    }
    if (from >= 320) for (let d = from + 2; d < to; d += 4.1) if (d < 380) put("wall", d, 12.2 + noise(d * 0.1, 3), { turn: 0 });

  },
};
