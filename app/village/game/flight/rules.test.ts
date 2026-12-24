import assert from "node:assert/strict";
import { test } from "node:test";
import { CAST } from "../../../../lib/score.ts";
import { course, LAP, speedAt, stageAt, STAGES, stageStart } from "./course.ts";
import { caught, clearance, createRun, EARTHLY, isHazard, SIGHTS, stretch, TALL, whereIs, WIDE, type Event, type Item } from "./rules.ts";

type Skill = {
  /** Seconds before what they see reaches their thumb. */
  late: number;
  /** How far off they aim. */
  sloppy: number;
  /** How fast the thumb goes, in units a second, and how much of the way it does. */
  hand: number;
  part: number;
  /** How far ahead they look, in seconds. */
  look: number;
  /** 1 steers round where a thing is now, 0 round where it is going to be. */
  naive: number;
  /** Share of the dangers they only notice too late, at 15 units a second. */
  blind: number;
  /** Share of bouquets thrown in time. */
  throws: number;
};
const SKILLS = {
  beginner: { late: 0.5, sloppy: 0.85, hand: 3, part: 0.8, look: 1.3, naive: 0.55, blind: 0.36, throws: 0.35 },
  average: { late: 0.34, sloppy: 0.42, hand: 6, part: 0.95, look: 1.4, naive: 0.3, blind: 0.17, throws: 0.65 },
  good: { late: 0.24, sloppy: 0.26, hand: 10, part: 1, look: 1.5, naive: 0.14, blind: 0.09, throws: 0.85 },
  expert: { late: 0.17, sloppy: 0.15, hand: 16, part: 1, look: 1.6, naive: 0.05, blind: 0.035, throws: 0.97 },
} satisfies Record<string, Skill>;

