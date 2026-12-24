import * as THREE from "three";
import { Actor } from "./characters";
import { damp } from "./kit";
import { buildBanner, buildFire, buildNozzle, buildPlane, buildPump } from "./props";
import { Puffs } from "./puffs";
import type { Sound } from "./sound";
import { JETTY, type Solid } from "./village";

type Point = { x: number; z: number };

/** Where the bride lands, on the lawn left of the arch. */
const SITE = { x: -3.45, z: -0.75 };
const FROM = new THREE.Vector3(3.4, 8.8, -12);
const REST = new THREE.Vector3(SITE.x, 0.95, SITE.z);
const HOSE = { x: -2.1, z: 0.35 };
/** Where the pump stays, clear of the path. */
const PUMP = { x: -1.5, z: -0.1 };
const DOOR = { x: -0.95, z: 1.75 };
/** Their places under the arch. */
const HERS = { x: -0.6, z: -2.75 };
const HIS = { x: 0.6, z: -2.75 };
/** The scene starts when the player has walked this far up the path. */
const CUE = 4.6;
export const COUPES = { x: -3.55, z: -1.35 };
const POUR = { x: -3.75, z: 0.55 };
const HEADING = Math.atan2(REST.x - FROM.x, REST.z - FROM.z);
// The arrival of the couple, in seconds.
const IMPACT = 1.5;
const SIREN = 3.1;
const WATER = 4.7;
const OUT = 6.2;
const VOWS = 7.5;
const END = 9;

/** The lap over the island at the end: an ellipse, taken off from the lawn. */
const lap = (a: number, target = new THREE.Vector3()) =>
  target.set(7.2 * Math.sin(a), 0.9 + 4.7 * THREE.MathUtils.smoothstep(a, -0.32, 1.3), -1 + 9.8 * Math.cos(a));
const START = -0.62;

// At the jetty the soldiers form a ring, so their faces and rifles stay in view.
const RING: Point[] = [[-1.45, 0.75], [-1.75, -0.05], [-0.1, -1.75], [1.05, -1.35], [1.6, -0.35], [1.4, 0.65]].map(([x, z]) => ({ x: JETTY.x - 0.1 + x, z: JETTY.z + 0.85 + z }));

