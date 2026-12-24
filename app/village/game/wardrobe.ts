import * as THREE from "three";
import { Build } from "./kit";
import { join, orb } from "./shapes";

export const SPECIES = ["rabbit", "cat", "fox", "bear", "frog"] as const;
export type Species = (typeof SPECIES)[number];
export type Role = Species | "duck" | "bride" | "groom" | "pilot" | "firefighter" | "grandma" | "grandmaDj" | "bestMan" | "bestManParty" | "soldier";
export type Held = "flute" | "bottle";

/** Every character is one mesh. Each piece follows exactly one of these bones. */
export const BONE = { body: 0, head: 1, eyes: 2, armL: 3, armR: 4, legL: 5, legR: 6, footL: 7, footR: 8, tail: 9, prop: 10, extra: 11, ears: 12 } as const;

/** How high the ears start on the head. */
export const EARS = 0.66;

type Look = { skin: string; top: string; sleeves?: string; hands?: string; legs: string; feet: string; muzzle?: string };

const LOOKS: Record<Role, Look> = {
  rabbit: { skin: "#fbeee4", top: "#f28d9b", legs: "#fbeee4", feet: "#fbeee4", muzzle: "#ffffff" },
  cat: { skin: "#f5b25d", top: "#4aa7a0", legs: "#f5b25d", feet: "#fff3df", muzzle: "#fff3df" },
  fox: { skin: "#e9743c", top: "#f5cf52", legs: "#5a3428", feet: "#5a3428", muzzle: "#fff3e4", hands: "#5a3428" },
  bear: { skin: "#a8724b", top: "#6c8fd6", legs: "#a8724b", feet: "#8a5a39", muzzle: "#e9c9a2" },
  frog: { skin: "#7cc657", top: "#ef8b4d", legs: "#7cc657", feet: "#69b147", muzzle: "#dcefb0" },
  duck: { skin: "#fff8e8", top: "#2f5d8a", legs: "#f2a13a", feet: "#f2a13a" },
  bride: { skin: "#efc09a", top: "#fffdf8", sleeves: "#efc09a", hands: "#efc09a", legs: "#fffdf8", feet: "#fffdf8" },
  groom: { skin: "#f8d0b0", top: "#26324f", hands: "#f8d0b0", legs: "#26324f", feet: "#3a2a22" },
  pilot: { skin: "#f6cba6", top: "#9a6238", hands: "#6b4229", legs: "#c8b28c", feet: "#6b4229" },
  grandma: { skin: "#f6d3b4", top: "#9a86c9", hands: "#f6d3b4", legs: "#f1d9c4", feet: "#5b4a86" },
  grandmaDj: { skin: "#f6d3b4", top: "#9a86c9", hands: "#f6d3b4", legs: "#f1d9c4", feet: "#5b4a86" },
  bestMan: { skin: "#f2c39d", top: "#4d6a8f", sleeves: "#fffaf0", hands: "#f2c39d", legs: "#33435f", feet: "#3a2a22" },
  bestManParty: { skin: "#f2c39d", top: "#fffaf0", sleeves: "#fffaf0", hands: "#f2c39d", legs: "#33435f", feet: "#f2c39d" },
  soldier: { skin: "#f3c9a3", top: "#6f8f45", hands: "#f3c9a3", legs: "#4c6632", feet: "#3b2c22" },
  firefighter: { skin: "#f8d0b0", top: "#2b3558", hands: "#f8d0b0", legs: "#2b3558", feet: "#2a2422" },
};

const ball = new THREE.SphereGeometry(1, 18, 12);
const small = new THREE.SphereGeometry(1, 8, 5);
/** Highlights, petals: a few pixels. */
const dot = orb(0);
const sole = new THREE.SphereGeometry(1, 10, 6);
/** Hats and hair on the soldiers, who are small and many. */
const lump = new THREE.IcosahedronGeometry(1, 1);
const cone = new THREE.ConeGeometry(1, 1, 14);
const capsule = new THREE.CapsuleGeometry(1, 2, 3, 8);
const INK = "#2d2320";
const HAIR = "#2a1d1c";
const torsoShape = (flare: number) =>
  new THREE.LatheGeometry(
    [[0, 0.22], [0.2 + flare, 0.22], [0.27 + flare, 0.27], [0.265 + flare * 0.6, 0.38], [0.2, 0.62], [0.14, 0.72], [0, 0.74]].map(
      ([x, y]) => new THREE.Vector2(x, y),
    ),
    20,
  );
