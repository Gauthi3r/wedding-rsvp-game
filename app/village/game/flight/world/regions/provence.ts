import * as THREE from "three";
import { hills, smooth } from "../noise";
import type { Ground, Region, Tile } from "../types";
import { bale, cypress, hamlet, hives, lavender, ochre, olive, pine, plane, poppies, scrub, stone, sunflower, wheat } from "./provence-props";
import { aqueduct, bees, bunting, canoe, car, channel, farmhouse, feast, guests, masonry, petanque, photo, townSign, village, windmill } from "./provence-sights";

const { abs, exp, hypot, max, min, sin } = Math;
const colours = (...list: string[]) => list.map((hex) => new THREE.Color(hex));
const [mauve, furrow, ripe, straw, dry, thatch, grove, leaf, chalk, sand, rust, flame, green, fresh, sprout, earth] = colours(
  "#a98be2", "#c4a6a6", "#f4d274", "#e4b854", "#e8d69a", "#d3c27e", "#c3cb86", "#a5b56c", "#f7ebd0", "#e2cda3", "#f0a75f", "#dc7a45", "#b3cf78", "#97bd63", "#a3c162", "#c9ad72",
);

/** Where everything is, along the way and to the right of it. */
const MILL = { d: 84, u: -15.5 };
const ROCK = { d: 146, u: -33 };
const TABLE = { d: 216, u: 14.6 };
const BRIDGE = 292;
/** The river comes in from the left, keeps the plane company under the bridge, and leaves again. */
const RIVER = [[206, -118], [240, -52], [264, -23], [292, -18.9], [322, -19], [346, -31], [388, -118]];
const toRiver = (d: number, u: number) => {
  let near = 1e3;
  if (u > 0 || d < 190 || d > 400) return near;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [[a, b], [c, e]] = [RIVER[i], RIVER[i + 1]];
    const t = max(0, min(1, ((d - a) * (c - a) + (u - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2)));
    near = min(near, hypot(d - a - (c - a) * t, u - b - (e - b) * t));
  }
  return near;
};
const bump = (d: number, u: number, at: { d: number; u: number }, r: number) => exp(-(((d - at.d) ** 2 + (u - at.u) ** 2) / (r * r)));

type Field = "sun" | "lavender" | "wheat" | "dry" | "grove" | "chalk" | "ochre" | "green";
const fieldAt = (d: number, u: number): Field => {
  const far = abs(u);
  if (d > 412) return "green";
  if (d > 330 && far < 17) return "sun";
  if (d > 330) return "ochre";
  if (d > 238) return far < 8.5 && d < 326 ? "grove" : "chalk";
  if (bump(d, u, ROCK, 21) > 0.4 || bump(d, u, MILL, 9) > 0.4) return "dry";
  if (d < 158) {
    if (far < 17.5) return "lavender";
    if (far < 34) return u > 0 ? "wheat" : d < 60 ? "wheat" : "grove";
  } else {
    if (far < 17) return d < 184 ? "wheat" : "dry";
    if (far < 34) return "grove";
  }
  // Out there the hills are a patchwork.
  const patch = Math.floor(d / 34 + (u > 0 ? 0.5 : 0)) * 3 + Math.floor(far / 21) * 5 + (u > 0 ? 1 : 0);
  return (["lavender", "wheat", "green", "lavender", "dry", "wheat"] as const)[((patch % 6) + 6) % 6];
};

const land = ({ d, u, x, z, floor }: Ground) => {
  const far = abs(u);
  // The lavender comes in waves.
  let h = floor + sin(d * 0.14 + u * 0.05) * 0.55 * smooth(6, 14, far) * smooth(190, 150, d);
  h += hills(x * 0.022, z * 0.022) * 5 * smooth(16, 55, far) + smooth(34, 105, far) * 17;
  h += bump(d, u, MILL, 11) * 4.6 + bump(d, u, ROCK, 26) * 6;
  // Valley sides for the bridge to stand on
  h += smooth(41, 62, far) * 27 * exp(-(((d - BRIDGE) / 40) ** 2));
  // Ochre steps
  if (d > 318) {
    const cliff = smooth(318, 350, d) * smooth(438, 408, d);
    const rise = smooth(17, 40, far + hills(x * 0.06, z * 0.06, 2) * 9) * 13;
    h += cliff * (Math.floor(rise / 3.2) * 3.2 + smooth(0.25, 0.85, (rise % 3.2) / 3.2) * 3.2);
  }
  const river = toRiver(d, u);
  if (river < 13) h = min(h, -3 + (h + 3) * smooth(4.2, 11.5, river));
  return h;
};