/** A guest of a certain skill. `idle` never touches the screen, `careful` only cares about dangers. */
export function fly(seconds: number, skill: Skill, { seed = 7, idle = false, careful = false } = {}) {
  const seen: Partial<Record<Event, number>> = {};
  const run = createRun((event) => (seen[event] = (seen[event] ?? 0) + 1));
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) random();
  const noise = () => random() + random() - 1;
  const hand = { u: 0, v: 0 };
  const orders: { at: number; u: number; v: number }[] = [];
  const willing = new Map<Item, boolean>();
  const missed = new Map<number, boolean>();
  let next = 0;
  while (run.state !== "over" && run.time < seconds) {
    if (!idle && run.time >= next) {
      next = run.time + 0.13;
      const reach = run.speed * skill.look;
      const ahead: { item: Item; u: number; v: number; soon: number; far: number }[] = [];
      for (const item of run.items) {
        if (item.s > run.s + reach) break;
        if (item.done || item.s < run.s) continue;
        if (isHazard(item.kind)) {
          if (!missed.has(item.s)) missed.set(item.s, random() < (skill.blind * run.speed) / 15);
          if (missed.get(item.s) && item.s > run.s + run.speed * 0.3) continue;
        }
        const now = whereIs(item, item.s - run.s);
        const k = item.du ? skill.naive : 0;
        ahead.push({ item, u: item.u + (now.u - item.u) * k, v: item.v + (now.v - item.v) * k, soon: 1 / (1 + (item.s - run.s) / 8), far: Math.max(0.05, (item.s - run.s) / run.speed - skill.late - 0.16) * skill.hand });
      }
      const { aim } = run;
      const single = careful ? undefined : run.items.find((i) => i.kind === "target" && !i.done && i.s > aim.s - 1 && i.s < aim.s + 14);
      let best = -Infinity;
      const to = { u: 0, v: 0 };
      for (let u = -WIDE; u <= WIDE; u += 0.388) {
        for (let v = -TALL; v <= TALL; v += 0.42) {
          let worth = -Math.hypot(u - run.u, v - run.v) * 0.3 - (Math.abs(u) + Math.abs(v)) * 0.03;
          const away = Math.hypot(u - run.u, v - run.v) || 1;
          for (const { item, soon, far, ...at } of ahead) {
            // Where they will have got to by then: on the way there may be in the way.
            const got = Math.min(1, far / away);
            if (isHazard(item.kind)) worth -= !run.turbo && clearance(item, run.u + (u - run.u) * got, run.v + (v - run.v) * got, at) < 0.4 ? 60 * soon : 0;
            else if (careful) continue;
            else if (item.kind === "ring") worth += Math.hypot(at.u - u, at.v - v) < item.reach - 0.2 ? 12 * soon : 0;
            else if (item.kind === "coupe") worth += Math.hypot(at.u - u, at.v - v) < item.reach - 0.15 ? 4 * soon : 0;
            else if (item.kind === "plaster") worth += Math.hypot(at.u - u, at.v - v) < 1.1 ? 14 * soon : 0;
          }
          if (single && Math.abs(single.u - u) < 0.8) worth += 5;
          if (worth > best) [best, to.u, to.v] = [worth, u, v];
        }
      }
      orders.push({ at: run.time + skill.late, u: run.u + (to.u - run.u) * skill.part + noise() * skill.sloppy, v: run.v + (to.v - run.v) * skill.part + noise() * skill.sloppy });
    }
    while (orders.length > 1 && orders[1].at <= run.time) orders.shift();
    if (orders[0]?.at <= run.time) {
      for (const k of ["u", "v"] as const) hand[k] += Math.max(-skill.hand / 60, Math.min(skill.hand / 60, orders[0][k] - hand[k]));
    }
    run.steer(hand.u, hand.v);
    if (!idle) {
      const under = run.items.find((i) => i.kind === "target" && !i.done && caught(i, run.aim));
      if (under && !willing.has(under)) willing.set(under, random() < skill.throws);
      if (under && willing.get(under)) run.drop();
    }
    run.update(1 / 60);
  }
  return { run, seen };
}
const middle = (list: number[]) => [...list].sort((a, b) => a - b)[list.length >> 1];
/** Several guests of the same skill: how long they last, how far they get, what they score. */
const party = (name: keyof typeof SKILLS, guests: number, seconds: number) => {
  const flights = Array.from({ length: guests }, (_, i) => fly(seconds, SKILLS[name], { seed: 1000 + i * 7919 }).run);
  // A flight starts with three seconds of counting down.
  return { times: flights.map((r) => r.time - 3), levels: flights.map((r) => stageAt(r.s).level), scores: flights.map((r) => r.score) };
};

test("the course is one smooth closed loop", () => {
  for (let s = 0; s < LAP; s += 0.5) {
    const [a, b] = [course(s), course(s + 0.5)];
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 0.5) < 0.01, `jump at ${s}`);
    assert.ok(a.tx * b.tx + a.tz * b.tz > 0.99, `kink at ${s}`);
    assert.ok(Math.abs(a.y - b.y) < 0.4);
  }
});

test("everyone gets the same course, and every danger is where it belongs", () => {
  assert.deepEqual(stretch(7), stretch(7));
  for (let level = 0; level < 30; level++) {
    const { length, id } = STAGES[level % STAGES.length];
    for (const item of stretch(level)) {
      assert.ok(Math.abs(item.u) <= (isHazard(item.kind) ? WIDE + 0.5 : WIDE) && Math.abs(item.v) <= TALL);
      const d = item.s - stageStart(level);
      const { y, floor } = course(item.s);
      if (EARTHLY.includes(item.kind)) assert.ok(y - floor < 5.3, `${item.kind} at ${level}/${d} has no ground to stand on`);
      if (!isHazard(item.kind)) continue;
      assert.ok(d > 30 && d < length - 40, `${item.kind} at ${level}/${d}`);
      const near = ((item.s + LAP * 1.5) % LAP) - LAP / 2;
      assert.ok(Math.abs(near) > 26, `${item.kind} over the party`);
      for (const sight of SIGHTS[id] ?? []) assert.ok(Math.abs(d - sight) > 8, `${item.kind} inside a sight at ${level}/${d}`);
    }
  }
});

