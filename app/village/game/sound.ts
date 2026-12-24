import { Band, hertz, type Voice } from "./sound-band";
import { Hum } from "./sound-hum";
import { five, HOUSE, JOURNEY, PARTY, pitch, Player, VILLAGE } from "./sound-songs";

const LEVEL = 0.8;
/** Older effects were written for a quieter desk. */
const OLD = 0.62;
/** `note` and `rush` are asked for in small numbers, from the days when the music was hardly louder. */
const LIFT = 3;
/** Where Provence is in the journey: cicadas. */
const CICADAS = 2;

/** Everything is synthesised, so there are no audio files to download. */
export class Sound {
  on = true;
  private context?: AudioContext;
  private band?: Band;
  private player?: Player;
  private hum?: Hum;
  private timer?: ReturnType<typeof setInterval>;
  private dancing = false;
  private started = 0;
  /** Has been heard at least once. */
  private heard = false;
  private hidden = false;

  // The flight
  private region = -1;
  private level = -1;
  private state: "ground" | "count" | "fly" | "fallen" = "ground";
  private held = false;
  private best = 1;
  private row = 0;
  private rowAt = -9;
  private rings = 0;
  private ringAt = -9;

  /** Opening the phone's audio takes a while, so do it before the guest is waiting for it. */
  prepare() {
    if (this.context) return;
    try {
      this.context = new AudioContext();
      this.band = new Band(this.context, this.on ? LEVEL : 0);
      this.player = new Player(this.band);
      this.context.onstatechange = () => (this.heard ||= this.context?.state === "running");
    } catch {
      this.context = this.band = this.player = undefined;
    }
  }

  start() {
    this.prepare();
    if (!this.context || this.timer) return;
    void this.context.resume();
    this.player!.cue(VILLAGE, this.context.currentTime + 0.3);
    this.timer = setInterval(() => this.schedule(), 200);
  }

  toggle(on: boolean) {
    this.on = on;
    this.band?.out.gain.setTargetAtTime(on ? LEVEL : 0, this.context!.currentTime, 0.05);
  }

  hush(hidden: boolean) {
    this.hidden = hidden;
    if (hidden) void this.context?.suspend();
    else this.wake();
  }

  /**
   * A phone call or another app can stop the sound for good: iPhones then wait for a touch before
   * giving it back, so this is called on each of them.
   */
  wake() {
    if (this.context && this.timer && this.context.state !== "running" && !this.hidden) this.context.resume().catch(() => {});
  }

  /** Muted, or cut off by the phone: time stands still, and notes would pile up to play all at once. */
  private get silent() {
    return !this.on || (this.heard && this.context?.state !== "running");
  }

  stop() {
    clearInterval(this.timer);
    this.timer = undefined;
    if (this.context) this.context.onstatechange = null;
    void this.context?.close();
    this.context = this.band = this.player = this.hum = undefined;
  }

  /** Half a second of music at a time, and one instrument got ready for later. */
  private schedule() {
    if (!this.context) return;
    this.player!.tick(this.context.currentTime, 0.5, this.silent);
    this.band!.tune();
  }

  private tone(midi: number, at: number, length: number, volume: number, type: OscillatorType = "triangle", slide = 0) {
    if (!this.context || !this.band || this.silent) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const hz = hertz(midi);
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(hz, at);
    if (slide) oscillator.frequency.exponentialRampToValueAtTime(hz * 2 ** (slide / 12), at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume * OLD, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(this.band.game);
    oscillator.start(at);
    oscillator.stop(at + length + 0.02);
  }

  /** `hold` is how long it stays at its loudest, as a share of `length`; `rise` is in seconds. */
  private noise(at: number, length: number, volume: number, from: number, to: number, hold = 0, rise = 0.015) {
    if (!this.context || !this.band || this.silent) return;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    source.buffer = this.band.air;
    source.loop = true;
    filter.type = "bandpass";
    filter.Q.value = 0.6;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume * OLD, at + rise);
    if (hold) gain.gain.setValueAtTime(volume * OLD, at + Math.max(rise, length * hold));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(this.band.game);
    // Not always the same bit of air.
    source.start(at, Math.random() * 1.5);
    source.stop(at + length + 0.02);
  }

