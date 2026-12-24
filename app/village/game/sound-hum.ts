import { hertz, type Band } from "./sound-band";

/** The engine and the wind: two voices that never stop during a flight, moved gently instead of remade. */
export class Hum {
  private engine: OscillatorNode;
  private putt: OscillatorNode;
  private tone: BiquadFilterNode;
  private breath: BiquadFilterNode;
  private motor: GainNode;
  private wind: GainNode;
  private air: AudioBufferSourceNode;
  private cicadas: GainNode;
  private song: AudioBufferSourceNode;
  private last = -1;

  constructor(private band: Band) {
    const { context } = band;
    this.motor = band.gain(0, band.game);
    // A small propeller: the sound comes and goes many times a second.
    const blades = band.gain(0.65, this.motor);
    this.putt = context.createOscillator();
    this.putt.frequency.value = 17;
    const depth = band.gain(0.35);
    this.putt.connect(depth);
    depth.connect(blades.gain);
    this.tone = context.createBiquadFilter();
    this.tone.type = "lowpass";
    this.tone.frequency.value = 600;
    this.tone.connect(blades);
    this.engine = context.createOscillator();
    // Little of the lowest note: phones cannot play it, and headphones would have too much.
    this.engine.setPeriodicWave(context.createPeriodicWave(new Float32Array(10), new Float32Array([0, 0.3, 0.7, 1, 0.85, 0.7, 0.5, 0.4, 0.28, 0.2])));
    this.engine.frequency.value = 80;
    this.engine.connect(this.tone);

    this.wind = band.gain(0, band.game);
    this.breath = context.createBiquadFilter();
    this.breath.type = "bandpass";
    this.breath.Q.value = 0.7;
    this.breath.connect(this.wind);
    this.air = context.createBufferSource();
    this.air.buffer = band.air;
    this.air.loop = true;
    this.air.connect(this.breath);

    this.cicadas = band.gain(0, band.game);
    this.song = context.createBufferSource();
    this.song.buffer = this.insects();
    this.song.loop = true;
    this.song.connect(this.cicadas);
    for (const source of [this.putt, this.engine, this.air, this.song]) source.start();
  }

  /** A second and a half of cicadas: two of them, never quite together. */
  private insects() {
    const rate = 24000;
    const buffer = this.band.context.createBuffer(1, rate * 1.5, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const rasp = (hz: number, turns: number) => Math.sin(2 * Math.PI * hz * t) * Math.max(0, Math.sin(2 * Math.PI * turns * t)) ** 3;
      data[i] = 0.5 * rasp(5200, 28) * (0.65 + 0.35 * Math.sin((2 * Math.PI * t) / 1.5)) + 0.35 * rasp(6100, 22) * (0.6 - 0.4 * Math.sin((2 * Math.PI * t) / 0.75));
    }
    return buffer;
  }

  /** `home` is a note of the music, so that level flight is in tune with it. */
  set(speed: number, climb: number, turbo: boolean, home: number, insects: boolean) {
    const now = this.band.context.currentTime;
    // Ten times a second is plenty, and every change is a slide.
    if (now - this.last < 0.1) return;
    this.last = now;
    const flying = speed > 0;
    // The note nearest to what this speed would give: the home note or its fifth.
    const wish = 38 + Math.min(1, speed / 34) * 12;
    let base = home;
    for (const note of [home, home + 7]) for (const up of [-36, -24, -12, 0]) if (Math.abs(note + up - wish) < Math.abs(base - wish)) base = note + up;
    const midi = base + Math.max(-2, Math.min(2, climb * 0.22)) + (turbo ? 5 : 0);
    const move = (param: AudioParam, value: number, slow: number) => param.setTargetAtTime(value, now, slow);
    if (flying) {
      move(this.engine.frequency, hertz(midi), 0.12);
      move(this.putt.frequency, 13 + speed * 0.4 + climb * 0.5, 0.15);
      move(this.tone.frequency, 750 + speed * 20 + Math.max(0, climb) * 45 + (turbo ? 500 : 0), 0.15);
      move(this.breath.frequency, 500 + speed * 34 - climb * 40, 0.3);
    }
    move(this.motor.gain, flying ? 0.1 + Math.max(0, climb) * 0.008 + (turbo ? 0.03 : 0) : 0, 0.15);
    move(this.wind.gain, flying ? 0.025 + (speed / 34) ** 2 * 0.05 + Math.abs(climb) * 0.002 + (turbo ? 0.03 : 0) : 0, 0.3);
    move(this.cicadas.gain, flying && insects ? 0.03 : 0, 1.2);
  }

  /** Out of breath: down it goes, coughing. */
  die(seconds: number) {
    const now = this.band.context.currentTime;
    this.last = now;
    this.engine.frequency.setTargetAtTime(34, now, seconds * 0.6);
    this.putt.frequency.setTargetAtTime(5, now, seconds * 0.4);
    this.motor.gain.setTargetAtTime(0.16, now, 0.1);
    this.wind.gain.setTargetAtTime(0.06, now, 0.4);
    this.breath.frequency.setTargetAtTime(1500, now, seconds * 0.5);
  }

  stop() {
    const now = this.band.context.currentTime;
    for (const { gain } of [this.motor, this.wind, this.cicadas]) gain.setTargetAtTime(0, now, 0.08);
    for (const source of [this.putt, this.engine, this.air, this.song]) source.stop(now + 0.8);
  }
}
