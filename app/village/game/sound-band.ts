/**
 * The instruments and the mixing desk. Plucked and struck things are worked out once, sample by sample,
 * then replayed at the right pitch; blown and bowed ones are oscillators with a wave of their own.
 * A note costs two to four nodes, all gone when it ends.
 */

const RATE = 24000;
/** How loud the band and the game are: glasses and rings must stand out against any tune. */
const DESK = { music: 0.4, game: 0.62 };
/** Harmonics or partials: how many times the pitch, how loud, and how long they ring in seconds. */
type Partial = [ratio: number, volume: number, ring: number];

const random = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 1073741823.5 - 1;

/** Partials that fade one after the other, as in anything that is struck. */
function struck(hz: number, seconds: number, partials: Partial[], attack = 0.002) {
  const data = new Float32Array(Math.ceil(seconds * RATE));
  for (const [ratio, volume, ring] of partials) {
    const turn = (2 * Math.PI * hz * ratio) / RATE;
    if (turn > 2.8) continue;
    // A sine that fades, one multiplication at a time.
    const fade = Math.exp(-6.9 / (ring * RATE));
    const [a, b] = [2 * fade * Math.cos(turn), -fade * fade];
    let [y1, y2] = [0, -Math.sin(turn) / fade];
    for (let i = 0; i < data.length; i++) {
      const y = i ? a * y1 + b * y2 : 0;
      data[i] += y * volume;
      [y2, y1] = [i ? y1 : y2, y];
    }
  }
  return shape(data, attack);
}
/** A string going round and round in a loop that dulls it a little each time (Karplus and Strong). */
function plucked(hz: number, seconds: number, ring: number, soft: number) {
  const data = new Float32Array(Math.ceil(seconds * RATE));
  const noise = random(7);
  const size = Math.round(RATE / hz - 0.5);
  const line = new Float32Array(size);
  let last = 0;
  for (let k = 0; k < 2; k++) for (let i = 0; i < size; i++) line[i] = last += (noise() - last) * soft;
  const middle = line.reduce((sum, x) => sum + x, 0) / size;
  const keep = 10 ** (-3 / (hz * ring));
  let before = 0;
  for (let i = 0; i < data.length; i++) {
    const k = i % size;
    const now = line[k] - (i < size ? middle : 0);
    data[i] = now;
    line[k] = keep * 0.5 * (now + before);
    before = now;
  }
  return shape(data, 0.001);
}
/** Noise between two pitches, fading. */
function brushed(seconds: number, low: number, high: number, ring: number, attack = 0.001) {
  const data = new Float32Array(Math.ceil(seconds * RATE));
  const noise = random(11);
  const [a, b] = [1 - Math.exp((-2 * Math.PI * high) / RATE), 1 - Math.exp((-2 * Math.PI * low) / RATE)];
  let [top, floor] = [0, 0];
  for (let i = 0; i < data.length; i++) {
    top += (noise() - top) * a;
    floor += (top - floor) * b;
    data[i] = (top - floor) * Math.exp((-6.9 * i) / (ring * RATE));
  }
  return shape(data, attack);
}
/** Loudest point at 1, a clean start and a clean end. */
function shape(data: Float32Array<ArrayBuffer>, attack: number) {
  const [rise, tail] = [attack * RATE, Math.min(data.length / 4, 0.03 * RATE)];
  let most = 0;
  for (let i = 0; i < data.length; i++) {
    if (i < rise) data[i] *= i / rise;
    if (data.length - i < tail) data[i] *= (data.length - i) / tail;
    most = Math.max(most, Math.abs(data[i]));
  }
  for (let i = 0; i < data.length; i++) data[i] /= most;
  return data;
}
const mixed = (...parts: [Float32Array<ArrayBuffer>, number][]) => {
  const data = new Float32Array(Math.max(...parts.map(([part]) => part.length)));
  for (const [part, volume] of parts) part.forEach((x, i) => (data[i] += x * volume));
  return shape(data, 0);
};

