import * as THREE from "three";
import { hills, lerp, ridges, smooth } from "../noise";
import { TILE } from "../../course";
import type { Ground, Region } from "../types";
import { FIRST, lake, PIECES, toLake } from "./alps-lake";
import { alp, alpenrose, chalet, cow, drift as snowRock, fence, fir, gentian, horn, needle, outcrop, peak, puff, serac, smoke, snowFir } from "./alps-props";
import { cabins, cableway, church, cross, glider, marmots, onLine, passSign, rainbow, roadSign, skiers, snowball, snowmen, swans, waterfall } from "./alps-sights";
import { meshOf } from "../../../shapes";
import { solid } from "../../../kit";

const { abs, exp, hypot, max, min, sin, cos } = Math;
const colours = (...list: string[]) => list.map((hex) => new THREE.Color(hex));
const [grass, blade, high, moss, scree, gravel, cliff, crack, snow, drift, ice, melt, brook, foam, cloud, shade, wood, needles, sand] = colours(
  "#97d470", "#76bb5a", "#bccf7c", "#9ab766", "#c3bfcd", "#a5a4bb", "#8f95b8", "#a9a9c6", "#dfeafa", "#c6d9f2", "#a5e4f2", "#e8fbff", "#7fd6e2", "#ffffff", "#e6edfd", "#c9d6f4", "#6aa765", "#4f9160", "#f3ead6",
);

const ISLAND = { d: 140, u: -18.5 };
const FALL = { d: 292, u: -24.5 };
const STATION = { d: 244, u: -41 };
const PASS = 452;
const stream = (d: number) => -12.4 - sin(d * 0.075) * 1.7 - smooth(268, 288, d) * 6;
const onStream = (d: number, u: number) => (d > 160 && d < 290 ? abs(u - stream(d)) : 99);
/** The tongue of the glacier comes down from the left. */
const onGlacier = (d: number, u: number) => (u < -12 ? smooth(15, 9, abs(d - 352 + (abs(u) - 14) * 0.18 + sin(u * 0.13) * 3)) : 0);
/** Snow lies above this height; the way climbs through it. */
const snowline = (d: number) => 42 - 29 * smooth(170, 372, d);

const land = ({ d, u, x, z, floor }: Ground) => {
  const far = abs(u);
  const wide = lerp(25, 12.5, smooth(70, 300, d));
  const steep = lerp(24, 48, smooth(60, 300, d));
  const crest = ridges(x * 0.019, z * 0.019);
  let h = floor + hills(x * 0.04, z * 0.04, 2) * 1.6 * smooth(9, 18, far);
  h += smooth(wide, 104, far) ** 0.82 * steep + crest * 13 * smooth(wide + 3, wide + 40, far);
  h = lerp(h, floor + 1 + far * 0.2 + crest * 5, onGlacier(d, u) * 0.6);
  const shore = toLake(d, u);
  if (shore < 1.4) h = lerp(lerp(floor - 3.2, floor + 0.25, smooth(0.84, 1.02, shore)), h, smooth(1.04, 1.4, shore));
  h = max(h, floor - 4 + 4.9 * exp(-((hypot(d - ISLAND.d, u - ISLAND.u) / 7.6) ** 6)));
  h = lerp(h, floor + 6, smooth(17, 9, hypot(d - STATION.d, u - STATION.u)));
  h -= smooth(2.2, 0.8, onStream(d, u)) * 0.7;
  // Beyond the pass there is nothing left but clouds.
  const out = smooth(PASS + 4, PASS + 34, d + min(0, 14 - far) * 0.2);
  return lerp(h, floor - smooth(8, 30, far) * 2 + hills(x * 0.05, z * 0.05, 2) * 3 * smooth(8, 24, far), out);
};

/** Skylines with corners. */
const saw = (t: number) => abs((((t % 1) + 1) % 1) - 0.5) * 2;