  /** An instrument of the band, on behalf of the game. */
  private ring(voice: Voice, midi: number, after: number, length: number, volume: number) {
    if (this.band && !this.silent) this.band.play(voice, midi, this.now() + after, length, volume, "game");
  }
  /** The nth note of the chord that is playing right now, counting up from a pitch. */
  private chord(n: number, from = 72) {
    const harmony = this.harmony();
    const notes = [0, 2, 4].map((step) => pitch(harmony, harmony.chord + step)).map((midi) => midi + 12 * Math.ceil((from - midi) / 12)).sort((a, b) => a - b);
    return notes[n % 3] + 12 * Math.floor(n / 3);
  }
  /** The nth of the five notes that suit the music, counting up from a pitch. */
  private scale(n: number, from = 76) {
    const harmony = this.harmony();
    const notes = five(harmony).map((step) => pitch(harmony, step)).map((midi) => midi + 12 * Math.ceil((from - midi) / 12)).sort((a, b) => a - b);
    return notes[n % 5] + 12 * Math.floor(n / 5);
  }
  private harmony = () => this.player?.heard(this.now()) ?? { time: 0, tonic: 65, scale: [0, 2, 4, 5, 7, 9, 11], chord: 0 };
  /** Music down to `to` for a while, then back. */
  private duck(to: number, seconds: number) {
    if (!this.band || this.held) return;
    const { gain } = this.band.music;
    gain.cancelScheduledValues(this.now());
    gain.setTargetAtTime(to, this.now(), 0.03);
    gain.setTargetAtTime(1, this.now() + seconds, 0.25);
  }
  private fade(to: number, slow: number) {
    const gain = this.band?.music.gain;
    gain?.cancelScheduledValues(this.now());
    gain?.setTargetAtTime(to, this.now(), slow);
  }

  /** From here on, music to dance to. */
  party() {
    this.dancing = true;
    this.started = this.now() + 0.6;
    this.fade(1, 0.05);
    this.player?.cue(PARTY, this.started);
  }

  /** Beats since the party began, or null when there is no sound to follow. */
  get pulse() {
    return this.dancing && this.context?.state === "running" ? (this.context.currentTime - this.started) * 2 : null;
  }

  /** By the fire, or back outside. */
  indoors(yes: boolean) {
    if (!this.dancing) this.player?.cue(yes ? HOUSE : VILLAGE);
  }

  /** For effects that live elsewhere: a note or a rush of air, `after` seconds from now. */
  note(midi: number, length: number, volume: number, type: OscillatorType = "sine", slide = 0, after = 0) { this.tone(midi, this.now() + after, length, volume * LIFT, type, slide); }
  rush(length: number, volume: number, from: number, to: number, after = 0) { this.noise(this.now() + after, length, volume * LIFT, from, to); }