test("there is always a way through, even for a thumb of modest speed", () => {
  const [U, V] = [25, 13];
  const at = (i: number) => [-WIDE + (Math.floor(i / V) / (U - 1)) * 2 * WIDE, -TALL + ((i % V) / (V - 1)) * 2 * TALL];
  for (let level = 0; level < 24; level++) {
    const rows = new Map<number, Item[]>();
    for (const item of stretch(level)) if (isHazard(item.kind)) rows.set(item.s, [...(rows.get(item.s) ?? []), item]);
    // Every place where the plane can be, passed on from one danger to the next.
    let open = Array.from({ length: U * V }, () => true);
    let last = -Infinity;
    for (const [s, items] of rows) {
      const step = Math.min(9, ((s - last) / speedAt(s)) * (level < 6 ? 4 : 6));
      const next = open.map((_, i) => {
        const [u, v] = at(i);
        if (items.some((item) => clearance(item, u, v) < 0.25)) return false;
        return open.some((yes, k) => yes && Math.hypot(at(k)[0] - u, at(k)[1] - v) <= step);
      });
      assert.ok(next.some(Boolean), `no way through at ${level}/${s - stageStart(level)}: ${items.map((i) => i.kind)}`);
      [open, last] = [next, s];
    }
  }
});

test("the first region forgives", () => {
  const border = 26.5;
  const still = fly(border, SKILLS.beginner, { idle: true });
  assert.equal(still.run.state, "fly");
  assert.equal(still.seen.spared, 1);
  assert.equal(still.run.plasters, 3);
  for (let i = 0; i < 10; i++) assert.ok(fly(border, SKILLS.beginner, { seed: 50 + i * 991 }).run.plasters >= 2);
});

test("everything is somewhere, on every lap", () => {
  for (let level = 0; level < 24; level++) for (const item of stretch(level)) for (const gap of [40, 9, 1, 0]) {
    const at = whereIs(item, gap);
    assert.ok(Number.isFinite(at.u + at.v + at.on), `${item.kind} at ${item.s}, level ${level}`);
  }
});

test("doing nothing ends badly, with few points", () => {
  const { run } = fly(300, SKILLS.beginner, { idle: true });
  assert.equal(run.state, "over");
  assert.ok(run.time < 80, `lasted ${run.time}`);
  assert.ok(run.score < 5000, `scored ${run.score}`);
});

test("each kind of guest gets about as far as they should", () => {
  const beginner = party("beginner", 11, 240);
  const average = party("average", 9, 300);
  const good = party("good", 7, 400);
  const expert = party("expert", 5, 600);
  if (process.env.SHOW) for (const [name, p] of Object.entries({ beginner, average, good, expert })) console.log(name, "s", p.times.map(Math.round).sort((a, b) => a - b).join(" "), "| levels", [...p.levels].sort((a, b) => a - b).join(" "), "| points", [...p.scores].sort((a, b) => a - b).join(" "));
  assert.ok(middle(beginner.times) > 60 && middle(beginner.times) < 100, `beginners last ${middle(beginner.times)}`);
  // Counted from 0: the fourth or fifth region, then Paris, then once more round.
  assert.ok(middle(average.levels) >= 3 && middle(average.levels) <= 4, `average guests reach ${middle(average.levels)}`);
  assert.ok(good.levels.every((level) => level >= 5), `good guests reach ${good.levels}`);
  assert.ok(middle(expert.levels) > 6 && Math.max(...expert.times) < 420, `experts last ${expert.times}`);
  // The top of the board is for good guests on a good day.
  const bride = CAST[0].score;
  assert.ok(Math.max(...average.scores) < bride && Math.max(...good.scores) > bride && Math.min(...good.scores) < bride);
});

test("each stage of the first journey lasts about thirty seconds", () => {
  STAGES.forEach((_, i) => {
    let time = 0;
    for (let s = stageStart(i); s < stageStart(i + 1); s++) time += 1 / speedAt(s);
    assert.ok(Math.abs(time - 30) < 1, `stage ${i} lasts ${time}`);
  });
});