function head(b: Build, role: Role, look: Look) {
  b.bone(BONE.head);
  const human = !["rabbit", "cat", "fox", "bear", "frog", "duck"].includes(role);
  b.add(ball, look.skin, { p: [0, 0.36, 0], s: [0.44, 0.39, 0.4] });

  const eyeX = human ? 0.155 : 0.17;
  if (role === "frog") {
    for (const x of [-0.2, 0.2]) {
      b.add(ball, look.skin, { p: [x, 0.69, 0.1], s: 0.15 }).bone(BONE.eyes)
        .add(small, "#ffffff", { p: [x, 0, 0.17], s: [0.105, 0.11, 0.09] })
        .add(small, INK, { p: [x, 0, 0.235], s: [0.055, 0.068, 0.04] }).bone(BONE.head);
    }
  } else {
    for (const x of [-eyeX, eyeX]) {
      b.bone(BONE.eyes).add(small, INK, { p: [x, 0, 0.355], s: [0.05, 0.078, 0.035], r: [0, x * 1.6, 0] })
        .add(dot, "#ffffff", { p: [x + 0.018, 0.032, 0.388], s: 0.019 }).bone(BONE.head);
    }
  }
  // Rosy cheeks for everyone.
  for (const x of [-0.27, 0.27]) b.add(small, "#f59a92", { p: [x, 0.26, 0.29], s: [0.062, 0.04, 0.03], r: [0, x * 2.3, 0] });

  if (look.muzzle) {
    b.add(ball, look.muzzle, { p: [0, 0.25, 0.33], s: role === "frog" ? [0.27, 0.1, 0.09] : [0.14, 0.1, 0.11] });
    if (role !== "frog") b.add(small, role === "rabbit" ? "#ee8594" : INK, { p: [0, 0.3, 0.43], s: [0.042, 0.03, 0.03] });
  }

  if (role === "rabbit") {
    for (const x of [-0.16, 0.16]) {
      // Their bone sits at the top of the head.
      b.bone(BONE.ears).add(capsule, look.skin, { p: [x, 0.95 - EARS, -0.02], s: [0.09, 0.14, 0.065], r: [0, 0, -x * 0.9] })
        .add(capsule, "#f7b3b6", { p: [x, 0.95 - EARS, 0.04], s: [0.05, 0.11, 0.03], r: [0, 0, -x * 0.9] });
    }
    b.bone(BONE.head);
  }
  if (role === "cat" || role === "fox") {
    const tip = role === "fox" ? "#5a3428" : "#fbd9a4";
    for (const x of [-0.24, 0.24]) {
      b.add(cone, look.skin, { p: [x, 0.76, 0], s: [0.15, 0.32, 0.1], r: [0, 0, -x * 1.1] })
        .add(cone, tip, { p: [x, 0.75, 0.05], s: [0.085, 0.2, 0.07], r: [0, 0, -x * 1.1] });
    }
  }
  if (role === "bear") {
    for (const x of [-0.29, 0.29]) {
      b.add(ball, look.skin, { p: [x, 0.68, 0], s: [0.13, 0.13, 0.09] }).add(small, "#e9c9a2", { p: [x, 0.68, 0.06], s: [0.075, 0.075, 0.05] });
    }
  }
  if (role === "duck") {
    b.add(ball, "#f2a13a", { p: [0, 0.27, 0.42], s: [0.17, 0.055, 0.15] })
      .add(new THREE.CylinderGeometry(0.3, 0.27, 0.14, 20), "#ffffff", { p: [0, 0.76, -0.02] })
      .add(new THREE.CylinderGeometry(0.34, 0.31, 0.07, 20), "#2f5d8a", { p: [0, 0.68, 0.02] })
      .add(ball, "#2f5d8a", { p: [0, 0.66, 0.24], s: [0.24, 0.025, 0.16] })
      .add(small, "#f5cf52", { p: [0, 0.77, 0.28], s: [0.06, 0.06, 0.025] });
  }

  const elder = role === "grandma" || role === "grandmaDj";
  const witness = role === "bestMan" || role === "bestManParty";
  if (human) {
    const brow = elder ? "#e9e4ee" : witness ? "#7a4a2b" : HAIR;
    b.add(small, look.skin, { p: [0, 0.29, 0.4], s: [0.035, 0.03, 0.035] });
    for (const x of [-0.43, 0.43]) b.add(small, look.skin, { p: [x, 0.33, 0], s: [0.05, 0.075, 0.06] });
    for (const x of [-0.155, 0.155]) {
      // The soldiers frown, as seriously as they can manage.
      const tilt = role === "soldier" ? (x > 0 ? 0.45 : -0.45) : -x * 0.8;
      b.add(capsule, brow, { p: [x, role === "soldier" ? 0.445 : 0.475, 0.35], s: [0.016, 0.028, 0.014], r: [-0.3, 0, Math.PI / 2 + tilt] });
    }
  }
  if (role === "bride") {
    b.add(new THREE.TorusGeometry(0.075, 0.017, 6, 14, Math.PI), "#a4473f", { p: [0, 0.235, 0.362], r: [0.25, 0, Math.PI], s: [1, 0.75, 1] });
    // Hair: a cap parted in the middle, then a long fall down the back.
    const cap = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
    b.add(cap, HAIR, { p: [0, 0.38, -0.035], s: [0.48, 0.45, 0.45], r: [-0.42, 0, 0] });
    b.add(ball, HAIR, { p: [0, 0.14, -0.21], s: [0.43, 0.56, 0.24] });
    for (const x of [-1, 1]) {
      b.add(capsule, HAIR, { p: [x * 0.4, 0.12, 0.02], s: [0.085, 0.16, 0.1], r: [0, 0, x * 0.1] });
      b.add(ball, HAIR, { p: [x * 0.2, 0.64, 0.17], s: [0.24, 0.12, 0.2], r: [0.5, 0, -x * 0.5] });
    }
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.08 + (i / 8) * 0.84);
        b.add(small, i % 2 ? "#ffffff" : "#f7a8bd", { p: [Math.cos(a) * 0.42, 0.66 + Math.sin(a) * 0.12, 0.08], s: 0.075 });
      }
      b.add(new THREE.CylinderGeometry(0.3, 0.5, 1.15, 20, 1, true, Math.PI * 0.68, Math.PI * 0.64), "#ffffff", { p: [0, 0.16, -0.12] });
  }
  if (role === "groom" || role === "firefighter") {
    b.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.46), HAIR, { p: [0, 0.4, -0.04], s: [0.465, 0.42, 0.435], r: [-0.5, 0, 0] });
    b.add(ball, HAIR, { p: [0, 0.7, 0.13], s: [0.3, 0.1, 0.2], r: [0.35, 0, 0] });
    // The moustache is the whole character.
    for (const x of [-1, 1]) b.add(capsule, HAIR, { p: [x * 0.07, 0.232, 0.385], s: [0.035, 0.036, 0.03], r: [0, x * 0.35, Math.PI / 2 - x * 0.28] });
    b.add(small, "#a4473f", { p: [0, 0.172, 0.355], s: [0.06, 0.018, 0.02] });
  }
  if (role === "pilot" || elder || witness) b.add(small, "#a4473f", { p: [0, 0.2, 0.36], s: [0.075, 0.03, 0.02] });
  if (role === "pilot") {
    // Leather flying helmet, goggles pushed up.
    b.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), "#8a5230", { p: [0, 0.38, -0.03], s: [0.485, 0.43, 0.45], r: [-0.34, 0, 0] });
    for (const x of [-1, 1]) {
      b.add(ball, "#8a5230", { p: [x * 0.41, 0.27, -0.02], s: [0.09, 0.2, 0.15] });
      b.add(new THREE.CylinderGeometry(0.135, 0.135, 0.07, 18), "#f5cf52", { p: [x * 0.15, 0.62, 0.335], r: [Math.PI / 2 - 0.6, 0, 0] });
      b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.085, 18), "#a9e2ea", { p: [x * 0.15, 0.62, 0.337], r: [Math.PI / 2 - 0.6, 0, 0] });
    }
  }
  if (role === "firefighter") {
    // The brass helmet with its crest.
    const BRASS = "#f0bd3a";
    b.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), BRASS, { p: [0, 0.45, -0.02], s: [0.49, 0.44, 0.47], to: "#ffe08a" });
    b.add(new THREE.CylinderGeometry(0.52, 0.57, 0.06, 24), "#d99f27", { p: [0, 0.46, -0.03] });
    b.add(ball, "#d99f27", { p: [0, 0.82, -0.05], s: [0.05, 0.17, 0.36] });
    b.add(small, "#e0403a", { p: [0, 0.64, 0.4], s: [0.11, 0.12, 0.04], r: [-0.45, 0, 0] });
  }
  if (elder) {
    const GREY = "#ddd6e6";
    b.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), GREY, { p: [0, 0.38, -0.04], s: [0.49, 0.45, 0.45], r: [-0.45, 0, 0], to: "#f7f3fb" });
    b.add(ball, GREY, { p: [0, 0.87, -0.14], s: [0.2, 0.17, 0.2], to: "#f7f3fb" });
    for (const x of [-0.155, 0.155]) b.add(new THREE.TorusGeometry(0.105, 0.016, 6, 18), "#c2413b", { p: [x, 0.35, 0.385], r: [0, x * 1.4, 0] });
    b.add(capsule, "#c2413b", { p: [0, 0.36, 0.41], s: [0.012, 0.018, 0.012], r: [0, 0, Math.PI / 2] });
    if (role === "grandmaDj") {
      b.add(new THREE.TorusGeometry(0.5, 0.045, 8, 22, Math.PI), "#2d2f3a", { p: [0, 0.4, -0.02] });
      for (const x of [-1, 1]) b.add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 18), "#ef5a48", { p: [x * 0.47, 0.36, 0], r: [0, 0, Math.PI / 2] });
    }
  }
  if (witness) {
    const BROWN = "#7a4a2b";
    b.add(new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.47), BROWN, { p: [0, 0.4, -0.04], s: [0.47, 0.42, 0.44], r: [-0.45, 0, 0] });
    for (const [x, y, z, a] of [[-0.18, 0.72, 0.16, 0.5], [0.05, 0.77, 0.16, -0.2], [0.24, 0.7, 0.12, -0.7]]) b.add(ball, BROWN, { p: [x, y, z], s: [0.12, 0.17, 0.11], r: [0.5, 0, a] });
    if (role === "bestManParty") {
      // The tie has left the collar. It is that time of the evening.
      b.add(new THREE.CylinderGeometry(0.455, 0.47, 0.085, 24, 1, true), "#ef5a48", { p: [0, 0.53, -0.015], r: [-0.1, 0, 0] });
      b.add(capsule, "#ef5a48", { p: [0.46, 0.36, 0.02], s: [0.06, 0.13, 0.03], r: [0, 0, 0.25] });
      b.add(small, "#ee7468", { p: [0, 0.29, 0.415], s: 0.05 });
    }
  }
  if (role === "soldier") {
    b.add(small, "#a4473f", { p: [0, 0.2, 0.355], s: [0.045, 0.018, 0.02] });
    b.add(new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), look.top, { p: [0, 0.44, -0.01], s: [0.5, 0.42, 0.48] });
    b.add(new THREE.CylinderGeometry(0.51, 0.54, 0.07, 16), look.legs, { p: [0, 0.45, 0] });
    for (const [x, y, z] of [[0.2, 0.74, 0.25], [-0.26, 0.68, 0.24], [0.02, 0.84, 0.05]]) b.add(lump, look.legs, { p: [x, y, z], s: [0.12, 0.07, 0.09] });
  }
}
function torso(b: Build, role: Role, look: Look) {
  b.bone(BONE.body).add(torsoShape(role === "bride" ? 0.17 : role.startsWith("grandma") ? 0.09 : 0), look.top);
  if (role.startsWith("grandma")) for (let i = 0; i < 9; i++) b.add(small, "#ffffff", { p: [Math.cos(i * 0.35 + 0.17) * 0.17, 0.67 - Math.sin(i * 0.35 + 0.17) * 0.06, Math.sin(i * 0.35 + 0.17) * 0.17], s: 0.032 });
  if (role === "bestMan") {
    b.add(capsule, "#ffffff", { p: [0, 0.5, 0.165], s: [0.08, 0.085, 0.055], r: [-0.26, 0, 0] });
    b.add(cone, "#ef5a48", { p: [0, 0.49, 0.235], s: [0.05, 0.26, 0.025], r: [-0.26, 0, 0] }).add(small, "#ef5a48", { p: [0, 0.63, 0.19], s: 0.04 });
  }
  if (role === "bestManParty") b.add(capsule, look.skin, { p: [0, 0.56, 0.17], s: [0.05, 0.05, 0.03], r: [-0.26, 0, 0] });
  if (role === "soldier") {
    b.add(new THREE.CylinderGeometry(0.283, 0.283, 0.075, 18), "#5a3f2a", { p: [0, 0.34, 0] }).add(small, "#f5cf52", { p: [0, 0.34, 0.28], s: [0.055, 0.045, 0.025] });
  }
  if (role === "groom") {
    b.add(capsule, "#ffffff", { p: [0, 0.48, 0.17], s: [0.075, 0.085, 0.055], r: [-0.26, 0, 0] });
  }
  if (role === "groom") {
    for (const x of [-1, 1]) b.add(cone, "#b8323f", { p: [x * 0.06, 0.665, 0.2], s: [0.05, 0.1, 0.035], r: [0, 0, x * Math.PI * 0.5] });
    b.add(small, "#f7a8bd", { p: [-0.16, 0.56, 0.17], s: 0.05 });
  }
  if (role === "duck") {
    for (const y of [0.42, 0.55]) b.add(small, "#f5cf52", { p: [0, y, 0.25 - (y - 0.42) * 0.35], s: 0.03 });
    b.bone(BONE.tail).add(cone, look.skin, { p: [0, 0.05, -0.08], s: [0.17, 0.32, 0.12], r: [-1.1, 0, 0] }).bone(BONE.body);
  }
  if (role === "pilot") {
    b.add(new THREE.TorusGeometry(0.16, 0.065, 8, 20), "#fff6e6", { p: [0, 0.69, 0], r: [Math.PI / 2, 0, 0] });
    b.add(capsule, "#fff6e6", { p: [0.16, 0.6, -0.26], s: [0.06, 0.13, 0.04], r: [0.6, 0, 0.3] });
  }
  if (role === "firefighter") {
    // On duty until the last minute: bow tie under the fire jacket.
    for (const x of [-1, 1]) b.add(cone, "#c2313f", { p: [x * 0.065, 0.655, 0.2], s: [0.055, 0.11, 0.035], r: [0, 0, x * Math.PI * 0.5] });
    for (const [y, r] of [[0.36, 0.272], [0.52, 0.236]]) b.add(new THREE.CylinderGeometry(r, r + 0.012, 0.055, 20), "#ffe04a", { p: [0, y, 0] });
  }
  // Tails hang from their own bone, at the small of the back.
  b.bone(BONE.tail);
  if (role === "rabbit") b.add(small, "#ffffff", { p: [0, 0, -0.04], s: 0.11 });
  if (role === "bear") b.add(small, look.skin, { p: [0, 0, -0.03], s: 0.075 });
  if (role === "cat") b.add(capsule, look.skin, { p: [0.05, 0.13, -0.13], s: [0.05, 0.13, 0.05], r: [-0.6, 0, -0.2] });
  if (role === "fox") b.add(ball, look.skin, { p: [0, 0.1, -0.16], s: [0.13, 0.25, 0.14], r: [-0.75, 0, 0] }).add(ball, "#fff3e4", { p: [0, 0.26, -0.31], s: [0.09, 0.12, 0.1], r: [-0.75, 0, 0] });
}