  private now = () => this.context?.currentTime ?? 0;
  babble(pitch: number) { this.tone(pitch + Math.random() * 7, this.now(), 0.07, 0.3, "triangle", Math.random() * 5 - 2); }
  /** Soft on grass, a little scuff on sand and dirt. */
  step(loose: boolean) {
    this.tone(50 + Math.random() * 4, this.now(), 0.06, 0.24, "sine", -10);
    this.noise(this.now(), 0.05, loose ? 0.28 : 0.14, loose ? 2400 : 900, loose ? 1500 : 500);
  }
  pop() { this.tone(76, this.now(), 0.1, 0.42, "sine", 9); }
  door() { [0, 1, 3].forEach((n, i) => this.ring("felt", this.chord(n, 60), i * 0.09, 0.8, 0.2)); }
  yes() { [0, 1, 2, 3].forEach((n, i) => this.ring("box", this.chord(n), i * 0.075, 0.7, 0.17)); }
  no() { [67, 64].forEach((n, i) => this.ring("clarinet", n, i * 0.16, 0.2, 0.14)); }
  finale() {
    [65, 69, 72, 77, 81, 84].forEach((n, i) => {
      this.ring("box", n, i * 0.11, 1.2, 0.2);
      this.ring("guitar", n - 12, i * 0.11, 1.2, 0.16);
    });
  }
  firework() {
    this.tone(62, this.now(), 0.5, 0.4, "sine", -22);
    this.noise(this.now() + 0.12, 0.9, 0.24, 5200, 2600);
  }
  /** An engine coughing its way down. */
  sputter(seconds: number) {
    for (let t = 0; t < seconds; t += 0.075 + (t / seconds) * 0.05) this.tone(47 - (t / seconds) * 12, this.now() + t, 0.065, 0.28, "sawtooth", -3);
    this.tone(88, this.now(), seconds, 0.16, "sine", -26);
  }
  crash() {
    this.noise(this.now(), 0.7, 0.75, 900, 120);
    this.tone(48, this.now(), 0.45, 0.4, "sine", -20);
    [79, 74, 67].forEach((n, i) => this.ring("block", n, 0.16 + i * 0.11, 0.13, 0.3));
  }
  /** The two notes of a French fire engine. */
  pinpon() { for (let i = 0; i < 6; i++) this.ring("brass", i % 2 ? 71 : 69, i * 0.27, 0.23, 0.17); }
  water(seconds: number) { this.noise(this.now(), seconds, 0.24, 2600, 4200, 0.8, 0.12); }
  alert() { [81, 81].forEach((n, i) => this.ring("glass", n, i * 0.12, 0.2, 0.26)); }
  cork() { for (let i = 0; i < 6; i++) this.tone(58 + Math.random() * 8, this.now() + i * 0.045, 0.09, 0.5, "sine", 12); }
  takeoff() { for (let t = 0; t < 4; t += 0.07) this.tone(38 + Math.min(9, t * 4), this.now() + t, 0.075, 0.4 * (1 - t / 4.4), "sawtooth"); this.noise(this.now(), 4, 0.3, 400, 2400, 0.5, 1.6); }

  // ------------------------------------------------------------------ the flight

  /**
   * The music of a region (see STAGES in course.ts). Call it every frame if you like: the band
   * changes at the end of its bar. `level` keeps counting on later laps, which are faster and fuller.
   */
  fly(index: number, level: number) {
    if ((index === this.region && level === this.level) || this.state === "fallen" || !JOURNEY[index]) return;
    [this.region, this.level] = [index, level];
    // During the countdown the band waits for the "go".
    if (this.state === "count") return;
    this.state = "fly";
    this.player?.cue(JOURNEY[index], undefined, this.lap);
  }
  private get lap() {
    return Math.max(0, Math.floor(this.level / JOURNEY.length));
  }

  /** 3, 2, 1, then 0: the music starts on it. */
  count(left: number) {
    if (left && this.state !== "count") {
      this.state = "count";
      this.region = this.level = -1;
      this.best = 1;
      this.held = false;
      this.player?.halt();
      this.fade(0, 0.06);
    }
    if (left) {
      this.ring("felt", 72, 0, 0.6, 0.34);
      this.ring("felt", 60, 0, 0.6, 0.24);
      return this.ring("block", 79, 0, 0.12, 0.2);
    }
    [77, 81, 84].forEach((n) => this.ring("felt", n, 0, 1.2, 0.2));
    this.ring("cymbal", 60, 0, 1.4, 0.12);
    this.state = "fly";
    this.region = Math.max(0, this.region);
    this.level = Math.max(0, this.level);
    this.fade(1, 0.005);
    this.player?.cue(JOURNEY[this.region], this.now() + 0.03, this.lap);
  }

