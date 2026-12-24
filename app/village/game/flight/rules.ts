/**
 * The plane game without its pictures: the course, what is on it, and what everything is worth.
 * Nothing here is random at run time, so every guest flies exactly the same course.
 */

import { course, LAP, speedAt, spot, stageAt, STAGES, stageStart, type RegionId } from "./course.ts";

/** How far the plane can stray from the middle of the course, sideways and up. */
export const WIDE = 3.1;
export const TALL = 2.1;
export const PLASTERS = 3;

export type Danger = "balloon" | "gull" | "cork" | "boule" | "cabin" | "cheese" | "paper" | "storm" | "drone" | "pigeon";
export type Kind = "coupe" | "ring" | "target" | "plaster" | "gate" | Danger;
export type Item = {
  kind: Kind;
  s: number;
  /** Where it is at the moment the plane reaches it. */
  u: number;
  v: number;
  /** How it moves on the way there, per unit of distance left. */
  du: number;
  dv: number;
  sway: number;
  /** How far from the plane it wakes up: a bottle pops, a ball is thrown, a cloud strikes. */
  lead: number;
  /** Generous at first: how far off a thing can be caught, or how much of a danger counts. */
  reach: number;
  chain: number;
  look: number;
  done?: "taken" | "missed" | "smashed";
};
/**
 * What a danger covers, as a rounded box: `r` all round, `w` more to each side, `down` more below.
 * A little smaller than it looks. Fountains reach down to the ground, and so does lightning.
 */
const AREA: Record<Danger, { r: number; w?: number; down?: number; tall?: number }> = {
  balloon: { r: 1.2 },
  gull: { r: 0.85 },
  cork: { r: 0.8, down: 9 },
  boule: { r: 0.85 },
  cabin: { r: 0.7, w: 0.45, tall: 0.3 },
  cheese: { r: 1 },
  paper: { r: 0.8 },
  storm: { r: 0.8, w: 0.3, down: 9 },
  drone: { r: 0.95 },
  pigeon: { r: 0.75 },
};
export const isHazard = (kind: Kind): kind is Danger => kind in AREA;
/** Room left between the plane and a danger; below 0 they touch. */
export function clearance(item: Item, u: number, v: number, at: { u: number; v: number } = item) {
  const { r, w = 0, down = 0, tall = 0 } = AREA[item.kind as Danger];
  const side = Math.max(0, Math.abs(u - at.u) - w);
  const up = v > at.v ? Math.max(0, v - at.v - tall) : Math.max(0, at.v - v - tall - down);
  return Math.hypot(side, up) - r * item.reach;
}