/** Afternoon in the high mountains: a lake, a valley that climbs, a pass, and the last summits above the clouds. */
export const region: Region = {
  id: "alps",
  sky: {
    top: "#1f68cf", mid: "#69aef0", low: "#cfe3f8", glow: "#7a6748",
    sun: { bearing: -50, height: 25, size: 1.8, colour: "#fffdf0" },
    stars: 0, veil: 0.3,
    light: { colour: "#ffedcf", power: 2.9, bearing: 142, height: 38 },
    fill: { sky: "#dbe9ff", ground: "#a9bcd6", power: 1.7 },
    haze: [128, 194],
    water: { shallow: "#a6f0e2", deep: "#17aebb", foam: "#ffffff" },
    skyline: {
      far: (t) => 6 + saw(t * 11 + 0.2) * 5 + saw(t * 29) * 3 + saw(t * 71) * 1.2,
      near: (t) => 3 + saw(t * 17 + 0.6) * 3.6 + saw(t * 43) * 1.8,
      farColour: "#7fa3df", nearColour: "#cfe0f8",
    },
  },
  land,
  paint: ({ d, u, x, z, floor }, h, slope, out) => {
    const far = abs(u);
    const patch = hills(x * 0.06, z * 0.06, 2);
    const up = max(smooth(10, 34, h - 6 + patch * 8), smooth(0.05, 0.4, patch) * 0.45);
    out.a.copy(grass).lerp(high, up);
    out.b.copy(blade).lerp(moss, up);
    out.tufts = 0.65;
    // Under the trees the ground is darker.
    const forest = smooth(20, 34, far) * smooth(350, 300, d) * smooth(1.1, 1.6, toLake(d, u)) * smooth(0.4, -0.2, patch) * 0.8;
    out.a.lerp(wood, forest);
    out.b.lerp(needles, forest);
    const bare = max(smooth(0.2, 0.4, slope + patch * 0.05), smooth(280, 330, d) * 0.55 * smooth(-0.3, 0.2, patch));
    out.a.lerp(slope > 0.34 ? cliff : scree, bare);
    out.b.lerp(slope > 0.34 ? crack : gravel, bare);
    out.tufts *= 1 - bare;
    out.specks = bare * 0.8;
    const line = snowline(d);
    const white = smooth(line - 2.5, line + 2, h + patch * 5) * smooth(0.62, 0.42, slope);
    out.a.lerp(snow, white);
    out.b.lerp(drift, white);
    out.tufts *= 1 - white;
    out.specks *= 1 - white * 0.8;
    // Tracks of those who came this way this morning
    if (far < 8) out.rows = white * smooth(8, 5, far) * 0.3 * smooth(PASS + 8, PASS - 6, d);
    const glacier = onGlacier(d, u);
    out.a.lerp(ice, glacier * 0.8);
    out.b.lerp(melt, glacier);
    if (glacier > 0.4) out.rows = -0.7 * glacier;
    const wet = smooth(1.7, 0.9, onStream(d, u));
    out.a.lerp(brook, wet);
    out.b.lerp(foam, wet);
    out.specks = max(out.specks, wet);
    // A pale beach all the way round
    const beach = smooth(1.13, 1.05, toLake(d, u));
    out.a.lerp(sand, beach);
    out.b.lerp(foam, beach);
    out.tufts *= 1 - beach;
    out.specks = max(out.specks * (1 - beach), beach * 0.4);
    const above = smooth(PASS + 8, PASS + 36, d);
    if (above) {
      out.a.lerp(cloud, above);
      out.b.lerp(shade, above);
      out.a.lerp(shade, above * smooth(0.5, -1.5, h - floor) * 0.6);
      out.tufts = 0;
      out.rows *= 1 - above;
      out.specks *= 1 - above;
    }
  },
  props: {
    fir: { build: fir, most: 420 },
    snowFir: { build: snowFir, most: 200, shadow: false },
    peak: { build: peak, most: 22, shadow: false },
    alp: { build: alp, most: 14, shadow: false },
    needle: { build: needle, most: 20, shadow: false },
    outcrop: { build: outcrop, most: 70 },
    chalet: { build: chalet, most: 18 },
    smoke: { build: smoke, most: 18, shadow: false },
    cow: { build: cow, most: 26 },
    gentian: { build: gentian, most: 260, shadow: false },
    alpenrose: { build: alpenrose, most: 260, shadow: false },
    snowRock: { build: snowRock, most: 40, shadow: false },
    serac: { build: serac, most: 48, shadow: false },
    puff: { build: puff, most: 60, shadow: false },
    fence: { build: fence, most: 40, shadow: false },
  },
  sights: { ...Object.fromEntries(Array.from({ length: PIECES }, (_, i) => [`lake${i}`, lake(i)])), horn: () => meshOf(horn(), solid, false), bride: () => meshOf(cow(true), solid), church, swans, cableway, cabins, waterfall, rainbow, skiers, snowball, snowmen, cross, marmots, glider, roadSign, passSign },
  furnish: (tile) => {
    const { from, to, between, random, put, sight, here, at } = tile;
    const home = (d: number, u: number, turn: number, size = 1.1) => {
      put("chalet", d, u, { size, turn });
      put("smoke", d + 0.9 * size, u + 1.2 * cos(turn) * size, { size: size * between(1, 1.4), lift: 6.4 * size, turn: 0 });
    };
    for (let i = 0; i < 76; i++) {
      const [d, u] = [between(from, to), between(8, 88) * (random() < 0.5 ? -1 : 1)];
      const far = abs(u);
      if (toLake(d, u) < 1.12 || onStream(d, u) < 2.6 || hypot(d - FALL.d, u - FALL.u) < 13 || hypot(d - STATION.d, u - STATION.u) < 12 || d > PASS + 6) continue;
      const village = d > 84 && d < 172 && u > 11 && u < 38;
      const { y } = at(d, u);
      const white = y > snowline(d) - 1;
      // Fewer and fewer trees the higher the valley goes.
      const trees = smooth(420, 290, d) * smooth(10, 24, far) * (d < 60 ? 0.45 : 1);
      if (!village && far > 11 && random() < trees && y < snowline(d) + 9) put(white ? "snowFir" : "fir", d, u, { size: between(1.1, 2.1) * (far > 40 ? 1.2 : 1) });
      else if (white && far < 40 && i % 4 === 0) put("snowRock", d, u, { size: between(0.4, 1.3), lift: -0.6 });
      else if (d > 255 && far < 34 && i % 4 === 0) put("outcrop", d, u, { size: between(0.35, 1.2), lift: -0.5 });
      else if (!white && far < 26) put(i % 2 ? "gentian" : "alpenrose", d, u, { size: between(1, 1.6) });
    }
    // Flowers right by the way, low enough to fly over
    for (let i = 0; i < 10; i++) {
      const [d, u] = [between(from, to), between(0.6, 12) * (random() < 0.5 ? -1 : 1)];
      if (d < 300 && d > 4 && onStream(d, u) > 2 && toLake(d, u) > 1.09) put(i % 2 ? "gentian" : "alpenrose", d, u, { size: between(0.75, 1.25) });
    }
    // The great walls, thicker and closer as the valley closes in. Deterministic, so that no two screens are alike.
    for (let d = from; d < to; d += 16) {
      const k = Math.round(d / 16);
      if (d < 12 || d > 500) continue;
      for (const side of [-1, 1]) {
        const j = k * 2 + (side > 0 ? 1 : 0);
        const luck = saw(j * 0.377);
        const size = 0.8 + saw(j * 0.61) * 0.5;
        if (d < 200) {
          if (j % 3 === 0) put("alp", d, side * (72 + luck * 22), { size: size * 1.05, lift: -7, turn: j * 1.7 });
          else if (j % 3 === 1) put("peak", d, side * (92 + luck * 14), { size: size * 1.25, lift: -9, turn: j * 2.3 });
        } else if (d < 448) {
          const close = lerp(60, 38, smooth(220, 390, d));
          // At the very top the walls stand right beside the way.
          if (d > 376 && j % 2 && (side > 0 || d > 424)) put("needle", d + 4, side * (30 + luck * 9), { size: size * 1.05, lift: -8, turn: j * 1.3 });
          if (side < 0 && d > 296 && d < 430) continue;
          if (j % 2) put("peak", d, side * (close + 10 + luck * 22), { size: size * lerp(0.85, 1.05, luck), lift: -12, turn: j * 1.9 });
          else put("needle", d, side * (close - 8 + luck * 14), { size: size * 0.95, lift: -8, turn: j * 2.7 });
        } else if (j % 3) put(j % 2 ? "needle" : "peak", d, side * (30 + luck * 46), { size: size * (j % 2 ? 0.75 : 0.55), y: 17 + luck * 6, turn: j });
      }
    }
    for (let i = 0; i < 9; i++) {
      const [d, u] = [between(from, to), -between(15, 74)];
      if (onGlacier(d, u) > 0.35) put("serac", d, u, { size: between(0.7, 1.5), lift: -0.8 });
    }
    if (from <= 352 && to > 338) for (let i = 0; i < 12; i++) put("serac", 338 + i * 2.3 + random(), -13.5 - random() * 6, { size: between(0.6, 1.15), lift: -0.6 });
    for (let i = 0; i < 16; i++) {
      const [d, u] = [between(from, to), between(9, 80) * (random() < 0.5 ? -1 : 1)];
      if (d > PASS + 12) put("puff", d, u, { size: between(1.4, 4.2), lift: -0.8, stretch: 0.62 });
    }

    if (here(20)) for (const [d, u, turn] of [[14, -9, 1.2], [20, -12.5, -0.6], [26, 9.5, -1.4], [30, -9.5, 2.2]]) put("cow", d, u, { size: 1.15, turn });
    if (here(50)) {
      sight("bride", 50, 8.9, { size: 1.25, turn: -0.5 });
      for (const [d, u, turn] of [[43, 9.5, 1.1], [55, 12, 2.4], [60, 9.6, -1]]) put("cow", d, u, { size: 1.15, turn });
    }
    if (here(200)) for (const [d, u, turn] of [[196, 9, -1.2], [203, 12, 0.4], [209, 8.8, 2.8]]) put("cow", d, u, { size: 1.15, turn });
    for (let d = from + 2; d < to; d += 4.1) if ((d > 6 && d < 74) || (d > 186 && d < 222)) if (toLake(d, 7.6) > 1.12) put("fence", d, 7.6, { turn: Math.PI / 2, tilt: [0, 0] });

    const homes = [[36, -21, 0.7], [70, 17, -0.5], [92, 15, -0.4], [101, 26, -0.7], [113, 16, -0.4], [124, 28, -0.6], [134, 15.5, -0.3], [148, 24, -0.6], [160, 15.5, -0.3], [189, -19, 0.6], [203, -24, 0.7], [216, -19.5, 0.5], [226, 17, -0.5], [262, 18, -0.4]];
    for (const [d, u, turn] of homes) if (here(d)) home(d, u, turn, 1.05 + (d % 5) * 0.07);

    if (here(ISLAND.d)) sight("church", ISLAND.d, ISLAND.u, { turn: 0.35, y: at(ISLAND.d, 0).y + 0.75 });
    for (let i = 0; i < PIECES; i++) if (here(FIRST + i * TILE)) sight(`lake${i}`, FIRST + i * TILE, 0, { turn: 0, y: at(FIRST + i * TILE, 0).y });
    if (here(92)) sight("swans", 92, -11.5, { y: at(92, 0).y + 0.05, size: 1.1 }, (o, time) => (o.rotation.y = 0.5 + sin(time * 0.3) * 0.7));
    if (here(150)) {
      const { x, y, z } = at(150, -12);
      sight("glider", 150, -12, { size: 1.1 }, (o, time) => {
        o.position.set(x + sin(time * 0.35) * 5, y + 17 + sin(time * 0.6) * 1.2, z + cos(time * 0.35) * 5);
        o.rotation.z = -cos(time * 0.35) * 0.22;
      });
    }
    if (here(214)) sight("roadSign", 214, -9.2, { turn: 0.2, size: 0.95 });
    if (here(244)) {
      const { y } = at(244, 0);
      sight("cableway", 244, 0, { turn: 0, y });
      const point = new THREE.Vector3();
      sight("cabins", 244, 0, { turn: 0, y }, (o, time) => {
        const t = 0.5 - cos(time * 0.16 + 1) * 0.42;
        o.children[0].position.copy(onLine(t, point)).setZ(1.5);
        o.children[1].position.copy(onLine(1 - t, point)).setZ(-1.5);
        o.children.forEach((c, i) => (c.rotation.z = sin(time * 1.1 + i * 2) * 0.05));
      });
    }
    if (here(FALL.d)) {
      const { y } = at(FALL.d - 6, FALL.u + 3);
      sight("waterfall", FALL.d, FALL.u, { turn: 0.32, y });
      sight("rainbow", FALL.d - 9, FALL.u + 5, { turn: 0.32, y: y - 1 });
    }
    if (here(306)) sight("marmots", 306, -7.8, { turn: 0.25, size: 1.15 });
    if (here(388)) sight("horn", 386, -47, { turn: 0.5, y: 11 });
    if (here(408)) sight("snowball", 408, -8.6, { turn: 0.4, size: 1.1 });
    if (here(420)) {
      // Down from the pass in long curves, then up again behind everybody's back.
      const run = Array.from({ length: 27 }, (_, i) => at(PASS + 2 - i * 2, 9.6 + sin(i * 0.62) * 1.9));
      sight("skiers", 420, 9.6, {}, (o, time) => {
        const k = ((time * 0.075) % 1) * 25;
        const [a, b] = [run[Math.floor(k)], run[Math.floor(k) + 1]];
        const t = k % 1;
        o.position.set(lerp(a.x, b.x, t), lerp(a.y, b.y, t) + 0.05, lerp(a.z, b.z, t));
        o.rotation.set(0, a.turn + cos(k * 0.62) * 0.55, cos(k * 0.62) * -0.18, "YXZ");
      });
    }
    if (here(438)) sight("snowmen", 438, -9, { turn: 0.25, size: 1.1 });
    if (here(PASS - 2)) {
      for (const side of [-1, 1]) put("needle", PASS + 5, side * 27, { size: 1.12, stretch: side > 0 ? 0.95 : 0.8, lift: -5, turn: side + 1.6 });
      sight("cross", PASS - 2, -10.5, { turn: 0.2, size: 1.15 });
      sight("passSign", PASS - 6, 9.2, { turn: -0.2 });
    }
  },
};