  /** Every frame: `climb` is the speed upwards. 0 for a silent engine. */
  engine(speed: number, climb = 0, turbo = false) {
    if (!this.band || this.state === "fallen" || this.state === "ground" || (!this.hum && !speed)) return;
    this.hum ??= new Hum(this.band);
    this.hum.set(this.held ? 0 : speed, climb, turbo, JOURNEY[Math.max(0, this.region)].tonic, this.region === CICADAS);
  }

  /** The multiplier, every frame: it only speaks up when it rises. */
  times(now: number) {
    if (now > this.best) for (const [i, n] of [now - 1, now, now + 2].entries()) this.ring("brass", this.chord(n, 67), i * 0.07, i > 1 ? 0.24 : 0.06, 0.3);
    this.best = now;
  }

  /** Pause: the band plays on, softly, and the engine is off. Every frame if you like. */
  hold(yes: boolean) {
    if (yes === this.held) return;
    this.held = yes;
    this.fade(yes ? 0.3 : 1, 0.12);
  }

  /** Glasses climb the scale for as long as they keep coming. */
  coupe() {
    const now = this.now();
    this.row = now - this.rowAt < 0.7 ? this.row + 1 : 0;
    this.rowAt = now;
    // At the top it dances on the last three notes.
    const n = this.row < 10 ? this.row : 7 + [2, 1, 2, 0][this.row % 4];
    this.ring("glass", this.scale(n), 0, 0.4, 0.38);
  }
  /** Three notes of the chord, a little higher with each ring in a row. */
  hoop() {
    const now = this.now();
    this.rings = now - this.ringAt < 3 ? Math.min(4, this.rings + 1) : 0;
    this.ringAt = now;
    for (const i of [0, 1, 2]) this.ring("box", this.chord(this.rings + i, 74), i * 0.05, 0.8, 0.26);
    this.noise(now, 0.25, 0.05, 3000, 7000);
  }
  perfect() {
    for (const i of [0, 1, 2, 3, 4]) this.ring("box", this.chord(i + 1, 74), 0.14 + i * 0.065, 1, 0.24);
    this.ring("bells", 60, 0.4, 0.2, 0.16);
  }
  near() {
    this.noise(this.now(), 0.26, 1.1, 700, 3600);
    this.tone(this.chord(2, 72), this.now() + 0.05, 0.18, 0.5, "sine", 5);
  }
  smash() {
    this.ring("snare", 60, 0, 0.2, 0.4);
    this.ring("drum", 55, 0, 0.3, 0.45);
    this.ring("block", this.chord(2, 76), 0.06, 0.12, 0.3);
  }
  /** Tin, wood, and two notes that say "aïe". */
  knock() {
    this.duck(0.35, 0.5);
    this.noise(this.now(), 0.35, 0.8, 1400, 260);
    this.ring("drum", 50, 0, 0.4, 0.75);
    this.ring("cowbell", 71, 0.02, 0.5, 0.3);
    [this.chord(1, 64), this.chord(0, 60)].forEach((n, i) => this.ring("brass", n, 0.2 + i * 0.16, i ? 0.35 : 0.1, 0.2));
  }
  /** The knock that did not count. */
  spared() {
    this.duck(0.5, 0.3);
    this.ring("drum", 55, 0, 0.3, 0.55);
    this.noise(this.now(), 0.2, 0.4, 1400, 500);
    [this.chord(0, 67), this.chord(2, 67)].forEach((n, i) => this.ring("clarinet", n, 0.2 + i * 0.12, 0.14, 0.22));
  }
  plaster() {
    // Unrolled, then pressed on.
    this.noise(this.now(), 0.16, 0.3, 1800, 5200);
    this.tone(64, this.now() + 0.16, 0.08, 0.35, "sine", 9);
    for (const i of [0, 1, 2]) this.ring("felt", this.chord(i, 72), 0.22 + i * 0.06, 1, 0.26);
  }
  turbo() {
    this.duck(0.55, 0.35);
    this.tone(52, this.now(), 0.09, 0.9, "sine", 22);
    this.ring("block", 72, 0, 0.1, 0.4);
    this.noise(this.now() + 0.05, 1.3, 0.24, 2600, 7500);
    for (let i = 0; i < 9; i++) this.ring("glass", this.scale(i, 72), 0.08 + i * 0.045, 0.3, 0.2);
  }
  sober() {
    this.tone(this.chord(1, 70), this.now(), 0.4, 0.5, "sine", -10);
    // Pardon.
    this.tone(67, this.now() + 0.5, 0.08, 0.6, "triangle", 10);
  }
  throw() { this.noise(this.now(), 0.3, 0.5, 2600, 900); this.tone(84, this.now(), 0.4, 0.2, "sine", -12); }
  caught() {
    for (const i of [0, 1, 2, 3]) this.ring("violin", this.chord(i, 69), i * 0.07, i > 2 ? 0.45 : 0.08, 0.28);
    // A kiss.
    this.tone(86, this.now() + 0.42, 0.07, 0.2, "sine", 14);
  }
  missed() { this.noise(this.now(), 0.25, 0.7, 1600, 500); this.tone(60, this.now() + 0.05, 0.1, 0.5, "sine", 12); }
  /** Through the flowers at a border. */
  gate() {
    this.duck(0.5, 0.75);
    [[0, 0, 0.09], [0, 0.12, 0.09], [0, 0.24, 0.09], [1, 0.36, 0.16], [2, 0.56, 0.5]].forEach(([n, at, length]) => {
      this.ring("brass", this.chord(n, 69), at, length, 0.2);
      this.ring("horn", this.chord(n, 60), at, length, 0.13);
    });
    this.ring("bells", 60, 0.56, 0.2, 0.2);
  }
  /** All the way round. */
  lapped() {
    this.gate();
    for (let i = 0; i < 6; i++) this.ring("box", this.chord(i, 77), 0.7 + i * 0.08, 1.2, 0.17);
    this.ring("cymbal", 60, 0.56, 1.4, 0.16);
  }
  /** Out of plasters. */
  fall() {
    this.state = "fallen";
    this.fade(0, 0.35);
    this.hum?.die(1.6);
    this.tone(88, this.now(), 1.7, 0.5, "sine", -24);
    for (const i of [0, 1, 2, 3, 4]) this.ring("drum", 52 - i, 0.25 + i * 0.26 + i * i * 0.012, 0.2, 0.4);
  }