export function createStory(options: { parent: THREE.Object3D; solids: Solid[]; sound: Sound; calm: boolean; font: string; layer: HTMLElement }) {
  const { sound, calm, solids } = options;
  const puffs = new Puffs();
  const plane = buildPlane();
  const fire = buildFire();
  const pump = buildPump();
  const nozzle = buildNozzle();
  const pilot = new Actor("pilot");
  const bride = new Actor("bride");
  const groom = new Actor("firefighter");
  const crash = new THREE.Group();
  groom.root.add(pump.group, nozzle);
  pump.group.position.z = -1.05;
  pilot.root.scale.setScalar(0.9);
  fire.group.position.set(SITE.x - 0.5, 0.1, SITE.z + 0.6);
  crash.add(plane.group, fire.group, pilot.root, bride.root, groom.root);
  pilot.root.visible = false;
  crash.visible = false;
  options.parent.add(crash, puffs.mesh);

  const soldiers = Array.from({ length: 6 }, (_, i) => {
    const home = { x: JETTY.x + (i - 2.5) * 0.66, z: -5.75 - Math.abs(i - 2.5) * 0.12 };
    const actor = new Actor("soldier");
    actor.root.scale.setScalar(0.78);
    actor.mood = "aim";
    actor.place(home.x, home.z, 0);
    options.parent.add(actor.root);
    return { actor, home, wait: -1, bloom: 0, delay: i * 0.07 };
  });

  // Little speech bubbles over the characters
  const bubble = document.createElement("div");
  const words = bubble.appendChild(document.createElement("span"));
  bubble.className = "village-shout";
  options.layer.append(bubble);
  let said: { who: THREE.Object3D; height: number; until: number } | null = null;
  let time = 0;
  let half = 0;
  let tall = 0;
  const shout = (text: string, who: THREE.Object3D, height: number, seconds: number, aside = false) => {
    words.textContent = text;
    words.className = aside ? "aside" : "";
    half = words.offsetWidth / 2 + 10;
    tall = words.offsetHeight;
    bubble.classList.remove("on");
    void bubble.offsetWidth;
    bubble.classList.add("on");
    said = { who, height, until: time + seconds };
  };
  const hushed = () => {
    said = null;
    bubble.classList.remove("on");
  };

  let act: "before" | "crash" | "after" | "flight" | "helm" = "before";
  let t = 0;
  let shake = 0;
  let every = 0;
  let pour = 0;
  let warned = false;
  let fired = false;
  let leaving = false;
  const at = new THREE.Vector3();
  const past = (moment: number, dt: number) => t >= moment && t - dt < moment;

  /** He leaves the pump where he used it. */
  const unhitch = () => {
    crash.add(pump.group);
    pump.group.position.set(PUMP.x, 0, PUMP.z);
    pump.group.rotation.y = -1.2;
    pump.group.scale.setScalar(1.12);
    nozzle.visible = false;
    if (!solids.some((s) => "r" in s && s.x === SITE.x)) solids.push({ ...SITE, r: 1.15 }, { ...PUMP, r: 0.36 });
  };
  const settle = () => {
    act = "after";
    hushed();
    unhitch();
    plane.group.position.copy(REST);
    plane.group.rotation.set(0.98, HEADING, 0.12, "YXZ");
    for (const [who, spot, turn] of [[bride, HERS, 0.12], [groom, HIS, -0.12]] as const) {
      who.root.visible = true;
      who.mood = "idle";
      if (Math.hypot(who.position.x - spot.x, who.position.z - spot.z) > 0.1) who.place(spot.x, spot.z, turn);
      who.heading = turn;
    }
  };

  /** One drop from the hose, thrown so that it lands on the target. */
  const spray = (x: number, y: number, z: number, colours: string[], spread: number) => {
    nozzle.parent!.updateWorldMatrix(true, false);
    at.set(0, 0.62, 0.9).applyMatrix4(nozzle.parent!.matrixWorld);
    const flight = 0.5;
    const tx = x + (Math.random() - 0.5) * spread;
    const tz = z + (Math.random() - 0.5) * spread;
    puffs.emit(colours[Math.floor(Math.random() * colours.length)], at.toArray(), { v: [(tx - at.x) / flight, (y - at.y) / flight + 4.5 * flight, (tz - at.z) / flight], life: flight, size: spread > 0.3 ? 0.13 : 0.075, fall: 9 });
  };

  const playCrash = (dt: number) => {
    t += dt;
    const { group } = plane;
    if (t < IMPACT) {
      const k = t / IMPACT;
      group.position.lerpVectors(FROM, REST, k);
      group.position.y += Math.sin(k * Math.PI) * 0.7;
      group.rotation.set(0.3 + k * 0.4, HEADING + Math.sin(t * 7) * 0.12, Math.sin(t * 9) * 0.35, "YXZ");
      plane.spin(dt, 26);
      every += dt;
      while (every > 0.028) {
        every -= 0.028;
        puffs.emit(Math.random() < 0.5 ? "#6d6864" : "#8d8781", group.position.toArray(), { v: [0, 0.5, 0], life: 1.1, size: 0.13, grow: 0.34 });
      }
    }
    if (past(IMPACT, dt)) {
      shake = 1;
      sound.crash();
      puffs.burst(["#e8cd8e", "#f3dfa9", "#c9b183"], [REST.x - 0.4, 0.2, REST.z + 0.5], 26, 3.1, { life: 0.95, size: 0.3, grow: 0.3, drag: 2.4, fall: 1.5 });
      puffs.burst(["#ef5a48", "#fff3da", "#a87450"], [REST.x, 0.6, REST.z], 10, 3.6, { life: 1, size: 0.11, fall: 9 });
      group.position.copy(REST);
      bride.root.visible = true;
      bride.mood = "cheer";
    }
    if (t >= IMPACT) {
      const since = t - IMPACT;
      const wobble = Math.exp(-since * 3.2) * Math.sin(since * 17);
      group.rotation.set(0.98 + wobble * 0.16, HEADING, 0.12 + wobble * 0.14, "YXZ");
      plane.spin(dt, 9 * Math.exp(-since * 2));
      // The bride is thrown clear, veil first, and lands on her feet.
      if (since < 0.75) {
        const jump = since / 0.75;
        bride.place(THREE.MathUtils.lerp(REST.x, DOOR.x, jump), THREE.MathUtils.lerp(REST.z, DOOR.z, jump), 0.6, 1.1 * (1 - jump) + Math.sin(jump * Math.PI) * 1.9);
        bride.root.rotation.y = 0.6 + (1 - jump) * Math.PI * 2;
      }
      every += dt;
      if (every > 0.09 && t < OUT) {
        every = 0;
        puffs.emit(t > WATER + 0.4 ? "#f4f6f6" : "#77716c", [fire.group.position.x + (Math.random() - 0.5) * 0.6, 1.1, fire.group.position.z - 0.1], { v: [0.15, 1.5, -0.2], life: 1.3, size: 0.16, grow: 0.28 });
      }
    }
    if (past(IMPACT + 0.75, dt)) {
      bride.place(DOOR.x, DOOR.z, 0.6);
      sound.pop();
      puffs.burst(["#dff2b8", "#ffffff"], [DOOR.x, 0.1, DOOR.z], 8, 1.1, { life: 0.5, size: 0.07, grow: 0.2, drag: 4 });
      shout("Ladies and gentlemen, we have landed.", bride.root, 1.95, 2.1);
    }
    if (past(SIREN + 0.15, dt)) {
      bride.mood = "idle";
      bride.face(5, 0.4);
    }
    // She lets the fire brigade through first.
    if (past(WATER - 0.1, dt)) {
      bride.walkSpeed = 3.2;
      bride.walk([{ x: -0.5, z: 0.5 }, { x: -0.15, z: -1.3 }, HERS], () => (bride.heading = 0.12));
    }
    if (past(SIREN, dt)) {
      groom.root.visible = true;
      groom.place(5.6, 0.2, -1.6);
      groom.walkSpeed = 6.2;
      groom.mood = "idle";
      groom.walk([{ x: 2.6, z: -0.9 }, { x: 0.4, z: -0.55 }, HOSE], () => {
        groom.face(fire.group.position.x, fire.group.position.z);
        groom.mood = "hose";
      });
      sound.pinpon();
    }
    if (past(SIREN + 0.3, dt)) shout("Nee-naw! Nee-naw!", groom.root, 2.1, WATER - SIREN - 0.4);
    if (past(WATER, dt)) sound.water(OUT - WATER);
    if (t > WATER && t < OUT) {
      nozzle.visible = true;
      pump.lever.rotation.z = Math.sin(t * 15) * 0.34;
      for (let i = 0; i < 3; i++) spray(fire.group.position.x, 0.5, fire.group.position.z, i ? ["#6fcdf0"] : ["#d8f5ff"], 0.6);
    }
    const lit = THREE.MathUtils.smoothstep(t, IMPACT + 0.15, IMPACT + 0.8) * (1 - THREE.MathUtils.smoothstep(t, WATER + 0.6, OUT - 0.1));
    fire.update(time, lit);
    if (past(OUT, dt)) {
      unhitch();
      sound.yes();
      puffs.burst(["#ffffff", "#eaf6fa"], [REST.x - 0.4, 0.4, REST.z + 0.5], 12, 1.6, { life: 1.2, size: 0.26, grow: 0.3, drag: 2, fall: -0.8 });
      groom.mood = "idle";
      groom.walkSpeed = 4.4;
      groom.walk([{ x: -1.4, z: 0.5 }, { x: 0.35, z: -1.2 }, HIS], () => {
        groom.heading = -0.5;
        bride.heading = 0.5;
      });
    }
    if (past(VOWS, dt)) {
      shout("There, fire’s out. Shall we get married?", groom.root, 2.1, END - VOWS - 0.1);
      groom.hop();
    }
    if (past(VOWS + 0.55, dt)) {
      bride.hop();
      sound.yes();
    }
    if (t >= END) settle();
  };

  // The flight
  let angle = START;
  let banner: ReturnType<typeof buildBanner> | undefined;
  const ahead = new THREE.Vector3();
  const tail = new THREE.Vector3();
  const trailAt = new THREE.Vector3();
  /** The soldier at the champagne never stops. */
  const serve = (dt: number) => {
    pump.lever.rotation.z = Math.sin(t * 15) * 0.34;
    if ((pour += dt) > 0.035) {
      pour = 0;
      spray(COUPES.x, 1.35, COUPES.z, ["#ffd76a", "#fff1b8"], 0.16);
    }
  };
  const fly = (dt: number, night: number) => {
    const { group } = plane;
    plane.spin(dt, 30);
    serve(dt);
    if (calm) {
      // Nobody who asked for less motion wants to loop the loop: hover over the party.
      group.position.set(0.9, 6, -5);
      group.rotation.set(-0.06, Math.PI / 2, 0, "YXZ");
      tail.set(-0.7, 6, -5);
      banner?.update(0, night, 1, tail, (d) => trailAt.set(-0.7 - d, 6, -5));
      return;
    }
    angle += dt * 0.42 * THREE.MathUtils.smoothstep(t, 0.3, 2.4);
    lap(angle, group.position);
    lap(angle + 0.02, ahead).sub(group.position);
    const climb = Math.atan2(ahead.y, Math.hypot(ahead.x, ahead.z));
    const airborne = THREE.MathUtils.smoothstep(group.position.y, 1, 2.4);
    group.position.y += Math.sin(t * 2.1) * 0.12 * airborne;
    group.rotation.set(-climb + Math.sin(t * 1.7) * 0.03, Math.atan2(ahead.x, ahead.z), -airborne * (0.2 + Math.sin(t * 1.1) * 0.07), "YXZ");
    group.updateWorldMatrix(true, false);
    tail.set(0, 0.1, -1.55).applyMatrix4(group.matrixWorld);
    // Walk back along the path, so the cloth keeps its length all the way round.
    let back = angle;
    let gone = -1.55;
    banner?.update(t, night, THREE.MathUtils.smoothstep(t, 1.9, 3.8), tail, (d) => {
      while (gone < d) {
        lap(back, trailAt);
        back -= 0.012;
        gone += lap(back, ahead).distanceTo(trailAt);
      }
      return lap(back, trailAt);
    });
    if (t < 2.6 && t > 0.3 && (every += dt) > 0.05) {
      every = 0;
      puffs.emit("#f3dfa9", [group.position.x - 0.6, 0.12, group.position.z], { v: [-1.4, 0.5, (Math.random() - 0.5) * 0.8], life: 0.8, size: 0.16, grow: 0.3, drag: 1.5 });
    }
  };

  const drill = (dt: number, player: THREE.Vector3, playing: boolean) => {
    const distance = Math.hypot(player.x - JETTY.x, player.z + 5.8);
    if (playing && !warned && distance < 5.2 && player.x > 0.6) {
      warned = true;
      soldiers.forEach((s) => (s.wait = s.delay));
      sound.alert();
      shout("Halt! The party is on the left!", soldiers[2].actor.root, 1.45, 3);
    }
    if (playing && !fired && Math.hypot(player.x - JETTY.x, player.z - JETTY.z) < 1.9) {
      fired = true;
      sound.cork();
      soldiers.forEach(({ actor, delay }, i) => {
        soldiers[i].wait = delay;
        at.set(0.2, 0.72, 1.3).applyMatrix4(actor.root.matrixWorld);
        puffs.burst(["#ff9ec4", "#ffd24a", "#ffffff"], at.toArray(), 6, 1.5, { life: 0.9, size: 0.055, fall: 3.5 });
      });
      shout("Make love, not war!", soldiers[5].actor.root, 2.45, 3.6, true);
    }
    soldiers.forEach((s, i) => {
      const { actor } = s;
      const { position } = actor;
      if (act !== "flight" && act !== "helm") {
        // They step aside for anyone who insists, without lowering their aim.
        const post = player.z < -4.6 && Math.abs(player.x - JETTY.x) < 2.6 ? RING[i] : s.home;
        const dx = post.x - player.x || (i - 2.5) * 0.1;
        const dz = post.z - player.z;
        const push = Math.max(1, 1.2 / Math.hypot(dx, dz));
        position.x = damp(position.x, player.x + dx * push, 5, dt);
        position.z = damp(position.z, player.z + dz * push, 5, dt);
        actor.heading = leaving ? Math.PI : Math.atan2(player.x - position.x, player.z - position.z) - 0.1;
        if (leaving) actor.mood = "wave";
      }
      if (s.wait >= 0 && (s.wait -= dt) < 0) actor.hop();
      if (fired && s.bloom < 1) {
        const b = (s.bloom = Math.min(1, s.bloom + dt * 4));
        actor.show("extra", 1.5 * (1 + 2.7 * (b - 1) ** 3 + 1.7 * (b - 1) ** 2));
      }
      if (s.actor.root.visible) actor.update(dt);
    });
  };

  return {
    puffs,
    soldiers: soldiers.map((s) => s.actor),
    bride,
    groom,
    actors: [pilot, bride, groom, ...soldiers.map((s) => s.actor)],
    /** Somebody already has the floor. */
    get speaking() {
      return said !== null;
    },
    get playing() {
      return act === "crash";
    },
    get shake() {
      return calm ? 0 : shake;
    },
    /** The middle of the plane and its banner, for the camera. */
    get planeAt() {
      const { x, y, z } = plane.group.position;
      return { x: x - Math.sin(plane.group.rotation.y) * 1.25 * (calm ? 1 : THREE.MathUtils.smoothstep(t, 2.6, 4.6)), y, z };
    },
    flightTime: () => t,
    /** Far enough up the path for the bride to make her entrance. */
    ready: (p: Point) => act === "before" && p.z < CUE,
    /** The couple is in place under the arch. */
    get together() {
      return act === "after";
    },
    crash(player: Actor) {
      act = "crash";
      t = every = 0;
      hushed();
      crash.visible = true;
      bride.root.visible = groom.root.visible = nozzle.visible = false;
      sound.sputter(IMPACT);
      player.face(REST.x, REST.z);
      player.hop();
    },
    skip() {
      if (act !== "crash") return;
      fire.update(time, 0);
      settle();
    },
    shout,
    hushed,
    leave() {
      leaving = true;
      soldiers.forEach((s) => s.actor.show("prop", 0));
      soldiers.forEach((s) => s.actor.show("extra", 0));
      shout("Not crying, chief. It’s the wind.", soldiers[1].actor.root, 1.5, 4.5);
    },
    board(player: Actor) {
      act = "flight";
      t = every = 0;
      angle = START;
      hushed();
      crash.visible = true;
      fire.group.visible = false;
      bride.root.visible = groom.root.visible = false;
      plane.plasters.visible = true;
      banner ??= buildBanner("Just married!", options.font);
      options.parent.add(banner.group);
      plane.group.add(pilot.root, player.root);
      pilot.root.visible = true;
      pilot.root.scale.setScalar(0.92);
      player.root.scale.setScalar(0.92);
      pilot.place(0, 0.42, 0, -0.2);
      player.place(0, -0.58, 0, -0.24);
      pilot.mood = "idle";
      player.mood = "wave";
      // Same pump, better vintage, and a soldier who volunteered.
      const { actor: barman } = soldiers[5];
      barman.place(POUR.x, POUR.z);
      barman.face(COUPES.x, COUPES.z);
      barman.mood = "hose";
      barman.show("prop", 0);
      barman.show("extra", 0);
      barman.root.add(pump.group, nozzle);
      pump.group.position.set(0, 0, -1.15);
      pump.group.rotation.y = 0;
      pump.group.scale.setScalar(1);
      nozzle.visible = true;
      // Rifles and flowers stay in the cloakroom.
      fired = true;
      soldiers.forEach((s) => (s.bloom = 1));
      sound.takeoff();
      shout("The bride left me the keys. It’s fixed. Well, almost!", pilot.root, 1.75, 4.4);
    },
    plane,
    /** Somebody else has the controls, or gives them back. */
    helm(taken: boolean) {
      act = taken ? "helm" : "flight";
      hushed();
      if (banner) banner.group.visible = !taken;
      if (!taken) {
        angle = 1.4;
        t = Math.max(t, 7);
      }
    },
    update(dt: number, player: THREE.Vector3, walking: boolean, night: number) {
      time += dt;
      shake = Math.max(0, shake - dt * 2.6);
      if (act === "crash") playCrash(dt);
      else if (act === "flight" || act === "helm") {
        t += dt;
        if (act === "flight") fly(dt, night);
        else serve(dt);
      }
      else if (act === "after") {
        every += dt;
        if (every > 0.5) {
          every = 0;
          puffs.emit("#e3e0dc", [REST.x - 0.5, 0.7, REST.z + 0.5], { v: [0.1, 0.8, -0.1], life: 1.7, size: 0.1, grow: 0.16 });
        }
      }
      if (crash.visible) {
        if (pilot.root.visible) pilot.update(dt);
        for (const who of [bride, groom]) {
          if (!who.root.visible) continue;
          who.look = act === "after" ? player : undefined;
          who.update(dt);
        }
      }
      drill(dt, player, walking);
      puffs.update(dt);
      if (said && time > said.until) hushed();
    },
    /** Keeps the bubble over whoever is speaking. */
    place(pin: (element: HTMLElement, x: number, y: number, z: number, margin: number, corner: number, tall: number) => void) {
      if (!said) return;
      said.who.getWorldPosition(at);
      pin(bubble, at.x, at.y + said.height, at.z, half, 54, tall);
    },
    dispose() {
      bubble.remove();
      banner?.dispose();
      [pilot, bride, groom, ...soldiers.map((s) => s.actor)].forEach((a) => a.dispose());
    },
  };
}
