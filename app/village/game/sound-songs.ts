/**
 * What the band plays. Tunes are written in steps of the scale (0 is the home note, 7 the one above),
 * so that the same one can be sung in the bay, danced in minor among the vines and swung in Paris.
 */
import type { Band, Seat, Voice } from "./sound-band";

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
/** Stands for a rest. */
const R = -99;

/** Pairs of step and beats; every bar is complete. A bar can have two chords. */
type Tune = { notes: number[]; chords: (number | [number, number])[] };

/** The theme of the journey. */
const THEME: Tune = {
  notes: [4, 1, 7, 1, 9, 1.5, 8, 0.5, 9, 1, 7, 1, 5, 2, 5, 1, 7, 1, 10, 1.5, 9, 0.5, 8, 3, 4, 1, 7, 1, 9, 1, 11, 1.5, 9, 0.5, 12, 1.5, 11, 0.5, 10, 1, 9, 1, 8, 1, 10, 1, 6, 1, 8, 1, 7, 3, R, 1],
  chords: [0, 5, 3, 4, 0, 3, 4, 0],
};
/** The same one in three time: each bar becomes two. */
const WALTZ: Tune = {
  notes: [4, 1, 7, 1, 9, 1, 9, 2, 8, 1, 9, 1, 8, 1, 7, 1, 5, 3, 5, 1, 7, 1, 10, 1, 10, 2, 9, 1, 8, 1, 9, 0.5, 8, 0.5, 6, 1, 8, 2, 4, 1, 7, 1, 9, 1, 11, 1, 11, 2, 9, 1, 12, 1.5, 11, 0.5, 10, 1, 10, 1, 9, 1, 7, 1, 8, 1, 10, 1, 9, 1, 8, 1, 6, 1, 8, 1, 7, 3, 7, 1, R, 2],
  chords: [0, 0, 5, 5, 3, 3, 4, 4, 0, 0, 3, 3, 4, 4, 0, 0],
};
const MORNING: Tune = { notes: [9, 2, 11, 2, 10, 1, 9, 1, 7, 2, 8, 2, 10, 2, 9, 1, 8, 3], chords: [5, 3, 1, 4] };
const JAVA: Tune = { notes: [10, 1, 12, 0.5, 11, 0.5, 10, 1, 12, 2, 11, 1, 9, 1, 11, 0.5, 10, 0.5, 9, 1, 11, 2, 9, 1, 8, 1, 10, 0.5, 9, 0.5, 8, 1, 6, 1, 8, 1, 10, 1, 9, 1, 8, 1, 7, 1, 7, 2, R, 1], chords: [3, 3, 0, 0, 4, 4, 0, 0] };
const FARANDOLE: Tune = { notes: [7, 0.5, 8, 0.5, 9, 1, 11, 0.5, 10, 0.5, 9, 1, 8, 0.5, 9, 0.5, 10, 1, 8, 1, 4, 1, 9, 0.5, 10, 0.5, 11, 1, 12, 1, 10, 1, 11, 0.5, 10, 0.5, 8, 1, 7, 2], chords: [0, 4, [0, 3], [4, 0]] };
const CALL: Tune = { notes: [4, 1, 7, 1, 9, 2, 10, 1, 9, 1, 7, 2, 12, 2, 11, 1, 9, 1, 8, 3, 4, 1], chords: [0, 3, 5, 4] };
const FLOATING: Tune = { notes: [9, 3, 8, 1, 10, 3, 9, 1, 11, 2, 8, 2, 9, 4], chords: [3, 4, 2, 5] };
const GALOP: Tune = {
  notes: [11, 0.5, 12, 0.5, 11, 0.5, 9, 0.5, 7, 1, 9, 1, 11, 2, 9, 2, 10, 0.5, 11, 0.5, 10, 0.5, 8, 0.5, 6, 1, 8, 1, 10, 2, 8, 2, 8, 0.5, 9, 0.5, 10, 0.5, 11, 0.5, 12, 1, 10, 1, 11, 1, 10, 1, 8, 1, 6, 1, 7, 1, 9, 1, 11, 1, 9, 1, 7, 1, R, 1, 14, 1, R, 1],
  chords: [0, 0, 4, 4, 4, 4, 0, 0],
};
/** The village, in three time. */
const STROLL: Tune = { notes: [7, 2, 4, 1, 5, 2, 2, 1, 3, 1, 5, 1, 7, 1, 6, 2, 4, 1, 7, 2, 9, 1, 8, 1, 7, 2, 5, 2, 3, 1, 4, 3], chords: [0, 5, 3, 4, 0, 5, 3, 4] };
const LAWN: Tune = { notes: [8, 1, 10, 1, 12, 1, 11, 2, 8, 1, 9, 2, 7, 1, 9, 1, 8, 1, 7, 1, 8, 1, 7, 1, 5, 1, 6, 2, 4, 1, 7, 3, R, 3], chords: [1, 4, 0, 5, 1, 4, 0, 0] };
const SHADE: Tune = { notes: [5, 2, 7, 1, 4, 2, 6, 1, 3, 1, 5, 1, 7, 1, 4, 3, 8, 2, 7, 1, 9, 1, 7, 1, 4, 1, 8, 2, 6, 1, 4, 3], chords: [5, 2, 3, 0, 1, 0, 4, 4] };
const REST: Tune = { notes: [R, 12], chords: [0, 5, 3, 4] };
/** Grandma's set. */
const RIFF: Tune = {
  notes: [7, 0.5, R, 0.5, 7, 0.5, 8, 1, 9, 1, 8, 0.5, 7, 1, 5, 1, 4, 1, 5, 1, 5, 0.5, R, 0.5, 5, 0.5, 7, 1, 8, 1, 7, 0.5, 6, 1, 4, 1, 6, 0.5, 8, 0.5, R, 1],
  chords: [0, 5, 3, 4],
};
const BAL: Tune = { notes: [11, 1, 9, 0.5, 11, 1, 9, 0.5, 7, 1, 9, 1, 7, 0.5, 9, 1, 7, 0.5, 5, 1, 10, 1, 7, 0.5, 10, 1, 9, 0.5, 7, 1, 8, 1, 6, 0.5, 8, 1, 10, 0.5, 8, 1], chords: [0, 5, 3, 4] };
const BREAK: Tune = { notes: [R, 16], chords: [0, 5, 3, 4] };