/** What they carry: `prop` can be put away, `extra` appears when needed. */
function carry(b: Build, role: Role, held?: Held) {
  b.bone(BONE.prop);
  if (held === "flute") {
    b.add(new THREE.CylinderGeometry(0.06, 0.035, 0.2, 10), "#ffe08a", { p: [0, 0.2, 0], to: "#fff3c4" })
      .add(new THREE.CylinderGeometry(0.064, 0.062, 0.05, 10), "#ffffff", { p: [0, 0.32, 0] })
      .add(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 6), "#ffffff", { p: [0, 0.05, 0] })
      .add(new THREE.CylinderGeometry(0.055, 0.055, 0.015, 10), "#ffffff", { p: [0, -0.02, 0] });
  }
  if (held === "bottle") {
    b.add(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 12), "#2f7a4f", { p: [0, 0.06, 0] })
      .add(new THREE.CylinderGeometry(0.028, 0.07, 0.12, 12), "#2f7a4f", { p: [0, 0.25, 0] })
      .add(new THREE.CylinderGeometry(0.034, 0.034, 0.1, 10), "#f5cf52", { p: [0, 0.35, 0] })
      .add(new THREE.CylinderGeometry(0.078, 0.078, 0.11, 12), "#fff6e6", { p: [0, 0.06, 0] });
  }
  if (role === "bestMan") {
    // The speech, all 47 pages of it.
    b.bone(BONE.extra).add(new THREE.BoxGeometry(0.26, 0.34, 0.05), "#fffdf5", { p: [0, 0.12, 0] });
    for (let i = 0; i < 5; i++) b.add(new THREE.BoxGeometry(0.18 - (i % 2) * 0.05, 0.014, 0.01), "#8d949c", { p: [0, 0.22 - i * 0.045, -0.028] });
  }
  if (role === "soldier") {
    b.add(new THREE.BoxGeometry(0.1, 0.17, 0.42), "#9a6238", { p: [0.2, 0.62, 0.2], r: [0.08, 0, 0] })
      .add(new THREE.BoxGeometry(0.09, 0.1, 0.55), "#9a6238", { p: [0.2, 0.67, 0.58] })
      .add(new THREE.CylinderGeometry(0.034, 0.034, 0.72, 10), "#454a50", { p: [0.2, 0.715, 0.84], r: [Math.PI / 2, 0, 0] })
      .add(new THREE.CylinderGeometry(0.058, 0.05, 0.13, 12), "#454a50", { p: [0.2, 0.715, 1.18], r: [Math.PI / 2, 0, 0] });
    b.bone(BONE.extra);
    for (let k = 0; k < 6; k++) b.add(dot, "#ffffff", { p: [Math.cos(k * 1.047) * 0.14, Math.sin(k * 1.047) * 0.14, 0], s: [0.1, 0.1, 0.045] });
    b.add(small, "#ffd24a", { p: [0, 0, 0.03], s: [0.1, 0.1, 0.06] }).add(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), "#4e9f46", { p: [0, 0, -0.09], r: [Math.PI / 2, 0, 0] });
  }
}