/** Things that cross the way wait at its edge, clear of the trees. */
const EDGE = 6.2;
/** From the middle of the way down to the ground, nearly everywhere. */
const DROP = 3.7;
/** Where something is while the plane is `gap` away. `on` is how much further along the way it still is. */
export function whereIs(item: Item, gap: number) {
  const { kind, u, v, du, dv, sway, lead } = item;
  if (kind === "boule") {
    // Held until it is thrown, then up and over, coming down as it crosses the way.
    const g = Math.min(gap, lead);
    return { u: u + du * g, v: v + g * (0.13 - (g * (0.13 * lead + v + DROP - 0.9)) / (lead * lead)), on: 0 };
  }
  if (kind === "cheese") return { u, v: v - (v + DROP - 0.8) * (1 - Math.abs(Math.cos(gap * 0.17))), on: Math.max(0, gap) * 0.4 };
  return { u: u + EDGE * Math.tanh((du * gap) / EDGE) + Math.sin(gap * 0.24) * sway, v: v + dv * Math.max(0, gap), on: 0 };
}

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const limit = (value: number, most: number) => Math.max(-most, Math.min(most, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Room to breathe on both sides of a border, and over the party, where there is nothing to fear. */
const FIRST = 34;
const PARTY = 92;
const LAST = 46;
/** Things that stand across the way, by distance into their region: only a line of glasses goes through them. */
export const SIGHTS: Partial<Record<RegionId, number[]>> = { bay: [246], provence: [292], alps: [244], clouds: [306], paris: [194, 280, 376] };
const HOME: Record<RegionId, Danger[]> = {
  bay: ["balloon", "gull"],
  vineyards: ["cork", "balloon"],
  provence: ["boule", "balloon"],
  alps: ["cabin", "cheese"],
  clouds: ["storm", "paper"],
  paris: ["drone", "pigeon"],
};
/** Those that stand, or are thrown, from the ground. */
export const EARTHLY: Kind[] = ["cork", "boule", "cheese", "target"];

type Beat =
  | ["line" | "wave" | "helix" | "rings" | "single" | "singles"]
  | ["solo" | "flock" | "wall" | "gate", Danger]
  | ["zig", Danger, number]
  | ["mix", Danger, Danger];
/** The first journey: how many seconds each idea gets, and in which order. Every danger comes alone first. */
const LESSONS: { beat: number; plan: Beat[] }[] = [
  { beat: 0, plan: [] },
  { beat: 2.45, plan: [["wave"], ["solo", "cork"], ["single"], ["zig", "cork", 2], ["rings"], ["zig", "balloon", 3], ["singles"], ["wall", "cork"], ["zig", "cork", 3]] },
  { beat: 2, plan: [["rings"], ["solo", "boule"], ["singles"], ["zig", "boule", 2], ["gate", "balloon"], ["mix", "balloon", "boule"], ["helix"], ["zig", "boule", 3], ["singles"], ["wall", "balloon"], ["zig", "boule", 4]] },
  { beat: 1.7, plan: [["helix"], ["solo", "cabin"], ["singles"], ["zig", "cabin", 2], ["rings"], ["solo", "cheese"], ["zig", "cheese", 3], ["gate", "cabin"], ["singles"], ["mix", "cabin", "cheese"], ["wall", "cabin"], ["zig", "cabin", 3], ["zig", "cheese", 3]] },
  { beat: 1.5, plan: [["rings"], ["solo", "storm"], ["flock", "paper"], ["zig", "storm", 2], ["singles"], ["wall", "storm"], ["zig", "paper", 3], ["gate", "paper"], ["mix", "storm", "paper"], ["singles"], ["flock", "paper"], ["zig", "storm", 3], ["wall", "storm"], ["mix", "paper", "storm"]] },
  { beat: 1.4, plan: [["rings"], ["solo", "pigeon"], ["wall", "pigeon"], ["solo", "drone"], ["zig", "drone", 2], ["zig", "drone", 3], ["singles"], ["gate", "drone"], ["wall", "pigeon"], ["mix", "pigeon", "drone"], ["singles"], ["zig", "drone", 3], ["flock", "pigeon"], ["gate", "drone"], ["wall", "pigeon"], ["zig", "drone", 3]] },
];

/** Everything there is to meet in one stage of the journey. */
export function stretch(level: number): Item[] {
  const random = seeded(4021 + level * 977);
  const between = (a: number, b: number) => a + (b - a) * random();
  const flip = () => (random() < 0.5 ? -1 : 1);
  const start = stageStart(level);
  const { length, id } = STAGES[level % STAGES.length];
  /** Units per second here, so that everything below can be thought out in seconds. */
  const pace = speedAt(start + length / 2);
  const hard = Math.min(1, level / 11);
  const gentle = Math.max(0, 1 - level / 4);
  const items: Item[] = [];
  let chains = level * 100;
  const add = (kind: Kind, d: number, u: number, v: number, more: Partial<Item> = {}) => {
    const reach = kind === "coupe" ? mix(1.05, 1.6, gentle) : kind === "ring" ? mix(mix(1.4, 1.15, hard), 1.85, gentle) : kind === "target" ? mix(1.3, 1.9, gentle) : kind === "plaster" ? 1.3 : mix(1, 0.8, gentle);
    items.push({ kind, s: start + d, u: limit(u, WIDE - 0.3), v: limit(v, TALL - 0.2), du: 0, dv: 0, sway: 0, lead: 0, reach, chain: 0, look: Math.floor(random() * 3), ...more });
  };
  const coupes = (d: number, n: number, seconds: number, where: (t: number) => [number, number]) => {
    for (let i = 0; i < n; i++) add("coupe", d + (n > 1 ? i / (n - 1) : 0) * seconds * pace, ...where(n > 1 ? i / (n - 1) : 0));
  };
  /** One danger, moving the way its kind does. */
  const one = (kind: Danger, d: number, u: number, v = 0, side = flip()) => {
    const cross = (slow: number, fast: number) => (side * mix(slow, fast, hard)) / pace;
    switch (kind) {
      case "balloon": return add(kind, d, u, v, { sway: level > 5 ? 0.6 * side : 0 });
      case "gull": return add(kind, d, u, v, { du: cross(1.8, 4.6) });
      // Tall enough that one has to go round it, not over.
      case "cork": return add(kind, d, u, 1.5 + v * 0.3, { lead: pace * mix(2.1, 1.1, hard) });
      case "boule": {
        const lead = pace * mix(2.5, 1.3, hard);
        return add(kind, d, u, v, { lead, du: (side * EDGE - limit(u, WIDE - 0.3)) / lead });
      }
      case "cabin": return add(kind, d, u, v, { du: cross(1.5, 3.2) });
      case "cheese": return add(kind, d, u, v + 0.3);
      case "paper": return add(kind, d, u, v, { du: cross(1.8, 4.4), dv: 0.02 * flip() });
      case "storm": return add(kind, d, u, 1.6, { lead: pace * mix(1.1, 0.6, hard), sway: level > 5 ? 0.8 * side : 0 });
      case "drone": return add(kind, d, u, v, { sway: mix(0.7, 2, hard) * side });
      case "pigeon": return add(kind, d, u, v, { du: cross(0.8, 2.6) });
    }
  };
  const rings = (d: number, n: number, gap: number, bend: number) => {
    const chain = ++chains;
    const phase = random() * 6;
    const [wide, tall] = [mix(1.3, 2.2, hard * 1.5), mix(0.6, 1.3, hard * 1.5)];
    const at = (i: number): [number, number] => [Math.sin(phase + i * bend) * wide, Math.cos((phase + i * bend) * 0.8) * tall];
    for (let i = 0; i < n; i++) {
      add("ring", d + i * gap, ...at(i), { chain, sway: level > 5 ? 0.9 * hard : 0 });
      if (i) add("coupe", d + (i - 0.5) * gap, ...at(i - 0.5));
    }
  };

  /** Lays out one idea between `d` and `d + n`. */
  const lay = ([what, kind, more]: Beat, d: number, n: number) => {
    const side = flip();
    const at = (t: number) => d + t * n;
    // A column from the ground or from above can only be passed on its sides.
    const lane = kind === "cork" || kind === "storm" || kind === "cheese";
    switch (what) {
      case "line": return coupes(at(0.1), 8, 1.3, (t) => [side * 1.6 * t, 0]);
      case "wave": {
        const phase = random() * 6;
        return coupes(at(0.05), 10, 1.7, (t) => [Math.sin(phase + t * 5) * 2, Math.cos(phase + t * 2.6)]);
      }
      case "helix": return coupes(at(0.05), 13, 1.6, (t) => [Math.cos(t * 7) * 1.6 * side, Math.sin(t * 7) * 1.3]);
      case "rings": return rings(at(0.12), level > 3 ? 4 : 3, (n * 0.8) / (level > 3 ? 3 : 2), mix(0.7, 1.35, hard));
      case "single": {
        const u = between(0.3, 1.1) * side;
        coupes(at(0), 4, 0.6, () => [u, 0]);
        return add("target", at(0.75), u, 0);
      }
      case "singles": {
        const u = between(0.8, 1.9) * side;
        add("target", at(0.35), u, 0);
        add("target", at(0.92), -u * between(0.4, 1), 0);
        if (level > 5) one(HOME[id][1], at(0.62), 0, 0.4, side);
        return;
      }
      case "solo":
        one(kind!, at(0.6), 0, 0, side);
        // The glasses show both ways round.
        for (const way of [-1, 1]) coupes(at(0.6) - 0.3 * pace, 4, 0.6, () => [way * 2.3, 0]);
        return;
      case "zig": {
        const many = more as number;
        for (let i = 0; i < many; i++) {
          const way = i % 2 ? -side : side;
          const x = at((i + 0.5) / many);
          one(kind!, x, way * between(mix(0.35, 1.1, hard), 1.35), lane ? 0 : between(-0.7, 0.7), -way);
          coupes(x - 0.12 * pace, 3, 0.3, () => [-way * mix(1.8, 1.3, hard), between(-0.2, 0.2)]);
        }
        return;
      }
      case "wall": {
        const x = at(0.6);
        if (kind === "pigeon") {
          // Abreast, with a hole for whoever keeps calm.
          const hole = Math.floor(between(1, 4));
          for (let i = 0; i < 5; i++) if (i !== hole) one(kind, x, (i - 2) * 1.35, 0.2, side);
          return coupes(x - 0.15 * pace, 3, 0.3, () => [(hole - 2) * 1.35, 0.2]);
        }
        if (kind === "cabin") {
          one(kind, x, -1.9, 0.2, side);
          one(kind, x, 1.9, 0.2, side);
          return coupes(x - 0.15 * pace, 3, 0.3, () => [0, -1.3]);
        }
        one(kind!, x, -side * 2.4, 0.6);
        one(kind!, x, -side * 0.5, -0.3);
        return coupes(x - 0.3 * pace, 4, 0.6, () => [side * 2, 0]);
      }
      case "flock": {
        const [u, v] = [between(-0.7, 0.7), between(-0.4, 0.4)];
        for (const [a, b, c] of [[0, 0, 0], [1.2, 0.7, 0.09], [-1.2, 0.7, 0.09]]) one(kind!, at(0.55) + c * pace, u + a, v + b, side);
        if (level > 6) one(kind!, at(0.95), -u, -v, -side);
        return coupes(at(0.55) - 0.15 * pace, 4, 0.3, () => [u, v - 1.6]);
      }
      case "gate": {
        const chain = ++chains;
        for (const t of [0.3, 0.9]) {
          const [u, v] = [between(-0.6, 0.6), between(-0.6, 0.6)];
          add("ring", at(t), u, v, { chain });
          for (const way of [-1, 1]) add(kind!, at(t), 0, v, { u: u + way * mix(2.75, 2.45, hard), sway: kind === "drone" ? 0.6 * way : 0 });
        }
        return coupes(at(0.5), 3, 0.3, () => [0, 0.8 * side]);
      }
      case "mix": {
        const second = more as Danger;
        one(kind!, at(0.3), side * between(0.4, 1.1), 0.3, -side);
        one(second, at(0.75), -side * between(0.4, 1.1), -0.3, side);
        coupes(at(0.3) - 0.12 * pace, 3, 0.3, () => [-side * 1.7, 0]);
        return coupes(at(0.75) - 0.12 * pace, 3, 0.3, () => [side * 1.7, 0]);
      }
    }
  };

  if (level === 0) {
    // Twelve seconds of nothing but good news down the middle, then one idea at a time.
    coupes(82, 8, 1.8, () => [0, 0]);
    coupes(106, 7, 1.5, (t) => [Math.sin(t * Math.PI) * 1.2, 0]);
    for (const [i, u, v] of [[0, 0, 0], [1, 0.6, 0.2], [2, 0, 0.4]]) add("ring", 130 + i * 10, u, v, { chain: 1 });
    coupes(135, 2, 0.93, () => [0.3, 0.2]);
    coupes(160, 10, 2, (t) => [-Math.sin(t * Math.PI * 2) * 1.3, 0.3 * Math.sin(t * 9)]);
    // Somebody to throw a bouquet to, straight ahead, and then a little to the side.
    add("target", 205, 0, 0, { look: 0 });
    coupes(208, 4, 0.8, (t) => [t * 0.9, 0]);
    add("target", 230, 0.9, 0, { look: 1 });
    // Past the arch, one balloon with the whole sky around it.
    one("balloon", 266, 0, 0);
    for (const way of [-1, 1]) coupes(259, 5, 1.1, () => [way * 2.1, 0]);
    // The thief flies past far above, so that everybody has met it before it matters.
    one("gull", 276, -2.7, 1.8, -1);
  } else {
    const lesson = LESSONS[level];
    const beat = (lesson?.beat ?? mix(1.35, 0.85, Math.min(1, (level - 6) / 10))) * pace;
    const [a, b] = HOME[id];
    const bag: Beat[] = [["zig", a, 3], ["zig", b, 3], ["mix", a, b], ["mix", b, a], ["flock", id === "clouds" ? "paper" : id === "bay" ? "gull" : id === "paris" ? "pigeon" : "balloon"], ["wall", id === "bay" || id === "provence" ? "balloon" : a], ["gate", id === "clouds" ? "paper" : id === "vineyards" || id === "provence" ? "balloon" : a], ["rings"], ["singles"], ["singles"], ["helix"], ["zig", a, 4]];
    // Shuffled like cards, so that nothing comes back too soon.
    let deck: Beat[] = [];
    const deal = () => (deck.length ? deck : (deck = [...bag].sort(() => random() - 0.5))).pop()!;
    const sights = SIGHTS[id] ?? [];
    let d = level % STAGES.length ? FIRST : PARTY;
    for (let i = 0; d + beat < length - LAST; ) {
      const sight = sights.find((at) => at > d - 7 && at < d + beat + 10);
      if (sight !== undefined) {
        // A ribbon of glasses that leads to the middle, and straight through.
        for (let x = d; x < sight + 9; x += 0.2 * pace) add("coupe", x, Math.sin((sight - x) * 0.13) * 1.7 * Math.min(1, Math.max(0, sight - 8 - x) / 14), 0);
        d = sight + 11;
        continue;
      }
      const next = lesson?.plan[i] ?? deal();
      const high = course(start + d + beat / 2);
      // Nothing to stand on while the way dives from the clouds down to the Seine.
      const [what, ...kinds] = next;
      const earthly = what.startsWith("single") || kinds.some((kind) => EARTHLY.includes(kind as Kind));
      if (earthly && high.y - high.floor > 5.2) lay(["wave"], d, beat);
      else lay(next, d, beat);
      i++;
      d += beat;
    }
    // One plaster a stage once things get serious, never quite on the way.
    if (level > 5 && level < 12) add("plaster", FIRST + length * 0.5, 2.4 * flip(), 1.6 * flip());
  }
  // A few glasses on the way to the border, and flowers across the sky when one gets there.
  coupes(length - 36, 8, 1.4, () => [0, 0]);
  add("gate", length, 0, 0, { reach: 9 });
  return items.sort((a, b) => a.s - b.s);
}

export type Event = "coupe" | "ring" | "perfect" | "miss" | "near" | "smash" | "hit" | "spared" | "catch" | "plouf" | "turbo" | "sober" | "plaster" | "spare" | "lap" | "stage" | "fall" | "splash";
export const WORTH: Partial<Record<Event, number>> = { coupe: 10, ring: 50, perfect: 200, near: 40, smash: 50, catch: 150, spare: 200, stage: 250, lap: 1000 };
/** How many coupes fill the bottle: more and more of them. */
const fill = (level: number) => Math.min(60, 20 + level * 5);
export const TURBO = 4.6;
const FALL = 26;
/** Thrown ahead of the plane, so that the catch happens in plain sight. */
const THROW = 10;
/** How quickly the plane answers. High enough to feel obedient, low enough to have a weight. */
const HELM = 17;
export type Bouquet = { s: number; u: number; y: number; vy: number; speed: number };

export function createRun(on: (event: Event, points: number, item?: Item) => void) {
  const here = spot();
  const run = {
    state: "fly" as "fly" | "fall" | "over",
    s: -30, u: 0, v: 0, vu: 0, vv: 0,
    speed: 9, score: 0, chain: 0, plasters: PLASTERS, fizz: 0, turbo: 0, safe: 0, wait: 0, time: 0,
    /** The first knock over the bay is on the house. */
    spared: false,
    items: [] as Item[],
    bouquets: [] as Bouquet[],
    want: { u: 0, v: 0 },
    /** Points are multiplied by this: up one for every five things done well. */
    get times() {
      return Math.min(5, 1 + Math.floor(run.chain / 5));
    },
    /** Height above the ground or the water. */
    get height() {
      course(run.s, here);
      return here.y - here.floor + run.v;
    },
    /** Where a bouquet dropped now would land. */
    get aim() {
      return { s: run.s + (run.speed + THROW) * Math.sqrt((2 * Math.max(0.1, run.height)) / FALL), u: run.u };
    },
    steer(u: number, v: number) {
      run.want.u = limit(u, WIDE);
      run.want.v = limit(v, TALL);
    },
    drop() {
      if (run.state !== "fly" || run.wait > 0) return false;
      run.wait = 0.38;
      run.bouquets.push({ s: run.s, u: run.u, y: run.height, vy: 0, speed: run.speed + THROW });
      return true;
    },
    update,
  };
  let built = -1;
  let sink = 0;
  /** Rows of rings with one missing. */
  const broken = new Set<number>();
  const say = (event: Event, item?: Item) => {
    const points = (WORTH[event] ?? 0) * run.times * (run.turbo > 0 ? 2 : 1);
    run.score += points;
    on(event, points, item);
  };
  const reach = (item: Item) => {
    const distance = Math.hypot(item.u - run.u, item.v - run.v);
    const { kind } = item;
    if (isHazard(kind)) {
      const room = clearance(item, run.u, run.v);
      if (run.turbo > 0) {
        if (room > 0.5) return;
        item.done = "smashed";
        run.chain++;
        return say("smash", item);
      }
      if (room < 0 && run.safe <= 0) {
        item.done = "smashed";
        run.safe = 1.7;
        if (!run.spared && stageAt(run.s).level === 0) {
          run.spared = true;
          return say("spared", item);
        }
        run.chain = 0;
        run.plasters--;
        say("hit", item);
        if (run.plasters <= 0) {
          run.state = "fall";
          say("fall");
        }
      } else if (room >= 0 && room < 0.6) {
        run.chain++;
        say("near", item);
      }
    } else if (kind === "coupe") {
      if (distance > (run.turbo > 0 ? 9 : item.reach)) return;
      item.done = "taken";
      say("coupe", item);
      if (run.turbo <= 0 && (run.fizz += 1 / fill(stageAt(run.s).level)) >= 0.999) {
        run.fizz = 1;
        run.turbo = TURBO;
        say("turbo");
      }
    } else if (kind === "ring") {
      const got = distance < item.reach || (run.turbo > 0 && distance < 2.6);
      item.done = got ? "taken" : "missed";
      if (got) {
        run.chain++;
        say("ring", item);
      } else {
        broken.add(item.chain);
        run.chain = Math.max(0, run.chain - 2);
        say("miss", item);
      }
      if (!broken.has(item.chain) && !run.items.some((other) => other.chain === item.chain && !other.done)) say("perfect", item);
    } else if (kind === "gate") {
      item.done = "taken";
      say("stage", item);
      // On the first journey, somebody at the border always has a plaster.
      if (run.plasters < PLASTERS && stageAt(item.s).lap === 0) {
        run.plasters++;
        say("plaster", item);
      }
    } else if (kind === "plaster" && distance < item.reach) {
      item.done = "taken";
      if (run.plasters < PLASTERS) {
        run.plasters++;
        say("plaster", item);
      } else say("spare", item);
    }
  };
  /** Follows the hand like something with a weight, and the same at any frame rate. */
  const follow = (from: number, speed: number, to: number, dt: number) => {
    const [off, fade] = [from - to, Math.exp(-HELM * dt)];
    const push = (speed + HELM * off) * dt;
    return [to + (off + push) * fade, (speed - HELM * push) * fade];
  };

  function update(dt: number) {
    run.time += dt;
    if (run.state === "over") return;
    const before = run.s;
    if (run.state === "fall") {
      // Down in a glide, and softly into whatever is there.
      sink += dt;
      run.speed += (4 - run.speed) * (1 - Math.exp(-0.9 * dt));
      run.vv = -sink * 3.6;
      run.v += run.vv * dt;
      run.s += run.speed * dt;
      run.u *= Math.exp(-dt);
      if (run.height < 0.1) {
        run.state = "over";
        say("splash");
      }
    } else {
      run.turbo = Math.max(0, run.turbo - dt);
      if (run.fizz >= 1 && !run.turbo) {
        run.fizz = 0;
        run.safe = Math.max(run.safe, 0.9);
        say("sober");
      } else if (run.turbo) run.fizz = 1;
      run.safe = Math.max(0, run.safe - dt);
      run.wait = Math.max(0, run.wait - dt);
      const cruise = speedAt(run.s) * (run.turbo ? 1.45 : 1);
      run.speed += (cruise - run.speed) * (1 - Math.exp(-2.2 * dt));
      run.s += run.speed * dt;
      [run.u, run.vu] = follow(run.u, run.vu, run.want.u, dt);
      [run.v, run.vv] = follow(run.v, run.vv, run.want.v, dt);
      if (before > 0 && Math.floor(before / LAP) < Math.floor(run.s / LAP)) say("lap");
    }
    while (stageStart(built + 1) < run.s + 120) {
      built++;
      run.items.push(...stretch(built));
    }
    if (run.items[0]?.s < run.s - 45) run.items = run.items.filter((item) => item.s > run.s - 14);
    if (run.state === "fly") {
      for (const item of run.items) {
        if (item.s > run.s) break;
        if (item.s > before && !item.done) reach(item);
        if (run.state !== "fly") break;
      }
    }
    if (!run.bouquets.length) return;
    for (const bouquet of run.bouquets) {
      bouquet.vy += FALL * dt;
      bouquet.y -= bouquet.vy * dt;
      bouquet.s += bouquet.speed * dt;
    }
    run.bouquets = run.bouquets.filter((bouquet) => {
      if (bouquet.y > 0) return true;
      const target = run.items.find((item) => item.kind === "target" && !item.done && caught(item, bouquet));
      if (target) {
        target.done = "taken";
        run.chain += 2;
        say("catch", target);
      } else on("plouf", 0, { kind: "target", s: bouquet.s, u: bouquet.u, v: 0, du: 0, dv: 0, sway: 0, lead: 0, reach: 0, chain: 0, look: 0 });
      return false;
    });
  }
  return run;
}
export type Run = ReturnType<typeof createRun>;

/** Generous: people who are single do lean over for a bouquet. */
export const caught = (target: Item, at: { s: number; u: number }) => Math.abs(target.s - at.s) < 1.6 + target.reach * 0.9 && Math.abs(target.u - at.u) < target.reach;