type Part = {
  tune: Tune;
  lead?: Voice;
  /** Another voice on the same tune, and how many semitones away. */
  also?: Voice;
  apart?: number;
  /** A second voice under the tune, on notes of the chord. */
  under?: Voice;
  major?: boolean;
  /** How much of the band joins in. */
  band: number;
};
/** Everything known about one beat, for those who accompany. */
type Beat = {
  beat: number;
  bar: number;
  /** 0 to 3: how many of them play. */
  band: number;
  /** The notes of the chord nearest to a pitch, from low to high, so that hands hardly move. */
  chord: (around: number, count?: number) => number[];
  /** The root, or the fifth, at or above a pitch. */
  root: (above: number, fifth?: boolean) => number;
  /** The first bar of a part. */
  fresh: boolean;
  play: (voice: Voice, midi: number, after: number, beats: number, volume: number, seat?: Seat) => void;
};
export type Song = {
  tonic: number;
  scale: number[];
  meter: number;
  bpm: number;
  /** Where the second half of a beat falls. */
  swing?: number;
  /** Loudness of the tune, and semitones up or down. */
  lead: number;
  move?: number;
  parts: Part[];
  /** The part to go back to at the end. */
  from: number;
  /** Everything a little louder or softer, to sit level with the others. */
  level: number;
  backing: (b: Beat) => void;
};

const chance = (odds: number) => Math.random() < odds;