/** Struck and plucked: the pitches worth working out, and how. Notes in between are played faster or slower. */
const SAMPLES = {
  guitar: { at: [45, 52, 59, 66, 73, 80], make: (hz: number) => plucked(hz, 1.3, 1.7, 0.42) },
  pizz: { at: [50, 60, 70, 80], make: (hz: number) => struck(hz, 0.5, [[1, 1, 0.5], [2, 0.6, 0.34], [3, 0.4, 0.22], [4, 0.22, 0.15], [5, 0.16, 0.1], [7, 0.08, 0.06]]) },
  felt: { at: [52, 64, 76], make: (hz: number) => struck(hz, 1.6, [[1, 1, 2.2], [2, 0.42, 1.5], [3, 0.2, 0.9], [4, 0.1, 0.6], [5, 0.05, 0.4]], 0.007) },
  box: { at: [66, 76, 86], make: (hz: number) => struck(hz, 1.5, [[1, 1, 2], [2, 0.1, 1.2], [3, 0.2, 0.7], [4.2, 0.1, 0.16], [6.3, 0.07, 0.08]]) },
  // Mostly overtones: a phone hears nothing of the note itself, and the ear puts it back.
  bass: { at: [32, 41, 50], make: (hz: number) => struck(hz, 0.95, [[1, 0.8, 1.2], [2, 0.8, 0.95], [3, 0.5, 0.7], [4, 0.32, 0.5], [5, 0.18, 0.35], [6, 0.1, 0.25]], 0.005) },
  glass: { at: [80, 92], make: (hz: number) => struck(hz, 0.6, [[1, 1, 0.75], [2, 0.32, 0.5], [3, 0.14, 0.3], [5.4, 0.12, 0.07]], 0.001) },
  cowbell: { at: [76], make: (hz: number) => struck(hz, 0.7, [[1, 1, 0.8], [1.5, 0.5, 0.5], [2.52, 0.3, 0.35], [4.1, 0.2, 0.15]]) },
  kick: { at: [36], make: () => { const d = new Float32Array(0.24 * RATE); for (let i = 0, p = 0; i < d.length; i++) { const t = i / RATE; p += (2 * Math.PI * (52 + 190 * Math.exp(-t * 38))) / RATE; d[i] = Math.tanh(2.2 * Math.sin(p)) * Math.exp(-t * 15); } return shape(d, 0.001); } },
  drum: { at: [48], make: (hz: number) => mixed([struck(hz, 0.4, [[1, 1, 0.5], [1.6, 0.6, 0.3], [2.3, 0.4, 0.2], [3.1, 0.2, 0.12]]), 1], [brushed(0.05, 300, 3000, 0.05), 0.3]) },
  brush: { at: [60], make: () => brushed(0.16, 1400, 6000, 0.2, 0.012) },
  snare: { at: [60], make: (hz: number) => mixed([brushed(0.18, 900, 7000, 0.2), 1], [struck(hz * 0.75, 0.12, [[1, 1, 0.14], [1.7, 0.5, 0.1]]), 0.6]) },
  hat: { at: [60], make: () => brushed(0.06, 6000, 11000, 0.06) },
  bells: { at: [60], make: () => mixed([brushed(0.13, 5000, 11000, 0.14, 0.004), 1], [struck(4300, 0.2, [[1, 1, 0.2], [1.37, 0.9, 0.16], [1.93, 0.7, 0.12]]), 0.35]) },
  block: { at: [79], make: (hz: number) => struck(hz, 0.12, [[1, 1, 0.12], [2.7, 0.4, 0.05]]) },
  cymbal: { at: [60], make: () => brushed(1.5, 3200, 9500, 1.7, 0.006) },
} satisfies Record<string, { at: number[]; make: (hz: number) => Float32Array<ArrayBuffer> }>;

/** Blown and bowed: harmonics from the first one up, detuned copies, seconds to rise and to fade. */
const WAVES = {
  musette: { wave: [1, 0.75, 0.6, 0.5, 0.3, 0.28, 0.16, 0.12, 0.09, 0.06], copies: [-7, 7], attack: 0.03, fade: 0.09, shake: 0 },
  flute: { wave: [1, 0.28, 0.12, 0.04], copies: [0], attack: 0.05, fade: 0.12, shake: 1 },
  clarinet: { wave: [1, 0.06, 0.5, 0.05, 0.22, 0.03, 0.1], copies: [0], attack: 0.03, fade: 0.08, shake: 0.5 },
  violin: { wave: [1, 0.6, 0.42, 0.34, 0.2, 0.15, 0.1, 0.07, 0.05], copies: [0], attack: 0.035, fade: 0.1, shake: 1.5 },
  horn: { wave: [1, 0.8, 0.5, 0.26, 0.13, 0.07, 0.03], copies: [-3, 3], attack: 0.06, fade: 0.18, shake: 0 },
  brass: { wave: [1, 0.9, 0.75, 0.55, 0.4, 0.26, 0.17, 0.1, 0.06], copies: [0], attack: 0.018, fade: 0.08, shake: 0 },
  pad: { wave: [1, 0.35, 0.22, 0.1, 0.06], copies: [-6, 6], attack: 0.45, fade: 0.6, shake: 0 },
  strings: { wave: [1, 0.5, 0.33, 0.22, 0.14, 0.08], copies: [-5, 5], attack: 0.07, fade: 0.14, shake: 0 },
} satisfies Record<string, { wave: number[]; copies: number[]; attack: number; fade: number; shake: number }>;

export type Voice = keyof typeof SAMPLES | keyof typeof WAVES;
/** Where a note comes from: the left, middle and right of the orchestra, or the game itself. */
export type Seat = "left" | "middle" | "right" | "game";
export const hertz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

export class Band {
  /** After the limiter, so that nothing depends on whether the sound is on. */
  readonly out: GainNode;
  /** All of the music together: it makes room for what matters. */
  readonly music: GainNode;
  readonly game: GainNode;
  private seats: Record<Seat, AudioNode>;
  private made = new Map<string, { buffer: AudioBuffer; pitch: number }>();
  private waves = new Map<string, PeriodicWave>();
  private wobble: GainNode;
  /** What is still to be worked out, a little at a time, before anybody needs it. */
  private wanted = Object.entries(SAMPLES).flatMap(([voice, { at }]) => at.map((_, i) => [voice, i] as [keyof typeof SAMPLES, number]));
  private hiss?: AudioBuffer;

