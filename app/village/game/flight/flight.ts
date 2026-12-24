import * as THREE from "three";
import { bendAt, damp, uniforms } from "../kit";
import type { Puffs } from "../puffs";
import type { Sound } from "../sound";
import { course, LAP, SEA, spot as newSpot, stageAt, STAGES, type RegionId } from "./course";
import { createEffects } from "./effects";
import { caught, clearance, createRun, isHazard, PLASTERS, TALL, TURBO, whereIs, WIDE, type Danger, type Event, type Item, type Run } from "./rules";
import { buildPieces, lift, type Piece } from "./scenery";
import { toLake } from "./world/regions/alps-lake";
import { createWorld } from "./world/world";

export type Hud = {
  score: number;
  times: number;
  plasters: number;
  fizz: number;
  turbo: boolean;
  /** Stages of the journey so far, from 0; it keeps counting on the second time round (see STAGES in course.ts). */
  level: number;
  /** How far through that stage, 0 to 1. */
  progress: number;
};
export type FlightHooks = {
  onHud: (hud: Hud) => void;
  /** Something the captain has to say on the radio. */
  onRadio: (text: string) => void;
  /** `place` is what the captain says about where they came down. */
  onOver: (score: number, level: number, place?: string) => void;
  /** Everything in view has been made: the picture may be uncovered. The countdown starts now. */
  onReady?: () => void;
  /** 3, 2, 1, then 0 when the plane is theirs. */
  onCount: (left: number) => void;
};
export type FlightOptions = {
  parent: THREE.Object3D;
  sea: THREE.Object3D;
  camera: THREE.PerspectiveCamera;
  plane: { group: THREE.Group; spin: (dt: number, speed: number) => void };
  puffs: Puffs;
  sound: Sound;
  calm: boolean;
  font: string;
  canvas: HTMLCanvasElement;
};

const SIZE = 0.62;
/** Milliseconds per picture spent on building the country ahead, and while nobody can see the picture. */
const WORK = 3;
const HURRY = 36;
const BEND = 0.00075;
const LINES: Partial<Record<Event, string[]>> = {
  hit: ["It’s nothing. We still have two band-aids.", "One band-aid left. And one parachute. Mine."],
  spared: ["That one doesn’t count. It was the wind."],
  turbo: ["Bottoms up!", "Cheers!", "This one’s for table 9!"],
  sober: ["And now, a large glass of water.", "Not a word to the bride."],
  lap: ["Passing the buffet again!", "Faster, the cheese is coming!", "One more lap and the tie comes off."],
  plaster: ["A band-aid! That’ll hold."],
  fall: ["Somebody call the groom!"],
};
/** Said at the border, by the region one enters. */
const WELCOME: Partial<Record<RegionId, string>> = {
  vineyards: "Wine country. Finally, a place that gets me.",
  provence: "Provence. Close your eyes, breathe. Not you, you’re flying.",
  alps: "The Alps. I hope you packed a sweater.",
  clouds: "Above the clouds, it’s always sunny. Almost.",
  paris: "Paris. Keep your bag where you can see it.",
};
/** Said the first time each danger shows up, and never again: people who play twice know. */
const WARNING: Record<Danger, string> = {
  balloon: "A balloon. We go around. We don’t argue.",
  gull: "That gull stole a canapé. We don’t get involved.",
  cork: "A shaking bottle? Don’t hang around above it.",
  boule: "Pétanque in progress. They aim like they dance.",
  cabin: "A cable car. At least that one’s on time.",
  cheese: "Incoming cheese. The whole platter.",
  storm: "That cloud wasn’t invited. Don’t fly under it.",
  paper: "Look, the late RSVPs.",
  pigeon: "Pigeons. They came for the rice.",
  drone: "The photographer wants one last shot. Since noon.",
};
const LANDED: Record<RegionId, string> = {
  bay: "Ladies and gentlemen, we are now a boat. Almost as planned.",
  vineyards: "Ladies and gentlemen, welcome to a very good vintage.",
  provence: "Ladies and gentlemen, lavender. Your bags will smell lovely.",
  alps: "Ladies and gentlemen, a black run. Keep your shoes on.",
  clouds: "Ladies and gentlemen, a cloud. Please do not step out.",
  paris: "Ladies and gentlemen, the Seine. They say you can swim in it.",
};
const LAKE = "Ladies and gentlemen, a mountain lake. The water is refreshing.";
/** What is under this point: the lake in the Alps is water like the bay, only a hand above the ground. */
const onLake = (s: number, u: number) => {
  const { index, d } = stageAt(s);
  return STAGES[index].id === "alps" && toLake(d, u) < 0.97;
};
const under = (s: number, u: number): RegionId => (onLake(s, u) ? "bay" : STAGES[stageAt(s).index].id);
const rise = (s: number, u: number) => (onLake(s, u) ? 0.16 : 0);
/** How the plane comes to rest: height, nose down, on one side, and whether it floats. */
const REST: Record<RegionId, { up: number; nose: number; side: number; floats?: boolean; colours: string[] }> = {
  bay: { up: 0.42, nose: 0.22, side: 0, floats: true, colours: ["#ffffff", "#d8f5ff", "#8fdcf0"] },
  vineyards: { up: 0.72, nose: 0.42, side: 0.24, colours: ["#8fd066", "#5fae58", "#8a4f9e", "#c9a06a"] },
  provence: { up: 0.62, nose: 0.2, side: -0.3, colours: ["#9a7be0", "#c9b3ff", "#7fb35f", "#8f6fd0"] },
  alps: { up: 0.82, nose: 1, side: 0.12, colours: ["#ffffff", "#e3f0ff", "#cfe4fa"] },
  clouds: { up: 0.5, nose: 0.06, side: 0.08, floats: true, colours: ["#ffffff", "#ffe3e8", "#ffd0d8"] },
  paris: { up: 0.4, nose: -0.42, side: 0.1, floats: true, colours: ["#ffffff", "#bcd6ff", "#7fa4e0"] },
};
/** How high people sit on whatever each region gives them to sit on. */
const SEATS: Record<RegionId, number> = { bay: -0.42, vineyards: 0.05, provence: 0.09, alps: 0.22, clouds: -0.12, paris: 0.36 };
const CATCHES = ["Got it!", "Finally!", "Again?!", "About time!", "Mom, look!", "I’m taken!"];
const SMASHED: Record<Danger, string> = {
  balloon: "Pop!", gull: "The canapé!", cork: "Cheers!", boule: "Strike!", cabin: "Last stop!", cheese: "Fondue!", paper: "RSVP received!", storm: "Shoo!", drone: "The photos will be blurry", pigeon: "The rice is ours!",
};

