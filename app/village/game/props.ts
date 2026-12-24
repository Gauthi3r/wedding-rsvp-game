import * as THREE from "three";
import { garland } from "./cottage";
import { buildGlimmer } from "./glimmer";
import { bent, Build, glow, leafy, seeded, solid } from "./kit";
import { clump, join, leaves, meshOf, mirrored, orb, slab, wing } from "./shapes";

const ball = new THREE.SphereGeometry(1, 14, 10);
const small = orb(1);
const capsule = new THREE.CapsuleGeometry(1, 2, 3, 7);
const box = slab;
const tube = (a: number, b: number, h: number, n = 12) => new THREE.CylinderGeometry(a, b, h, n);
const heartShape = () =>
  new THREE.ExtrudeGeometry(
    new THREE.Shape().moveTo(0, -0.3).bezierCurveTo(-0.5, 0.05, -0.32, 0.4, 0, 0.17).bezierCurveTo(0.32, 0.4, 0.5, 0.05, 0, -0.3),
    { depth: 0.05, bevelEnabled: false, curveSegments: 7 },
  );
const lathe = (points: number[][], n: number) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), n);
const LYING: [number, number, number] = [Math.PI / 2, 0, 0];

/** The little red plane. Its nose points along +z, like the way characters face. */
export function buildPlane() {
  const group = new THREE.Group();
  const [RED, DEEP, CREAM, BRASS, LEATHER] = ["#ef5a48", "#d8432f", "#fff3da", "#f5cf52", "#8a5230"];
  const b = new Build();
  b.add(lathe([[0, -1.62], [0.09, -1.58], [0.2, -1.2], [0.33, -0.75], [0.44, -0.25], [0.505, 0.3], [0.5, 0.9]], 18), RED, { r: LYING });
  // A pale stripe, the cowling with its rolled lip, and the dark mouth behind the propeller
  b.add(lathe([[0.508, 0.72], [0.512, 0.8], [0.506, 0.88]], 18), CREAM, { r: LYING });
  b.add(lathe([[0.5, 0.9], [0.55, 0.96], [0.565, 1.12], [0.53, 1.3], [0.42, 1.38], [0.32, 1.34], [0.3, 1.26]], 18), CREAM, { r: LYING });
  b.add(tube(0.31, 0.31, 0.02, 14), "#4b3f3a", { p: [0, 0, 1.27], r: LYING });
  for (let i = 0; i < 6; i++) b.add(small, "#8d949c", { p: [Math.cos(i * 1.047) * 0.21, Math.sin(i * 1.047) * 0.21, 1.28], s: 0.07 });
  // Down its back, a rounded spine that runs into the fin
  b.add(ball, RED, { p: [0, 0.27, -0.98], s: [0.13, 0.15, 0.62], r: [0.16, 0, 0] }).add(ball, DEEP, { p: [0, 0.43, -0.02], s: [0.17, 0.13, 0.22] });
  for (const side of [-1, 1]) {
    // Exhausts, struts, wheels in their slippers
    for (const z of [0.98, 1.1]) b.add(tube(0.04, 0.045, 0.2, 7), "#6d6a70", { p: [side * 0.5, -0.26, z], r: [1.9, 0, side * 0.5] });
    b.add(box(0.045, 0.62, 0.08, 0.02), CREAM, { p: [side * 0.72, 0.09, 0.4], r: [0, 0, side * 0.98] });
    b.add(box(0.06, 0.52, 0.12, 0.025), CREAM, { p: [side * 0.38, -0.52, 0.62], r: [0, 0, side * 0.34] });
    b.add(tube(0.2, 0.2, 0.12, 14), "#3b3431", { p: [side * 0.48, -0.77, 0.62], r: [0, 0, Math.PI / 2] }).add(tube(0.085, 0.085, 0.14, 10), BRASS, { p: [side * 0.48, -0.77, 0.62], r: [0, 0, Math.PI / 2] });
    b.add(ball, RED, { p: [side * 0.48, -0.68, 0.56], s: [0.105, 0.15, 0.29], to: "#ff7d66" });
    b.add(heartShape(), RED, { p: [side * 0.052, 0.55, -1.4], r: [0, (side * Math.PI) / 2, 0], s: [0.5, 0.5, 0.3] });
  }
  b.add(small, "#3b3431", { p: [0, -0.2, -1.5], s: [0.05, 0.09, 0.09] });
  // Two open cockpits, padded all round
  for (const z of [0.42, -0.58]) {
    const y = z > 0 ? 0.42 : 0.34;
    b.add(new THREE.TorusGeometry(0.33, 0.055, 7, 18), LEATHER, { p: [0, y, z], r: [Math.PI / 2 - 0.05, 0, 0], to: "#b27a4c" }).add(tube(0.33, 0.33, 0.03, 16), "#4b3527", { p: [0, y, z] });
  }
  b.add(new THREE.CylinderGeometry(0.36, 0.4, 0.26, 9, 1, true, -0.85, 1.7), "#bfe9f0", { p: [0, 0.57, 0.5], to: "#eefbfd" }).add(new THREE.TorusGeometry(0.375, 0.018, 4, 10, 1.7), BRASS, { p: [0, 0.7, 0.5], r: [Math.PI / 2, 0, Math.PI / 2 - 0.85] });
  // Wings, a tailplane and a fin with the shape of real ones
  const main = wing(1.72, 0.98, 0.72, 0.17, { lift: 0.075, sweep: 0.04, paint: RED, end: CREAM, from: 0.72 }).translate(0, -0.22, 0.42);
  const rear = wing(0.78, 0.56, 0.36, 0.09, { sweep: 0.1, paint: RED, end: CREAM, from: 0.7 }).translate(0, 0.09, -1.3);
  const fin = wing(0.74, 0.62, 0.42, 0.1, { sweep: 0.16, paint: CREAM, end: RED, from: 0.82 }).rotateZ(Math.PI / 2).translate(0, 0.1, -1.28);
  // The glass is seen from inside too.
  const body = join(b.merge(), main, mirrored(main), rear, mirrored(rear), fin);
  group.add(meshOf(body, solid));

  const propeller = new THREE.Group();
  propeller.position.z = 1.42;
  const blades = new Build().add(lathe([[0, 0.3], [0.08, 0.24], [0.15, 0.08], [0.16, -0.08], [0, -0.08]], 12), BRASS, { r: LYING, to: "#ffe9a0" });
  for (const k of [-1, 1]) blades.add(ball, "#a87450", { p: [0, k * 0.38, 0.02], s: [0.085, 0.34, 0.022], r: [0, k * 0.4, 0] }).add(ball, BRASS, { p: [0, k * 0.66, 0.02], s: [0.06, 0.07, 0.025], r: [0, k * 0.4, 0] });
  propeller.add(blades.mesh(solid, false));
  const blur = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24), bent(new THREE.MeshBasicMaterial({ color: "#fff6e0", transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })));
  blur.position.z = 0.03;
  blur.frustumCulled = false;
  propeller.add(blur);
  group.add(propeller);

  // After the crash: sticking plasters. After the wedding: a bow and some tins, like any getaway car.
  const p = new Build();
  const plaster = (at: [number, number, number], r: [number, number, number], s = 1) => {
    p.add(box(0.62, 0.05, 0.2, 0.025), "#f3c79b", { p: at, r, s }).add(box(0.2, 0.07, 0.17, 0.02), "#fff3e0", { p: at, r, s });
  };
  for (const side of [-1, 1]) {
    for (const turn of [-0.7, 0.7]) plaster([side * 0.545, 0.05, 1.12], [turn, 0, Math.PI / 2], 0.8);
    plaster([side * 1.05, -0.03, 0.42], [0, side * 0.6, side * 0.07], 1.05);
    plaster([side * 0.33, 0.05, -0.75], [0.5, 0.2 * side, Math.PI / 2], 0.8);
    p.add(new THREE.ConeGeometry(0.13, 0.3, 9), "#fffaf0", { p: [side * 0.15, 0.24, -1.62], r: [0, 0, (side * Math.PI) / 2], s: [1, 1, 0.55] }).add(box(0.09, 0.42, 0.03, 0.01), "#fffaf0", { p: [side * 0.08, 0.02, -1.66], r: [0.15, 0, side * 0.2] });
  }
  p.add(small, "#ffd3da", { p: [0, 0.24, -1.64], s: 0.075 });
  for (const [x, y, z, c, a] of [[-0.24, -0.36, -2.12, "#b9c4cf", 0.5], [0.05, -0.5, -2.42, "#d9a05c", -0.4], [0.28, -0.32, -2.2, "#b9c4cf", 0.9]] as [number, number, number, string, number][]) {
    const reach = Math.hypot(x, y, z + 1.6);
    p.add(tube(0.075, 0.075, 0.17, 9), c, { p: [x, y, z], r: [1.3, a, 0], to: "#eef2f5" }).add(tube(0.078, 0.078, 0.07, 9), "#ef5a48", { p: [x, y, z], r: [1.3, a, 0] });
    p.add(tube(0.008, 0.008, reach, 3), "#fff6e0", { p: [x / 2, y / 2 - 0.02, (z - 1.6) / 2], r: [Math.atan2(z + 1.6, y), 0, Math.atan2(-x, reach)] });
  }
  const plasters = p.mesh(undefined, false);
  plasters.visible = false;
  group.add(plasters);

  return {
    group,
    plasters,
    spin(dt: number, speed: number) {
      propeller.rotation.z += dt * speed;
      blur.visible = speed > 8;
    },
  };
}

