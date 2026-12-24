import * as THREE from "three";
import { bent, damp } from "./kit";
import { shadowed } from "./shapes";
import { BONE, dress, EARS, type Held, type Role } from "./wardrobe";

const skin = bent(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.35 });
const HIP = { x: 0.115, y: 0.28 };
const FOOT = { y: 0.065, z: 0.045 };
const DOWN = new THREE.Vector3(0, -1, 0);
const { sin, cos, abs, min, max, PI } = Math;
const { smoothstep, lerp, clamp } = THREE.MathUtils;
const turnTo = (angle: number) => Math.atan2(sin(angle), cos(angle));

export type Mood = "idle" | "sleep" | "wave" | "cheer" | "hose" | "aim" | "sit" | "drunk" | "line" | "disco" | "sway" | "arms" | "twerk" | "dj";
type Point = { x: number; z: number };

export class Actor {
  /** The music everyone dances to, counted in beats. */
  static beat = 0;

  readonly root = new THREE.Group();
  readonly position = this.root.position;
  heading = 0;
  mood: Mood = "idle";
  speed = 0;
  walkSpeed = 3.4;
  /** Somewhere to look, without turning the whole body. */
  look?: Point;
  /** Called each time a foot lands, with where it landed. */
  onStep?: (x: number, z: number, heading: number, left: boolean) => void;
  onLand?: () => void;
  private readonly bones = Array.from({ length: 13 }, () => new THREE.Bone());
  private readonly pose = new THREE.Bone();
  private readonly holds: boolean;
  private readonly mesh: THREE.SkinnedMesh;
  private stride = Math.random();
  private clock = Math.random() * 60;
  private blink = 1 + Math.random() * 4;
  private hopTime = 1;
  private stuck = 0;
  private lean = 0;
  private gaze = 0;
  private velocity = { x: 0, z: 0 };
  private last = { x: 0, z: 0 };
  private route: Point[] = [];
  private arrived?: () => void;
  private readonly aimed = new THREE.Vector3();
  /** Two small springs: the body leans into a start and rocks at a stop, the ears follow the head late. */
  private readonly tilt = { at: 0, v: 0 };
  private readonly flop = { at: 0, v: 0 };
  private pushed = 0;
  private height = 0;
  /** The pose they are leaving, and how much of it is left. */
  private readonly left = Array.from({ length: 14 }, () => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() }));
  private leaving = 0;
  private doing = "";

  constructor(readonly role: Role, held?: Held) {
    const { bones, pose } = this;
    this.holds = !!held;
    const at = (bone: number, parent: THREE.Object3D, x: number, y: number, z: number) => {
      bones[bone].position.set(x, y, z);
      parent.add(bones[bone]);
    };
    const body = bones[BONE.body];
    pose.add(body);
    at(BONE.head, body, 0, 0.68, 0);
    at(BONE.eyes, bones[BONE.head], 0, role === "frog" ? 0.7 : ["rabbit", "cat", "fox", "bear", "duck"].includes(role) ? 0.38 : 0.35, 0);
    at(BONE.armL, body, -0.215, 0.61, 0);
    at(BONE.armR, body, 0.215, 0.61, 0);
    at(BONE.tail, body, 0, 0.34, -0.24);
    at(BONE.ears, bones[BONE.head], 0, EARS, 0);
    at(BONE.legL, pose, -HIP.x, HIP.y, 0);
    at(BONE.legR, pose, HIP.x, HIP.y, 0);
    at(BONE.footL, pose, -HIP.x, FOOT.y, FOOT.z);
    at(BONE.footR, pose, HIP.x, FOOT.y, FOOT.z);
    if (role === "soldier") {
      at(BONE.prop, body, 0, 0, 0);
      at(BONE.extra, body, 0.2, 0.715, 1.33);
      bones[BONE.extra].scale.setScalar(0.001);
    } else {
      at(BONE.prop, bones[BONE.armR], 0, -0.27, 0.05);
      at(BONE.extra, bones[BONE.armL], 0, -0.27, 0.07);
    }
    const mesh = (this.mesh = new THREE.SkinnedMesh(dress(role, held), skin));
    mesh.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    shadowed(mesh, mesh.geometry.userData.rough);
    this.root.add(pose, mesh);
    this.root.scale.setScalar(1.12);
  }

  place(x: number, z: number, heading = this.heading, y = 0) {
    this.stop();
    this.velocity.x = this.velocity.z = 0;
    this.position.set(x, y, z);
    this.last = { x, z };
    this.heading = heading;
    this.root.rotation.y = heading;
  }

  /** What is left of the current walk, so it can be picked up again. */
  get remaining() {
    return [...this.route];
  }

  walk(route: Point[], arrived?: () => void) {
    this.route = [...route];
    this.arrived = arrived;
  }

  stop() {
    this.route = [];
    this.arrived = undefined;
  }

  get walking() {
    return this.route.length > 0;
  }

  face(x: number, z: number) {
    this.heading = Math.atan2(x - this.position.x, z - this.position.z);
  }

  hop() {
    this.hopTime = 0;
  }

  /** Puts away or takes out what they carry. */
  show(item: "prop" | "extra", size: number) {
    this.bones[BONE[item]].scale.setScalar(max(0.001, size));
  }

  /** Characters out of the picture are not drawn, nor is their shadow. */
  set drawn(yes: boolean) {
    this.mesh.visible = yes;
  }

  dispose() {
    this.root.removeFromParent();
    this.mesh.skeleton.dispose();
  }

  /** `push` is the thumb or keyboard direction; `clip` keeps the player out of the sea and walls. */
  update(dt: number, push?: Point, clip?: (from: THREE.Vector3, x: number, z: number) => Point) {
    let vx = 0;
    let vz = 0;
    if (push) {
      this.stop();
      vx = push.x * this.walkSpeed;
      vz = push.z * this.walkSpeed;
    } else if (this.route.length) {
      const dx = this.route[0].x - this.position.x;
      const dz = this.route[0].z - this.position.z;
      const distance = Math.hypot(dx, dz);
      const final = this.route.length === 1;
      if (distance < (final ? 0.07 : 0.3)) {
        this.route.shift();
        if (!this.route.length) {
          const done = this.arrived;
          this.arrived = undefined;
          done?.();
        }
      } else {
        // Slow down for the last few steps rather than stopping dead.
        const v = min(this.walkSpeed, final ? 0.5 + distance * 5 : 99, distance / dt);
        vx = (dx / distance) * v;
        vz = (dz / distance) * v;
      }
    }
    // Quick to start, a touch slower to stop.
    const { velocity, position } = this;
    const wanted = Math.hypot(vx, vz);
    const grip = wanted > 0.05 ? 16 : 13;
    velocity.x = damp(velocity.x, vx, grip, dt);
    velocity.z = damp(velocity.z, vz, grip, dt);
    const speed = Math.hypot(velocity.x, velocity.z);
    if (speed > 0.04) {
      const next = { x: position.x + velocity.x * dt, z: position.z + velocity.z * dt };
      const allowed = clip ? clip(position, next.x, next.z) : next;
      // Walking to a tapped spot that turns out to be blocked: give up quietly, after a real try.
      const held = !push && !!clip && wanted > 0 && Math.hypot(allowed.x - position.x, allowed.z - position.z) < speed * dt * 0.12;
      this.stuck = held ? this.stuck + dt : 0;
      if (this.stuck > 0.35) this.stop();
      position.x = allowed.x;
      position.z = allowed.z;
      if (wanted > 0.05) this.heading = Math.atan2(vx, vz);
    }
    this.animate(dt);
  }

  /** From one thing to the next without a jump: starts from the pose on screen and melts into the new one. */
  private melt(dt: number, doing: string) {
    const parts = [...this.bones, this.pose];
    if (doing !== this.doing) {
      if (this.doing) parts.forEach((o, i) => {
        this.left[i].p.copy(o.position);
        this.left[i].q.copy(o.quaternion);
        this.left[i].s.copy(o.scale);
      });
      this.leaving = this.doing ? 1 : 0;
      this.doing = doing;
    }
    this.leaving = max(0, this.leaving - dt / 0.26);
    return () => {
      const k = this.leaving * this.leaving * (3 - 2 * this.leaving);
      // What they hold appears and disappears at once.
      if (k) parts.forEach((o, i) => {
        o.position.lerp(this.left[i].p, k);
        o.quaternion.slerp(this.left[i].q, k);
        if (i !== BONE.prop && i !== BONE.extra) o.scale.lerp(this.left[i].s, k);
      });
    };
  }

  private animate(dt: number) {
    const { bones, position, root, pose } = this;
    const [body, head, eyes, armL, armR, , , , , tail, prop] = bones;
    this.clock += dt;
    const { clock } = this;

    // The feet follow the distance really covered, whoever moved the character, so they never skate.
    const dx = position.x - this.last.x;
    const dz = position.z - this.last.z;
    const covered = Math.hypot(dx, dz);
    this.last.x = position.x;
    this.last.z = position.z;
    const was = this.speed;
    this.speed = damp(this.speed, dt ? min(9, covered / dt) : 0, 18, dt);
    this.pushed = damp(this.pushed, dt ? clamp((this.speed - was) / dt, -30, 30) : 0, 14, dt);
    const settle = this.melt(dt, this.speed / 0.9 > 0.35 ? "walk" : this.mood);

    const turn = turnTo(this.heading - root.rotation.y);
    const turned = turn * (1 - Math.exp(-11 * dt));
    root.rotation.y += turned;
    const spin = dt ? turned / dt : 0;
    const size = root.scale.x;
    const run = smoothstep(this.speed, 0.6, 3.2);
    const pace = min(1, this.speed / 0.9);
    // How far each foot swings, and for how much of the cycle it stays on the ground.
    const reach = lerp(0.1, 0.21, run) * min(1, 0.4 + pace);
    const duty = lerp(0.62, 0.37, run);
    const pivot = pace < 0.3 ? smoothstep(abs(spin), 0.7, 2.5) : 0;
    const before = this.stride;
    this.stride += (covered * duty) / (2 * reach * size) + abs(turned) * 0.32 * pivot;
    if (pace > 0.35 || pivot > 0.5) {
      for (const left of [true, false]) {
        const shift = left ? 0 : 0.5;
        if (Math.floor(this.stride + shift) > Math.floor(before + shift) && this.onStep) {
          const side = left ? -HIP.x : HIP.x;
          const a = root.rotation.y;
          this.onStep(position.x + (cos(a) * side + sin(a) * reach) * size, position.z + (-sin(a) * side + cos(a) * reach) * size, a, left);
        }
      }
    }
    const phase = this.stride % 1;
    const wave = sin(phase * 2 * PI);
    const breath = sin(clock * 2.4);

    // Hop: crouch, fly, land.
    let air = 0;
    let squash = 0;
    if (this.hopTime < 1) {
      const was = this.hopTime;
      this.hopTime = min(1, was + dt * 2);
      const t = this.hopTime;
      if (t > 0.15 && t < 0.75) air = sin(((t - 0.15) / 0.6) * PI) * 0.42;
      squash = t < 0.15 ? t / 0.15 : t > 0.75 ? 1 - (t - 0.75) / 0.25 : -air * 0.7;
      if (was < 0.75 && t >= 0.75) this.onLand?.();
    }

    this.lean = damp(this.lean, clamp(-spin * 0.055, -0.2, 0.2) * pace, 9, dt);
    const lift = abs(cos((phase - duty / 2) * 2 * PI));
    pose.rotation.set(0, 0, 0);
    pose.position.set(0, 0, 0);
    body.position.set(0, (1 - lift) * lerp(0.02, 0.085, run) * pace + air - squash * 0.05, 0);
    // Small steps, or a slow phone would shake the springs apart.
    for (let left = min(dt, 0.05); left > 0; left -= 0.012) {
      const step = min(left, 0.012);
      this.tilt.v += ((clamp(this.pushed * 0.013, -0.2, 0.16) - this.tilt.at) * 150 - this.tilt.v * 13) * step;
      this.tilt.at += this.tilt.v * step;
      const bob = dt ? (body.position.y - this.height) / dt : 0;
      this.flop.v += ((-0.3 * run - clamp(bob * 0.22 + this.pushed * 0.02, -0.5, 0.5) - this.flop.at) * 130 - this.flop.v * 8) * step;
      this.flop.at += this.flop.v * step;
    }
    this.height = body.position.y;
    bones[BONE.ears].rotation.set(clamp(this.flop.at, -0.75, 0.45), 0, clamp(-spin * 0.03, -0.14, 0.14));
    body.rotation.set(lerp(0.02, 0.13, run) * pace + this.tilt.at, -wave * 0.13 * pace, this.lean + wave * 0.045 * pace);
    const press = squash * 0.1 + (lift - 0.5) * 0.05 * run;
    body.scale.set(1 + press * 0.6, 1 - press + breath * 0.012, 1 + press * 0.6);
    armL.scale.setScalar(1);
    armR.scale.setScalar(1);
    const swing = cos((phase - duty / 2) * 2 * PI + PI / 2) * -1;
    const out = 0.28 + run * 0.18 * pace + air * 1.6;
    armL.rotation.set(-swing * lerp(0.4, 0.95, run) * pace, 0, -out - breath * 0.03);
    armR.rotation.set(swing * lerp(0.4, 0.95, run) * pace, 0, out + breath * 0.03);
    tail.rotation.set(0, sin(clock * (3 + run * 9)) * (0.12 + run * 0.3), 0);

    // The head goes first into a turn, and follows whoever is worth looking at.
    let gaze = clamp(turn * 0.5, -0.6, 0.6);
    if (this.look && pace < 0.3) gaze = clamp(turnTo(Math.atan2(this.look.x - position.x, this.look.z - position.z) - root.rotation.y), -1, 1);
    else if (this.mood === "idle" && pace < 0.1) gaze = sin(clock * 0.45) * smoothstep(sin(clock * 0.31), 0.2, 0.7) * 0.6;
    this.gaze = damp(this.gaze, gaze, 8, dt);
    head.rotation.set(-body.rotation.x * 0.7 + squash * 0.1, this.gaze - body.rotation.y, -body.rotation.z * 0.6);
    this.blink -= dt;
    if (this.blink < -0.13) this.blink = Math.random() < 0.2 ? 0.12 : 1.8 + Math.random() * 3.6;
    eyes.scale.y = this.blink < 0 ? 0.12 : 1;

    // Feet, then legs drawn from hip to ankle.
    const drift = turnTo(this.heading - root.rotation.y) * pace;
    const lying = this.mood === "sleep" || this.mood === "drunk";
    const beat = Actor.beat;
    for (let i = 0; i < 2; i++) {
      const leg = bones[BONE.legL + i];
      const foot = bones[BONE.footL + i];
      const side = i ? 1 : -1;
      const p = (phase + i * 0.5) % 1;
      let forward: number;
      let up = 0;
      let tip: number;
      if (p < duty) {
        const k = p / duty;
        forward = reach * (1 - 2 * k);
        tip = max(0, (k - 0.6) / 0.4) * 0.65 - max(0, 1 - k * 5) * 0.25;
        up = max(0, tip) * 0.07;
      } else {
        const k = (p - duty) / (1 - duty);
        forward = reach * (2 * k * k * (3 - 2 * k) - 1);
        up = sin(k * PI) * lerp(0.06, 0.14, run) + 0.045 * (1 - k);
        tip = lerp(0.65, -0.25, k) + sin(k * PI) * 0.35 * run;
      }
      const step = max(pace, pivot);
      forward *= pace;
      let x = side * HIP.x + sin(drift) * forward;
      let y = FOOT.y + up * step + max(0, air - 0.03);
      let z = FOOT.z + cos(drift) * forward;
      tip = tip * pace + air * 0.9;
      if (pace < 0.2) {
        if (this.mood === "disco" || this.mood === "sway" || this.mood === "arms") {
          // One foot taps while the other carries the weight, on every beat.
          const tap = sin(beat * PI + i * PI);
          if (tap > 0) y += tap * 0.07;
          x += side * 0.03 + (tap > 0 ? side * tap * 0.05 : 0);
          tip += max(0, tap) * 0.3;
        }
        if (this.mood === "twerk") {
          x += side * 0.075;
          z += 0.03;
        }
        if (this.mood === "hose" || this.mood === "aim") {
          x += side * 0.03;
          z += side * -0.09;
        }
        if (this.mood === "sit") {
          y += 0.02;
          z += 0.24;
          tip = -0.35 + sin(clock * 2 + i * 2) * 0.1;
        }
      }
      if (lying) {
        tip = -0.5 + (this.mood === "drunk" ? sin(clock * 1.7 + i * 2) * 0.2 : 0);
        x += side * 0.05;
      }
      foot.position.set(x, y, z);
      foot.rotation.set(tip, side * 0.1, 0);
      leg.position.y = HIP.y + (this.mood === "sit" && pace < 0.2 ? 0.14 : 0) + body.position.y * 0.9;
      this.aimed.set(x, y + 0.035, z - 0.05).sub(leg.position);
      const length = this.aimed.length();
      leg.scale.set(1, max(0.35, length / 0.2), 1);
      leg.quaternion.setFromUnitVectors(DOWN, this.aimed.divideScalar(length));
    }

    if (this.holds) prop.rotation.set(0.25 - armR.rotation.x, 0, -armR.rotation.z);
    if (this.mood === "line") {
      // Hands on the shoulders of the one in front.
      const kick = abs(sin(beat * PI));
      armL.rotation.set(-1.5 + kick * 0.12, 0, 0.12);
      armR.rotation.set(-1.5 + kick * 0.12, 0, -0.12);
      body.position.y += kick * 0.05;
      body.rotation.z += sin(beat * PI) * 0.12;
      head.rotation.z = -sin(beat * PI) * 0.1;
    }
    if (pace <= 0.35) this.act(breath);
    settle();
  }

  /** What they do with the rest of their body when they are not going anywhere. */
  private act(breath: number) {
    const [body, head, eyes, armL, armR, , , , , tail, prop, extra] = this.bones;
    const { clock, pose } = this;
    const { beat } = Actor;
    const bounce = abs(sin(beat * PI));
    switch (this.mood) {
      case "idle":
        if (this.role === "bestMan") {
          // Reads a line, then checks the sky for the next one.
          armL.rotation.set(-1.25, 0, 0.35);
          extra.rotation.set(0.7, 0, 0);
          head.rotation.x += sin(clock * 0.9) > 0.2 ? 0.2 : -0.12;
        }
        if (this.holds) {
          const sip = smoothstep(sin(clock * 0.8), 0.75, 0.95);
          armR.rotation.set(-1.15 - sip * 0.95, 0, 0.2 - sip * 0.5);
          prop.rotation.set(1.15 + sip * 0.25, 0, -0.1);
          head.rotation.x -= sip * 0.22;
        }
        break;
      case "cheer":
        armL.rotation.set(0, 0, -2.55 - sin(clock * 9) * 0.32);
        body.position.y += abs(sin(clock * 6)) * 0.05;
      // falls through
      case "wave":
        armR.rotation.set(0, 0, 2.55 + sin(clock * 9) * 0.32);
        head.rotation.z = sin(clock * 3) * 0.06;
        break;
      case "hose": {
        const pump = sin(clock * 13) * 0.05;
        armL.rotation.set(-1.35 + pump, 0, 0.42);
        armR.rotation.set(-1.35 - pump, 0, -0.42);
        body.rotation.x = -0.1 + pump * 0.4;
        break;
      }
      case "aim":
        armR.rotation.set(-1.45, 0, 0.05);
        armL.rotation.set(-1.5, 0, 0.62);
        armL.scale.set(1, 1.9, 1);
        head.rotation.z = -0.1;
        break;
      case "sit":
        body.position.y += 0.13;
        body.rotation.x = -0.08;
        armL.rotation.set(-0.75, 0, 0.1);
        if (this.holds) {
          const sip = smoothstep(sin(clock * 0.7), 0.6, 0.85);
          armR.rotation.set(-1.05 - sip * 1.05, 0, 0.15 - sip * 0.5);
          prop.rotation.set(1.05 + sip * 0.3, 0, -0.1);
          head.rotation.x -= sip * 0.25;
        }
        break;
      case "sleep":
        pose.rotation.x = -PI / 2 + 0.12;
        head.rotation.set(0.5, 0, 0);
        body.scale.set(1, 1, 1 + breath * 0.035);
        armL.rotation.set(0, 0, -0.2);
        armR.rotation.set(0, 0, 0.2);
        eyes.scale.y = 0.12;
        break;
      case "drunk": {
        // One more toast, to nobody in particular.
        const toast = smoothstep(sin(clock * 0.75), -0.1, 0.5);
        const hiccup = smoothstep(sin(clock * 1.9), 0.97, 1) * 0.07;
        pose.rotation.x = -PI / 2 + 0.55;
        pose.position.y = 0.12;
        body.position.y += hiccup;
        head.rotation.set(0.25 - hiccup * 3, sin(clock * 0.75) * 0.35, sin(clock * 0.6) * 0.18);
        armL.rotation.set(0, 0, -1.25 - breath * 0.05);
        armR.rotation.set(-0.3 - toast * 1.4, 0, 1.2 - toast * 0.9);
        prop.rotation.set(0.6 * toast, 0, sin(clock * 3) * 0.12);
        eyes.scale.y = min(eyes.scale.y, 0.45);
        break;
      }
      case "disco": {
        // Up to the ceiling, down to the hip. Everyone has one uncle who does this.
        const k = 0.5 + 0.5 * clamp(sin(beat * PI) * 2.6, -1, 1);
        body.position.y -= (1 - bounce) * 0.035;
        body.position.x = (k - 0.5) * 0.07;
        body.rotation.set(0, (k - 0.5) * 0.7, (0.5 - k) * 0.16);
        armR.rotation.set(-0.75 + k * 0.7, 0, lerp(-0.75, 2.45, k));
        armL.rotation.set(0.1, 0, -0.95);
        head.rotation.set(-k * 0.16, (0.5 - k) * 0.3, 0);
        break;
      }
      case "sway":
      case "arms": {
        const s = sin(beat * PI);
        body.position.y -= (1 - bounce) * 0.035;
        body.position.x = s * 0.05;
        body.rotation.set(0, sin(beat * PI * 0.5) * 0.4, s * 0.1);
        const high = this.mood === "arms" ? 2.4 : 1.25;
        armL.rotation.set(-0.2, 0, -high - s * 0.35);
        armR.rotation.set(-0.2, 0, high - s * 0.35);
        head.rotation.set(0, 0, -s * 0.12);
        break;
      }
      case "twerk": {
        const shake = sin(beat * 4 * PI);
        // Pushed back and up, then dropped, twice a beat.
        body.position.y += 0.1 + shake * 0.06;
        body.position.z = -0.24 - shake * 0.05;
        body.rotation.set(1.05 + shake * 0.24, 0, sin(beat * PI) * 0.1);
        armL.rotation.set(-1.1 - shake * 0.2, 0, -0.16);
        armR.rotation.set(-1.1 - shake * 0.2, 0, 0.16);
        // Checks over the shoulder that everyone is watching.
        head.rotation.set(-0.85 - shake * 0.2, smoothstep(sin(beat * PI * 0.25), -0.2, 0.2) * 1.1 - 0.75, 0);
        tail.rotation.set(0.35 + shake * 0.75, sin(beat * 2 * PI) * 0.35, 0);
        tail.scale.setScalar(1.7);
        break;
      }
      case "dj":
        body.position.y -= (1 - bounce) * 0.03;
        body.rotation.x = 0.06 + bounce * 0.05;
        armL.rotation.set(-1.2 + sin(beat * 4 * PI) * 0.16, 0, -0.1);
        if (sin(beat * PI * 0.125) > 0) armR.rotation.set(-0.35, 0, 2.65 + bounce * 0.2);
        else armR.rotation.set(-1.2 - sin(beat * 2 * PI) * 0.16, 0, 0.1);
        head.rotation.x = bounce * 0.2;
        break;
    }
  }
}