export function createFlight({ parent, sea, camera, plane, puffs, sound, calm, canvas }: FlightOptions) {
  const world = new THREE.Group();
  const pieces = buildPieces(world);
  const effects = createEffects(world, calm);
  const land = createWorld(world);
  world.visible = false;
  parent.add(world);

  const spot = newSpot();
  const other = newSpot();
  const at = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const scale = new THREE.Vector3();
  const look = new THREE.Vector3();
  const tint = new THREE.Color();
  const WHITE = new THREE.Color(1, 1, 1);

  /** A point beside the course: `u` to the right. */
  const beside = (s: number, u: number, out = at) => {
    course(s, spot);
    return out.set(spot.x - spot.tz * u, spot.y, spot.z + spot.tx * u);
  };
  type Pose = { size?: number; yaw?: number; pitch?: number; roll?: number; wide?: number; tall?: number; long?: number; colour?: string };
  const put = (piece: Piece, s: number, u: number, y: number, { size = 1, yaw = 0, pitch = 0, roll = 0, wide = 1, tall = 1, long = 1, colour }: Pose = {}) => {
    const mesh = pieces.get(piece);
    const n = mesh.count;
    if (n >= mesh.instanceMatrix.count) return;
    mesh.count++;
    beside(s, u).y = y;
    euler.set(pitch, Math.atan2(spot.tx, spot.tz) + yaw, roll);
    mesh.setMatrixAt(n, matrix.compose(at, turn.setFromEuler(euler), scale.set(size * wide, size * tall, size * long)));
    mesh.setColorAt(n, colour ? tint.set(colour) : WHITE);
  };

  let run: Run | undefined;
  let hooks: FlightHooks | undefined;
  let paused = false;
  let count = 0;
  let counted = 4;
  let time = 0;
  let shake = 0;
  let slow = 0;
  let spin = 0;
  let roll = 0;
  let wide = 0;
  let every = 0;
  let after = 0;
  let lines: Partial<Record<Event, number>> = {};
  let sent = "";
  let looked = false;
  let full = false;
  /** Seconds spent waiting for the first tiles, or -1 once the flight is on. */
  let waiting = -1;
  let landed = 0;
  let calmed = 0;
  let home: RegionId = "bay";
  /** Dangers that have made themselves heard, and kinds that the captain has already talked about. */
  const cued = new WeakSet<Item>();
  const met = new Set<Danger>();
  const buzz = (pattern: number | number[]) => {
    if (!calm) navigator.vibrate?.(pattern);
  };
  const eye = new THREE.Vector3();
  /** Parts of the plane that throw a real shadow in the village. */
  const cast: THREE.Object3D[] = [];

  // Points that pop out of whatever was just done
  const layer = document.createElement("div");
  layer.className = "flight-pops";
  const pops = Array.from({ length: 7 }, () => layer.appendChild(document.createElement("b")));
  let nextPop = 0;
  const pop = (text: string, kind: string, where: THREE.Vector3) => {
    look.copy(where);
    look.y -= bendAt(look.z, look.x);
    look.project(camera);
    if (look.z > 1) return;
    const element = pops[nextPop++ % pops.length];
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    // Half its width, so that a long one stays whole at the edge of a phone.
    const half = 10 + text.length * (kind === "big" ? 7.4 : 6);
    element.textContent = text;
    element.style.left = `${Math.max(half, Math.min(w - half, (look.x * 0.5 + 0.5) * w)).toFixed(0)}px`;
    element.style.top = `${Math.max(150, Math.min(h - 130, (0.5 - look.y * 0.5) * h)).toFixed(0)}px`;
    element.className = "";
    void element.offsetWidth;
    element.className = `on ${kind}`;
  };
  const radio = (event: Event) => {
    const list = LINES[event];
    if (!list) return;
    const n = lines[event] ?? 0;
    lines[event] = n + 1;
    hooks?.onRadio(list[event === "hit" ? Math.max(0, Math.min(1, PLASTERS - 1 - run!.plasters)) : n % list.length]);
  };

  const onEvent = (event: Event, points: number, item?: Item) => {
    const here = item && event !== "stage" && event !== "plaster" ? beside(item.s, item.u, new THREE.Vector3()) : plane.group.position.clone();
    if (item && event !== "stage" && event !== "plaster") here.y = item.kind === "target" ? spot.floor + 0.9 : here.y + item.v;
    const spotAt = here.toArray();
    const worth = points ? `+${points}` : "";
    // Gone before the camera flies into them.
    const brief = Math.min(1, 6 / run!.speed);
    switch (event) {
      case "coupe":
        sound.coupe();
        puffs.burst(["#fff1b8", "#ffd76a"], spotAt, 3, 1.6, { life: 0.35, size: 0.07, drag: 3 });
        break;
      case "ring":
        sound.hoop();
        puffs.burst(["#ffe58a", "#ffffff", "#ff9ec4"], spotAt, 9, 3, { life: brief, size: 0.1, drag: 3 });
        buzz(8);
        pop(worth, "gold", here);
        break;
      case "perfect":
        sound.perfect();
        pop(`Flawless! ${worth}`, "big", here.setY(here.y + 1));
        break;
      case "near":
        sound.near();
        // Time holds its breath, just long enough to be felt.
        if (!calm && time - calmed > 0.8) {
          slow = 0.07;
          calmed = time;
        }
        buzz(12);
        pop(`Close one! ${worth}`, "blue", here);
        break;
      case "smash":
        sound.smash();
        shake = Math.max(shake, 0.35);
        puffs.burst(["#ff8a72", "#fff3da", "#ffd24a"], spotAt, 12, 4.2, { life: 0.7 * brief, size: 0.17, fall: 5 });
        buzz(18);
        pop(`${SMASHED[item!.kind as Danger]} ${worth}`, "gold", here);
        break;
      case "spared":
        // The first balloon turns out to be full of confetti.
        sound.spared();
        buzz(40);
        shake = 0.5;
        puffs.burst(["#ff7f9f", "#ffd24a", "#8fe0d6", "#ffffff", "#ff8a72"], spotAt, 30, 4.4, { life: 1.4 * brief, size: 0.13, fall: 4, drag: 1 });
        pop("Surprise!", "pink", here);
        radio(event);
        break;
      case "hit":
        sound.knock();
        buzz(120);
        shake = 1;
        slow = calm ? 0 : 0.16;
        spin = calm ? 0 : -Math.PI * 2;
        puffs.burst(["#ef5a48", "#fff3da", "#8d8781"], spotAt, 14, 3.6, { life: brief, size: 0.16, fall: 6 });
        if (run!.plasters > 0) radio("hit");
        break;
      case "catch": {
        sound.caught();
        buzz(20);
        puffs.burst(["#ff7f9f", "#ffffff", "#ffd24a", "#ff9ec4"], spotAt, 16, 3.4, { life: 1.6 * brief, size: 0.14, fall: 4 });
        const n = (lines.catch = (lines.catch ?? 0) + 1);
        pop(`${CATCHES[(n - 1) % CATCHES.length]} ${worth}`, "pink", here.setY(here.y + 1.4));
        break;
      }
      case "plouf":
        sound.missed();
        puffs.burst(REST[under(item!.s, item!.u)].colours, [here.x, spot.floor + 0.4, here.z], 8, 2.2, { life: 0.5, size: 0.11, fall: 7 });
        break;
      case "turbo":
        sound.turbo();
        buzz([20, 40, 35]);
        spin = calm ? 0 : Math.PI * 2;
        radio(event);
        break;
      case "plaster":
        sound.plaster();
        pop("Fixed!", "gold", here);
        radio(event);
        break;
      case "spare":
        sound.plaster();
        pop(worth, "gold", here);
        break;
      case "stage": {
        const { id } = STAGES[stageAt(item!.s + 1).index];
        sound.gate();
        buzz([12, 30, 12]);
        for (const side of [-1, 1]) {
          beside(run!.s + 7, side * 2.4, look);
          puffs.burst(["#ffffff", "#ff9ec4", "#ffd24a", "#ff7f6b"], [look.x, spot.y + 2.4, look.z], 15, 2.8, { life: 1.5, size: 0.12, fall: 3, drag: 0.8 });
        }
        pop(worth, "big", here.setY(here.y + 1.3));
        if (WELCOME[id]) hooks?.onRadio(WELCOME[id]);
        break;
      }
      case "lap":
        sound.lapped();
        pop(`Full lap! ${worth}`, "big", here.setY(here.y + 1.6));
        radio(event);
        break;
      case "sober":
        sound.sober();
        radio(event);
        break;
      case "fall":
        sound.fall();
        radio(event);
        break;
      case "splash": {
        const { colours } = REST[home];
        sound.landing(STAGES.findIndex(({ id }) => id === home));
        buzz([60, 60, 30]);
        shake = 1;
        landed = time;
        after = 0;
        puffs.burst(colours, [plane.group.position.x, spot.floor + 0.5, plane.group.position.z], 40, 5, { life: 1.1, size: 0.26, fall: 8 });
        break;
      }
      case "miss":
        break;
    }
  };

  /** Every danger makes a sound of its own as it gets ready. */
  const cue = (item: Item) => {
    const kind = item.kind as Danger;
    if (!met.has(kind)) {
      met.add(kind);
      hooks?.onRadio(WARNING[kind]);
    }
    switch (kind) {
      case "cork": return sound.cork();
      case "boule": return sound.rush(0.35, 0.18, 600, 1500);
      case "storm": return sound.rush(0.8, 0.4, 900, 250);
      case "gull": return [0, 0.16].forEach((t) => sound.note(86, 0.14, 0.07, "sawtooth", -7, t));
      case "cabin": return [0, 0.18].forEach((t) => sound.note(88, 0.3, 0.05, "sine", 0, t));
      case "cheese": return [0, 0.2, 0.4].forEach((t) => sound.note(42, 0.12, 0.12, "sine", -6, t));
      case "drone": return sound.note(91, 0.1, 0.04, "square", 2);
      case "pigeon": return [0, 0.12, 0.24].forEach((t) => sound.note(60, 0.1, 0.05, "triangle", -3, t));
      case "paper": return sound.rush(0.25, 0.12, 2600, 5200);
    }
  };

  // Thumbs: the plane moves as they do, wherever they were put down. A short tap drops a bouquet.
  // No finger owns the plane: phones sometimes forget to say that one has left, and a finger that
  // is only remembered must never lock out the next one.
  const touches = new Map<number, { x: number; y: number; far: number; since: number }>();
  const keys = new Set<string>();
  const stage = canvas.parentElement!;
  const drop = () => {
    if (!run || paused || count > 0 || !run.drop()) return;
    sound.throw();
  };
  const reachOf = () => Math.min(canvas.clientWidth, 480) * 0.3;
  /** The sky, or the bouquet button: a thumb that rests on the button can steer from it. */
  const steers = (e: PointerEvent) => e.target === canvas || !!(e.target as Element).closest?.("[data-steer]");
  const down = (e: PointerEvent) => {
    if (!run || !steers(e)) return;
    if (e.pointerType === "mouse") return void (e.target === canvas && drop());
    // The first finger on the glass: whatever was there before is gone.
    if (e.isPrimary) touches.clear();
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, far: e.target === canvas ? 0 : 99, since: performance.now() });
  };
  const move = (e: PointerEvent) => {
    if (!run || paused) return;
    if (e.pointerType === "mouse") {
      const box = canvas.getBoundingClientRect();
      const half = Math.min(box.width * 0.42, box.height * 0.62);
      return run.steer(((e.clientX - box.left - box.width / 2) / half) * WIDE, ((box.top + box.height * 0.5 - e.clientY) / (box.height * 0.3)) * TALL);
    }
    const touch = touches.get(e.pointerId);
    // A finger that stayed on the glass through a pause carries on from where it is.
    if (!touch) return void (steers(e) && touches.set(e.pointerId, { x: e.clientX, y: e.clientY, far: 99, since: 0 }));
    const dx = e.clientX - touch.x;
    const dy = e.clientY - touch.y;
    touch.far += Math.hypot(dx, dy);
    [touch.x, touch.y] = [e.clientX, e.clientY];
    run.steer(run.want.u + (dx / reachOf()) * WIDE, run.want.v - (dy / reachOf()) * WIDE);
  };
  const up = (e: PointerEvent) => {
    const touch = touches.get(e.pointerId);
    if (!touch) return;
    touches.delete(e.pointerId);
    if (e.type === "pointerup" && touch.far < 14 && performance.now() - touch.since < 260) drop();
  };
  const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, 1], KeyS: [0, -1] };
  const keyDown = (e: KeyboardEvent) => {
    if (!run || run.state !== "fly" || paused) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) drop();
    } else if (e.code in ARROWS) {
      e.preventDefault();
      keys.add(e.code);
    }
  };
  const keyUp = (e: KeyboardEvent) => keys.delete(e.code);
  const letGo = () => {
    keys.clear();
    touches.clear();
  };
  stage.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", letGo);

  /** Pale rose on water, blue on snow: the ground darkened, more or less. */
  const SHADE = "#17213f";
  const shadow = (s: number, u: number, height: number, size: number) => {
    if (height > 0 && height < 9) put("shade", s, u, course(s, other).floor + 0.09 + rise(s, u), { size: size * (1 - height * 0.05), colour: SHADE });
  };
  /** Which way something faces that crosses the way: a little towards the plane. */
  const facing = (item: Item) => (Math.sign(item.du) || 1) * 1.95;

  const drawDanger = (item: Item, now: Run, gap: number, size: number) => {
    const { u, v, on } = whereIs(item, gap);
    const s = item.s + on;
    course(s, other);
    const { floor } = other;
    const y = other.y + v;
    const { kind, lead } = item;
    const wake = lead * (kind === "storm" ? 2.3 : 1) || now.speed * 1.7;
    if (gap < wake && gap > 0 && !cued.has(item)) {
      cued.add(item);
      cue(item as Item);
      if (kind === "cork") puffs.burst(["#fff6d0", "#ffffff"], [beside(s, u).x, floor + 2.6, at.z], 8, 2.4, { life: 0.5, size: 0.14, fall: 5 });
    }
    const beat = time * 1.2 + item.s;
    switch (kind) {
      case "balloon":
        put(kind, s, u, y + 0.1, { size, yaw: item.look, roll: Math.sin(beat) * 0.07 });
        break;
      case "gull":
      case "pigeon": {
        const yaw = facing(item);
        const pale = kind === "pigeon";
        const flap = Math.sin(time * (pale ? 15 : 9) + item.s + item.u * 2) * 0.6;
        const big = size * (pale ? 1.22 : 1.2);
        put(kind, s, u, y + flap * -0.06, { size: big, yaw });
        for (const side of [0, 1]) put("wing", s, u, y + 0.08, { size: big * (pale ? 0.85 : 1), yaw: yaw + side * Math.PI, roll: flap + 0.12, colour: pale ? "#b4c2f2" : undefined });
        break;
      }
      case "paper":
        put(kind, s, u, y, { size: size * 1.15, yaw: facing(item) * 1.15, pitch: Math.sin(beat * 2) * 0.1, roll: Math.sin(beat * 1.6 + item.u) * 0.3 });
        break;
      case "drone": {
        const lean = -Math.cos(gap * 0.24) * item.sway * 0.12;
        put(kind, s, u, y + Math.sin(beat * 3) * 0.05, { size: size * 1.28, yaw: Math.sin(beat) * 0.25, roll: lean });
        // It takes a picture about once a second.
        const flash = Math.max(0, 1 - ((time * 0.9 + item.s * 0.37) % 1) * 5);
        put("halo", s - 0.6, u, y - 0.1, { size: size * (0.5 + (calm ? 0 : flash * 0.7)), colour: flash > 0 && !calm ? "#9fb4c8" : "#ff5a48" });
        break;
      }
      case "cork": {
        // It trembles, then it goes, and stays up on its foam until the plane is past.
        const t = THREE.MathUtils.clamp((lead - gap) / (lead * 0.55), 0, 1);
        const nerves = gap < lead * 1.9 && t < 0.2 ? Math.sin(time * 42) * 0.09 : 0;
        put("bottle", s, u, floor - 0.04, { size: size * 1.3, roll: nerves });
        const neck = floor + 2.45 * size;
        const up = 1 - (1 - t) ** 3;
        const top = neck + (y - 0.2 - neck) * up + (t === 1 ? Math.sin(time * 9 + item.s) * 0.07 : 0);
        if (t > 0) put("jet", s, u, neck - 0.1, { size, yaw: time * 5, wide: 1.15, long: 1.15, tall: Math.max(0.05, top - neck) / size });
        put("cork", s, u, t > 0 ? top : neck - 0.35, { size: size * (t > 0 ? 1.25 : 0.55), yaw: time * 4 * up, roll: nerves });
        break;
      }
      case "boule": {
        const side = Math.sign(item.du) || 1;
        const hop = gap < lead ? Math.max(0, Math.sin(Math.min(1, (lead - gap) / 5) * Math.PI)) * 0.5 : 0;
        put("player", s, side * (6.2 + 0.75), floor + hop, { size: size * 1.15, yaw: side * -0.5 });
        put(kind, s, u, y, { size, pitch: gap * 0.6 });
        // Where it is going to pass, drawn in the air.
        for (let i = 1; i < 8; i++) {
          const ahead = whereIs(item, Math.min(gap, lead) * (1 - i / 7.5));
          put("dot", s, ahead.u, other.y + ahead.v, { size: size * (0.75 + (i % 2) * 0.35) });
        }
        break;
      }
      case "cabin": {
        const sway = Math.sin(beat * 1.3) * 0.05;
        put(kind, s, u, y, { size: size * 1.05, roll: sway });
        const line = item.s * 100 + Math.round(item.v * 10);
        if (!strung.has(line)) {
          strung.add(line);
          put("cable", s, 0, y + 1.74 * size * 1.05, { size });
        }
        break;
      }
      case "cheese":
        put(kind, s, u, y, { size: size * 1.1, pitch: gap * 1.5, yaw: Math.sin(gap * 0.17) * 0.28 });
        break;
      case "storm": {
        const near = gap < wake;
        const strike = gap < lead;
        // Three slow pulses, never a strobe.
        const pulse = near ? 0.5 + 0.5 * Math.sin((wake - gap) * 0.9) : 0;
        put(kind, s, u, y + Math.sin(beat * 1.5) * 0.07, { size: size * (1.05 + pulse * 0.07), roll: near && !strike ? Math.sin(time * 26) * 0.035 : 0 });
        if (near) {
          put("halo", s + 0.7, u, y, { size: size * (1.55 + pulse * 0.35), colour: strike ? "#a8801c" : "#7d5a18" });
          put("aim", s, u, floor + 0.14, { size: size * (strike ? 1.3 : 0.8 + pulse * 0.4), colour: "#ffcf2e" });
        }
        if (strike) put("bolt", s, u, floor, { size, tall: (y - 0.3 - floor) / size, wide: 1.5, yaw: Math.sin(time * 18) > 0 && !calm ? Math.PI : 0 });
        break;
      }
    }
    if (kind !== "storm" && kind !== "cork") shadow(s, u, y - floor, size * 1.05);
  };
  /** Cables already hung in this picture. */
  const strung = new Set<number>();

  const drawTarget = (item: Item, gap: number, size: number) => {
    const { floor, y } = course(item.s, other);
    const id = under(item.s, item.u);
    const { floats } = REST[id];
    const glad = item.done === "taken";
    const bob = floats ? Math.sin(time * 1.9 + item.s) * 0.07 : 0;
    const base = floor + rise(item.s, item.u) + bob + (id === "clouds" ? 0.75 : 0);
    const hop = Math.abs(Math.sin(time * (glad ? 8 : 4) + item.s)) * (glad ? 0.55 : id === "bay" ? 0.1 : 0.2);
    const big = size * 1.12;
    put(`seat_${id}`, item.s, item.u, base, { size: big, yaw: floats ? Math.sin(time * 0.8 + item.s) * 0.12 : (item.look - 1) * 0.25, roll: floats ? Math.sin(time * 1.4 + item.s) * 0.04 : 0 });
    put((["rabbit", "fox", "bear"] as const)[item.look], item.s, item.u, base + (SEATS[id] + hop) * big, { size: big, yaw: Math.sin(time * 1.5 + item.s) * 0.25, roll: Math.sin(time * 4 + item.s) * 0.1 });
    if (glad) put("bouquet", item.s, item.u, base + (SEATS[id] + hop + 2.25) * big, { size: big, roll: Math.sin(time * 8) * 0.3 });
    else if (y - floor < 6 && gap > 2) put("bubble", item.s, item.u, base + 2.95 * big + Math.sin(time * 5) * 0.1, { size: big * (1.05 + gap * 0.012) });
  };

  const draw = (now: Run) => {
    for (const mesh of pieces.all()) mesh.count = 0;
    strung.clear();
    const { group } = plane;
    let someone = false;
    for (const item of now.items) {
      const gap = item.s - now.s;
      if (now.state === "over" && item.kind !== "gate" && Math.abs(gap) < (item.kind === "target" ? 11 : 20)) continue;
      if (gap > 66 || gap < -9) continue;
      const { kind } = item;
      if (item.done === "smashed" || (item.done === "taken" && kind !== "target" && kind !== "gate")) continue;
      // Everything grows out of the horizon, and gets out of the way once the plane is past.
      const size = Math.min(1, (66 - gap) / 9, Math.max(0.01, 1 + (gap + 0.4) / 3));
      if (isHazard(kind)) {
        drawDanger(item, now, gap, size);
        continue;
      }
      const { u, v } = whereIs(item, gap);
      const y = course(item.s, other).y + v;
      switch (kind) {
        case "coupe": {
          // In turbo the glasses come to the plane by themselves; otherwise only those within reach do.
          const pull = now.turbo > 0 ? THREE.MathUtils.smoothstep(12 - gap, 0, 11) : Math.hypot(item.u - now.u, item.v - now.v) < item.reach ? THREE.MathUtils.smoothstep(4.5 - gap, 0, 4.5) : 0;
          put(kind, item.s, THREE.MathUtils.lerp(u, now.u, pull), THREE.MathUtils.lerp(y, now.height + other.floor, pull) + Math.sin(time * 3 + item.s) * 0.06, { size: size * (1.15 + item.reach * 0.12) * (1 - pull * 0.35), yaw: time * 1.8 + pull * 5, roll: 0.14 });
          break;
        }
        case "ring":
          put(kind, item.s, u, y, { size: size * (item.done ? 0.92 : 1 + Math.sin(time * 5 + item.s) * 0.02) * THREE.MathUtils.clamp(item.reach * 0.75, 0.88, 1.22), roll: Math.sin(time * 1.4 + item.s) * 0.12 });
          break;
        case "plaster":
          put(kind, item.s, u, y + Math.sin(time * 3) * 0.1, { size, yaw: Math.sin(time * 2) * 0.6 });
          put("halo", item.s + 0.3, u, y, { size: size * 1.5, colour: "#7a5a30" });
          break;
        case "gate":
          // The camera flies through it as well.
          put(kind, item.s, 0, y, { size: Math.min(1, (66 - gap) / 9), roll: Math.sin(time * 0.6) * 0.03 });
          break;
        case "target":
          if (!item.done && gap > 0 && gap < 48) someone = true;
          drawTarget(item, gap, size);
          break;
      }
    }
    for (const b of now.bouquets) {
      // The last bit of the way it is drawn to whoever is about to catch it.
      const taker = now.items.find((i) => i.kind === "target" && !i.done && Math.abs(i.s - b.s) < 5 && Math.abs(i.u - b.u) < i.reach);
      const pull = taker ? THREE.MathUtils.smoothstep(2.4 - b.y, 0, 2.2) : 0;
      put("bouquet", taker ? THREE.MathUtils.lerp(b.s, taker.s, pull) : b.s, taker ? THREE.MathUtils.lerp(b.u, taker.u, pull) : b.u, course(b.s, other).floor + b.y + pull * 1.4, { size: 1.15, pitch: -0.9 + b.vy * 0.16, roll: 0.2 });
    }
    // Where the next bouquet would land, as long as there is somebody ahead; it turns gold over them.
    if (now.state === "fly" && count <= 0) {
      const { aim } = now;
      const ready = now.items.find((i) => i.kind === "target" && !i.done && caught(i, aim));
      course(aim.s, other);
      if (someone && other.y - other.floor < 6) {
        const rise = Math.atan2(course(aim.s + 1, spot).floor - other.floor, 1);
        const size = ready ? 1.55 + Math.sin(time * 14) * 0.12 : 0.95;
        put("aim", aim.s, aim.u, other.floor + 0.22, { size, pitch: -rise, colour: ready ? "#ffc21f" : "#ffffff" });
        if (ready) put("halo", aim.s, aim.u, other.floor + 0.26, { size: 2.1, pitch: Math.PI / 2, colour: "#a87416" });
      }
    }

    // The plane itself
    beside(now.s, now.u);
    const { tx, tz, y: height } = spot;
    const floor = spot.floor + rise(now.s, now.u);
    const ahead = course(now.s + 1, other);
    const slope = Math.atan2(ahead.y - height, 1);
    const heading = Math.atan2(tx, tz);
    group.position.set(at.x, height + now.v, at.z);
    if (now.state === "over") {
      const { up, nose, side, floats } = REST[home];
      const since = time - landed;
      // Into it, back out a little, and then no more.
      const spring = Math.exp(-since * 3.2) * Math.cos(since * 9);
      const float = floats ? 1 : 0;
      group.position.y = floor + up + spring * -0.35 + float * Math.sin(time * 1.7) * 0.07;
      group.rotation.set(nose + spring * 0.35 + float * Math.sin(time * 1.3) * 0.04, heading, side + spring * 0.25 + float * Math.sin(time * 1.1) * 0.08, "YXZ");
      put(`wreck_${home}`, now.s, now.u, floor + float * Math.sin(time * 1.7 + 0.6) * 0.04, { size: Math.min(1, 0.4 + since * 3) });
    } else {
      const falling = now.state === "fall";
      group.rotation.set(
        -slope - THREE.MathUtils.clamp(now.vv * 0.055, -0.55, 0.55) + Math.sin(time * 2.3) * 0.02,
        heading - THREE.MathUtils.clamp(now.vu * 0.03, -0.4, 0.4),
        roll + spin + (falling ? Math.sin(time * 11) * 0.35 : Math.sin(time * 1.9) * 0.03),
        "YXZ",
      );
      // Its shadow, straight below: how far to the side it is, and how high.
      const above = group.position.y - floor;
      if (above < 12) {
        const far = 1 - above * 0.03;
        const flat = Math.max(0.35, Math.abs(Math.cos(roll + spin)));
        put("shade", now.s + 0.25, now.u, floor + 0.1, { wide: 1.25 * far * flat, long: 0.42 * far, colour: SHADE });
        put("shade", now.s - 0.05, now.u, floor + 0.11, { wide: 0.45 * far, long: 1.15 * far, colour: SHADE });
      }
    }
    // Wind, once there is enough of it.
    const wind = calm || now.state !== "fly" ? 0 : Math.max(now.turbo > 0 ? 1 : 0, THREE.MathUtils.clamp((now.speed - 14.5) / 12, 0, 0.8));
    if (wind > 0.02) for (let i = 0; i < 18; i++) {
      const angle = ((i * 2.399) % 4.4) - 0.63;
      const radius = 4.4 + ((i * 1.7) % 4.2);
      const s = now.s - 7 + ((((i * 13.7 - now.s) % 64) + 64) % 64);
      put("streak", s, Math.cos(angle) * radius + now.u * 0.5, course(s, other).y + Math.sin(angle) * radius * 0.85, { long: 2 + now.speed * 0.16, wide: 0.05 * wind + 0.01, roll: Math.PI / 2 - angle, colour: now.turbo > 0 ? "#ffe9a8" : undefined });
    }
    for (const mesh of pieces.all()) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      for (const [attribute, n] of [[mesh.instanceMatrix, 16], [mesh.instanceColor!, 3]] as const) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, mesh.count * n);
        attribute.needsUpdate = true;
      }
    }
    group.scale.setScalar(SIZE);
    // Blinks while it recovers from a knock.
    group.visible = now.state !== "fly" || now.turbo > 0 || now.safe <= 0 || Math.sin(time * 34) > -0.35;
  };

  const film = (now: Run, dt: number, aspect: number) => {
    const narrow = THREE.MathUtils.clamp((1.1 - aspect) / 0.65, 0, 1);
    if (now.state === "over") {
      // Round the wreck, slowly, with the party in the distance.
      const a = Math.atan2(spot.tx, spot.tz) + Math.PI + 0.75 + (time - landed) * (calm ? 0 : 0.12);
      const { x, z } = plane.group.position;
      course(now.s, spot);
      eye.set(x + Math.sin(a) * (6.2 + narrow * 2), spot.floor + 3.1, z + Math.cos(a) * (6.2 + narrow * 2));
      look.set(x, spot.floor + 0.75, z);
    } else {
      // The camera only follows part of the way, so the plane really crosses the screen.
      const share = 0.62 + narrow * 0.2;
      const back = 6.8 + narrow * 1.2;
      beside(now.s - back, now.u * share, eye);
      const low = now.state === "fall" ? Math.max(-1.6, now.v) : now.v;
      eye.y = course(now.s - 2, other).y + low * 0.62 + 2.25;
      beside(now.s + 10, now.u * (0.45 + narrow * 0.25), look);
      look.y = course(now.s + 6, other).y + low * 0.45 - 0.25 - narrow * 1.1;
      // The countdown is filmed from beside the wing, swinging round behind it in time for the start.
      const swing = calm ? 0 : THREE.MathUtils.smootherstep(count, 0.35, 2.9);
      if (swing > 0) {
        const angle = swing * 1.5;
        const reach = THREE.MathUtils.lerp(back, 4.3 + narrow * 1.5, swing);
        const { x, y, z } = plane.group.position;
        course(now.s, other);
        const [cos, sin] = [Math.cos(angle) * reach, Math.sin(angle) * reach];
        eye.set(x - other.tx * cos - other.tz * sin, THREE.MathUtils.lerp(eye.y, y + 0.75, swing), z - other.tz * cos + other.tx * sin);
        // The plane stays in the picture all the way round.
        look.lerp(at.set(x, y - 0.1 - narrow * 0.5, z), Math.min(1, swing * 3.2));
      }
    }
    const glide = looked ? 1 - Math.exp(-(now.state === "over" ? 1.6 : 16) * dt) : 1;
    looked = true;
    camera.position.lerp(eye, glide);
    // It turns to the wreck faster than it goes there, or the plane would leave the picture.
    aimAt.lerp(look, now.state === "over" && looked ? 1 - Math.exp(-7 * dt) : glide);
    wide = damp(wide, now.turbo > 0 && !calm ? 1 : 0, 4, dt);
    const rush = calm ? 0 : THREE.MathUtils.clamp((now.speed - 11) / 18, 0, 1);
    const fov = 50 + narrow * 13 + rush * 5 + wide * 10;
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(aimAt);
    // The horizon leans with the plane, and into the bends of the way.
    lean = damp(lean, now.state === "over" ? 0 : -roll * 0.17 - spot.turn * 0.05, 7, dt);
    camera.rotateZ(calm ? 0 : lean);
    camera.updateMatrixWorld();
  };
  const aimAt = new THREE.Vector3();
  let lean = 0;

  const begin = () => {
    run = createRun(onEvent);
    letGo();
    paused = false;
    lines = {};
    count = 3.2;
    counted = 4;
    shake = slow = spin = roll = every = 0;
    after = -9;
    sent = "";
    looked = false;
    lean = landed = calmed = 0;
    effects.clear();
    run.update(0);
    // Usually there already the first time. Later the start has to be made again, behind the interface's curtain.
    waiting = land.work(run.s, HURRY) ? -1 : 0;
    if (waiting < 0) hooks?.onReady?.();
  };

  // The first stretch of country is made in small pieces, well before anybody boards.
  let warm: ReturnType<typeof setTimeout>;
  const prepare = () => {
    if (run) return;
    const [country, things] = [land.work(-30, 6), pieces.next()];
    if (!country || things) warm = setTimeout(prepare, 24);
  };
  prepare();

  return {
    world,
    get shake() {
      return calm ? 0 : shake;
    },
    get run() {
      return run;
    },
    /** Everything in view has been made. */
    get full() {
      return full;
    },
    /** Whether the island of the party may be in sight. */
    get near() {
      const s = ((run?.s ?? 0) + LAP * 1.5) % LAP - LAP / 2;
      return s > -240 && s < 50;
    },
    start(next: FlightHooks) {
      hooks = next;
      world.visible = true;
      land.show();
      uniforms.uRound.value = 1;
      uniforms.uBend.value = BEND;
      canvas.parentElement!.append(layer);
      sea.visible = false;
      camera.far = 460;
      // Its shadow is drawn straight below instead, where it helps.
      plane.group.traverse((o) => {
        if (!o.castShadow) return;
        o.castShadow = false;
        cast.push(o);
      });
      begin();
    },
    again: begin,
    pause(yes: boolean) {
      if (run?.state !== "fly") return false;
      paused = yes;
      sound.hold(yes);
      letGo();
      return true;
    },
    drop,
    stop() {
      run = undefined;
      cast.splice(0).forEach((o) => (o.castShadow = true));
      world.visible = false;
      uniforms.uRound.value = 0;
      sea.visible = true;
      camera.far = 140;
      land.hide();
      plane.group.scale.setScalar(1);
      plane.group.visible = true;
      layer.remove();
    },
    /** Everything for one picture: rules, pieces, plane, camera. */
    update(raw: number, aspect: number) {
      if (!run) return;
      if (waiting >= 0) {
        waiting += raw;
        full = land.work(run.s, HURRY);
        // On a bad connection, set off over open water rather than wait for ever.
        if (full || waiting > 5) {
          waiting = -1;
          hooks?.onReady?.();
        }
      }
      const dt = paused || waiting >= 0 ? 0 : raw * (slow > 0 ? 0.25 : 1);
      slow = Math.max(0, slow - raw);
      time += dt;
      shake = Math.max(0, shake - dt * 2.4);
      if (!paused && run.state !== "over") {
        const left = Math.ceil(count - 0.2);
        if (left < counted && left >= 0) {
          counted = left;
          hooks?.onCount(left);
          sound.count(left);
        }
        count = Math.max(0, count - dt);
        let [u, v] = [0, 0];
        keys.forEach((k) => {
          u += ARROWS[k][0];
          v += ARROWS[k][1];
        });
        if (u || v) run.steer(run.want.u + u * dt * 8, run.want.v + v * dt * 6.5);
      }
      const was = run.state;
      run.update(dt);
      if (run.state === "fly" && counted < 4) {
        // A second and a half ahead, so that the music of the next region comes in at the gate.
        const soon = stageAt(run.s + run.speed * 1.5);
        sound.fly(soon.index, soon.level);
        sound.engine(run.speed, run.vv, run.turbo > 0);
        sound.times(run.times);
      }
      if (run.state !== "over" || was !== "over") home = under(run.s, run.u);
      const { group } = plane;
      plane.spin(dt, run.state === "over" ? Math.max(0, 9 - (time - landed) * 9) : run.state === "fall" ? 12 : 34 + run.turbo * 6);
      // It leans into the bend as well as into the thumb.
      roll = damp(roll, run.state === "fly" ? THREE.MathUtils.clamp(run.vu * 0.085, -1, 1) + spot.turn * 0.22 : 0, 10, dt);
      spin = damp(spin, 0, 5, dt);
      draw(run);
      if (dt || !looked) film(run, dt || 0.016, aspect);
      const mist = run.state === "over" ? 0 : Math.max(run.turbo > 0 ? 0.9 : 0, Math.min(1, Math.abs(run.vu) / 9), THREE.MathUtils.clamp((run.speed - 15) / 22, 0, 0.22));
      effects.update(dt, group, mist, run.turbo > 0 ? 1 : 0);

      // Smoke says how much of the plane is left; bubbles say how much champagne.
      every += dt;
      if (every > 0.035 && run.state !== "over") {
        every = 0;
        const { x, y, z } = group.position;
        const drift = [spot.tx * run.speed * 0.35, 0.3, spot.tz * run.speed * 0.35];
        if (run.turbo > 0) puffs.emit(Math.random() < 0.5 ? "#ffe58a" : "#fff8dc", [x + (Math.random() - 0.5) * 0.9, y + (Math.random() - 0.5) * 0.5, z + (Math.random() - 0.5) * 0.9], { v: drift, life: 0.5, size: 0.13 });
        else if (run.plasters < PLASTERS && Math.random() < 0.2 + (PLASTERS - run.plasters) * 0.15) puffs.emit(run.plasters < 2 && Math.random() < 0.5 ? "#a39b96" : "#d2cdc6", [x - spot.tx * 0.8 + (Math.random() - 0.5) * 0.4, y + 0.2 + Math.random() * 0.3, z - spot.tz * 0.8 + (Math.random() - 0.5) * 0.4], { v: drift, life: Math.min(0.6, 6 / run.speed), size: 0.08, grow: 0.16 });
        if (run.height < 2.3 && (spot.floor < SEA + 0.05 || onLake(run.s, run.u)) && run.state === "fly") for (const side of [-0.7, 0.7]) puffs.emit("#e2f8ff", [x - spot.tz * side, Math.max(SEA, spot.floor) + 0.35, z + spot.tx * side], { v: [drift[0], 1.6, drift[2]], life: 0.4, size: 0.09, fall: 6 });
      }

      uniforms.uEye.value.set(group.position.x, group.position.z);

      land.update(run.s, dt, calm ? time * 0.25 : time, camera);
      lift.value = 0.14 + Math.min(0.42, land.sky.now.stars * 0.42);
      if (waiting < 0) full = land.work(run.s, WORK);
      // Models for the regions further on, if nobody had time for them before boarding.
      if (full && !paused) pieces.next();

      if (run.state === "over" && was === "over") {
        const before = after;
        after += dt;
        if (before < 1.3 && after >= 1.3) hooks?.onOver(run.score, stageAt(run.s).level, onLake(run.s, run.u) ? LAKE : LANDED[home]);
      }
      const stage = stageAt(run.s);
      const hud: Hud = { score: run.score, times: run.times, plasters: run.plasters, fizz: Math.round((run.turbo > 0 ? run.turbo / TURBO : run.fizz) * 40) / 40, turbo: run.turbo > 0, level: stage.level, progress: Math.max(0, Math.round((stage.d / stage.length) * 50) / 50) };
      const key = `${hud.score}|${hud.times}|${hud.plasters}|${hud.fizz}|${hud.turbo}|${hud.level}|${hud.progress}`;
      if (key !== sent) {
        sent = key;
        hooks?.onHud(hud);
      }
    },
    /** The light of the region, and shadows for what is near the plane. */
    light(sun: THREE.DirectionalLight, hemisphere: THREE.HemisphereLight, aimSun: (to: THREE.Vector3, from: THREE.Vector3, distance: number) => void) {
      const { now } = land.sky;
      beside((run?.s ?? 0) + 15, 0);
      aimSun(at.setY(spot.floor), now.from, 60);
      sun.color.copy(now.light);
      sun.intensity = now.power * 1.4;
      hemisphere.color.copy(now.fill);
      hemisphere.groundColor.copy(now.ground);
      hemisphere.intensity = now.fillPower * 0.72;
    },
    /** Where fireworks go up: over the party, and over Paris. */
    show() {
      const s = run?.s ?? 0;
      const near = ((s + LAP * 1.5) % LAP) - LAP / 2;
      if (Math.abs(near) < 60) return { x: 0, z: -9, big: 1 };
      if (STAGES[stageAt(s).index].id !== "paris") return undefined;
      // Above the roofs, and as wide as the river.
      const { x, z } = beside(s + 75, (Math.random() - 0.5) * 50);
      return { x, z, big: 3.4 };
    },
    dispose() {
      this.stop();
      effects.dispose();
      for (const mesh of pieces.all()) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      land.dispose();
      clearTimeout(warm);
      stage.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", letGo);
    },
  };
}
export type Flight = ReturnType<typeof createFlight>;
