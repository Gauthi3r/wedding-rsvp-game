/**
 * The way round: one closed loop through six regions of France, each about thirty seconds long and
 * a little faster than the one before. No pictures and nothing random, so every guest flies the same.
 */

export type RegionId = "bay" | "vineyards" | "provence" | "alps" | "clouds" | "paris";
/** Every length is a whole number of world tiles. */
export const TILE = 32;
export const STAGES: { id: RegionId; name: string; length: number }[] = [
  { id: "bay", name: "The bay", length: 320 },
  { id: "vineyards", name: "Wine country", length: 384 },
  { id: "provence", name: "Provence", length: 448 },
  { id: "alps", name: "The Alps", length: 512 },
  { id: "clouds", name: "Above the clouds", length: 544 },
  { id: "paris", name: "Paris by night", length: 608 },
];
export const LAP = STAGES.reduce((sum, { length }) => sum + length, 0);
/** The first region starts a little before the party, which is at 0. */
export const START = -64;
const EDGES = STAGES.reduce((list, { length }) => [...list, list[list.length - 1] + length], [START]);
/** Height of the sea. */
export const SEA = -0.3;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const wrap = (s: number) => ((((s - START) % LAP) + LAP) % LAP) + START;

/** How far along the journey: stages keep counting on the second time round. */
export function stageAt(s: number) {
  const lap = Math.floor((s - START) / LAP);
  const at = wrap(s);
  let index = STAGES.length - 1;
  while (at < EDGES[index]) index--;
  return { level: lap * STAGES.length + index, index, lap, d: at - EDGES[index], length: STAGES[index].length };
}
/** Where a stage begins. */
export const stageStart = (level: number) => Math.floor(level / STAGES.length) * LAP + EDGES[((level % STAGES.length) + STAGES.length) % STAGES.length];

/** Thirty seconds a stage the first time round, then faster and faster. */
const cruise = (level: number) => (level < 0 ? cruiseAt(0) : cruiseAt(level));
const cruiseAt = (level: number) => (level < STAGES.length ? STAGES[level].length / 30 : Math.min(34, STAGES[STAGES.length - 1].length / 30 + (level - STAGES.length + 1) * 1.2));
export function speedAt(s: number) {
  const { level, d } = stageAt(s);
  const [before, now] = [cruise(level - 1), cruise(level)];
  return before + (now - before) * smooth(0, 60, d);
}

/** Heights at chosen places on the way, joined up smoothly. */
const along = (points: [number, number][]) => (s: number) => {
  const at = wrap(s);
  let i = 0;
  while (i < points.length - 2 && at >= points[i + 1][0]) i++;
  const [[a, ya], [b, yb]] = [points[i], points[i + 1]];
  return ya + (yb - ya) * smooth(a, b, at);
};
const [, VINEYARDS, PROVENCE, ALPS, CLOUDS, PARIS, END] = EDGES;
/** The ground or water right under the plane. */
export const floorAt = along([
  [START, SEA], [VINEYARDS - 20, SEA], [VINEYARDS + 70, 1.4], [PROVENCE - 60, 3], [PROVENCE + 160, 4.5], [ALPS - 40, 5], [ALPS + 190, 9], [CLOUDS - 60, 27], [CLOUDS + 40, 30], [PARIS - 24, 30], [PARIS + 24, SEA], [END, SEA],
]);
/** How far above that the middle of the way is. Paris starts with a dive through the clouds. */
const clearance = along([
  [START, 3.8], [VINEYARDS, 4], [PARIS - 24, 4], [PARIS + 24, 34.3], [PARIS + 170, 4.8], [END - 40, 4.4], [END, 3.8],
]);

// A round trip with bends in it, stored as points a step apart so that distances are exact.
const STEPS = 2816;
const table = (() => {
  const radius = (a: number) => 1 + 0.036 * Math.sin(5 * a + 0.6) + 0.0148 * Math.sin(8 * a + 2.1) + 0.0036 * Math.sin(13 * a);
  const fine = STEPS * 4;
  const raw = Array.from({ length: fine + 1 }, (_, i) => {
    const a = (i / fine) * Math.PI * 2;
    return [Math.cos(a) * radius(a), Math.sin(a) * radius(a)];
  });
  const run = [0];
  for (let i = 1; i <= fine; i++) run.push(run[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const scale = LAP / run[fine];
  const points: number[][] = [];
  for (let i = 0, k = 0; i < STEPS; i++) {
    const want = (i / STEPS) * run[fine];
    while (run[k + 1] < want) k++;
    const t = (want - run[k]) / (run[k + 1] - run[k]);
    points.push([0, 1].map((n) => (raw[k][n] + (raw[k + 1][n] - raw[k][n]) * t) * scale));
  }
  // Turned and moved so that the way leaves the party across the lawn, towards the open sea.
  const [dx, dz] = [points[1][0] - points[STEPS - 1][0], points[1][1] - points[STEPS - 1][1]];
  const turn = Math.PI / 4 - Math.atan2(dz, dx);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const [ox, oz] = points[0];
  return points.map(([x, z]) => [(x - ox) * cos - (z - oz) * sin, (x - ox) * sin + (z - oz) * cos - 1]);
})();
const pick = (i: number) => table[((i % STEPS) + STEPS) % STEPS];

export type Spot = { x: number; y: number; z: number; tx: number; tz: number; turn: number; floor: number };
export const spot = (): Spot => ({ x: 0, y: 0, z: 0, tx: 1, tz: 0, turn: 0, floor: 0 });

/** Where the middle of the way is after `s` units, and which way it points. The right is (-tz, tx). */
export function course(s: number, out: Spot = spot()): Spot {
  const at = (s / LAP) * STEPS;
  const i = Math.floor(at);
  const t = at - i;
  const [a, b, c, d] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2)];
  out.x = b[0] + (c[0] - b[0]) * t;
  out.z = b[1] + (c[1] - b[1]) * t;
  const tx = (c[0] - a[0]) * (1 - t) + (d[0] - b[0]) * t;
  const tz = (c[1] - a[1]) * (1 - t) + (d[1] - b[1]) * t;
  const size = Math.hypot(tx, tz);
  out.tx = tx / size;
  out.tz = tz / size;
  const bend = ((c[0] - a[0]) * (d[1] - b[1]) - (c[1] - a[1]) * (d[0] - b[0])) / (size * size);
  out.turn = Math.max(-1, Math.min(1, bend * 130));
  out.floor = floorAt(s);
  // High over the roofs of the party.
  const over = Math.abs(((s + LAP * 1.5) % LAP) - LAP / 2);
  out.y = out.floor + clearance(s) + 4.6 * (1 - smooth(13, 32, over));
  return out;
}