  /** Down, in whatever there is below: each region has its own way of being ridiculous. */
  landing(index = this.region) {
    this.state = "fallen";
    this.hum?.stop();
    this.hum = undefined;
    const now = this.now();
    const plop = (at: number, n: number) => { for (let i = 0; i < n; i++) this.tone(58 + Math.random() * 14, now + at + i * 0.11 + Math.random() * 0.05, 0.09, 0.26, "sine", 13); };
    const bleat = (voice: Voice, notes: number[], at: number, each: number, volume = 0.2) => notes.forEach((n, i) => this.ring(voice, n, at + i * each, each * 0.8, volume));
    this.ring("drum", 45, 0, 0.5, 0.6);
    switch (index) {
      case 1: // Through the vines: leaves, a cork, and somebody pours.
        for (let i = 0; i < 7; i++) this.noise(now + i * 0.07, 0.09, 1.4 - i * 0.12, 2600 - i * 200, 1200);
        this.tone(55, now + 0.75, 0.08, 0.8, "sine", 20);
        for (let i = 0; i < 6; i++) this.tone(60 + i * 2, now + 1.05 + i * 0.13, 0.11, 0.55, "sine", 6);
        break;
      case 2: // Lavender: soft, and it tickles the nose.
        this.noise(now, 0.6, 0.6, 1100, 350);
        bleat("clarinet", [70, 72, 75], 0.65, 0.17, 0.14);
        this.noise(now + 1.25, 0.32, 1, 3800, 1100);
        this.tone(74, now + 1.25, 0.22, 0.4, "triangle", -14);
        break;
      case 3: // Snow, then a cow who has seen it all.
        this.noise(now, 1.1, 0.7, 1500, 300);
        for (let i = 0; i < 4; i++) this.ring("cowbell", 74 + (i % 2) * 2, 0.6 + i * 0.16, 0.6, 0.3 - i * 0.04);
        this.tone(53, now + 1.35, 0.75, 0.5, "sawtooth", -4);
        break;
      case 4: // A cloud is a mattress.
        for (let i = 0; i < 4; i++) this.tone(55 + i * 3, now + i * 0.3, 0.26 - i * 0.03, 0.5 - i * 0.1, "triangle", i % 2 ? -12 : 14);
        for (let i = 0; i < 9; i++) this.ring("box", 75 + [0, 2, 4, 7, 9, 12, 14, 16, 19][i], 0.9 + i * 0.06, 1, 0.15);
        break;
      case 5: // The Seine, and a river boat that has right of way.
        this.noise(now, 1.1, 0.9, 1700, 260);
        plop(0.6, 4);
        for (const n of [53, 57, 60]) this.ring("brass", n, 1.15, 0.8, 0.13);
        break;
      default: // The bay, and a duck.
        this.noise(now, 1.1, 0.9, 1700, 260);
        plop(0.55, 5);
        for (let i = 0; i < 3; i++) this.tone(66 - i, now + 1.2 + i * 0.2, 0.13, 0.36, "sawtooth", -5);
    }
    // Then something gentle to read the results by.
    this.player?.cue(HOUSE, now + 2.6);
    this.band?.music.gain.cancelScheduledValues(now);
    this.band?.music.gain.setTargetAtTime(0, now, 0.2);
    this.band?.music.gain.setTargetAtTime(0.85, now + 2.4, 0.08);
  }
  /** A stamp on the boarding pass, one step higher each time. */
  stamp(n: number) {
    this.ring("drum", 52, 0, 0.2, 0.5);
    this.ring("felt", this.scale(n, 65), 0, 0.5, 0.26);
  }
  /** A new record deserves a wedding march. Well, the trumpets of one. */
  record() {
    this.duck(0.12, 3);
    const t = 0.13;
    [[72, 0], [72, 1], [72, 2], [72, 3, 3], [76, 6], [76, 7], [76, 8], [76, 9, 3], [79, 12], [79, 13], [79, 14], [84, 15, 7]].forEach(([n, at, beats = 0.8]) => {
      this.ring("brass", n, at * t, beats * t, 0.24);
      if (beats > 1) for (const under of [60, 64, 67, 72, 76, 79].filter((m) => m < n).slice(-2)) this.ring("horn", under, at * t, beats * t, 0.12);
    });
    this.ring("cymbal", 60, 15 * t, 1.5, 0.2);
    this.ring("bells", 60, 15 * t, 0.2, 0.2);
  }

  /** Back to the party, which has been dancing in time all along. */
  home() {
    if (this.state === "ground") return;
    this.state = "ground";
    this.region = this.level = -1;
    this.held = false;
    this.hum?.stop();
    this.hum = undefined;
    // On the next bar of two seconds, so that the dancers are still on the beat.
    const next = this.started + Math.ceil((this.now() + 0.3 - this.started) / 2) * 2;
    this.player?.cue(this.dancing ? PARTY : VILLAGE, next);
    this.fade(0, 0.08);
    this.band?.music.gain.setTargetAtTime(1, next - 0.03, 0.01);
  }
}