export const VILLAGE: Song = {
  tonic: 65, scale: MAJOR, meter: 3, bpm: 126, lead: 0.17, from: 0, level: 1,
  parts: [
    { tune: STROLL, lead: "guitar", band: 1 },
    { tune: STROLL, lead: "box", band: 1 },
    { tune: LAWN, lead: "flute", band: 2 },
    { tune: SHADE, lead: "guitar", also: "flute", band: 1 },
    { tune: REST, band: 0 },
    { tune: STROLL, lead: "musette", band: 2 },
    { tune: LAWN, lead: "box", band: 1 },
    { tune: SHADE, lead: "clarinet", band: 2 },
    { tune: LAWN, lead: "guitar", under: "guitar", band: 1 },
    { tune: REST, band: 1 },
  ],
  backing({ beat, bar, band, chord, root, play }) {
    if (beat === 0) play("bass", root(41, bar % 4 === 3 && chance(0.4)), 0, 2.2, 0.2);
    else for (const note of chord(60)) play("guitar", note, beat === 2 ? 0.015 : 0, 1.1, 0.062 + Math.random() * 0.012, "left");
    if (band > 1 && beat === 0) for (const note of chord(64, 2)) play("pad", note, 0, 2.8, 0.035, "right");
    // Now and then, somebody answers from the back.
    if (beat === 1 && bar % 4 === 3 && chance(0.5)) chord(79).forEach((note, i) => play("felt", note, i * 0.5, 1.5, 0.05, "right"));
  },
};
/** The same tunes by the fire: a felted piano and a music box. */
export const HOUSE: Song = {
  tonic: 65, scale: MAJOR, meter: 3, bpm: 104, lead: 0.17, from: 0, level: 1,
  parts: [
    { tune: LAWN, lead: "felt", band: 0 },
    { tune: SHADE, lead: "box", band: 1 },
    { tune: STROLL, lead: "felt", under: "felt", band: 1 },
    { tune: REST, band: 0 },
    { tune: LAWN, lead: "box", band: 1 },
    { tune: SHADE, lead: "flute", band: 0 },
    { tune: STROLL, lead: "box", band: 0 },
    { tune: REST, band: 1 },
  ],
  backing({ beat, bar, band, chord, root, play }) {
    const notes = chord(60);
    if (beat === 0) play("felt", root(48), 0, 2.6, 0.13, "left");
    else play("felt", notes[beat], 0, 1.8, 0.075, "left");
    if (beat < 2 || chance(0.4)) play("felt", notes[(beat + bar) % 3], 0.5, 1.4, 0.05, "left");
    if (band && beat === 0) for (const note of chord(65, 2)) play("pad", note, 0, 2.8, 0.035, "right");
  },
};
export const PARTY: Song = {
  tonic: 65, scale: MAJOR, meter: 4, bpm: 120, lead: 0.2, from: 1, level: 1.05,
  parts: [
    // The tune waits four bars before it joins in.
    { tune: BREAK, band: 1 },
    { tune: RIFF, lead: "brass", band: 2 },
    { tune: RIFF, lead: "brass", under: "brass", band: 3 },
    { tune: BAL, lead: "musette", band: 2 },
    { tune: BAL, lead: "musette", under: "clarinet", band: 3 },
    { tune: BREAK, band: 0 },
    { tune: RIFF, lead: "clarinet", band: 2 },
    { tune: RIFF, lead: "brass", also: "violin", apart: 0, band: 3 },
    { tune: BAL, lead: "violin", band: 2 },
    { tune: BREAK, band: 3 },
  ],
  backing({ beat, bar, band, chord, root, play }) {
    if (band) play("kick", 36, 0, 0.2, 0.33);
    if (band || bar > 1) play("hat", 60, 0.5, 0.1, 0.12, "right");
    if (beat % 2) play("snare", 60, 0, 0.2, band ? 0.17 : 0.11);
    if (band > 1 && chance(0.7)) play("bells", 60, chance(0.5) ? 0.25 : 0.75, 0.1, 0.05, "left");
    play("bass", root(41), 0, 0.4, 0.19);
    play("bass", root(41) + 12, 0.5, 0.35, 0.17);
    // Disco strings, and a guitar that scratches off the beat.
    if (beat === 1 || beat === 3) for (const note of chord(66)) play("guitar", note, beat === 1 ? 0.5 : 0, 0.3, 0.1, "left");
    if ((band > 2 || !band) && beat === 0) for (const note of chord(72)) play("strings", note, 0, 3.6, 0.04, "right");
    if (!band && bar === 3) play("snare", 60, 0.5, 0.2, 0.06 + beat * 0.03);
  },
};

