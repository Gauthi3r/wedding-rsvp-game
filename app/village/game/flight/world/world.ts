import * as THREE from "three";
import { air, bent, glow, leafy, solid, WATER_GLSL } from "../../kit";
import { shore } from "../../village";
import { course, SEA, spot, stageAt, STAGES, stageStart, START, TILE, type RegionId } from "../course";
import { lerp, smooth } from "./noise";
import { createSky, prepareSky } from "./sky";
import { load } from "./regions";
import type { Ground, Paint, PropOptions, Region, Tile } from "./types";

/** How far ahead the world is made, and how much of it stays behind the camera. */
const AHEAD = 196;
const BEHIND = 34;
/** Points along a tile, and to each side of the way: close together in the middle, wide apart far out. */
const ROWS = 16;
const SIDE = 27;
const COLS = SIDE * 2 + 1;
export const REACH = 112;
const across = Array.from({ length: COLS }, (_, i) => {
  const t = (i - SIDE) / SIDE;
  return t * 40 + t * t * t * (REACH - 40);
});
/** Regions melt into each other over this distance on either side of the border. */
const MELT = 26;
const SKY_MELT = 80;

const GROUND_HEAD = `varying vec3 vOther; varying vec4 vWeave; varying vec2 vAlong; uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uFoam;${WATER_GLSL}`;
const GROUND_COLOUR = /* glsl */ `
vec2 p = vWorld.xz;
float h = vWeave.w;
if (h > 0.) {
  vec4 soft = texture2D(uNoise, p * .021);
  float k = smoothstep(.42, .72, soft.b) * vWeave.x * .8 + smoothstep(.5, .75, soft.a) * vWeave.z * .8;
  float line = (vWeave.y > 0. ? vAlong.x : vAlong.y) / 1.6;
  float thin = fwidth(line);
  k = max(k, mix(smoothstep(.2 - thin, .24 + thin, abs(fract(line) - .5)), .5, clamp(thin * 2.2 - .3, 0., 1.)) * abs(vWeave.y));
  diffuseColor.rgb = mix(diffuseColor.rgb, vOther, min(1., k)) * (.95 + soft.a * .1);
  // Clouds that nobody sees throw wide, soft shadows that wander over the country.
  diffuseColor.rgb *= mix(vec3(.7, .76, .86), vec3(1.05), smoothstep(.36, .6, texture2D(uNoise, p * .0052 + uTime * .0016).b));
  // Wet edge
  diffuseColor.rgb *= 1. - .2 * (1. - smoothstep(.0, .22, h));
} else {
  vec2 lean = slope(p, uTime);
  vec3 look = normalize(vSight);
  vec3 back = reflect(look, normalize(vec3(lean.x * .3, 1., lean.y * .3)));
  back.y = abs(back.y);
  vec3 col = mix(uShallow, uDeep, smoothstep(.1, 2.4, -h)) * (1. + (lean.x + lean.y) * .13);
  // Water shows the sky at a low angle, and breaks the sun into sparks.
  col = mix(col, skyTone(back), .06 + pow(1. - max(0., -look.y), 4.) * .62);
  float sun = max(0., dot(back, uSunDir));
  col += (uSkyLow + uSkyGlow) * (pow(sun, 220.) * .8 + pow(sun, 28.) * .1);
  float tide = sin(uTime * .9 + p.x * .08) * .04 + lean.x * .05;
  float foam = 1. - smoothstep(.04, .11, abs(-h - .1 - tide));
  diffuseColor.rgb = mix(col, uFoam, foam * .85);
}`;

const SAND = new THREE.Color("#f0dcae");