  constructor(readonly context: BaseAudioContext, level: number) {
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -7;
    limiter.knee.value = 6;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.16;
    this.out = this.gain(level, context.destination);
    limiter.connect(this.out);
    // A small room with wooden walls.
    const room = context.createConvolver();
    room.buffer = this.walls(0.9);
    room.connect(limiter);
    this.music = this.gain(1);
    this.game = this.gain(1);
    for (const [bus, level, echo] of [[this.music, DESK.music, 0.3], [this.game, DESK.game, 0.16]] as const) {
      bus.connect(this.gain(level, limiter));
      bus.connect(this.gain(level * echo, room));
    }
    const seat = (side: number) => {
      const pan = context.createStereoPanner();
      pan.pan.value = side;
      pan.connect(this.music);
      return pan;
    };
    this.seats = { left: seat(-0.4), middle: this.music, right: seat(0.4), game: this.game };
    const shake = context.createOscillator();
    shake.frequency.value = 5.3;
    shake.connect((this.wobble = this.gain(9)));
    shake.start();
  }

  gain(value: number, to?: AudioNode) {
    const gain = this.context.createGain();
    gain.gain.value = value;
    if (to) gain.connect(to);
    return gain;
  }

  private walls(seconds: number) {
    const { context } = this;
    const buffer = context.createBuffer(2, seconds * context.sampleRate, context.sampleRate);
    for (const side of [0, 1]) {
      const data = buffer.getChannelData(side);
      const noise = random(31 + side * 18);
      let dull = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / data.length;
        dull += (noise() - dull) * (0.75 - t * 0.55);
        data[i] = dull * Math.exp(-6 * t) * Math.min(1, i / 300);
      }
    }
    return buffer;
  }

  /** Two seconds of air, to be used in a loop. */
  get air() {
    if (this.hiss) return this.hiss;
    this.hiss = this.context.createBuffer(1, RATE * 2, RATE);
    const [data, noise] = [this.hiss.getChannelData(0), random(5)];
    for (let i = 0; i < data.length; i++) data[i] = noise();
    return this.hiss;
  }

  /** Works out one more instrument. Called now and then, so that no single moment is slow. */
  tune() {
    const next = this.wanted.pop();
    if (next) this.sample(...next);
  }

  private sample(voice: keyof typeof SAMPLES, i: number) {
    const key = voice + i;
    let sample = this.made.get(key);
    if (!sample) {
      const { at, make } = SAMPLES[voice];
      const hz = hertz(at[i]);
      const data = make(hz);
      const buffer = this.context.createBuffer(1, data.length, RATE);
      buffer.copyToChannel(data, 0);
      // The loop of a string is a whole number of samples, so its pitch is only nearly right.
      const pitch = voice === "guitar" ? at[i] + 12 * Math.log2(RATE / (Math.round(RATE / hz - 0.5) + 0.5) / hz) : at[i];
      this.made.set(key, (sample = { buffer, pitch }));
    }
    return sample;
  }

  play(voice: Voice, midi: number, at: number, length: number, volume: number, seat: Seat = "middle") {
    const { context } = this;
    const gain = context.createGain();
    const { gain: level } = gain;
    gain.connect(this.seats[seat]);
    if (voice in SAMPLES) {
      const name = voice as keyof typeof SAMPLES;
      const { at: pitches } = SAMPLES[name] as { at: number[] };
      let near = 0;
      pitches.forEach((pitch, i) => Math.abs(pitch - midi) < Math.abs(pitches[near] - midi) && (near = i));
      const { buffer, pitch } = this.sample(name, near);
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = 2 ** ((midi - pitch) / 12);
      level.setValueAtTime(volume, at);
      level.setTargetAtTime(0, at + length, 0.045);
      source.connect(gain);
      source.start(at);
      source.stop(at + length + 0.25);
      return;
    }
    const { wave, copies, attack, fade, shake } = WAVES[voice as keyof typeof WAVES];
    let form = this.waves.get(voice);
    if (!form) this.waves.set(voice, (form = context.createPeriodicWave(new Float32Array(wave.length + 1), new Float32Array([0, ...wave]))));
    const rise = Math.min(attack, length * 0.5);
    level.setValueAtTime(0, at);
    level.linearRampToValueAtTime(volume / copies.length, at + rise);
    level.setTargetAtTime((volume / copies.length) * 0.72, at + rise, 0.35);
    level.setTargetAtTime(0, Math.max(at + rise, at + length), fade / 2.5);
    for (const cents of copies) {
      const oscillator = context.createOscillator();
      oscillator.setPeriodicWave(form);
      oscillator.frequency.value = hertz(midi);
      oscillator.detune.value = cents;
      // Only notes that are held tremble.
      if (shake && length > 0.3) this.wobble.connect(oscillator.detune);
      oscillator.connect(gain);
      oscillator.start(at);
      oscillator.stop(at + length + fade * 2.5);
    }
  }
}