/** Six regions, in the order of STAGES in flight/course.ts. */
export const JOURNEY: Song[] = [
  // The bay: the sun comes up.
  {
    tonic: 65, scale: MAJOR, meter: 4, bpm: 108, lead: 0.17, from: 0, level: 1,
    parts: [
      { tune: THEME, lead: "flute", band: 1 },
      { tune: MORNING, lead: "box", under: "box", band: 2 },
      { tune: THEME, lead: "flute", also: "box", band: 2 },
    ],
    backing({ beat, band, chord, root, play }) {
      const notes = chord(65);
      play("guitar", notes[[0, 2, 1, 2][beat]], 0, 1, 0.12, "left");
      play("guitar", notes[[1, 1, 2, 1][beat]] + (beat === 2 ? 12 : 0), 0.5, 1, 0.085, "left");
      if (beat % 2 === 0) play("bass", root(41, beat === 2), 0, 1.6, 0.18);
      if (beat === 0) for (const note of notes) play("pad", note, 0, 3.7, 0.045, "right");
      if (band > 1) play("brush", 60, 0.5, 0.2, 0.06, "right");
      if (band > 2) play(beat % 2 ? "snare" : "kick", 48, 0, 0.2, beat % 2 ? 0.08 : 0.26);
    },
  },
  // The vines: a java, with a little wine in it.
  {
    tonic: 62, scale: MINOR, meter: 3, bpm: 178, swing: 0.55, lead: 0.15, from: 0, level: 1.12,
    parts: [
      { tune: WALTZ, lead: "musette", band: 1 },
      { tune: JAVA, lead: "musette", under: "clarinet", band: 2 },
      { tune: WALTZ, lead: "clarinet", also: "musette", apart: 12, band: 2 },
      { tune: JAVA, lead: "violin", under: "musette", band: 2 },
    ],
    backing({ beat, bar, band, chord, root, play }) {
      if (beat === 0) play("bass", root(38, bar % 2 === 1), 0, 1.3, 0.24);
      else for (const note of chord(62)) play("guitar", note, 0, 0.45, beat === 1 ? 0.1 : 0.075, "left");
      if (band > 1 && beat) play("bells", 60, 0, 0.1, beat === 2 ? 0.045 : 0.06, "right");
      if (band > 2) play(beat ? "brush" : "kick", 48, 0, 0.2, beat ? 0.1 : 0.28);
    },
  },
  // Provence: strings plucked in the shade, a pipe and its drum.
  {
    tonic: 62, scale: MAJOR, meter: 4, bpm: 138, lead: 0.25, from: 0, level: 0.92,
    parts: [
      { tune: THEME, lead: "pizz", band: 1 },
      { tune: FARANDOLE, lead: "flute", band: 2 },
      { tune: FARANDOLE, lead: "flute", also: "pizz", apart: 0, band: 2 },
      { tune: THEME, lead: "pizz", also: "flute", band: 2 },
    ],
    backing({ beat, band, chord, root, play }) {
      if (beat % 2 === 0) play("bass", root(38, beat === 2), 0, 0.7, 0.22);
      for (const note of chord(64)) play("pizz", note, 0.5, 0.3, 0.075, "left");
      if (beat % 2) for (const note of chord(67, 2)) play("guitar", note, 0, 0.5, 0.07, "right");
      if (band > 1) {
        play("drum", beat % 2 ? 50 : 48, 0, 0.3, beat ? 0.1 : 0.16);
        if (beat % 2) play("drum", 52, 0.5, 0.2, 0.06);
      }
      if (band > 2) play("bells", 60, 0.5, 0.1, 0.07, "right");
    },
  },
  // The Alps: horns from one side of the valley to the other.
  {
    tonic: 67, scale: MAJOR, meter: 4, bpm: 116, lead: 0.24, move: -12, from: 0, level: 1.15,
    parts: [
      { tune: THEME, lead: "horn", under: "horn", band: 1 },
      { tune: CALL, lead: "horn", band: 2 },
      { tune: THEME, lead: "horn", also: "brass", under: "horn", band: 2 },
      { tune: CALL, lead: "brass", under: "horn", band: 2 },
    ],
    backing({ beat, bar, band, chord, root, fresh, play }) {
      const notes = chord(67);
      for (const half of [0, 0.5]) play("strings", notes[half ? 1 : beat % 2 ? 2 : 0], half, 0.4, half ? 0.055 : 0.08, "left");
      if (beat === 0) {
        play("bass", root(43), 0, 3, 0.22);
        play("drum", root(43), 0, 0.5, 0.24);
        if (fresh) play("cymbal", 60, 0, 1.6, 0.07, "right");
      }
      if (band > 1 && beat === 3 && bar % 2) for (const half of [0, 0.5]) play("drum", root(43, true), half, 0.3, 0.16);
      // Cows, a long way down.
      if (chance(0.45)) play("cowbell", notes[Math.floor(Math.random() * 3)] + 12, Math.random() * 0.9, 0.6, 0.02 + Math.random() * 0.03, chance(0.5) ? "left" : "right");
      if (band > 2) for (const half of beat % 2 ? [0, 0.5, 0.75] : [0]) play("snare", 60, half, 0.15, half ? 0.05 : 0.1);
    },
  },
  // Above the clouds: nearly nothing to hold on to.
  {
    tonic: 63, scale: MAJOR, meter: 4, bpm: 96, lead: 0.17, from: 0, level: 1.12,
    parts: [
      { tune: FLOATING, lead: "flute", band: 1 },
      { tune: THEME, lead: "box", band: 1 },
      { tune: FLOATING, lead: "flute", under: "box", band: 2 },
      { tune: THEME, lead: "box", also: "flute", apart: 0, band: 2 },
    ],
    backing({ beat, bar, band, chord, root, play }) {
      if (beat === 0) {
        for (const note of chord(62, 4)) play("pad", note, 0, 3.8, 0.075, "left");
        play("bass", root(39), 0, 3, 0.17);
      }
      // A music box that goes up one bar and down the next.
      const notes = chord(75, 4);
      for (const half of [0, 1]) {
        const i = beat * 2 + half;
        play("box", notes[(bar % 2 ? 7 - i : i) % 4] + (i > 3 !== bar % 2 > 0 ? 12 : 0) - 12, half / 2, 1.4, 0.05, "right");
      }
      if (band > 1 && beat % 2) play("brush", 60, 0, 0.3, 0.04);
      if (band > 2) {
        play("kick", 36, beat % 2 ? 0.5 : 0, 0.2, 0.2);
        play("hat", 60, 0.5, 0.1, 0.07, "right");
      }
    },
  },
  // Paris by night: a hot club, and then everybody's legs in the air.
  {
    tonic: 60, scale: MINOR, meter: 4, bpm: 216, swing: 0.64, lead: 0.19, from: 0, level: 1.02,
    parts: [
      { tune: THEME, lead: "violin", band: 1 },
      { tune: THEME, lead: "clarinet", under: "violin", band: 2 },
      { tune: GALOP, lead: "musette", major: true, band: 3 },
      { tune: THEME, lead: "violin", also: "guitar", apart: 0, band: 2 },
      { tune: GALOP, lead: "musette", also: "clarinet", apart: 0, major: true, band: 3 },
    ],
    backing({ beat, bar, band, chord, root, fresh, play }) {
      // The pump: one long, one short.
      for (const note of chord(61, 4)) play("guitar", note, 0, beat % 2 ? 0.22 : 0.5, beat % 2 ? 0.12 : 0.075, "left");
      if (beat % 2 === 0) play("bass", root(36, beat === 2), 0, 0.9, 0.24);
      else if (bar % 4 === 3) play("bass", root(36, beat === 1), 0, 0.8, 0.16);
      if (band > 1) play("brush", 60, beat % 2 ? 0 : 0.5, 0.2, beat % 2 ? 0.13 : 0.05, "right");
      if (band > 2) {
        play("bells", 60, 0.5, 0.1, 0.05, "right");
        if (beat % 2 === 0) play("kick", 36, 0, 0.2, 0.22);
        if (fresh && beat === 0) play("cymbal", 60, 0, 1.2, 0.09, "right");
      }
    },
  },
];