/** Orange and yellow tongues of fire; `size` is 0 when it is out. */
export function buildFire() {
  const group = new THREE.Group();
  const tongues = [[0, 0, 1], [-0.42, 0.18, 0.72], [0.45, 0.1, 0.78], [0.12, 0.42, 0.62], [-0.2, -0.36, 0.66]].map(([x, z, s], i) => {
    const flame = (r: number, h: number) => new THREE.LatheGeometry([[0, 0], [r * 0.8, h * 0.1], [r, h * 0.28], [r * 0.6, h * 0.6], [0, h]].map(([a, c]) => new THREE.Vector2(a, c)), 12);
    const mesh = new Build().add(flame(0.36, 1.35), "#f4512e", { to: "#ff9a35" }).add(flame(0.22, 0.85), "#ffd24a", { p: [0, 0, 0.17], to: "#fff0a0" }).mesh(glow, false);
    mesh.position.set(x, 0, z);
    group.add(mesh);
    return { mesh, s, i };
  });
  return {
    group,
    update(time: number, size: number) {
      group.visible = size > 0.02;
      for (const { mesh, s, i } of tongues) {
        const flicker = 1 + Math.sin(time * 13 + i * 2.1) * 0.13 + Math.sin(time * 21 + i) * 0.08;
        mesh.scale.set(s * size * 1.25, s * size * flicker * 1.35, s * size * 1.25);
        mesh.rotation.z = Math.sin(time * 9 + i * 1.7) * 0.12;
      }
    },
  };
}

