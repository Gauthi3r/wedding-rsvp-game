import * as THREE from "three";
import { Build, seeded } from "../../../kit";
import { clump, join, leaves } from "../../../shapes";
import { SEA } from "../../course";
import { hills, noise, smooth } from "../noise";
import type { Region } from "../types";
import { ball, block, cone, crag, guest, hoop, hull, inside, parasol, pearl, pipe, sheet, small, tube } from "./bay-kit";
import { arch, bottle, cake, dolphins, gantry, harbour, lighthouse, lost, moveBottle, moveDolphins, moveWhale, openBar, singles, whale } from "./bay-sights";

const grass = [new THREE.Color("#9ed873"), new THREE.Color("#7cc262")];
const sand = [new THREE.Color("#ffeac0"), new THREE.Color("#f4d49c")];
const rock = [new THREE.Color("#fbe6c6"), new THREE.Color("#e8c39a")];

// Where the big things are: distance, and side.
const CAKE = [150, -20.5];
const BOTTLE = [212, -21];
const ARCH = 246;
const WHALE = [232, -13.5];
const LIGHT = [302, 16.5];
const PORT = [290, -22];

const SHADES = ["#ff9fb6", "#8fdccf", "#ffd878"];

/** How far from the way the cliffs stand on each side: out of sight at first, then closing in on the arch. */
const west = (d: number) => 105 - smooth(95, 180, d) * 58 - smooth(180, 238, d) * 25 + smooth(250, 268, d) * 21 - smooth(296, 316, d) * 30;
const east = (d: number) => 110 - smooth(110, 200, d) * 56 - smooth(205, 285, d) * 26 - smooth(296, 316, d) * 12;
/** A flat island with a beach all round it. */
const isle = (d: number, u: number, [D, U]: number[], r: number, top = 0.75) => Math.min(top, (r - Math.hypot(d - D, u - U)) * 0.34 + 0.2);

const buoy = (low: string, high: string) =>
  new Build().add(small, low, { p: [0, 0.1, 0], s: [0.62, 0.42, 0.62], to: high }).add(tube(0.09, 0.3, 1.5, 8), "#fffaf0", { p: [0, 0.95, 0] }).add(tube(0.15, 0.21, 0.4, 8), low, { p: [0, 1, 0] }).add(small, "#ffe48a", { p: [0, 1.8, 0], s: 0.2 }).merge();

/** Table-topped headlands that drop straight into the sea, 0 to 1. */
const cape = (t: number, size: number, seed: number) => 0.18 + smooth(-0.25, -0.05, noise(t * size, seed)) * 0.42 + smooth(0.12, 0.3, noise(t * size * 1.7, seed + 4)) * 0.3 + hills(t * size * 3, seed) * 0.12;
/** How far a direction is from the sunrise. */
const open = (t: number, from: number, to: number) => smooth(from, to, Math.abs(((t - 0.215 + 1.5) % 1) - 0.5));