/** Along a row, leaning with the ground. */
const row = (tile: Tile, prop: string, d: number, u: number, size = 1, stretch = 1) => {
  const [a, b] = [tile.at(d - 1.6, u).y, tile.at(d + 1.6, u).y];
  tile.put(prop, d, u, { turn: 0, tilt: [Math.atan2(b - a, 3.2), 0], size, stretch });
};
const clearOf = (d: number, u: number, at: { d: number; u: number }, r: number) => hypot(d - at.d, u - at.u) > r;

/** Noon in the lavender: a mill, a village on its rock, a very long lunch, and the great bridge. */
export const region: Region = {
  id: "provence",
  sky: {
    top: "#1f74d8", mid: "#79c6f4", low: "#fdf0d6", glow: "#ffe9b0",
    sun: { bearing: 80, height: 58, size: 3, colour: "#ffffff" },
    stars: 0, veil: 0.22,
    light: { colour: "#fff0cd", power: 2.75, bearing: 222, height: 48 },
    fill: { sky: "#f4f3ff", ground: "#e3c193", power: 1.75 },
    haze: [92, 190],
    water: { shallow: "#9fe9d9", deep: "#2fa9ae", foam: "#ffffff" },
    skyline: {
      // One white mountain that everybody recognises, and the hills in front of it.
      far: (t) => 3.4 + max(0, 6.5 - abs(((t + 0.1) % 0.34) - 0.17) * 62) + hills(t * 30, 3) * 1.2,
      near: (t) => 2 + hills(t * 26, 9) * 1.8,
      farColour: "#9fb4e0", nearColour: "#c9b2d8",
    },
  },
  land,
  paint: ({ d, u, x, z }, h, slope, out) => {
    const river = toRiver(d, u);
    const field = fieldAt(d, u);
    const patch = hills(x * 0.05, z * 0.05, 2);
    [out.a, out.b].forEach((c, i) => {
      if (field === "lavender") c.copy(i ? furrow : mauve);
      else if (field === "wheat") c.copy(i ? straw : ripe);
      else if (field === "dry") c.copy(i ? thatch : dry);
      else if (field === "grove") c.copy(i ? leaf : grove);
      else if (field === "chalk") c.copy(i ? sand : chalk).lerp(i ? leaf : grove, smooth(0, 0.5, patch) * 0.7);
      else if (field === "ochre") c.copy(i ? flame : rust);
      else if (field === "sun") c.copy(i ? earth : sprout);
      else c.copy(i ? fresh : green);
    });
    if (field === "sun") out.rows = 0.7;
    else if (field === "lavender" || field === "wheat") out.rows = abs(u) < 17.5 || (Math.floor(d / 34) + (u > 0 ? 1 : 0)) % 2 ? 0.85 : -0.85;
    else if (field === "green" || field === "grove" || field === "dry") out.tufts = 0.6;
    else out.specks = 0.3;
    if (field === "ochre") out.a.lerp(flame, smooth(-0.3, 0.5, sin(h * 1.7)) * 0.7);
    // Bare white rock wherever it is steep, and all along the water.
    const bare = field === "ochre" ? 0 : max(smooth(0.22, 0.42, slope), smooth(13, 9.5, river));
    if (bare) {
      out.a.lerp(chalk, bare);
      out.b.lerp(sand, bare);
      out.rows *= 1 - bare;
      out.tufts *= 1 - bare;
      out.specks = max(out.specks, bare * 0.5);
    }
    // The road to the mountains
    const road = smooth(334, 344, d) * smooth(2.4, 1.4, abs(u + 9.2));
    out.a.lerp(chalk, road);
    out.b.lerp(chalk, road);
  },
  props: {
    lavender: { build: lavender, most: 1500, shadow: false },
    wheat: { build: wheat, most: 420, shadow: false, material: "leafy" },
    cypress: { build: cypress, most: 90 },
    olive: { build: olive, most: 80 },
    plane: { build: plane, most: 8 },
    pine: { build: pine, most: 96 },
    bale: { build: bale, most: 48 },
    stone: { build: stone, most: 130, shadow: false },
    scrub: { build: scrub, most: 340, shadow: false },
    sunflower: { build: sunflower, most: 720, shadow: false },
    poppies: { build: poppies, most: 200, shadow: false, material: "leafy" },
    ochre: { build: ochre, most: 72 },
    hamlet: { build: () => hamlet(farmhouse()), most: 38, shadow: false },
    hives: { build: hives, most: 6 },
  },
  sights: { windmill, village, feast, guests, bunting, petanque, photo, bees, aqueduct, channel, masonry, canoe, car, sign: () => townSign("OUI-SUR-SORGUE", "twinned with Maybe") },
  furnish: (tile) => {
    const { from, to, between, random, put, sight, here } = tile;
    for (let d = from + 1.7; d < to; d += 3.2) {
      if (d < 2 || d > 157) continue;
      for (let k = 0; k < 11; k++) {
        for (const side of [-1, 1]) {
          const u = side * (0.8 + k * 1.6);
          if (!clearOf(d, u, MILL, 9.5) || !clearOf(d, u, { d: 58, u: -9.4 }, 3)) continue;
          // Under the plane it stays low, so that what lies on the ground can be seen.
          row(tile, "lavender", d + (k % 2) * 0.7, u, 1, k < 4 ? 0.55 : 1.05);
        }
      }
    }
    for (let d = from + 1; d < to; d += 2) {
      if (d < 159 || d > 183) continue;
      for (let u = 5.4; u < 17; u += 1.9) for (const side of [-1, 1]) put("wheat", d + random() * 0.4, side * u, { size: between(0.9, 1.15) });
    }
    for (let d = from + 0.9; d < to; d += 2.2) {
      if (d < 336 || d > 409) continue;
      for (let k = 0; k < 10; k++) for (const side of [-1, 1]) {
        const u = side * (0.8 + k * 1.6);
        if (abs(u + 9.2) < 2.2) continue;
        put("sunflower", d + random() * 0.5, u, { turn: between(-0.25, 0.25), size: between(0.95, 1.2) * (k < 4 ? 0.62 : 1.25) });
      }
    }
    // Thyme and small stones under the plane, low enough to fly over
    for (let i = 0; i < 10; i++) {
      const [d, u] = [between(from, to), between(0.5, 8.5) * (random() < 0.5 ? -1 : 1)];
      if (d < 186 || d > 332 || hypot(d - 190, u + 9) < 7) continue;
      if (i % 4 === 0) put("stone", d, u, { size: between(0.18, 0.4) });
      else if (i % 4 === 1) put("poppies", d, u, { size: between(0.7, 1) });
      else put("scrub", d, u, { size: between(0.4, 0.75) });
    }
    for (let i = 0; i < 52; i++) {
      const [d, u] = [between(from, to), between(6.8, 82) * (random() < 0.5 ? -1 : 1)];
      const far = abs(u);
      const field = fieldAt(d, u);
      const water = toRiver(d, u);
      if (field === "sun" || water < 8 || !clearOf(d, u, MILL, 8) || !clearOf(d, u, ROCK, 21) || (d > 200 && d < 234 && u > 3 && u < 38) || !clearOf(d, u, { d: 190, u: -9 }, 8)) continue;
      if (abs(d - BRIDGE) < 6) continue;
      if (field === "grove" && i % 2 && far > 10.5) put("olive", d, u, { size: between(1.25, 1.8) });
      else if (field === "wheat" && far > 17 && i % 5 === 0) put("bale", d, u, { size: between(1, 1.35) });
      else if (field === "chalk") {
        if (i % 10 === 0 && far > 11) put("pine", d, u, { size: between(1.2, 1.9) });
        else if (i % 5 === 1 && far > 26) put("olive", d, u, { size: between(1.2, 1.9) });
        else if (i % 5 < 3) put("scrub", d, u, { size: between(0.8, 1.6) });
        else put("stone", d, u, { size: between(0.5, 1.5) });
      } else if (field === "ochre") {
        if (far > 19 && i % 3 === 0) put("ochre", d, u, { size: between(1.4, 2.9), stretch: between(0.8, 1.25), lift: -0.6 });
        else if (i % 6 === 1 && far > 11.5) put("pine", d, u, { size: between(1.1, 1.9) });
        else put("scrub", d, u, { size: between(0.8, 1.4) });
      } else if (field === "green") put(i % 3 === 0 && far > 11.5 ? "pine" : "scrub", d, u, { size: between(1, 1.7) });
      else if (field === "dry" && far < 60) put(i % 2 ? "poppies" : "scrub", d, u, { size: between(0.9, 1.4) });
      else if (far > 36 && i % 9 === 0) put("hamlet", d, u, { size: between(0.9, 1.3), turn: between(-0.8, 0.8) });
      else if (far > 24 && i % 7 === 0) put("cypress", d, u, { size: between(1.2, 1.9) });
    }
    // Poppies wherever two fields meet
    for (let d = from; d < to; d += 6) if (d < 190) for (const u of [-18.4, 18.4]) if (clearOf(d, u, MILL, 6)) put("poppies", d + random() * 2, u + random() - 0.5, { size: between(1, 1.4) });
    // An avenue on the right, and one that leads to the village
    for (let d = from + 3; d < to; d += 6.4) {
      if (d < 150) put("cypress", d, 21, { size: between(1.5, 1.95) });
      if (d > 100 && d < 128) put("cypress", d, -17.4 - (d - 100) * 0.22, { size: between(1.2, 1.5) });
      if (d > 384) put("cypress", d, 14.5, { size: between(1.2, 1.7) });
    }
    if (here(58)) sight("sign", 58, -9.4, { turn: 0.22 });
    if (here(MILL.d)) sight("windmill", MILL.d, MILL.u, { turn: 0.3, size: 1.15, lift: -0.3 }, (o, time) => (o.children[1].rotation.z = -time * 0.55));
    if (here(ROCK.d)) sight("village", ROCK.d, ROCK.u, { turn: 0.2, lift: -1.5 });
    if (here(116)) {
      sight("photo", 116, -10.4, { turn: 0.35 });
      const { x, y, z } = tile.at(112.6, -7.6);
      sight("bees", 112.6, -7.6, {}, (o, time) => {
        o.position.set(x + sin(time * 1.7) * 0.3, y + 2.6 + sin(time * 2.9) * 0.25, z + sin(time * 2.3) * 0.3);
        o.rotation.y = time * 2.2;
      });
      put("hives", 123, -11, { turn: 0.4, size: 1.2 });
    }
    if (here(190)) sight("petanque", 190, -9.4, { turn: 0.2 });
    if (here(TABLE.d)) {
      for (const name of ["feast", "guests", "bunting"]) sight(name, TABLE.d, TABLE.u, { turn: 0 });
      for (const [dd, u] of [[-8, 10.9], [-3, 18.5], [2, 10.9], [8, 18.5]]) put("plane", TABLE.d + dd, u, { size: 0.98, turn: dd });
      put("hamlet", TABLE.d + 14, 25, { size: 2, turn: -0.75 });
    }
    if (here(BRIDGE)) for (const name of ["aqueduct", "channel", "masonry"]) sight(name, BRIDGE, 0, { turn: 0 });
    if (here(272)) sight("canoe", 272, -19.4, { y: -0.2 }, (o, time) => {
      o.rotation.y = time * 0.35;
      o.rotation.z = sin(time * 1.3) * 0.06;
    });
    if (here(398)) sight("car", 398, -9.2, { turn: 0 });
  },
};