/** The hand pump on wheels that the firefighter pulls behind him. */
export function buildPump() {
  const group = new THREE.Group();
  const b = new Build();
  b.add(box(0.72, 0.16, 0.9, 0.05), "#c93a2e", { p: [0, 0.36, 0] })
    .add(tube(0.31, 0.27, 0.52, 18), "#ef5a48", { p: [0, 0.68, -0.05] })
    .add(tube(0.33, 0.33, 0.07, 18), "#f5cf52", { p: [0, 0.94, -0.05] })
    .add(tube(0.33, 0.33, 0.06, 18), "#f5cf52", { p: [0, 0.5, -0.05] })
    .add(tube(0.05, 0.05, 0.34, 8), "#8d949c", { p: [0, 1.08, -0.05] })
    .add(tube(0.028, 0.028, 0.75, 6), "#8a5b3c", { p: [0, 0.42, 0.72], r: [Math.PI / 2 - 0.15, 0, 0] });
  for (const x of [-0.42, 0.42]) {
    b.add(new THREE.TorusGeometry(0.24, 0.045, 8, 22), "#4b3527", { p: [x, 0.28, 0], r: [0, Math.PI / 2, 0] }).add(tube(0.06, 0.06, 0.1, 10), "#f5cf52", { p: [x, 0.28, 0], r: [0, 0, Math.PI / 2] });
    for (let i = 0; i < 3; i++) b.add(box(0.03, 0.46, 0.035, 0.01), "#f5cf52", { p: [x, 0.28, 0], r: [(i * Math.PI) / 3, 0, 0] });
  }
  const lever = new THREE.Group();
  lever.position.set(0, 1.22, -0.05);
  lever.add(new Build().add(box(1.15, 0.06, 0.08, 0.025), "#8a5b3c").add(capsule, "#f5cf52", { p: [-0.58, 0, 0], s: [0.05, 0.07, 0.05], r: [Math.PI / 2, 0, 0] }).add(capsule, "#f5cf52", { p: [0.58, 0, 0], s: [0.05, 0.07, 0.05], r: [Math.PI / 2, 0, 0] }).mesh(solid, false));
  group.add(b.mesh(), lever);
  return { group, lever };
}