type Kind = { mesh: THREE.InstancedMesh; most: number; dirty: boolean };
type Put = { kind: Kind; matrix: THREE.Matrix4; tint?: THREE.Color };
type Built = { n: number; mesh: THREE.Mesh; puts: Put[]; sights: { object: THREE.Object3D; move?: (object: THREE.Object3D, time: number) => void }[] };
type Ready = { region: Region; sky: ReturnType<typeof prepareSky>; kinds: Map<string, Kind>; sights: Map<string, THREE.Object3D> };

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** The country under the plane. It is made one tile at a time, a few milliseconds per picture, ahead of the plane. */
export function createWorld(parent: THREE.Object3D) {
  const group = new THREE.Group();
  parent.add(group);
  const sky = createSky(group);

  const material = bent(new THREE.MeshLambertMaterial({ vertexColors: true }), {
    rim: 0.18,
    vertexHead: "attribute vec3 other; attribute vec4 weave; attribute vec2 along; varying vec3 vOther; varying vec4 vWeave; varying vec2 vAlong;",
    vertex: "vOther = other; vWeave = weave; vAlong = along;",
    fragmentHead: GROUND_HEAD,
    colour: GROUND_COLOUR,
    uniforms: sky.water,
  });
  const index = new THREE.BufferAttribute(new Uint16Array(ROWS * (COLS - 1) * 6), 1);
  for (let r = 0, k = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS - 1; c++) {
      const a = r * COLS + c;
      for (const v of [a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS]) index.setX(k++, v);
    }
  }
  const spare: THREE.Mesh[] = [];
  const newMesh = () => {
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(index);
    for (const [name, size] of [["position", 3], ["normal", 3], ["color", 3], ["other", 3], ["weave", 4], ["along", 2]] as const) {
      geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array((ROWS + 1) * COLS * size), size).setUsage(THREE.DynamicDrawUsage));
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };

  // Regions: fetched one ahead of the plane, then unpacked a piece at a time.
  const ready = new Map<RegionId, Ready>();
  const asked = new Map<RegionId, number>();
  const parcels: Generator<void>[] = [];
  function* unpack(region: Region): Generator<void> {
    const kinds = new Map<string, Kind>();
    for (const [name, prop] of Object.entries(region.props)) {
      const mesh = new THREE.InstancedMesh(prop.build(), prop.material === "leafy" ? leafy : prop.material === "glow" ? glow : solid, prop.most);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(prop.most * 3).fill(1), 3);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.visible = false;
      mesh.castShadow = prop.shadow !== false && prop.material !== "glow";
      mesh.receiveShadow = prop.material !== "glow";
      mesh.name = `${region.id}/${name}`;
      group.add(mesh);
      kinds.set(name, { mesh, most: prop.most, dirty: false });
      yield;
    }
    const sights = new Map<string, THREE.Object3D>();
    for (const [name, make] of Object.entries(region.sights ?? {})) {
      const object = make();
      object.traverse((o) => (o.frustumCulled = false));
      object.visible = false;
      group.add(object);
      sights.set(name, object);
      yield;
    }
    const stage = STAGES.findIndex(({ id }) => id === region.id);
    const middle = course(stageStart(stage) + STAGES[stage].length / 2);
    ready.set(region.id, { region, sky: prepareSky(region.sky, Math.atan2(middle.tz, middle.tx)), kinds, sights });
  }
  const want = (level: number, now: number) => {
    const { id } = STAGES[((level % STAGES.length) + STAGES.length) % STAGES.length];
    if (ready.has(id) || (asked.get(id) ?? -1) > now) return;
    asked.set(id, Infinity);
    load[id]().then(
      ({ region }) => parcels.push(unpack(region)),
      // A weak signal: ask again a little later. Until then the plane simply flies over the sea.
      () => asked.set(id, now + 4),
    );
  };

  const at: Ground = { d: 0, u: 0, x: 0, z: 0, floor: 0, length: 0 };
  const here = spot();
  /** Which regions make the ground at `s`, and how much of the second. */
  const mixAt = (s: number, melt: number): [level: number, other: number, k: number] => {
    const { level, d, length } = stageAt(s);
    if (d < melt) return [level, level - 1, 1 - smooth(0, 1, 0.5 + d / melt / 2)];
    if (d > length - melt) return [level, level + 1, 1 - smooth(0, 1, 0.5 + (length - d) / melt / 2)];
    return [level, level, 0];
  };
  const regionOf = (level: number) => ready.get(STAGES[((level % STAGES.length) + STAGES.length) % STAGES.length].id);
  const place = (s: number, u: number, level: number) => {
    at.d = s - stageStart(level);
    at.u = u;
    at.length = STAGES[((level % STAGES.length) + STAGES.length) % STAGES.length].length;
    return at;
  };
  /** Height of the ground, `u` to the right of the way. `here` must hold the way at `s`. */
  const heightAt = (s: number, u: number, [level, other, k]: [number, number, number]) => {
    at.x = here.x - here.tz * u;
    at.z = here.z + here.tx * u;
    at.floor = here.floor;
    const [a, b] = [regionOf(level), k ? regionOf(other) : undefined];
    let h = a ? a.region.land(place(s, u, level)) : -4;
    if (b) h = lerp(h, b.region.land(place(s, u, other)), k);
    // Level and clear right under the plane.
    const open = smooth(5.5, 15, Math.abs(u));
    if (open < 1) h = here.floor > SEA + 0.05 ? lerp(here.floor, h, open) : lerp(Math.min(h, SEA - 1.4), h, open);
    // The party has an island of its own.
    const edge = Math.max(Math.abs(at.x), Math.abs(at.z));
    if (edge < 46) h = lerp(Math.min(h, SEA - 0.05 - Math.max(0, shore(at.x, at.z)) * 0.32), h, smooth(30, 46, edge));
    return h;
  };

  const paint: Paint = { a: new THREE.Color(), b: new THREE.Color(), tufts: 0, rows: 0, specks: 0 };
  const second: Paint = { a: new THREE.Color(), b: new THREE.Color(), tufts: 0, rows: 0, specks: 0 };
  const heights = new Float32Array((ROWS + 3) * COLS);
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  const turned = new THREE.Quaternion();
  const point = new THREE.Vector3();
  const sized = new THREE.Vector3();

  function* build(n: number): Generator<void> {
    const start = START + n * TILE;
    const stage = stageAt(start + 0.5);
    const mesh = spare.pop() ?? newMesh();
    mesh.visible = false;
    const tile: Built = { n, mesh, puts: [], sights: [] };
    making = tile;
    const step = TILE / ROWS;
    for (let r = -1; r <= ROWS + 1; r++) {
      const s = start + r * step;
      course(s, here);
      const mixed = mixAt(s, MELT);
      for (let c = 0; c < COLS; c++) heights[(r + 1) * COLS + c] = heightAt(s, across[c], mixed);
      if (r === ROWS >> 1) yield;
    }
    yield;
    const { position, normal, color, other, weave, along } = mesh.geometry.attributes as Record<string, THREE.BufferAttribute>;
    for (let r = 0; r <= ROWS; r++) {
      const s = start + r * step;
      course(s, here);
      const mixed = mixAt(s, MELT);
      const [level, neighbour, k] = mixed;
      const [a, b] = [regionOf(level), k ? regionOf(neighbour) : undefined];
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const u = across[c];
        const h = heights[i + COLS];
        const y = Math.max(h, SEA);
        const [x, z] = [here.x - here.tz * u, here.z + here.tx * u];
        position.setXYZ(i, x, y, z);
        // How steeply it rises along the way and to the right.
        const low = c ? c - 1 : c;
        const high = c < COLS - 1 ? c + 1 : c;
        const [up, side] = h > SEA ? [(heights[i + COLS * 2] - heights[i]) / (2 * step), (heights[(r + 1) * COLS + high] - heights[(r + 1) * COLS + low]) / (across[high] - across[low])] : [0, 0];
        const size = Math.hypot(up, side, 1);
        normal.setXYZ(i, (-up * here.tx + side * here.tz) / size, 1 / size, (-up * here.tz - side * here.tx) / size);
        Object.assign(at, { x, z, floor: here.floor });
        paint.tufts = paint.rows = paint.specks = 0;
        if (a) a.region.paint(place(s, u, level), h, 1 - 1 / size, paint);
        // Not here yet: a plain beach rather than the colours of the tile before.
        else paint.b.copy(paint.a.copy(SAND));
        if (b) {
          second.tufts = second.rows = second.specks = 0;
          b.region.paint(place(s, u, neighbour), h, 1 - 1 / size, second);
          paint.a.lerp(second.a, k);
          paint.b.lerp(second.b, k);
          for (const key of ["tufts", "rows", "specks"] as const) paint[key] = lerp(paint[key], second[key], k);
        }
        color.setXYZ(i, paint.a.r, paint.a.g, paint.a.b);
        other.setXYZ(i, paint.b.r, paint.b.g, paint.b.b);
        weave.setXYZW(i, paint.tufts, paint.rows, paint.specks, h - SEA);
        along.setXY(i, u, r * step + n * TILE);
      }
      if (r % 6 === 5) yield;
    }
    for (const attribute of [position, normal, color, other, weave, along]) attribute.needsUpdate = true;
    yield;

    const home = regionOf(stage.level);
    if (home) {
      const random = seeded(7919 + (((n * 48271) % 99991) + 99991) % 99991);
      const between = (a: number, b: number) => a + (b - a) * random();
      const base = stageStart(stage.level);
      const spotAt = (d: number, u: number) => {
        const s = base + d;
        course(s, here);
        const y = Math.max(SEA, heightAt(s, u, mixAt(s, MELT)));
        return { x: at.x, y, z: at.z, turn: Math.atan2(-here.tx, -here.tz) };
      };
      const matrixFor = (d: number, u: number, { size = 1, turn, tilt = [0, 0], lift = 0, y, stretch = 1 }: PropOptions) => {
        const where = spotAt(d, u);
        euler.set(tilt[0], where.turn + (turn ?? random() * Math.PI * 2), tilt[1]);
        return new THREE.Matrix4().compose(point.set(where.x, (y ?? where.y) + lift, where.z), turned.setFromEuler(euler), sized.set(size, size * stretch, size));
      };
      const from = start - base;
      const helper: Tile = {
        from,
        to: from + TILE,
        again: stage.lap > 0,
        random,
        between,
        at: spotAt,
        here: (d) => d >= from && d < from + TILE,
        put(name, d, u, options = {}) {
          const kind = home.kinds.get(name);
          if (!kind) throw new Error(`${home.region.id} has no prop called ${name}`);
          tile.puts.push({ kind, matrix: matrixFor(d, u, options), tint: options.tint ? new THREE.Color(options.tint) : undefined });
        },
        sight(name, d, u, options = {}, move) {
          const object = home.sights.get(name);
          if (!object) throw new Error(`${home.region.id} has no sight called ${name}`);
          matrixFor(d, u, { turn: 0, ...options }).decompose(object.position, object.quaternion, object.scale);
          tile.sights.push({ object, move });
        },
      };
      home.region.furnish(helper);
      yield;
    }
    tiles.set(n, tile);
    mesh.visible = true;
    tile.puts.forEach(({ kind }) => (kind.dirty = true));
    tile.sights.forEach(({ object }) => (object.visible = true));
    making = undefined;
  }

  const tiles = new Map<number, Built>();
  let making: Built | undefined;
  let job: Generator<void> | undefined;
  const drop = (tile: Built) => {
    tile.mesh.visible = false;
    spare.push(tile.mesh);
    tile.puts.forEach(({ kind }) => (kind.dirty = true));
    tile.sights.forEach(({ object }) => (object.visible = false));
  };
  /** Copies the things standing on the tiles in view into one list per kind. */
  const pack = (kind: Kind) => {
    kind.dirty = false;
    let count = 0;
    const { mesh } = kind;
    for (const tile of tiles.values()) {
      for (const put of tile.puts) {
        if (put.kind !== kind || count >= kind.most) continue;
        put.matrix.toArray(mesh.instanceMatrix.array, count * 16);
        if (put.tint) put.tint.toArray(mesh.instanceColor!.array, count * 3);
        else mesh.instanceColor!.array.fill(1, count * 3, count * 3 + 3);
        count++;
      }
    }
    mesh.count = count;
    mesh.visible = count > 0;
    for (const attribute of [mesh.instanceMatrix, mesh.instanceColor!]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  };

  let clock = 0;
  /** Works for at most `budget` milliseconds. True when everything in view is there. */
  const advance = (s: number, budget: number) => {
    const until = performance.now() + budget;
    const first = Math.floor((s - BEHIND - START) / TILE);
    const last = Math.floor((s + AHEAD - START) / TILE);
    const { level, d, length } = stageAt(s);
    want(level, clock);
    if (d < 60) want(level - 1, clock);
    if (d > length - 420) want(level + 1, clock);
    for (const [n, tile] of tiles) {
      if (n >= first && n <= last) continue;
      tiles.delete(n);
      drop(tile);
    }
    do {
      if (job) {
        if (job.next().done) job = undefined;
        continue;
      }
      if (parcels.length) {
        if (parcels[0].next().done) parcels.shift();
        continue;
      }
      let next: number | undefined;
      for (let n = first; n <= last && next === undefined; n++) {
        if (tiles.has(n)) continue;
        const [a, b] = mixAt(START + (n + 0.5) * TILE, TILE);
        // Wait for a region that is still on its way, unless the plane is about to arrive.
        // Before anybody has boarded (s below -20) there is always time to wait.
        if ((!regionOf(a) || !regionOf(b)) && (s < -20 || START + n * TILE > s + 70)) break;
        next = n;
      }
      if (next === undefined) {
        for (const { kinds } of ready.values()) {
          for (const kind of kinds.values()) {
            if (!kind.dirty) continue;
            pack(kind);
            if (performance.now() > until) return false;
          }
        }
        return tiles.size > last - first;
      }
      job = build(next);
    } while (performance.now() < until);
    // New tiles show their ground first and their trees a moment later, still far away.
    for (const { kinds } of ready.values()) for (const kind of kinds.values()) if (kind.dirty) { pack(kind); break; }
    return false;
  };

  return {
    group,
    sky,
    work: advance,
    /** What the plane has reached, for the light and the colours of the air. */
    update(s: number, dt: number, time: number, camera: THREE.Camera) {
      clock += dt;
      const [a, b, k] = mixAt(s + 20, SKY_MELT);
      const [one, two] = [regionOf(a), regionOf(b) ?? regionOf(a)];
      if (one && two) sky.mix(one.sky, two.sky, k, `${one.region.id}${two.region.id}`);
      sky.follow(camera, time);
      for (const tile of tiles.values()) for (const { object, move } of tile.sights) move?.(object, time);
    },
    show() {
      group.visible = true;
    },
    hide() {
      group.visible = false;
      air.uHaze.value.set(0, 0);
    },
    get tiles() {
      return tiles.size;
    },
    dispose() {
      sky.dispose();
      material.dispose();
      [...spare, ...[...tiles.values()].map((t) => t.mesh), ...(making ? [making.mesh] : [])].forEach((m) => m.geometry.dispose());
      for (const { kinds, sights } of ready.values()) {
        kinds.forEach(({ mesh }) => {
          mesh.geometry.dispose();
          mesh.dispose();
        });
        sights.forEach((o) => o.traverse((m) => (m as THREE.Mesh).geometry?.dispose()));
      }
    },
  };
}
export type World = ReturnType<typeof createWorld>;