type Written = { step: number; after: number; beats: number };
/** What starts on each beat of a tune. */
const written = new Map<Tune, Written[][]>();
function read(tune: Tune) {
  let beats = written.get(tune);
  if (beats) return beats;
  beats = [];
  for (let i = 0, at = 0; i < tune.notes.length; at += tune.notes[i + 1], i += 2) {
    if (tune.notes[i] !== R) (beats[Math.floor(at)] ??= []).push({ step: tune.notes[i], after: at % 1, beats: tune.notes[i + 1] });
  }
  written.set(tune, beats);
  return beats;
}

export type Harmony = { time: number; tonic: number; scale: number[]; chord: number };
/** A step of the scale as a pitch. In minor, the chord that leads home borrows its third from major. */
export function pitch({ tonic, scale, chord }: Harmony, step: number) {
  const degree = ((step % 7) + 7) % 7;
  return tonic + Math.floor(step / 7) * 12 + scale[degree] + (scale === MINOR && chord === 4 && degree === 6 ? 1 : 0);
}
/** Five notes that go with anything the band is doing. */
export const five = ({ scale }: Harmony) => (scale === MINOR ? [0, 2, 3, 4, 6] : [0, 1, 2, 4, 5]);

/** Turns pages: one beat at a time, slightly ahead, changing songs only between two bars. */
export class Player {
  song?: Song;
  private next = 0;
  private beat = 0;
  private bar = 0;
  private part = 0;
  private lap = 0;
  private queue?: { song: Song; lap: number };
  /** The chords of the last few seconds and the next half, for whatever wants to be in tune. */
  private chords: Harmony[] = Array.from({ length: 12 }, () => ({ time: -1, tonic: 65, scale: MAJOR, chord: 0 }));
  private written = 0;