/** Sunrise over warm water, the morning after: islets, pale cliffs, and what is left of the party. */
export const region: Region = {
  id: "bay",
  sky: {
    top: "#79b9ea", mid: "#ffdcc0", low: "#ffc7a0", glow: "#ff9e62",
    sun: { bearing: 5, height: 5.5, size: 3.1, colour: "#fff6d8" },
    stars: 0, veil: 0.6,
    light: { colour: "#ffe6c2", power: 2.35, bearing: 205, height: 40 },
    fill: { sky: "#fff0e4", ground: "#d5cbb8", power: 1.85 },
    haze: [75, 195],
    water: { shallow: "#93f0e0", deep: "#2b9fc6", foam: "#ffffff" },
    // Headlands one behind the other, left open where the sun comes up.
    skyline: {
      far: (t) => -2 + cape(t, 13, 2) * open(t, 0.03, 0.08) * 5.4,
      near: (t) => -3.6 + cape(t, 21, 8) * open(t, 0.07, 0.13) * 5.2,
      farColour: "#e3a3a0", nearColour: "#b98aa6",
    },
  },
  land: ({ u, x, z, d }) => {
    const seabed = -1.75 + noise(x * 0.045, z * 0.045) * 0.95;
    const inland = Math.abs(u) - (u < 0 ? west(d) : east(d)) + noise(x * 0.07, z * 0.07) * 4.5;
    const top = 5.5 + noise(x * 0.03, z * 0.03) * 3.5 + smooth(300, 318, d) * -3.5;
    const coast = inland < 0 ? Math.max(-3, inland * 0.24) : Math.min(0.7, inland * 0.3) + smooth(2.5, 8.5, inland) * top + hills(x * 0.12, z * 0.12, 2) * 0.5 * smooth(6, 14, inland);
    return Math.max(seabed, coast, isle(d, u, CAKE, 10.2), isle(d, u, BOTTLE, 8), isle(d, u, LIGHT, 7.5, 1.2), isle(d, u, [268, 12.5], 2.4, 0.4), SEA - 1.6 + smooth(291, 306, d + noise(x * 0.15, z * 0.15) * 2) * 2.1);
  },
  paint: ({ x, z }, h, slope, out) => {
    const up = h - SEA;
    const wild = smooth(1.6, 2.6, up + noise(x * 0.3, z * 0.3) * 0.7) * (1 - smooth(0.22, 0.36, slope));
    const cliff = smooth(0.2, 0.34, slope);
    out.a.copy(sand[0]).lerp(rock[0], cliff).lerp(grass[0], wild);
    out.b.copy(sand[1]).lerp(rock[1], cliff).lerp(grass[1], wild);
    out.tufts = wild * 0.85;
    out.specks = (1 - wild) * 0.45;
  },
  props: {
    pine: { build: () => parasol(5, 3.4, 1.7, { detail: 1, dabs: 14 }), most: 96 },
    stack: { build: () => join(crag(5, 5, 9.5, { around: 20 }), parasol(9, 3.2, 1.6, { detail: 1, dabs: 12 }).translate(-1.2, 9.2, 0.6), parasol(14, 2.6, 1.35, { detail: 1, dabs: 10 }).translate(1.6, 9.3, -0.6)), most: 26 },
    needle: { build: () => join(crag(17, 2.9, 8, { around: 16, taper: 0.45 }), crag(19, 2.4, 3.4, { around: 14, x: 2.8, z: 1 })), most: 26, shadow: false },
    islet: { build: () => join(crag(31, 4.6, 2.6, { around: 20, long: 0.8 }), parasol(3, 3.4, 1.7, { detail: 1, dabs: 14 }).translate(-0.8, 2.3, 0), parasol(28, 2.2, 1.2, { detail: 1, dabs: 10 }).translate(1.7, 2.2, 0.5)), most: 14, shadow: false },
    stone: { build: () => crag(41, 1.4, 1.3, { around: 12, green: 0 }), most: 60, shadow: false },
    bush: {
      build: () => {
        const c = clump([[0, 0.3, 0, 0.55], [-0.5, 0.18, 0.1, 0.42], [0.5, 0.2, 0.05, 0.44]], { detail: 2, low: "#5a9a58", high: "#b5dc7c", dark: "#3d7a56", core: [0, 0.15, 0], flat: -0.1 });
        return join(c, leaves(c, 8, 0.16, ["#c4e68a", "#e9d27a"], seeded(5)));
      },
      most: 150, material: "leafy", shadow: false,
    },
    sail: {
      build: () => {
        const b = new Build().add(tube(0.06, 0.09, 6.4, 6), "#a9713f", { p: [0, 3.5, 0.35] }).add(tube(0.05, 0.05, 2.7, 5), "#a9713f", { p: [0, 1.15, -0.95], r: [Math.PI / 2, 0, 0] });
        const main = sheet(5, 3, (u, v) => [Math.sin(u * Math.PI) * 0.4 * (1 - v), 1.3 + v * 5, 0.25 - u * 2.6 * (1 - v * 0.96)], (_, v) => (v > 0.36 && v < 0.7 ? "#ffb3a6" : "#fffaf0"));
        const jib = sheet(4, 2, (u, v) => [Math.sin(u * Math.PI) * 0.35 * (1 - v), 1 + v * 4.7, 0.5 + (1 - u) * 1.9 * (1 - v * 0.98)], () => "#fff2dc");
        return join(hull(1.6, 0.85, 5, "#fffaf0", "#ef6a52"), b.merge(), main, jib);
      },
      most: 16, shadow: false,
    },
    boat: {
      build: () => {
        const b = new Build().add(block, "#fffaf0", { p: [0, 1.15, -0.4], s: [0.85, 1, 1], to: "#ffffff" }).add(block, "#ffb877", { p: [0, 1.72, -0.35], s: [1.1, 0.12, 1.35] }).add(block, "#6d93aa", { p: [0, 1.3, 0.12], s: [0.6, 0.36, 0.04] }).add(tube(0.04, 0.05, 1.9, 5), "#a9713f", { p: [0, 1.6, 0.9] });
        b.add(hoop(0.24, 0.08, 12), "#ff6a58", { p: [0.46, 1.1, -0.4], r: [0, Math.PI / 2, 0] });
        return join(hull(1.6, 0.8, 4, "#ffffff"), b.merge());
      },
      most: 12, shadow: false,
    },
    // Asleep on what was left by the pool
    flamingo: {
      build: () => {
        const b = new Build();
        b.add(hoop(0.95, 0.32, 18), "#ff8fb3", { p: [0, 0.12, 0], r: [Math.PI / 2, 0, 0], to: "#ffc1d4" }).add(pipe([[0, 0.2, 1.15], [0, 1, 1.55], [0, 1.75, 1.2], [0, 1.95, 1.55]], 0.17, 9, 7), "#ff8fb3").add(ball, "#ff8fb3", { p: [0, 1.98, 1.58], s: [0.25, 0.24, 0.3] }).add(cone, "#fff3e0", { p: [0, 1.86, 1.94], r: [2.1, 0, 0], s: [0.13, 0.42, 0.13] });
        const who = inside(b, 0, 0.05, -0.15, 0);
        guest(who, "#fff1e0", "sharp", { suit: "#2f3f72", arms: 1.4 });
        who(small, "#ef5a48", { p: [0, 0.74, 0.3], s: [0.17, 0.09, 0.07] });
        return b.merge();
      },
      most: 6, shadow: false,
    },
    lilo: {
      build: () => {
        const b = new Build();
        for (let i = 0; i < 5; i++) b.add(tube(0.21, 0.21, 2.9, 8), i % 2 ? "#fffaf0" : "#ffc83d", { p: [-0.8 + i * 0.4, 0.12, 0], r: [Math.PI / 2, 0, 0] });
        // Flat on their back, bouquet still in hand
        b.add(ball, "#c08a5c", { p: [0, 0.62, 0.72], s: [0.52, 0.42, 0.5] }).add(ball, "#fffaf0", { p: [0, 0.5, -0.1], s: [0.42, 0.3, 0.62] });
        for (const x of [-1, 1]) b.add(small, "#c08a5c", { p: [x * 0.42, 0.66, 1.06], s: 0.17 }).add(small, "#3b3452", { p: [x * 0.2, 0.98, 0.62], s: [0.2, 0.09, 0.15] }).add(tube(0.1, 0.1, 0.6, 6), "#c08a5c", { p: [x * 0.2, 0.42, -0.85], r: [Math.PI / 2, 0, 0] }).add(tube(0.09, 0.09, 0.7, 6), "#c08a5c", { p: [x * 0.6, 0.38, 0.1], r: [1.5, 0, x * 0.3] });
        for (let i = 0; i < 6; i++) b.add(pearl, ["#ff7f9f", "#fffaf0", "#ffd24a"][i % 3], { p: [0.9 + Math.cos(i) * 0.17, 0.48 + (i % 2) * 0.12, 0.1 + Math.sin(i) * 0.17], s: 0.14 });
        return b.merge();
      },
      most: 6, shadow: false,
    },
    // It was told that a tie was enough.
    fin: {
      build: () => {
        const b = new Build().add(cone, "#6f8fae", { p: [0, 0.55, 0], r: [-0.38, 0, 0], s: [0.16, 1.7, 0.7], to: "#9dbad2" });
        b.add(tube(0.3, 0.27, 0.5, 12), "#3b3863", { p: [0, 1.62, -0.36], r: [-0.12, 0, 0.1] }).add(tube(0.48, 0.48, 0.06, 14), "#3b3863", { p: [0, 1.38, -0.33], r: [-0.12, 0, 0.1] }).add(tube(0.31, 0.3, 0.12, 12), "#ef5a48", { p: [0, 1.47, -0.34], r: [-0.12, 0, 0.1] });
        return b.merge();
      },
      most: 3, shadow: false,
    },
    red: { build: () => buoy("#ef5a48", "#ff8a6b"), most: 7, shadow: false },
    green: { build: () => buoy("#3fae86", "#7fd6a8"), most: 7, shadow: false },
    shade: {
      build: () => new Build().add(tube(0.05, 0.05, 2, 5), "#a9713f", { p: [0, 1, 0] }).add(new THREE.ConeGeometry(1.3, 0.62, 10), "#ffffff", { p: [0, 2.1, 0] }).add(block, "#fffaf0", { p: [1.1, 0.06, 0.2], s: [0.8, 0.08, 1.7] }).merge(),
      most: 24, shadow: false,
    },
  },
  sights: { cake, bottle, arch, lighthouse, harbour, gantry, singles, lost, openBar, dolphins, whale },
  furnish: (tile) => {
    const { from, to, put, between, random, here } = tile;
    const sea = { y: SEA };
    const one = (name: string, d: number, u: number, turn = 0, move?: (o: THREE.Object3D, t: number) => void, y = SEA) => here(d) && tile.sight(name, d, u, { y, turn }, move);
    one("openBar", 216, 11, -0.45);
    one("cake", CAKE[0], CAKE[1], 0.25, undefined, SEA + 0.5);
    one("singles", 176, -10.6, 0.12);
    one("gantry", 196, 0);
    one("bottle", BOTTLE[0], BOTTLE[1], 0, moveBottle, SEA + 0.3);
    one("whale", WHALE[0], WHALE[1], 0.7, moveWhale);
    one("arch", ARCH, 0);
    one("lost", 268, 11.4, -0.15);
    one("harbour", PORT[0], PORT[1], 0.2);
    one("lighthouse", LIGHT[0], LIGHT[1]);
    one("dolphins", 124, -13, Math.PI, moveDolphins);

    const some = (list: [name: string, d: number, u: number, turn: number, size?: number, tint?: string][]) =>
      list.forEach(([name, d, u, turn, size = 1, tint]) => here(d) && put(name, d, u, { ...sea, turn, size, tint }));
    some([
      ["sail", 22, -14, 2.2], ["sail", 48, 30, 1, 1.3, "#ffe3c4"], ["sail", 128, -46, 2, 1.6, "#ffd9d0"], ["sail", 138, 15, 2.5, 1.1], ["sail", 176, -34, 0.8, 1.4, "#fff0c4"], ["sail", 214, -36, 2.4, 1.2], ["sail", 236, 34, 1.9, 1.3, "#d9f0ff"], ["sail", 252, 21, 2.7, 1.1],
      ["boat", 16, 13, 2.6, 1, "#ffd9a8"], ["boat", 110, -24, 1.2, 1.1, "#a9d8f0"], ["boat", 168, -11, 2.6, 1, "#ffc2b0"], ["boat", 258, -14.5, 0.6, 1, "#b9e6d4"], ["boat", 272, -9.5, 2.9, 1, "#ffe09a"],
      ["flamingo", 112, -8.6, 0.3], ["lilo", 118, -13.5, 0.6], ["flamingo", 150, 8.8, -0.4], ["lilo", 138, 9.2, 0.8], ["flamingo", 232, 9.5, -0.6], ["lilo", 284, 8.6, 0.4], ["lilo", 30, 9.5, -0.5],
      ["fin", 140, -8.8, 0.5, 1.1], ["fin", 212, 9.4, -0.9],
      ["islet", 4, -20, 0.4, 1.2], ["islet", 30, 26, 2, 1], ["islet", 186, 24, 1, 1.15], ["needle", 112, -42, 0, 1.3], ["stack", 128, -33, 1.2, 0.85], ["needle", 160, 34, 1, 1.2], ["stack", 124, -62, 2, 1.7], ["stack", 60, -58, 0.5, 1.5], ["stack", 150, 52, 3, 1.5], ["stack", 176, -54, 0.4, 1.5], ["needle", 226, 15.5, 2, 0.6], ["needle", 256, -20, 0.7, 0.75],
    ]);
    // The first umbrellas of the day
    ([[310, -12, 0], [313, -16.5, 1], [317, -11, 2], [312, 11.5, 2], [317, 9.6, 0], [316, 15, 1], [309, 17, 0]] as const).forEach(([d, u, c]) => here(d) && put("shade", d, u, { size: 1.25, tint: SHADES[c] }));
    // Red and green lead out of the port, as they should.
    for (const d of [20, 108, 164, 238, 262, 284]) if (here(d)) for (const side of [-1, 1]) put(side < 0 ? "red" : "green", d, side * 7.6, sea);

    // Cliffs stand along the edge of the land, and pines on top of it.
    for (const side of [-1, 1]) {
      const edge = side < 0 ? west : east;
      for (let d = from + 3; d < to; d += 11) {
        const u = edge(d) + between(0, 4);
        if (u > 78 || d > 300 || (side < 0 && d > 262) || (side > 0 && d > 278)) continue;
        put(random() < 0.68 ? "stack" : "needle", d + between(-2, 2), side * u, { ...sea, size: between(0.8, 1.25) * (0.7 + u / 90) });
      }
    }
    for (let i = 0; i < 26; i++) {
      const [d, u] = [between(from, to), between(13, 74) * (random() < 0.5 ? -1 : 1)];
      if (Math.hypot(d - PORT[0], u - PORT[1]) < 24 || [CAKE, BOTTLE, LIGHT, WHALE].some(([D, U]) => Math.hypot(d - D, u - U) < 11)) continue;
      const { y } = tile.at(d, u);
      const up = y - SEA;
      if (up > 2.4) put(i % 5 < 2 ? "bush" : "pine", d, u, { size: between(0.8, 1.35) });
      else if (up > 0.35 && up < 1.1) put(i % 3 ? "stone" : "shade", d, u, { size: i % 3 ? between(0.5, 1) : 1, tint: i % 3 ? undefined : SHADES[(i / 3) % 3] });
      else if (up > -0.1 && i % 4 === 0 && up <= 0) put("stone", d, u, { ...sea, size: between(0.4, 0.9) });
    }
  },
};