/** The few round shapes that throw a character's shadow. */
function silhouette(b: Build, role: Role) {
  const stick = new THREE.CapsuleGeometry(1, 2, 1, 5);
  const wide = role === "bride" ? 0.17 : role.startsWith("grandma") ? 0.09 : 0;
  b.bone(BONE.body).add(new THREE.CylinderGeometry(0.15, 0.25 + wide, 0.5, 8), INK, { p: [0, 0.47, 0] });
  b.bone(BONE.head).add(orb(1), INK, { p: [0, 0.37, 0], s: [0.42, 0.37, 0.38] });
  if (role === "rabbit") for (const x of [-0.16, 0.16]) b.add(stick, INK, { p: [x, 0.95, -0.02], s: [0.08, 0.13, 0.06], r: [0, 0, -x * 0.9] });
  if (role === "soldier" || role === "firefighter") b.add(orb(1), INK, { p: [0, 0.48, 0], s: [0.5, 0.36, 0.48] });
  if (role === "duck") b.add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 8), INK, { p: [0, 0.72, 0] });
  if (role === "bride") b.add(orb(1), INK, { p: [0, 0.14, -0.2], s: [0.42, 0.55, 0.22] });
  if (role.startsWith("grandma")) b.add(orb(0), INK, { p: [0, 0.87, -0.14], s: 0.2 });
  for (const limb of [BONE.armL, BONE.armR]) b.bone(limb).add(stick, INK, { p: [0, -0.13, 0], s: [0.065, 0.085, 0.065] });
  for (const limb of [BONE.legL, BONE.legR]) b.bone(limb).add(stick, INK, { p: [0, -0.1, 0], s: [0.075, 0.055, 0.075] });
  for (const foot of [BONE.footL, BONE.footR]) b.bone(foot).add(dot, INK, { s: [0.1, 0.06, 0.14] });
  if (role === "soldier") b.bone(BONE.prop).add(new THREE.BoxGeometry(0.08, 0.1, 1.2), INK, { p: [0.2, 0.68, 0.6] });
}

const made = new Map<string, THREE.BufferGeometry>();

export function dress(role: Role, held?: Held) {
  const key = `${role} ${held}`;
  const ready = made.get(key);
  if (ready) return ready;
  const look = LOOKS[role];
  const b = new Build();
  torso(b, role, look);
  head(b, role, look);
  for (const arm of [BONE.armL, BONE.armR]) b.bone(arm).add(capsule, look.sleeves ?? look.top, { p: [0, -0.1, 0], s: [0.072, 0.07, 0.072] }).add(small, look.hands ?? look.skin, { p: [0, -0.265, 0], s: 0.076 });
  for (const leg of [BONE.legL, BONE.legR]) b.bone(leg).add(capsule, look.legs, { p: [0, -0.1, 0], s: [0.085, 0.055, 0.085] });
  for (const foot of [BONE.footL, BONE.footR]) b.bone(foot).add(sole, look.feet, { s: [0.1, 0.065, 0.14] });
  carry(b, role, held);
  const rough = new Build();
  silhouette(rough, role);
  const shade = rough.merge()!;
  const geometry = join(shade, b.merge());
  geometry.userData.rough = shade.index!.count;
  made.set(key, geometry);
  return geometry;
}