export function buildNozzle() {
  const hose = new THREE.CatmullRomCurve3([[0, 0.55, 0.62], [0.2, 0.46, 0.35], [0.36, 0.3, -0.1], [0.24, 0.45, -0.6]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new Build()
    .add(new THREE.TubeGeometry(hose, 16, 0.045, 8), "#efe3c8")
    .add(tube(0.045, 0.085, 0.34, 12), "#e9b93c", { p: [0, 0.59, 0.72], r: [Math.PI / 2 - 0.25, 0, 0] })
    .mesh(solid, false);
}

/** A bush that is clearly taken, and what was left beside it. */
export function buildBush() {
  const group = new THREE.Group();
  const top = clump([[0, 0.55, 0, 0.62], [-0.58, 0.36, 0.08, 0.47], [0.58, 0.38, 0.05, 0.49], [0.1, 0.32, 0.44, 0.44], [-0.24, 0.9, -0.05, 0.38], [0.3, 0.86, -0.05, 0.36], [-0.3, 0.42, 0.42, 0.36]], { detail: 6, low: "#3d9a50", high: "#93d86c", dark: "#1f7048", core: [0, 0.45, 0], flat: -0.05 });
  const b = new Build();
  for (const [x, y, z] of [[-0.72, 0.62, 0.36], [0.2, 0.58, 0.82], [0.8, 0.62, 0.38], [-0.12, 1.08, 0.24], [-0.42, 0.52, 0.72], [0.4, 1.04, 0.2], [0.5, 0.42, 0.62], [-0.9, 0.36, 0.3]]) b.add(small, "#ff9ec4", { p: [x, y, z], s: 0.08, to: "#ffd9e6" }).add(orb(0), "#ffe08a", { p: [x, y + 0.02, z + 0.07], s: 0.03 });
  const leafs = meshOf(join(top, leaves(top, 70, 0.085, ["#a8e27d", "#8bd169", "#79c65f"], seeded(8)), b.merge()), solid);
  const left = new Build();
  // One evening shoe, one bow tie, and a glass put down with care. They were in a hurry, not savages.
  left.add(ball, "#e0403a", { p: [0.98, 0.075, 0.55], s: [0.085, 0.045, 0.19], r: [0.25, 0.7, 0], to: "#ff6a5c" }).add(small, "#a92a2a", { p: [0.93, 0.11, 0.48], s: [0.055, 0.025, 0.09], r: [0.25, 0.7, 0] }).add(tube(0.02, 0.012, 0.17, 7), "#e0403a", { p: [0.86, 0.08, 0.42], r: [0.2, 0, 0.1] });
  for (const x of [-1, 1]) left.add(new THREE.ConeGeometry(0.085, 0.16, 10), "#26324f", { p: [-0.85 + x * 0.075, 0.07, 0.78 + x * 0.03], r: [Math.PI / 2, 0, (x * Math.PI) / 2], s: [1, 1, 0.5] });
  left.add(small, "#26324f", { p: [-0.85, 0.08, 0.78], s: 0.045 });
  left.add(tube(0.11, 0.04, 0.08, 10), "#ffe08a", { p: [-1.12, 0.2, 0.5], to: "#fff3c4" }).add(tube(0.012, 0.012, 0.14, 5), "#ffffff", { p: [-1.12, 0.1, 0.5] }).add(tube(0.055, 0.055, 0.015, 9), "#ffffff", { p: [-1.12, 0.03, 0.5] });
  group.add(leafs, left.mesh());
  const hearts = new THREE.InstancedMesh(new Build().add(heartShape(), "#ff6f8e", { to: "#ff9db4" }).merge(), glow, 3);
  hearts.frustumCulled = false;
  group.add(hearts);
  const matrix = new THREE.Matrix4();
  return {
    group,
    update(time: number, busy: number) {
      const fit = Math.max(0, Math.sin(time * 1.3)) * busy;
      leafs.rotation.set(Math.sin(time * 23) * 0.025 * fit, 0, Math.sin(time * 19) * 0.045 * fit);
      leafs.scale.set(1 + Math.sin(time * 21) * 0.02 * fit, 1 - Math.sin(time * 21) * 0.03 * fit, 1);
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.42 + i / 3) % 1;
        const s = Math.sin(Math.min(1, t * 1.15) * Math.PI) * 0.5 * busy + 0.001;
        hearts.setMatrixAt(i, matrix.makeScale(s, s, s).setPosition(Math.sin(t * 6 + i * 2) * 0.22 + (i - 1) * 0.25, 1.3 + t * 1.15, 0.1));
      }
      hearts.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The pink flamingo that serves as a bed, and the bottles that explain why. */
export function buildFlamingo() {
  const PINK = "#ff8fb3";
  const neck = new THREE.CatmullRomCurve3([[0, 0.1, 0.82], [0, 0.55, 1.12], [0, 1, 0.92], [0, 1.24, 1.12]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const b = new Build();
  b.add(new THREE.TorusGeometry(0.72, 0.27, 10, 24), PINK, { p: [0, 0.12, 0], r: [Math.PI / 2, 0, 0], to: "#ffb3cb" })
    .add(new THREE.CylinderGeometry(0.6, 0.6, 0.05, 24), "#fff3e0", { p: [0, 0.06, 0] })
    .add(new THREE.TubeGeometry(neck, 12, 0.14, 9), PINK)
    .add(ball, PINK, { p: [0, 1.27, 1.16], s: [0.2, 0.19, 0.23] })
    .add(new THREE.ConeGeometry(0.1, 0.32, 12), "#fff3e0", { p: [0, 1.17, 1.42], r: [2.1, 0, 0] })
    .add(small, "#2d2320", { p: [0, 1.1, 1.5], s: [0.06, 0.07, 0.06] });
  for (const x of [-1, 1]) b.add(small, "#2d2320", { p: [x * 0.17, 1.32, 1.24], s: 0.035 }).add(ball, "#ff9fbe", { p: [x * 0.8, 0.36, -0.1], s: [0.12, 0.24, 0.44], r: [0.3, 0, -x * 0.35], to: "#ffd0de" }).add(ball, "#ff9fbe", { p: [x * 0.12, 0.42, -0.9], s: [0.1, 0.26, 0.12], r: [-0.5, 0, -x * 0.45], to: "#ffd0de" });
  return b.mesh();
}

export function buildEmpties() {
  const b = new Build();
  for (const [x, z, a, up] of [[0, 0, 0.5, 0], [0.5, 0.28, 2.2, 0], [-0.28, 0.45, 0, 1]]) {
    const place = (d: number) => (up ? { p: [x, d, z] as [number, number, number] } : { p: [x + Math.sin(a) * d, 0.08, z + Math.cos(a) * d] as [number, number, number], r: [Math.PI / 2, 0, -a] as [number, number, number] });
    b.add(tube(0.085, 0.085, 0.3), "#2f7a4f", place(0.16)).add(tube(0.03, 0.08, 0.13), "#2f7a4f", place(0.37)).add(tube(0.036, 0.036, 0.09), "#f5cf52", place(0.47)).add(tube(0.088, 0.088, 0.12), "#fff6e6", place(0.16));
  }
  return b.mesh(solid, false);
}

/** A crab who has found a top hat, and is keeping it. */
export function buildCrab() {
  const b = new Build();
  b.add(ball, "#ef5a48", { p: [0, 0.17, 0], s: [0.27, 0.15, 0.2], to: "#ff8a6b" });
  for (const x of [-1, 1]) {
    b.add(ball, "#ef5a48", { p: [x * 0.34, 0.24, 0.17], s: [0.12, 0.1, 0.09] }).add(small, "#ffffff", { p: [x * 0.09, 0.33, 0.13], s: 0.055 }).add(small, "#2d2320", { p: [x * 0.09, 0.335, 0.175], s: 0.03 });
    for (let i = 0; i < 3; i++) b.add(capsule, "#d9483a", { p: [x * 0.29, 0.08, -0.12 + i * 0.1], s: [0.022, 0.05, 0.022], r: [0, 0, x * 0.75] });
  }
  b.add(tube(0.13, 0.12, 0.22, 16), "#2d2f3a", { p: [0.02, 0.43, -0.02], r: [0, 0, -0.12] }).add(tube(0.2, 0.2, 0.025, 18), "#2d2f3a", { p: [0, 0.32, -0.02], r: [0, 0, -0.12] }).add(tube(0.134, 0.13, 0.05, 16), "#ef5a48", { p: [0.007, 0.36, -0.02], r: [0, 0, -0.12] });
  return b.mesh(solid, false);
}

/** Two turntables and a heart, for a DJ of a certain age. */
export function buildDecks() {
  const group = new THREE.Group();
  const b = new Build();
  b.add(box(1.9, 0.72, 0.62, 0.07), "#3d3560", { p: [0, 0.36, 0], to: "#574b87" }).add(box(2, 0.08, 0.72, 0.03), "#fff3da", { p: [0, 0.75, 0] }).add(box(0.26, 0.05, 0.42, 0.02), "#2d2f3a", { p: [0, 0.8, 0] });
  for (const x of [-1.25, 1.25]) {
    b.add(box(0.5, 1.15, 0.5, 0.06), "#2d2f3a", { p: [x, 0.58, 0] });
    for (const [y, r] of [[0.38, 0.18], [0.84, 0.12]]) b.add(tube(r, r, 0.04, 20), "#6d6f7d", { p: [x, y, 0.26], r: [Math.PI / 2, 0, 0] }).add(tube(r * 0.4, r * 0.4, 0.05, 14), "#ffd24a", { p: [x, y, 0.27], r: [Math.PI / 2, 0, 0] });
  }
  const lights = new Build().add(heartShape(), "#ff7f9f", { p: [0, 0.37, 0.31], s: 0.85 });
  for (const x of [-0.6, 0.6]) for (const y of [0.24, 0.5]) lights.add(small, "#ffe48a", { p: [x, y, 0.31], s: 0.055 });
  const disc = new Build().add(tube(0.25, 0.25, 0.03, 20), "#23242d").add(tube(0.09, 0.09, 0.035, 12), "#ef5a48", { p: [0, 0.002, 0] }).add(box(0.02, 0.034, 0.13, 0.005), "#8d8fa0", { p: [0, 0.002, 0.165] }).merge();
  const records = new THREE.InstancedMesh(disc, solid, 2);
  records.frustumCulled = false;
  const matrix = new THREE.Matrix4();
  group.add(records);
  const shine = lights.mesh(glow, false);
  group.add(b.mesh(), shine);
  return {
    group,
    update(beat: number) {
      for (const i of [0, 1]) records.setMatrixAt(i, matrix.makeRotationY(-beat * 1.6 + (i ? 0 : Math.sin(beat * Math.PI * 4) * 0.5)).setPosition(i - 0.5, 0.81, 0));
      records.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Champagne coupes, stacked by an optimist. */
export function buildCoupes() {
  const b = new Build();
  b.add(tube(0.62, 0.62, 0.07, 26), "#fffaf0", { p: [0, 0.6, 0] }).add(tube(0.64, 0.7, 0.3, 26), "#f7b7c0", { p: [0, 0.45, 0] }).add(tube(0.08, 0.26, 0.5, 12), "#a9713f", { p: [0, 0.25, 0] });
  const coupe = (x: number, y: number, z: number) => b.add(tube(0.15, 0.05, 0.1, 14), "#ffd76a", { p: [x, y + 0.2, z], to: "#fff1b8" }).add(tube(0.015, 0.015, 0.13, 6), "#ffffff", { p: [x, y + 0.08, z] }).add(tube(0.07, 0.07, 0.015, 12), "#ffffff", { p: [x, y + 0.01, z] });
  for (let i = 0; i < 6; i++) coupe(Math.cos(i * 1.047) * 0.3, 0.64, Math.sin(i * 1.047) * 0.3);
  coupe(0, 0.64, 0);
  for (let i = 0; i < 3; i++) coupe(Math.cos(i * 2.09 + 0.5) * 0.17, 0.89, Math.sin(i * 2.09 + 0.5) * 0.17);
  coupe(0, 1.14, 0);
  return b.mesh();
}

export function buildMirrorBall() {
  const group = new THREE.Group();
  const facets = new THREE.IcosahedronGeometry(0.36, 3);
  const colours = new Float32Array(facets.attributes.position.count * 3);
  const tint = new THREE.Color();
  for (let i = 0; i < colours.length / 9; i++) {
    tint.set(["#ffffff", "#cfd8ff", "#9fb0f0", "#ffe9b0", "#ffc4dc"][(i * 7) % 5]);
    for (let k = 0; k < 3; k++) tint.toArray(colours, i * 9 + k * 3);
  }
  facets.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  const mesh = new THREE.Mesh(facets, glow);
  mesh.frustumCulled = false;
  group.add(mesh);
  return { group, mesh };
}

/** A folding chair, front row. */
export function buildChair() {
  const b = new Build();
  b.add(box(0.62, 0.06, 0.52, 0.025), "#64b3a7", { p: [0, 0.3, 0.05], to: "#8fd0c4" });
  for (const y of [0.52, 0.68, 0.84]) b.add(box(0.6, 0.11, 0.05, 0.025), "#64b3a7", { p: [0, y, -0.25 - (y - 0.6) * 0.2], r: [-0.18, 0, 0], to: "#8fd0c4" });
  for (const x of [-0.27, 0.27]) {
    b.add(box(0.05, 0.72, 0.05, 0.015), "#a87450", { p: [x, 0.62, -0.27], r: [-0.18, 0, 0], to: "#c69366" });
    for (const r of [-0.62, 0.62]) b.add(box(0.05, 0.62, 0.05, 0.015), "#a87450", { p: [x, 0.21, 0.02], r: [r, 0, 0] });
  }
  return b.mesh();
}

/** Paper lanterns and bulbs over the dance floor, from the arch to two posts the camera never shows. */
export function buildFestoon(night: THREE.IUniform<number>) {
  const group = new THREE.Group();
  const lights = new Build();
  const poles = new Build();
  const cloth: THREE.BufferGeometry[] = [];
  const sparks: { at: [number, number, number]; size: number; colour: string }[] = [];
  const paper = [["#ff9d5c", "#ffd9a0"], ["#ff8fa8", "#ffd3da"], ["#ffc94f", "#fff0b8"]];
  for (const side of [-1, 1]) {
    const post: [number, number, number] = [side * 4.9, 3.1, 2.7];
    poles.add(tube(0.05, 0.065, 3.2, 7), "#8a5b3c", { p: [post[0], 1.6, post[2]] });
    const strings = [garland(lights, [side * 1.3, 2.95, -3.7], post, 0.45, 14, false), garland(lights, [side * 0.2, 3.45, -3.7], post, 0.25, 16, false)];
    strings.forEach((s) => {
      cloth.push(s.cloth);
      s.bulbs.forEach((at) => sparks.push({ at, size: 0.34, colour: "#a8611c" }));
    });
    [2, 5, 8].forEach((k, i) => {
      const [x, y, z] = strings[0].bulbs[k];
      const [low, high] = paper[(i + (side > 0 ? 1 : 0)) % 3];
      lights.add(ball, low, { p: [x, y - 0.3, z], s: [0.21, 0.19, 0.21], to: high });
      poles.add(tube(0.07, 0.07, 0.03, 8), "#6b4a33", { p: [x, y - 0.12, z] }).add(tube(0.07, 0.07, 0.03, 8), "#6b4a33", { p: [x, y - 0.48, z] });
      sparks.push({ at: [x, y - 0.3, z], size: 1.2, colour: "#a0501c" });
    });
  }
  // The mirror ball hangs here, so that its cord costs nothing.
  poles.add(tube(0.012, 0.012, 0.5, 5), "#fff6e6", { p: [0, 3.35, -3.7] });
  group.add(meshOf(join(poles.merge(), ...cloth), solid, false), lights.mesh(glow, false), buildGlimmer(sparks, night));
  return group;
}

const LENGTH = 16;
/** A towed banner whose cloth follows the path the plane took. */
export function buildBanner(text: string, font: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 210;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#fff6e0";
  g.fillRect(0, 0, 1024, 210);
  g.fillStyle = "#ef5a48";
  g.fillRect(0, 0, 1024, 16);
  g.fillRect(0, 194, 1024, 16);
  g.font = `700 126px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 512, 110, 960);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const position = new THREE.BufferAttribute(new Float32Array((LENGTH + 1) * 6), 3);
  const index: number[] = [];
  for (let i = 0; i < LENGTH; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const side = (flip: boolean) => {
    const geometry = new THREE.BufferGeometry();
    const uv = new Float32Array((LENGTH + 1) * 4);
    for (let i = 0; i <= LENGTH; i++) {
      const u = flip ? 1 - i / LENGTH : i / LENGTH;
      uv.set([u, 1, u, 0], i * 4);
    }
    geometry.setAttribute("position", position);
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geometry.setIndex(index);
    const material = bent(new THREE.MeshBasicMaterial({ map: texture, side: flip ? THREE.BackSide : THREE.FrontSide }));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    return mesh;
  };
  const rope = new THREE.Line(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)), bent(new THREE.LineBasicMaterial({ color: "#fff6e0" })));
  rope.frustumCulled = false;
  const group = new THREE.Group();
  const sides = [side(false), side(true)];
  group.add(...sides, rope);
  return {
    group,
    /** `trail(d)` is where the plane's tail was, d units ago. */
    update(time: number, night: number, unrolled: number, tail: THREE.Vector3, trail: (d: number) => THREE.Vector3) {
      group.visible = unrolled > 0.02;
      for (const mesh of sides) mesh.material.color.setScalar(1 - night * 0.12);
      for (let i = 0; i <= LENGTH; i++) {
        const t = i / LENGTH;
        const p = trail(0.4 + t * 3.1 * unrolled);
        const wave = Math.sin(time * 6 - t * 7) * 0.09 * (0.3 + t);
        position.setXYZ(i * 2, p.x, p.y + 0.32 + wave, p.z + wave);
        position.setXYZ(i * 2 + 1, p.x, p.y - 0.32 + wave, p.z - wave);
      }
      position.needsUpdate = true;
      const line = rope.geometry.attributes.position as THREE.BufferAttribute;
      line.setXYZ(0, position.getX(0), position.getY(0), position.getZ(0));
      line.setXYZ(1, tail.x, tail.y, tail.z);
      line.setXYZ(2, position.getX(1), position.getY(1), position.getZ(1));
      line.needsUpdate = true;
    },
    dispose: () => texture.dispose(),
  };
}