  constructor(private band: Band) {}

  /** Straight away at `at`, or after the bar that is being played. */
  cue(song: Song, at?: number, lap = 0) {
    if (at === undefined && this.song) {
      this.queue = this.song === song && this.lap === lap ? undefined : { song, lap };
      return;
    }
    this.queue = undefined;
    this.begin(song, lap);
    this.next = at ?? this.band.context.currentTime + 0.1;
  }
  halt() {
    this.song = this.queue = undefined;
  }
  private begin(song: Song, lap: number) {
    [this.song, this.lap] = [song, lap];
    this.beat = this.bar = this.part = 0;
  }

  /** The chord at a given time. */
  heard(time: number) {
    let best = this.chords[0];
    for (const chord of this.chords) if (chord.time <= time && (chord.time > best.time || best.time > time)) best = chord;
    return best;
  }
  private note(time: number, song: Song, scale: number[], chord: number) {
    const slot = this.chords[this.written++ % this.chords.length];
    [slot.time, slot.tonic, slot.scale, slot.chord] = [time, song.tonic, scale, chord];
    return slot;
  }

  tick(now: number, ahead: number, silent: boolean) {
    // After a long freeze, skip what was missed instead of playing it in a heap.
    while (this.song && this.next < now + ahead) this.turn(silent || this.next < now);
  }

