import * as THREE from "three";
import { Actor } from "./characters";
import { BEACH, createGuests } from "./guests";
import { buildHouse, ROOM_X } from "./house";
import { bendAt, bent, damp, uniforms } from "./kit";
import { createMarks } from "./marks";
import { Sound } from "./sound";
import { createStory } from "./story";
import { buildVillage, DOOR, JETTY, shore, type Solid } from "./village";
import type { createFlight, Flight, FlightHooks } from "./flight/flight";
import type { Species } from "./wardrobe";

/** "crash" and "clear" are the start and end of the couple's arrival. */
export type Zone = "couple" | "yes" | "no" | "crash" | "clear";
export type Station = "register" | "room" | "brunch";
export type Game = Awaited<ReturnType<typeof createGame>>;

const SPAWN = { x: 0, z: 8.4 };
const FORK = { x: 0, z: 0.9 };
/** Objects on this layer are only sent to the graphics card, see `warm`. */
const WARM = 5;

/** Lets the page answer a finger or draw itself between two big pieces of work. */
const breathe = () => new Promise<void>((done) => setTimeout(done));
const once = <T,>(make: () => T) => {
  let made: { it: T } | undefined;
  return () => (made ??= { it: make() }).it;
};

export async function createGame(canvas: HTMLCanvasElement, options: {
  species: Species;
  calm: boolean;
  onZone: (zone: Zone) => void;
  /** The phone took the picture away and did not give it back. */
  onLost: () => void;
  labels: () => Partial<Record<"yes" | "no" | "name", HTMLElement | null>>;
}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  // Reading the compiler's messages makes the phone wait for every shader, one by one.
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  let ratio = Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const sound = new Sound();
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 140);
  const hemisphere = new THREE.HemisphereLight("#dbe8ff", "#d8c98f", 1.5);
  const sun = new THREE.DirectionalLight("#ffe6bd", 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.06;
  sun.shadow.radius = 3.2;
  const shadowReach = (reach: number, far: number) => {
    Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far });
    sun.shadow.camera.updateProjectionMatrix();
  };
  shadowReach(12, 50);
  const [east, north, eye] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  /**
   * Points the sun at a place, from the direction `from`. The shadow picture moves by whole dots of
   * its own grid, so the edges of the shadows stay perfectly still while the camera glides.
   */
  const aimSun = (to: THREE.Vector3, from: THREE.Vector3, distance: number) => {
    const dot = (sun.shadow.camera.right * 2) / sun.shadow.mapSize.x;
    east.set(0, 1, 0).cross(from).normalize();
    north.crossVectors(from, east);
    const [a, b, c] = [Math.round(to.dot(east) / dot) * dot, Math.round(to.dot(north) / dot) * dot, to.dot(from)];
    sun.target.position.set(0, 0, 0).addScaledVector(east, a).addScaledVector(north, b).addScaledVector(from, c);
    sun.position.copy(sun.target.position).addScaledVector(from, distance);
  };
  /** Late afternoon, from the left and a little behind the camera: every shape has a light and a shaded side. */
  const SUN = new THREE.Vector3(-0.62, 0.72, 0.42).normalize();
  const lantern = new THREE.PointLight("#ffb95e", 0, 13, 1.4);
  lantern.position.set(0, 3, -1);
  scene.add(hemisphere, sun, sun.target, lantern);
  for (const light of [hemisphere, sun, lantern]) light.layers.enable(WARM);

  await breathe();
  const village = buildVillage();
  scene.add(village.group);
  await breathe();

  // People
  const inside = new THREE.Group();
  const party = new THREE.Group();
  scene.add(inside, party);
  const make = (role: ConstructorParameters<typeof Actor>[0], parent: THREE.Group, x: number, z: number, heading = 0) => {
    const actor = new Actor(role);
    actor.place(x, z, heading);
    parent.add(actor.root);
    return actor;
  };
  const captain = make("duck", village.group, JETTY.x - 1.3, JETTY.z - 0.35, 0.75);
  // The house and the evening are made on the way there, not while the page opens.
  const rooms = once(() => {
    const house = buildHouse();
    house.group.visible = false;
    scene.add(house.group);
    return house;
  });
  const hostess = once(() => make("bride", inside, ROOM_X - 1.5, -1.6, 0.5));
  const host = once(() => make("groom", inside, ROOM_X + 1.5, -1.6, -0.5));
  const buildInside = () => ({ house: rooms(), hostess: hostess(), host: host() });
  let home: ReturnType<typeof buildInside> | undefined;
  const bride = once(() => make("bride", party, -0.6, -0.75, 0.35));
  const groom = once(() => make("groom", party, 0.45, -0.85, -0.25));
  const buildDancers = () => ({ bride: bride(), groom: groom() });
  let dancers: ReturnType<typeof buildDancers> | undefined;
  let flight: Flight | undefined;

  const marks = createMarks(village.group);
  let species = options.species;
  const enter = (x: number, z: number, heading = 0) => {
    const actor = make(species, scene as unknown as THREE.Group, x, z, heading);
    actor.onStep = (px, pz, a) => {
      if (mode === "party") return;
      const loose = mode !== "inside" && marks.print(px, pz, a);
      sound.step(loose);
      if (actor.speed > 2.4 && mode !== "inside") story.puffs.emit(loose ? "#f3e3bb" : "#b9e58d", [px, 0.05, pz], { v: [-Math.sin(a) * 0.5, 0.45, -Math.cos(a) * 0.5], life: 0.4, size: 0.035, grow: 0.16, drag: 3 });
    };
    actor.onLand = () => mode !== "inside" && mode !== "party" && story.puffs.burst(["#f7ecc9", "#dff2b8"], [actor.position.x, 0.05, actor.position.z], 7, 0.75, { life: 0.4, size: 0.05, grow: 0.16, drag: 4 });
    return actor;
  };
  const story = createStory({
    parent: village.group,
    solids: village.solids,
    sound,
    calm: options.calm,
    font: getComputedStyle(canvas).fontFamily,
    layer: canvas.parentElement!,
  });
  await breathe();
  const guests = createGuests({
    parent: village.group,
    solids: village.solids,
    story,
    calm: options.calm,
    seen: (x, y, z) => {
      const p = onScreen(x, y, z);
      return p.x > 60 && p.x < width - 60 && p.y > 90 && p.y < height - sheet - 40;
    },
  });

  await breathe();

  // Fireworks
  const SPARKS = 420;
  const sparks = new THREE.BufferGeometry();
  const sparkAt = new Float32Array(SPARKS * 3).fill(-99);
  const sparkColour = new Float32Array(SPARKS * 3);
  const sparkMove = new Float32Array(SPARKS * 3);
  const sparkLife = new Float32Array(SPARKS);
  sparks.setAttribute("position", new THREE.BufferAttribute(sparkAt, 3));
  sparks.setAttribute("color", new THREE.BufferAttribute(sparkColour, 3));
  // A round glow: plain points are little squares.
  const glow = new Uint8Array(32 * 32 * 4).map((_, i) => {
    const [x, y] = [((i >> 2) % 32) - 15.5, (i >> 7) - 15.5];
    return 255 * Math.max(0, 1 - Math.hypot(x, y) / 15.5) ** (i % 4 === 3 ? 1.2 : 0);
  });
  const spark = new THREE.DataTexture(glow, 32, 32);
  spark.magFilter = spark.minFilter = THREE.LinearFilter;
  spark.needsUpdate = true;
  const sparkMesh = new THREE.Points(sparks, bent(new THREE.PointsMaterial({ map: spark, size: 0.42, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  sparkMesh.frustumCulled = false;
  scene.add(sparkMesh);
  let nextSpark = 0;
  let nextBurst = 0;
  const burst = () => {
    const far = mode === "fly" ? flight!.show() : { x: view.x, z: -11, big: 1 };
    if (!far) return;
    const x = far.x - 5.5 + Math.random() * 11;
    const y = (far.big > 1 ? 19 : mode === "fly" ? 13 : 5.4) + Math.random() * 2.6 * far.big;
    sparkMesh.material.size = 0.42 * far.big;
    const colour = new THREE.Color(["#ffd24a", "#ff7f9f", "#8fe6da", "#ffffff", "#c59bff"][Math.floor(Math.random() * 5)]);
    for (let i = 0; i < 70; i++) {
      const k = nextSpark++ % SPARKS;
      const up = Math.acos(1 - 2 * ((i + 0.5) / 70));
      const around = i * 2.4;
      const v = (2.7 + Math.random() * 0.5) * far.big;
      sparkAt.set([x, y, far.z], k * 3);
      sparkMove.set([Math.sin(up) * Math.cos(around) * v, Math.cos(up) * v, Math.sin(up) * Math.sin(around) * v], k * 3);
      colour.toArray(sparkColour, k * 3);
      sparkLife[k] = 1.7;
    }
    sound.firework();
  };

  // Where things stand
  let mode: "title" | "walk" | "watch" | "still" | "inside" | "party" | "fly" = "title";
  let onward: { x: number; z: number }[] = [];
  let greeted = false;
  let sheet = 0;
  let nightWanted = 0;
  let night = 0;
  let sailing = 0;
  let snap = true;
  const view = { x: 0, y: 0, z: 0, distance: 12, pitch: 0.2, bend: 0.012, lift: 0 };
  let station: Station = "register";
  // Read once per resize: asking the page for its size on every frame makes it lay itself out again.
  let width = 1;
  let height = 1;
  let player = enter(SPAWN.x, SPAWN.z);

  const blocked = (x: number, z: number) => {
    const onJetty = Math.abs(x - JETTY.x) < 0.62 && z < -7.4 && z > -11.9;
    if (!onJetty && shore(x, z) > -1.05) return true;
    return village.solids.some((s: Solid) =>
      "r" in s ? Math.hypot(x - s.x, z - s.z) < s.r + 0.22 : Math.abs(x - s.x) < s.w / 2 + 0.22 && Math.abs(z - s.z) < s.d / 2 + 0.22,
    );
  };
  /** Where a step really ends: pushed gently out of trunks, walls and the sea, so that one slides along them. */
  const clip = (from: THREE.Vector3, x: number, z: number) => {
    for (let round = 0; round < 3; round++) {
      let moved = false;
      if (Math.abs(x - JETTY.x) < 0.9 && z < -7.3) {
        // On the planks: their edge is a rail.
        const [cx, cz] = [THREE.MathUtils.clamp(x, JETTY.x - 0.6, JETTY.x + 0.6), Math.max(z, -11.85)];
        if (shore(x, z) > -1.05 || z < -11.85) [x, z] = [cx, cz];
      } else {
        const over = shore(x, z) + 1.06;
        if (over > 0) {
          const [gx, gz] = [shore(x + 0.05, z) - shore(x - 0.05, z), shore(x, z + 0.05) - shore(x, z - 0.05)];
          const size = Math.hypot(gx, gz) || 1;
          x -= (gx / size) * over;
          z -= (gz / size) * over;
          moved = true;
        }
      }
      for (const s of village.solids) {
        const [dx, dz] = [x - s.x, z - s.z];
        if ("r" in s) {
          const [far, room] = [Math.hypot(dx, dz), s.r + 0.23];
          if (far >= room || !far) continue;
          x = s.x + (dx / far) * room;
          z = s.z + (dz / far) * room;
        } else {
          const [ox, oz] = [s.w / 2 + 0.23 - Math.abs(dx), s.d / 2 + 0.23 - Math.abs(dz)];
          if (ox <= 0 || oz <= 0) continue;
          if (ox < oz) x += Math.sign(dx) * ox;
          else z += Math.sign(dz) * oz;
        }
        moved = true;
      }
      if (!moved) return { x, z };
    }
    return blocked(x, z) ? { x: from.x, z: from.z } : { x, z };
  };

  // Thumb, mouse and keyboard
  const keys = new Set<string>();
  let stick: { id: number; x: number; y: number; dx: number; dy: number; moved: boolean } | null = null;
  const knob = document.createElement("div");
  knob.className = "village-stick";
  knob.append(document.createElement("i"));
  canvas.parentElement!.append(knob);

  const tapTo = (clientX: number, clientY: number) => {
    const box = canvas.getBoundingClientRect();
    const near = (x: number, y: number, z: number) => {
      const p = onScreen(x, y, z);
      return Math.hypot(p.x - clientX + box.left, p.y - clientY + box.top);
    };
    if (guests.poke(near)) return;
    if (near(player.position.x, 0.8, player.position.z) < 34) {
      player.hop();
      return sound.pop();
    }
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), camera);
    const point = ray.ray.origin.clone();
    // The ground is curved, so follow the ray down until it meets it.
    for (let i = 0; i < 700 && point.y > -bendAt(point.z); i++) point.addScaledVector(ray.ray.direction, 0.08);
    if (shore(point.x, point.z) > 0.5) return;
    marks.tap(point.x, point.z);
    walkTo(point.x, point.z);
  };
  const walkTo = (x: number, z: number) => {
    const route = [{ x, z }];
    // Go round the flower arch rather than into it.
    const side = Math.sign(x);
    if (z < -2 && Math.abs(x) > 1) {
      const from = player.position;
      const across = from.x * side < -1 && from.z < -1.6;
      if (across || from.z > -3.2) route.unshift({ x: side * 2.9, z: -3.4 });
      if (across || from.z > -1.6) route.unshift({ x: side * 1.15, z: -1.8 });
      if (from.z > FORK.z) route.unshift(FORK);
      // From one path to the other: back down and past the couple, not behind the arch.
      if (across) route.unshift({ x: -side * 1.15, z: -1.8 });
      if (across && from.z < -3.6) route.unshift({ x: -side * 2.9, z: -3.4 });
    }
    // In front of the garden fence, not through it.
    if (x === DOOR.x && z === DOOR.z) route.splice(-1, 0, { x: -3.9, z: -5.3 });
    player.walk(route);
  };
  const down = (e: PointerEvent) => {
    // The first finger on the glass always takes over: phones can forget to say that the last one left.
    if (mode !== "walk" || (stick && !e.isPrimary)) return;
    stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, moved: false };
  };
  const move = (e: PointerEvent) => {
    if (!stick || e.pointerId !== stick.id) return;
    const dx = e.clientX - stick.x;
    const dy = e.clientY - stick.y;
    const length = Math.hypot(dx, dy);
    if (!stick.moved && length < 9) return;
    if (!stick.moved) {
      stick.moved = true;
      knob.style.translate = `${stick.x}px ${stick.y}px`;
      knob.classList.add("on");
    }
    const k = Math.min(1, length / 46) / (length || 1);
    stick.dx = dx * k;
    stick.dy = dy * k;
    // The stick trails a thumb that wanders off, so turning back is always a short move.
    if (length > 62) {
      stick.x += dx * (1 - 62 / length);
      stick.y += dy * (1 - 62 / length);
      knob.style.translate = `${stick.x}px ${stick.y}px`;
    }
    (knob.firstChild as HTMLElement).style.translate = `${stick.dx * 34}px ${stick.dy * 34}px`;
  };
  const up = (e: PointerEvent) => {
    if (!stick || e.pointerId !== stick.id) return;
    if (!stick.moved && e.type === "pointerup" && mode === "walk") tapTo(e.clientX, e.clientY);
    stick = null;
    knob.classList.remove("on");
  };
  const DIRECTIONS: Record<string, [number, number]> = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
  };
  const keyDown = (e: KeyboardEvent) => {
    if (mode !== "walk" || !(e.code in DIRECTIONS)) return;
    keys.add(e.code);
    e.preventDefault();
  };
  const keyUp = (e: KeyboardEvent) => keys.delete(e.code);
  const release = () => {
    keys.clear();
    stick = null;
    knob.classList.remove("on");
  };
  // Phones only let sound start or come back after a call when a finger leaves the screen.
  const wake = () => sound.wake();
  // The browser usually gives a lost picture back by itself. Not always.
  let waiting: ReturnType<typeof setTimeout> | undefined;
  const lost = () => {
    clearTimeout(waiting);
    waiting = setTimeout(() => renderer.getContext().isContextLost() && !document.hidden && options.onLost(), 2000);
  };
  const visibility = () => {
    sound.hush(document.hidden);
    if (renderer.getContext().isContextLost()) lost();
  };
  canvas.addEventListener("webglcontextlost", lost);
  window.addEventListener("pointerup", wake);
  canvas.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", visibility);

  const push = () => {
    let x = stick?.dx ?? 0;
    let z = stick?.dy ?? 0;
    keys.forEach((k) => {
      x += DIRECTIONS[k][0];
      z += DIRECTIONS[k][1];
    });
    const length = Math.hypot(x, z);
    if (length < 0.12) return undefined;
    return length > 1 ? { x: x / length, z: z / length } : { x, z };
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement!;
    if (!w || !h) return;
    [width, height] = [w, h];
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    snap = true;
  };
  const watcher = new ResizeObserver(() => {
    resize();
    // A new size empties the canvas: fill it again before anybody sees the hole.
    if (last) frame(last);
  });
  watcher.observe(canvas.parentElement!);

  const STATIONS: Record<Station, { x: number; z: number; look: [number, number] }> = {
    register: { x: 0, z: -0.75, look: [0, -1.5] },
    room: { x: -1.75, z: -0.35, look: [-2.7, -1.5] },
    brunch: { x: 2.1, z: -0.3, look: [2.7, -1.5] },
  };

  /** The evening is filmed in turns: take-off, dance floor, beach, and round again. */
  const shot = () => {
    const t = story.flightTime();
    if (t < 7) return "plane";
    // Two laps of the plane make one round, so it never flies into the dance floor shot.
    const k = (t - 7) % ((4 * Math.PI) / 0.42);
    return k < 9.2 ? "floor" : k < 17 ? "beach" : "plane";
  };

  const aim = () => {
    // Portrait phones need more distance to see both paths.
    const narrow = THREE.MathUtils.clamp((1.25 - camera.aspect) / 0.75, 0, 1);
    if (mode === "title") return { x: 0, y: 1.05, z: SPAWN.z, distance: 7 + narrow * 2.4, pitch: 0.17, bend: 0.011 };
    if (mode === "watch") return { x: -1.9, y: 1.1, z: -0.4, distance: 12.5 + narrow * 10, pitch: 0.46, bend: 0.0135 };
    if (mode === "party" && shot() !== "plane") {
      const short = THREE.MathUtils.clamp((560 - height) / 170, 0, 1);
      if (shot() === "beach") return { x: BEACH.x - 0.1, y: 0.75 + short * 0.5, z: BEACH.z, distance: 7 + narrow * 4 + short * 2, pitch: 0.2, bend: 0.006 };
      return { x: 0, y: 1 + short * 0.6, z: -0.5, distance: 10 + narrow * 5.5 + short * 3, pitch: 0.46, bend: 0.0135 };
    }
    if (mode === "party") {
      // Close on the take-off, then back far enough to see the party below.
      const p = story.planeAt;
      // Phones held sideways leave little room above the message.
      const short = THREE.MathUtils.clamp((560 - height) / 170, 0, 1);
      const far = options.calm ? 1 : THREE.MathUtils.smoothstep(story.flightTime(), 1.1, 4);
      return { x: p.x * (1 - far * 0.12), y: p.y - far * p.y * 0.17 + short * 1.1, z: p.z * (1 - far * 0.35), distance: 8.5 + narrow * 4.5 + far * (8 + narrow * 3.5) + short * 5, pitch: 0.16 + far * 0.06, bend: 0.009 };
    }
    if (mode === "inside") {
      const [x, z] = STATIONS[station].look;
      return { x: ROOM_X + x * (0.72 + narrow * 0.28), y: 0.95, z, distance: 9.4 + narrow * 4.4, pitch: 0.42, bend: 0 };
    }
    return { x: player.position.x * 0.82, y: 0.6, z: player.position.z - 1.9, distance: 15.5 + narrow * 7, pitch: 0.62, bend: 0.0135 };
  };

  const scratch = new THREE.Vector3();
  const seat = new THREE.Vector3();
  const onScreen = (x: number, y: number, z: number) => {
    scratch.set(x, y - bendAt(z, x), z).project(camera);
    // Anything behind the camera counts as far below the screen.
    return { x: (scratch.x * 0.5 + 0.5) * width, y: scratch.z > 1 ? height * 9 : (0.5 - scratch.y * 0.5) * height };
  };
  /** The two answers on screen: whatever is being said stays clear of them. */
  const answers: { x: number; y: number }[] = [];
  let dodge = 0;
  let spoke = 0;
  const pin = (element: HTMLElement | null | undefined, x: number, y: number, z: number, margin = 0, corner = 0, tall = 0) => {
    if (!element) return;
    let { x: px, y: py } = onScreen(x, y, z);
    if (margin) {
      py = Math.max(Math.min(96, Math.max(height > 500 ? 92 : 74, height * 0.13)), tall + 12, py);
      // High up, leave the sound button in the corner free.
      px = Math.max(margin, Math.min(width - margin - (py < 130 ? corner : 0), px));
    }
    if (tall) {
      // Slides under an answer rather than over it.
      const under = answers.map((a) => (Math.abs(a.x - px) < margin + 66 && py > a.y - 60 && py - tall < a.y + 8 ? a.y + 8 + tall - py : 0));
      const wanted = Math.min(110, Math.max(0, ...under));
      dodge = time - spoke > 0.2 ? wanted : damp(dodge, wanted, 9, 0.016);
      spoke = time;
      py += dodge;
    } else if (margin) answers.push({ x: px, y: py });
    element.style.translate = `${px.toFixed(1)}px ${py.toFixed(1)}px`;
    element.style.visibility = py > height + 40 ? "hidden" : "visible";
  };

  /** In flight the island is out of sight most of the time, and then costs nothing. */
  let island = true;
  const showIsland = (yes: boolean) => {
    if (yes === island) return;
    island = yes;
    const visit = (o: THREE.Object3D) => {
      if (o === flight?.world || o === story.plane.group || o === story.puffs.mesh) return;
      if (yes) o.layers.enable(0);
      else o.layers.disable(0);
      o.children.forEach(visit);
    };
    [village.group, party].forEach(visit);
  };
  /** From the sky nobody misses the shadow of each guest, and each one costs as much as the guest. */
  const shadeGuests = (yes: boolean) => {
    const visit = (o: THREE.Object3D) => {
      if (o === flight?.world || o === story.plane.group) return;
      if (o.parent !== village.group && (o.castShadow || o.userData.shade)) {
        o.userData.shade = true;
        o.castShadow = yes;
      }
      o.children.forEach(visit);
    };
    [village.group, party].forEach(visit);
  };

  const clock = new THREE.Timer();
  clock.connect(document);
  let time = 0;
  let last = 0;
  const skies = { sun: new THREE.Color("#ffe6bd"), moon: new THREE.Color("#9db2ff"), day: new THREE.Color("#dbe8ff"), dark: new THREE.Color("#6f83dc") };

  // What is made ahead of time is made in small jobs, a few frames apart, so that none is felt.
  let jobs: (() => void)[] = [];
  let rest = 0;
  /** Everything at once, behind the closed circle, for a guest who arrives before the end. */
  const finish = () => {
    while (jobs.length) jobs.shift()!();
  };
  // Shapes and shadows normally reach the graphics card the first time they are seen, which is
  // the worst moment. This draws them early instead, a few at a time, inside a single pixel.
  const sent = new WeakSet<THREE.Object3D>();
  const warm = () => {
    const few: THREE.Object3D[] = [];
    const hidden: THREE.Object3D[] = [];
    scene.traverse((o) => {
      if (few.length < 8 && "geometry" in o && !sent.has(o)) few.push(o);
      if (!o.visible) hidden.push(o);
    });
    if (!few.length) return false;
    const culled = few.filter((o) => o.frustumCulled);
    hidden.forEach((o) => (o.visible = true));
    culled.forEach((o) => (o.frustumCulled = false));
    few.forEach((o) => {
      sent.add(o);
      o.layers.enable(WARM);
    });
    camera.layers.set(WARM);
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    renderer.shadowMap.needsUpdate = true;
    camera.layers.set(0);
    few.forEach((o) => o.layers.disable(WARM));
    culled.forEach((o) => (o.frustumCulled = true));
    hidden.forEach((o) => (o.visible = false));
    return true;
  };
  const warmAll = () => {
    if (warm()) jobs.unshift(warmAll);
  };
  const polish = () => {
    // The shaders compile on their own while the game goes on.
    void renderer.compileAsync(scene, camera).then(() => jobs.push(warmAll));
  };

  // Quality steps for phones that cannot keep up: a few pixels fewer each time, never so few that it shows.
  const full = ratio;
  const STEPS = [full, Math.min(full, 1.7), Math.min(full, 1.45), Math.min(full, 1.25)];
  const LAST = STEPS.length - 1;
  let step = 0;
  /** Shortest time between two pictures. Screens that can do 120 a second get them, as long as all of them arrive. */
  let gap = 4;
  let spent = 0;
  let frames = 0;
  let before = 0;
  let settled = false;
  let easy = 0;
  let climbs = 0;
  let tick = 0;
  /** Behind the closed circle: a phone that has had time to spare may try the next picture sharper. */
  const recover = () => {
    spent = frames = 0;
    if (!settled && step && easy > 3 && climbs++ < 2) step--;
    easy = 0;
    if (ratio === STEPS[step]) return;
    ratio = STEPS[step];
    resize();
  };
  const pace = (raw: number) => {
    if (settled || raw > 0.2 || jobs.length || document.hidden) return;
    spent += raw;
    // 45 pictures, or one second on a phone that struggles.
    if (++frames < 45 && (spent < 1 || frames < 12)) return;
    const average = spent / frames;
    spent = frames = 0;
    // Faster than 60, but not evenly: 60 on every other beat of the screen looks smoother.
    if (gap < 9 && average > 0.0092 && average < 0.0155) gap = 9.2;
    easy = average < 0.0178 ? easy + 1 : 0;
    if (average < 0.0205) return;
    // Fewer pixels changed nothing: the phone itself is holding the frame rate back (battery saver).
    // Give the sharp picture back and stop trying.
    if (step === 2 && average > before * 0.92) {
      step = 0;
      settled = true;
    } else if (step < LAST) {
      if (++step === 1) before = average;
    } else settled = true;
    if (ratio !== STEPS[step]) {
      ratio = STEPS[step];
      resize();
      snap = false;
    }
  };

  const frame = (now: number) => {
    if (last && now !== last && now - last < gap) return;
    last = now;
    // The time of the picture, not of the code: movement stays even when a frame starts late.
    clock.update(now);
    const raw = Math.max(0, clock.getDelta());
    if (jobs.length && ++rest % 6 === 0) jobs.shift()!();
    const dt = Math.min(0.05, raw);
    time += dt;
    // Water, leaves and lights go on, but slowly, for those who asked their phone for less movement.
    uniforms.uTime.value = options.calm ? time * 0.25 : time;

    pace(raw);
    Actor.beat = sound.pulse ?? time * 2;

    const walking = mode === "walk";
    player.update(dt, walking ? push() : undefined, walking ? clip : undefined);
    if (mode !== "inside") story.update(dt, player.position, walking || mode === "still", night);
    if (mode === "watch" && !story.playing) {
      mode = "walk";
      // Pick up the walk where it stopped, or go and meet them.
      player.walk(onward.length ? onward : [{ x: 0, z: 1.3 }]);
      options.onZone("clear");
    }
    village.group.visible = mode !== "inside";
    inside.visible = mode === "inside";
    if (home) home.house.group.visible = inside.visible;
    party.visible = mode === "party" || mode === "fly";
    if (mode === "inside" && home) {
      home.hostess.update(dt);
      home.host.update(dt);
      nightWanted = home.house.update(dt) * 0.75;
    } else {
      village.update(time);
      marks.update(dt);
      if (party.visible && dancers) {
        dancers.bride.update(dt);
        dancers.groom.update(dt);
      }
      if (captain.root.visible) captain.update(dt);
      captain.look = party.visible || sailing ? undefined : player.position;
      guests.update(dt, time, player.position, walking || (mode === "still" && !sailing));
      if (sailing) {
        sailing += dt;
        const go = Math.max(0, sailing - 0.6);
        village.boat.position.z = -11 - go * go * 0.35;
        village.boat.rotation.y = Math.min(0.25, go * 0.1);
        captain.place(village.boat.position.x, village.boat.position.z + 0.35, 0, 0.18);
        if (go > 9) captain.root.visible = village.boat.visible = false;
      }
    }

    if (walking) {
      const { x, z } = player.position;
      if (story.ready(player.position)) {
        onward = player.remaining;
        player.stop();
        mode = "watch";
        release();
        story.crash(player);
        options.onZone("crash");
      }
      const arrive = (zone: Zone) => {
        player.stop();
        release();
        mode = "still";
        options.onZone(zone);
      };
      if (Math.hypot(x - DOOR.x, z - DOOR.z) < 0.85) arrive("yes");
      else if (Math.hypot(x - JETTY.x, z - JETTY.z) < 0.95) arrive("no");
      else if (!greeted && story.together && z < 1.5 && Math.abs(x) < 3.2) {
        greeted = true;
        player.face(0, -2.7);
        arrive("couple");
      }
    }

    // Light
    night = damp(night, nightWanted, party.visible ? 0.6 : 2.4, dt);
    village.night.value = night;
    hemisphere.intensity = 1.55 - night * 0.7;
    hemisphere.color.copy(skies.day).lerp(skies.dark, night);
    sun.intensity = 3.5 - night * 2.5;
    sun.color.copy(skies.sun).lerp(skies.moon, night);
    lantern.intensity = night * (mode === "inside" ? 7 : 26);
    if (mode === "inside") lantern.position.set(ROOM_X - 1.8, 1.5, -2.3);
    else {
      const beach = mode === "party" ? THREE.MathUtils.smoothstep(view.z, 7, 11) : 0;
      lantern.position.set(beach * (BEACH.x - 1.6), 3.4 - beach * 0.6, 1.9 + beach * (BEACH.z + 0.9));
    }

    if (party.visible && (nightWanted > 0.9 || mode === "fly") && !options.calm && time > nextBurst) {
      burst();
      nextBurst = time + 0.7 + Math.random() * 1.1;
    }
    for (let i = 0; i < SPARKS && nextSpark; i++) {
      if (sparkLife[i] <= 0) continue;
      sparkLife[i] -= dt;
      for (let k = 0; k < 3; k++) {
        sparkMove[i * 3 + k] *= 1 - dt * 0.9;
        sparkAt[i * 3 + k] += sparkMove[i * 3 + k] * dt;
        sparkColour[i * 3 + k] *= 1 - dt * (sparkLife[i] < 0.8 ? 3 : 0.4);
      }
      sparkAt[i * 3 + 1] -= dt * 0.4;
      if (sparkLife[i] <= 0) sparkAt[i * 3 + 1] = -99;
    }
    if (nextSpark) sparks.attributes.position.needsUpdate = sparks.attributes.color.needsUpdate = true;

    // Camera
    const [w, h] = [width, height];
    if (mode === "fly" && flight) {
      showIsland(flight.near);
      flight.update(dt, camera.aspect);
      view.lift = damp(view.lift, sheet, 6, dt || 0.016);
      camera.setViewOffset(w, h, Math.sin(time * 61) * flight.shake ** 2 * 11, view.lift / 2 + Math.cos(time * 53) * flight.shake ** 2 * 14, w, h);
      flight.light(sun, hemisphere, aimSun);
    } else {
      const goal = aim();
      const glide = snap ? 1e4 : options.calm ? 1e4 : mode === "party" ? (shot() === "plane" && story.flightTime() < 7 ? 7 : 1.9) : 4.2;
      for (const key of ["x", "y", "z", "distance", "pitch", "bend"] as const) view[key] = damp(view[key], goal[key], glide, dt || 0.016);
      view.lift = damp(view.lift, sheet, snap ? 1e4 : 6, dt || 0.016);
      snap = false;
      uniforms.uFocusZ.value = view.z;
      uniforms.uBend.value = view.bend;
      camera.position.set(view.x, view.y + Math.sin(view.pitch) * view.distance, view.z + Math.cos(view.pitch) * view.distance);
      camera.lookAt(view.x, view.y, view.z);
      // Keep the scene in the part of the screen the dialogue leaves free.
      camera.setViewOffset(w, h, Math.sin(time * 61) * story.shake ** 2 * 9, view.lift / 2 + Math.cos(time * 53) * story.shake ** 2 * 12, w, h);
      camera.updateMatrixWorld();
      aimSun(eye.set(view.x, 0, view.z - 2), SUN, 20);
    }
    // Every picture, so that a shadow never trails behind whoever throws it. Half as often only as a last resort.
    renderer.shadowMap.autoUpdate = step < LAST;
    if (step === LAST && ++tick % 2) renderer.shadowMap.needsUpdate = true;

    const labels = options.labels();
    answers.length = 0;
    pin(labels.yes, DOOR.x, 3.6, DOOR.z, 70);
    pin(labels.no, JETTY.x, 2.5, JETTY.z, 70);
    player.root.getWorldPosition(seat);
    pin(labels.name, seat.x, seat.y + (species === "rabbit" ? 2.35 : 2), seat.z);
    story.place(pin);
    for (const a of [...story.actors, ...guests.actors, captain, ...(dancers ? [dancers.bride, dancers.groom] : [])]) {
      a.root.getWorldPosition(seat);
      const p = onScreen(seat.x, seat.y + 0.7, seat.z);
      a.drawn = p.x > -140 && p.x < width + 140 && p.y > -160 && p.y < height + 200;
    }
    renderer.render(scene, camera);
  };
  guests.setSpecies(species);
  player.mood = "wave";
  resize();
  // Prepare every material and shape now rather than in the middle of the crash.
  await breathe();
  await renderer.compileAsync(scene, camera);
  while (warm()) await breathe();
  sound.prepare();
  renderer.setAnimationLoop(frame);

  const leaveHouse = () => {
    if (home) home.house.wanted.brunch = home.house.wanted.sleep = false;
    nightWanted = 0;
    player.mood = "idle";
    player.place(DOOR.x + 0.5, DOOR.z + 1.7, 0);
    greeted = true;
    snap = true;
  };

  return {
    sound,
    setSpecies(next: Species) {
      const { x, z } = player.position;
      const heading = player.heading;
      player.dispose();
      species = next;
      player = enter(x, z, heading);
      player.mood = "wave";
      player.hop();
      guests.setSpecies(species);
    },
    start() {
      mode = "walk";
      player.mood = "idle";
      player.heading = Math.PI;
    },
    resume() {
      mode = "walk";
    },
    speak(who: "bride" | "groom" | "duck") {
      if (who === "duck") captain.hop();
      else if (mode === "inside") home?.[who === "bride" ? "hostess" : "host"].hop();
      else story[who].hop();
    },
    /** For the on-screen Yes and No boards: walk there without steering. */
    go(zone: "yes" | "no") {
      if (mode !== "walk") return;
      greeted = true;
      const end = zone === "yes" ? DOOR : JETTY;
      walkTo(end.x, end.z);
    },
    enterHouse() {
      mode = "inside";
      story.hushed();
      station = "register";
      finish();
      recover();
      snap = true;
      const { hostess, host } = (home ??= buildInside());
      hostess.place(ROOM_X - 1.5, -1.4, 0.7);
      host.place(ROOM_X + 1.5, -1.4, -0.7);
      player.place(ROOM_X, 2.4, Math.PI);
      player.walk([{ x: ROOM_X, z: STATIONS.register.z }]);
      sound.door();
      sound.indoors(true);
    },
    visit(next: Station) {
      if (!home) return;
      const { house, hostess, host } = home;
      station = next;
      house.wanted.sleep = false;
      player.mood = "idle";
      if (player.position.y) player.place(ROOM_X - 1.9, -0.9, 0.6);
      const at = STATIONS[next];
      const x = ROOM_X + at.x;
      player.walk([{ x, z: at.z }], () => player.face(ROOM_X + at.look[0], -2.2));
      const beside = { register: [-1.5, 1.5], room: [0.3, -4.1], brunch: [4.05, 0.2] }[next];
      [hostess, host].forEach((a, i) => {
        a.mood = "idle";
        a.walk([{ x: ROOM_X + beside[i], z: 0.1 }, { x: ROOM_X + beside[i], z: Math.abs(beside[i]) > 3 ? -0.1 : -1.3 }], () => (a.heading = beside[i] < at.look[0] ? 0.6 : -0.6));
      });
    },
    react(kind: "sleep" | "brunch" | "nod" | "shrug") {
      if (!home) return;
      const { house } = home;
      if (kind === "sleep") {
        const { x, y, z } = house.bed;
        house.wanted.sleep = true;
        player.place(x, z, 0, y);
        // Lying down pivots on the feet, so start from the foot of the bed.
        player.position.z = z + 1.25;
        player.mood = "sleep";
        sound.yes();
      } else if (kind === "brunch") {
        house.wanted.brunch = true;
        player.mood = "cheer";
        player.hop();
        sound.yes();
      } else {
        player.hop();
        if (kind === "nod") sound.pop();
        else sound.no();
      }
    },
    clearBrunch() {
      if (home) home.house.wanted.brunch = false;
    },
    leaveHouse() {
      leaveHouse();
      mode = "walk";
      sound.door();
      sound.indoors(false);
    },
    /** Straight to the end of the jetty, for a guest who was already there. */
    moor() {
      player.place(JETTY.x, JETTY.z, 0);
      mode = "still";
    },
    leaveJetty() {
      player.place(JETTY.x - 0.4, JETTY.z + 1.8, 0);
      mode = "walk";
    },
    sail() {
      sailing = 0.001;
      story.leave();
      sound.finale();
    },
    party() {
      finish();
      recover();
      leaveHouse();
      // Nobody goes back inside after this.
      if (home) {
        home.house.group.traverse((o) => {
          const { geometry, material } = o as Partial<THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>>;
          geometry?.dispose();
          material?.map?.dispose();
        });
        home.house.group.removeFromParent();
        inside.removeFromParent();
        home = undefined;
      }
      mode = "party";
      nightWanted = 1;
      night = options.calm ? 1 : 0.25;
      story.board(player);
      const { bride, groom } = (dancers ??= buildDancers());
      bride.mood = "sway";
      groom.mood = "disco";
      guests.party(story.soldiers.slice(0, 5));
      captain.place(1.3, 0.3, 2.75);
      captain.mood = "twerk";
      sound.party();
      nextBurst = time + 4.5;
      sound.finale();
    },
    /**
     * Makes the next part of the story in advance: the house while the couple talks, the evening
     * and the flight while the guest fills in the form. Anything not ready is made on arrival.
     */
    prepare(part: "house" | "evening" | ((...args: Parameters<typeof createFlight>) => Flight)) {
      if (part === "house") jobs.push(rooms, () => rooms().complete(), hostess, host, () => (home ??= buildInside()), polish);
      else if (part === "evening") jobs.push(bride, groom, () => (dancers ??= buildDancers()), () => guests.prepare(), polish);
      else if (!flight) {
        flight = part({ parent: village.group, sea: village.sea, camera, plane: story.plane, puffs: story.puffs, sound, calm: options.calm, font: getComputedStyle(canvas).fontFamily, canvas });
        polish();
      }
    },
    /** Hands over the controls. */
    fly(hooks: FlightHooks) {
      if (!flight) return;
      mode = "fly";
      // The party went on all night: the sun comes up as the plane takes off.
      nightWanted = 0;
      shadowReach(36, 120);
      shadeGuests(false);
      story.helm(true);
      guests.hush(true);
      village.clouds.visible = village.horizon.visible = false;
      player.mood = "idle";
      flight.start(hooks);
    },
    get flight() {
      return flight;
    },
    /** Back to the party, with the captain at the controls. */
    land() {
      if (mode !== "fly" || !flight) return;
      flight.stop();
      sound.home();
      nightWanted = night = 1;
      shadowReach(12, 50);
      showIsland(true);
      shadeGuests(true);
      village.clouds.visible = village.horizon.visible = true;
      camera.fov = 36;
      camera.updateProjectionMatrix();
      player.mood = "wave";
      story.helm(false);
      guests.hush(false);
      mode = "party";
      snap = true;
    },
    /** Ends the plane scene early, with everything where it would have finished. */
    skip() {
      story.skip();
    },
    /** Height of the dialogue covering the bottom of the screen, in pixels. */
    setSheet(height: number) {
      sheet = height;
    },
    dispose() {
      renderer.setAnimationLoop(null);
      clearTimeout(waiting);
      clock.dispose();
      watcher.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      window.removeEventListener("pointerup", wake);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", release);
      document.removeEventListener("visibilitychange", visibility);
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      knob.remove();
      flight?.dispose();
      guests.dispose();
      story.dispose();
      sound.stop();
      renderer.dispose();
    },
  };
}