  private turn(silent: boolean) {
    if (this.queue && !this.beat) {
      this.begin(this.queue.song, this.queue.lap);
      this.queue = undefined;
      if (!silent) this.band.play("cymbal", 60, this.next, 1.4, 0.06, "right");
    }
    const song = this.song!;
    const long = 60 / (song.bpm * (1 + 0.05 * Math.min(4, this.lap)));
    if (!silent) {
      // The last beat before a border belongs to the next region: its leading chord, and a run up to its home note.
      if (this.queue && this.beat === song.meter - 1) this.lift(this.queue.song, long);
      else this.perform(song, long);
    }
    this.next += long;
    if (++this.beat < song.meter) return;
    this.beat = 0;
    if (++this.bar < song.parts[this.part].tune.chords.length) return;
    this.bar = 0;
    if (++this.part >= song.parts.length) this.part = song.from;
  }

  private lift(to: Song, long: number) {
    const harmony = this.note(this.next, to, to.scale, 4);
    for (const step of [4, 6, 8]) this.band.play("strings", pitch(harmony, step), this.next, long * 0.85, 0.07, "left");
    this.band.play("bass", pitch(harmony, 4) - 24, this.next, long * 0.8, 0.2);
    [4, 5, 6].forEach((step, i) => this.band.play("felt", pitch(harmony, step) + 12, this.next + (i * long) / 3, long / 2, 0.16));
  }

  private perform(song: Song, long: number) {
    const { band, next, beat, bar, lap } = this;
    const part = song.parts[this.part];
    const chords = part.tune.chords[bar];
    const chord = typeof chords === "number" ? chords : chords[beat < song.meter / 2 ? 0 : 1];
    const harmony = this.note(next, song, part.major ? MAJOR : song.scale, chord);
    const size = song.level;
    const when = (after: number) => next + long * (after === 0.5 ? (song.swing ?? 0.5) : after);
    const near = (step: number, around: number) => {
      const midi = pitch(harmony, chord + step);
      return midi + 12 * Math.round((around - midi) / 12);
    };
    song.backing({
      beat, bar,
      // Fuller and fuller, lap after lap.
      band: Math.min(3, part.band + lap),
      fresh: bar === 0,
      // A sixth instead of a major seventh, which would rub against the root in so small a space.
      chord: (around, count = 3) => [0, 2, 4, (pitch(harmony, chord + 6) - pitch(harmony, chord)) % 12 === 11 ? 5 : 6].slice(0, count).map((step) => near(step, around)).sort((a, b) => a - b),
      root: (above, fifth) => {
        const midi = pitch(harmony, chord + (fifth ? 4 : 0));
        return midi + 12 * Math.ceil((above - midi) / 12);
      },
      play: (voice, midi, after, beats, volume, seat) => band.play(voice, midi, when(after), beats * long, volume * size, seat),
    });
    const { lead, also, under, apart = 12 } = part;
    if (!lead) return;
    for (const { step, after, beats } of read(part.tune)[bar * song.meter + beat] ?? []) {
      const midi = pitch(harmony, step) + (song.move ?? 0);
      // Nobody plays the same thing twice in exactly the same way.
      const at = when(after) + Math.random() * 0.008;
      const volume = song.lead * size * (beat ? 0.92 : 1) * (0.94 + Math.random() * 0.12);
      const length = beats * long * 0.92;
      if (beats >= 1 && !after && chance(0.14)) {
        band.play(lead, pitch(harmony, step + 1) + (song.move ?? 0), at, 0.06, volume * 0.6);
        band.play(lead, midi, at + 0.07, length - 0.07, volume);
      } else band.play(lead, midi, at, length, volume);
      if (also || lap > 1) band.play(also ?? "box", midi + (also ? apart : 12), at, length, volume * 0.42, "right");
      const second = under ?? (lap ? lead : undefined);
      if (!second || beats < 1) continue;
      // The nearest note of the chord that is at least a third below.
      const below = [0, 2, 4].map((n) => near(n, midi - 9)).map((n) => (n > midi - 3 ? n - 12 : n));
      band.play(second, Math.max(...below), at, length, volume * 0.5, "right");
    }
  }
}
