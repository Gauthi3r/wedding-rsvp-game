import * as THREE from "three";
import { Build, seeded } from "./kit";
import type { Plants } from "./nature";
import { hang, join, orb, rope, shape, slab, Stamps } from "./shapes";

const tube = (a: number, b: number, h: number, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
const heart = (depth: number) => new THREE.ExtrudeGeometry(new THREE.Shape().moveTo(0, -0.3).bezierCurveTo(-0.5, 0.05, -0.32, 0.4, 0, 0.17).bezierCurveTo(0.32, 0.4, 0.5, 0.05, 0, -0.3), { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1, curveSegments: 8 });
const arched = (w: number, h: number, depth: number) => {
  const s = new THREE.Shape().moveTo(-w, 0).lineTo(-w, h);
  s.absarc(0, h, w, Math.PI, 0, true);
  return new THREE.ExtrudeGeometry(s.lineTo(w, 0), { depth, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1, curveSegments: 7 });
};

/** Their house. Everything around the point (0, 0, 0), the door facing +z. */
export function buildCottage(plants: Plants) {
  const random = seeded(19);
  const b = new Build();
  const lights = new Build();
  const green = new Stamps();
  const front = 1.5;
  const [WALL, WALL_LOW, TRIM, WOOD, STONE] = ["#fff4dd", "#f1d9ae", "#fffaf0", "#8f5c38", "#c3b19c"];
  b.add(slab(4, 2.3, 3, 0.08), WALL_LOW, { p: [0, 1.15, 0], to: WALL });
  const gable = new THREE.Shape([new THREE.Vector2(-2, 0), new THREE.Vector2(2, 0), new THREE.Vector2(0, 1.7)]);
  b.add(new THREE.ExtrudeGeometry(gable, { depth: 2.96, bevelEnabled: false }), WALL, { p: [0, 2.24, -1.48] });
  // Uneven stones along the foot of the walls and up the corners
  b.add(slab(4.12, 0.3, 3.12, 0.05), "#a8937c", { p: [0, 0.12, 0] });
  for (let i = 0; i < 13; i++) {
    const x = -2 + i * 0.335;
    if (Math.abs(x) < 0.72) continue;
    b.add(slab(0.3 + random() * 0.06, 0.2 + random() * 0.16, 0.12, 0.05), i % 3 ? STONE : "#d8c9b4", { p: [x, 0.16, front + 0.05], to: "#ded1bd" });
  }
  for (const x of [-2, 2]) for (let i = 0; i < 5; i++) b.add(slab(i % 2 ? 0.24 : 0.34, 0.2, 0.16, 0.05), i % 2 ? STONE : "#d8c9b4", { p: [x * 0.965, 0.46 + i * 0.42, front - 0.01], to: "#e4d8c6" });
  // Timber frame
  b.add(slab(4.08, 0.13, 0.12, 0.03), WOOD, { p: [0, 2.28, front] });
  for (const x of [-1, 1]) b.add(slab(0.1, 1.05, 0.08, 0.02), WOOD, { p: [x * 0.74, 2.78, front], r: [0, 0, x * 0.5] });

  // Roof: rows of rounded tiles that overlap, no two rows quite the same red
  const slope = Math.atan2(1.7, 2);
  const tile = new Build().add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 5, 1, false, 0, Math.PI), "#ffffff", { r: [0, -Math.PI / 2, 0], s: [1, 1, 1.35] }).merge();
  const reds = ["#e8604c", "#dd5342", "#f0745a", "#e56a4e", "#d64c3e"];
  for (const side of [-1, 1]) {
    b.add(slab(2.95, 0.16, 3.62, 0.05), "#c94a3a", { p: [side * 1.12, 3.1, 0], r: [0, 0, -side * slope] });
    const rows = new Stamps();
    for (let row = 0; row < 8; row++) for (let i = 0; i < 10; i++) {
      const u = 0.14 + row * 0.34;
      const z = -1.72 + (i + (row % 2 ? 0.75 : 0.25)) * 0.36;
      rows.add(tile, side * u, 0.115 + (row % 2) * 0.004, z, { yaw: side > 0 ? 0 : Math.PI, tint: reds[Math.floor(random() * 5)], sy: 1 });
    }
    b.add(slab(2.98, 0.2, 0.1, 0.03), TRIM, { p: [side * 1.13, 3.12, 1.83], r: [0, 0, -side * slope] });
    green.add(rows.merge().rotateZ(-side * slope).translate(side * 0.04, 4.05, 0), 0, 0, 0);
  }
  for (let i = 0; i < 9; i++) b.add(tube(0.15, 0.15, 0.4, 8), i % 2 ? "#d64c3e" : "#c94a3a", { p: [0, 4.08, -1.6 + i * 0.4], r: [Math.PI / 2, 0, 0] });
  b.add(slab(0.5, 1.2, 0.5, 0.04), "#c98a6c", { p: [1.15, 3.95, -0.5], to: "#dda88e" }).add(slab(0.64, 0.16, 0.64, 0.05), TRIM, { p: [1.15, 4.55, -0.5] }).add(tube(0.13, 0.16, 0.24, 9), "#e8604c", { p: [1.15, 4.72, -0.5] });
  for (const [x, y] of [[-0.12, 3.75], [0.13, 3.98], [-0.05, 4.24], [0.14, 4.36]]) b.add(slab(0.2, 0.1, 0.04, 0.02), "#b9714f", { p: [1.15 + x, y, -0.24] });
  // Weather vane: she chose the plane, he chose the arrow
  b.add(tube(0.02, 0.02, 0.6, 5), WOOD, { p: [0, 4.45, 1.3] }).add(orb(1), "#f5cf52", { p: [0.02, 4.76, 1.3], s: [0.26, 0.055, 0.055] }).add(slab(0.09, 0.02, 0.44, 0.01), "#f5cf52", { p: [0.05, 4.76, 1.3] }).add(slab(0.05, 0.15, 0.02, 0.01), "#f5cf52", { p: [-0.21, 4.83, 1.3] });

  // Door, wreath, lamp, mat
  b.add(arched(0.66, 1.15, 0.1), STONE, { p: [0, 0.05, front], to: "#e4d8c6" }).add(arched(0.52, 1.13, 0.06), "#2c8a82", { p: [0, 0.05, front + 0.1], to: "#4db3a6" });
  for (const x of [-0.26, 0, 0.26]) b.add(slab(0.03, 1.35, 0.03, 0.01), "#247a72", { p: [x, 0.78, front + 0.175] });
  b.add(orb(1), "#f5cf52", { p: [0.36, 0.82, front + 0.2], s: 0.06 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    b.add(orb(1), i % 3 ? "#4f9e55" : "#ff9ec4", { p: [Math.cos(a) * 0.2, 1.28 + Math.sin(a) * 0.2, front + 0.2], s: i % 3 ? 0.075 : 0.065, to: i % 3 ? "#8fd46a" : "#ffd6e4" });
  }
  b.add(slab(1.6, 0.13, 0.75, 0.05), STONE, { p: [0, 0.06, front + 0.4], to: "#ded1bd" }).add(slab(0.8, 0.035, 0.42, 0.01), "#d9604c", { p: [0, 0.14, front + 0.42] }).add(slab(0.66, 0.036, 0.3, 0.01), "#ffe3ae", { p: [0, 0.144, front + 0.42] });
  for (const x of [-0.92, 0.92]) {
    b.add(slab(0.05, 0.05, 0.18, 0.01), "#4b3f3a", { p: [x, 1.75, front + 0.08] }).add(tube(0.03, 0.12, 0.09, 6), "#4b3f3a", { p: [x, 1.72, front + 0.18] });
    lights.add(tube(0.075, 0.055, 0.16, 6), "#ffe08a", { p: [x, 1.6, front + 0.18] });
  }
  b.add(heart(0.08), "#f0593e", { p: [0, 2.98, front + 0.02], s: 0.95, to: "#ff8468" });

  // Windows: shutters, curtains, a box of flowers. Upstairs is not the only place with curtains drawn.
  for (const side of [-1, 1]) {
    const x = side * 1.36;
    b.add(slab(0.84, 0.92, 0.08, 0.03), TRIM, { p: [x, 1.36, front + 0.02] });
    lights.add(slab(0.68, 0.76, 0.06, 0.02), "#ffe7a0", { p: [x, 1.36, front + 0.04], to: "#fff4cc" });
    for (const k of [-1, 1]) {
      const drawn = side < 0 ? 0.17 : 0.26;
      b.add(slab(side < 0 ? 0.34 : 0.16, 0.74, 0.03, 0.01), "#f7a9b8", { p: [x + k * drawn, 1.36, front + 0.075], to: "#ffd3da" });
      b.add(slab(0.27, 0.94, 0.06, 0.02), "#2f8f86", { p: [x + k * 0.54, 1.36, front + 0.06], r: [0, k * -0.18, 0], to: "#55b8aa" });
      for (let i = 0; i < 3; i++) b.add(slab(0.2, 0.03, 0.03, 0.01), "#26786f", { p: [x + k * 0.54, 1.1 + i * 0.25, front + 0.1], r: [0, k * -0.18, 0] });
    }
    b.add(slab(0.05, 0.78, 0.05, 0.01), TRIM, { p: [x, 1.36, front + 0.1] }).add(slab(0.7, 0.05, 0.05, 0.01), TRIM, { p: [x, 1.42, front + 0.1] });
    b.add(slab(1, 0.2, 0.28, 0.04), "#a5653f", { p: [x, 0.82, front + 0.2], to: "#c08558" });
    for (let i = 0; i < 6; i++) {
      b.add(orb(1), "#4f9e55", { p: [x - 0.4 + i * 0.16, 0.93, front + 0.22 + (i % 2) * 0.05], s: 0.11, to: "#8fd46a" });
      b.add(orb(1), ["#ff6f7d", "#ffffff", "#ffb3cb"][i % 3], { p: [x - 0.42 + i * 0.165, 1.02 + (i % 2) * 0.05, front + 0.28], s: 0.075 });
    }
  }
  // "Do not disturb", on the shutter of the room whose curtains are drawn
  b.add(slab(0.17, 0.24, 0.02, 0.01), "#fffaf0", { p: [-0.82, 1.24, front + 0.15], r: [0, 0, 0.09] }).add(heart(0.01), "#ef5a48", { p: [-0.82, 1.24, front + 0.165], s: 0.17 });

  // A climbing rose, from the right corner over the door
  const vine = [[1.92, 0.1], [1.98, 0.9], [1.9, 1.7], [1.72, 2.2], [1.2, 2.36], [0.66, 2.2], [0.2, 2.3], [-0.3, 2.22]] as const;
  green.add(rope(vine.map(([x, y]) => [x, y, front + 0.1]), 0.035, "#7a5a3c"), 0, 0, 0);
  const curve = new THREE.CatmullRomCurve3(vine.map(([x, y]) => new THREE.Vector3(x, y, front + 0.12)));
  for (let i = 0; i < 30; i++) {
    const p = curve.getPoint(i / 29);
    b.add(orb(1), "#3f9350", { p: [p.x + (random() - 0.5) * 0.24, p.y + (random() - 0.5) * 0.2, p.z], s: [0.13, 0.1, 0.07], r: [0, 0, random() * 3], to: "#8fd46a" });
    if (i % 2) b.add(orb(1), i % 4 === 1 ? "#ff8fb3" : "#fff1f4", { p: [p.x + (random() - 0.5) * 0.2, p.y + (random() - 0.5) * 0.18, p.z + 0.07], s: 0.075 });
  }
  for (const [x, z, kind, s] of [[-1.9, 1.95, "hydrangea", 0.85], [-1.15, 1.9, "roses", 0.62], [1.2, 1.88, "hydrangea", 0.66], [2.25, 1.5, "bush", 0.9], [-2.4, 0.4, "bush", 1.1], [-2.35, -0.8, "hydrangea", 1]] as [number, number, "hydrangea" | "roses" | "bush", number][]) green.add(plants[kind], x, 0, z, { s, yaw: x * 3 });
  // Watering can by the step
  b.add(tube(0.12, 0.14, 0.22, 9), "#6fb7c9", { p: [1, 0.11, front + 0.85], to: "#9ed6e2" }).add(tube(0.02, 0.03, 0.26, 5), "#6fb7c9", { p: [0.84, 0.18, front + 0.88], r: [0, 0, 0.9] }).add(new THREE.TorusGeometry(0.1, 0.016, 4, 9), "#4f97aa", { p: [1.04, 0.22, front + 0.85] });

  // Washing line, round the side. His and hers.
  b.add(tube(0.04, 0.05, 1.9, 6), WOOD, { p: [-4.05, 0.95, 1.05] });
  const line = hang([-2, 1.95, 0.9], [-4.05, 1.85, 1.05], 0.12, 6);
  green.add(rope(line, 0.012, "#fff6e6"), 0, 0, 0);
  const cloth = (outline: [number, number][], colour: string, x: number) => b.add(new THREE.ExtrudeGeometry(new THREE.Shape(outline.map(([a, c]) => new THREE.Vector2(a, c))), { depth: 0.03, bevelEnabled: false }), colour, { p: [x, 1.8, 0.95] });
  cloth([[-0.24, 0], [0.24, 0], [0.27, -0.34], [0.05, -0.34], [0, -0.16], [-0.05, -0.34], [-0.27, -0.34]], "#fffaf0", -2.55);
  for (const [x, y] of [[-0.13, -0.1], [0.12, -0.12], [-0.15, -0.25], [0.16, -0.26]]) b.add(heart(0.01), "#ef5a48", { p: [-2.55 + x, 1.8 + y, 0.985], s: 0.13 });
  cloth([[-0.12, 0], [0.12, 0], [0.11, -0.7], [0.2, -0.78], [0.16, -0.84], [0.02, -0.8], [0, -0.7]], "#c9d6ea", -3.05);
  cloth([[-0.24, 0], [0.24, 0], [0.24, -0.3], [-0.24, -0.3]], "#2b3558", -3.6);
  b.add(slab(0.48, 0.05, 0.04, 0.005), "#ffe04a", { p: [-3.6, 1.62, 0.965] });

  // Shadow stand-in: walls, roof, chimney, washing
  const rough = new Build().add(slab(4, 3.6, 3, 0.02), WALL, { p: [0, 1.7, 0] }).add(slab(0.5, 1.4, 0.5, 0.02), WALL, { p: [1.15, 4, -0.5] }).add(slab(1.5, 0.5, 0.04, 0.01), WALL, { p: [-3.1, 1.55, 0.95] });
  for (const side of [-1, 1]) rough.add(slab(2.9, 0.14, 3.6, 0.02), WALL, { p: [side * 1.12, 3.1, 0], r: [0, 0, -side * slope] });
  return { solid: join(b.merge(), green.merge()), lights, rough };
}

/** What was hired, baked or wrapped for the day. Same axes as the island. */
export function buildDecor(plants: Plants) {
  const b = new Build();
  const lights = new Build();
  const extra = new Stamps();
  const random = seeded(63);

  // Chairs for the ceremony, a ribbon on each
  const chair = new Build();
  chair.add(slab(0.46, 0.06, 0.44, 0.02), "#fffaf0", { p: [0, 0.44, 0] }).add(slab(0.4, 0.05, 0.38, 0.02), "#f7b7c0", { p: [0, 0.485, 0] });
  for (const x of [-0.2, 0.2]) chair.add(slab(0.05, 0.98, 0.05, 0.015), "#efe2cc", { p: [x, 0.49, 0.2], r: [0.07, 0, 0], to: "#fffaf0" }).add(slab(0.05, 0.43, 0.05, 0.015), "#efe2cc", { p: [x, 0.22, -0.18] });
  for (const y of [0.68, 0.82, 0.95]) chair.add(slab(0.42, 0.06, 0.04, 0.015), "#fffaf0", { p: [0, y, 0.225] });
  const seat = chair.merge();
  const bow = new Build();
  for (const k of [-1, 1]) bow.add(new THREE.ConeGeometry(0.075, 0.17, 7), "#ffffff", { p: [k * 0.085, 0.84, 0.27], r: [0, 0, (k * Math.PI) / 2], s: [1, 1, 0.5] }).add(slab(0.05, 0.3, 0.02, 0.01), "#ffffff", { p: [k * 0.045, 0.68, 0.27], r: [0, 0, k * 0.18] });
  const ribbon = bow.merge();
  const chairs: [number, number, number][] = [[3.15, 0.5, 0.5], [3.85, 0.72, 0.5], [4.55, 0.95, 0.5], [3.45, 1.45, 0.5], [4.15, 1.68, 0.5]];
  chairs.forEach(([x, z, yaw], i) => extra.add(seat, x, 0, z, { yaw }).add(ribbon, x, 0, z, { yaw, tint: i % 2 ? "#ffb3c6" : "#8fd0c4" }));
  // Somebody's top hat is keeping a place, and somebody else has been put well apart.
  b.add(tube(0.13, 0.12, 0.22, 12), "#2d2f3a", { p: [3.85, 0.62, 0.7] }).add(tube(0.21, 0.21, 0.025, 14), "#2d2f3a", { p: [3.85, 0.52, 0.7] }).add(tube(0.133, 0.128, 0.05, 12), "#ef5a48", { p: [3.85, 0.56, 0.7] });

  // The cake. A small fireman is on his way up to the bride, by the book.
  const cake = { x: 2.95, z: -1.25 };
  const at = (x: number, y: number, z: number): THREE.Vector3Tuple => [cake.x + x, y, cake.z + z];
  b.add(tube(0.6, 0.6, 0.06, 22), "#fffaf0", { p: at(0, 0.66, 0) }).add(tube(0.61, 0.72, 0.62, 22), "#f3c3cd", { p: at(0, 0.33, 0), to: "#fff1f2" });
  for (let i = 0; i < 11; i++) b.add(orb(1), "#fffaf0", { p: at(Math.cos(i * 0.571) * 0.6, 0.6, Math.sin(i * 0.571) * 0.6), s: [0.17, 0.075, 0.05], r: [0, Math.PI / 2 - i * 0.571, 0] });
  for (const [y, r, h, c] of [[0.83, 0.42, 0.28, "#fffdf6"], [1.09, 0.31, 0.26, "#ffd9e0"], [1.33, 0.2, 0.24, "#fffdf6"]] as [number, number, number, string][]) {
    b.add(tube(r, r, h, 20), c, { p: at(0, y, 0), to: "#ffffff" });
    for (let i = 0; i < Math.round(r * 34); i++) b.add(orb(0), "#ffffff", { p: at(Math.cos((i / Math.round(r * 34)) * 6.283) * r, y - h / 2 + 0.03, Math.sin((i / Math.round(r * 34)) * 6.283) * r), s: 0.04 });
  }
  for (const [x, y, z] of [[0.3, 0.99, 0.18], [0.36, 1, 0.05], [-0.26, 1.23, 0.1], [-0.2, 1.24, 0.19], [-0.36, 0.99, 0.16]]) b.add(orb(1), "#f0593e", { p: at(x, y, z), s: 0.055, to: "#ff9b86" });
  b.add(new THREE.ConeGeometry(0.075, 0.17, 10), "#fffdf8", { p: at(0.03, 1.53, 0) }).add(orb(1), "#efc09a", { p: at(0.03, 1.65, 0), s: 0.055 }).add(orb(1), "#2a1d1c", { p: at(0.03, 1.665, -0.015), s: [0.06, 0.055, 0.055] });
  for (const x of [-0.05, 0.05]) b.add(slab(0.02, 0.86, 0.02, 0.005), "#a9713f", { p: at(-0.26 + x, 1.1, 0.36), r: [-0.42, 0, 0] });
  for (let i = 0; i < 6; i++) b.add(slab(0.1, 0.015, 0.02, 0.005), "#a9713f", { p: at(-0.26, 0.78 + i * 0.13, 0.505 - i * 0.058) });
  b.add(orb(1), "#2b3558", { p: at(-0.26, 1.16, 0.4), s: [0.05, 0.075, 0.045] }).add(orb(1), "#f8d0b0", { p: at(-0.26, 1.27, 0.37), s: 0.05 }).add(orb(1), "#f0bd3a", { p: at(-0.26, 1.3, 0.365), s: [0.065, 0.045, 0.065] });

  // The bar, already in use
  const bar = { x: 5.15, z: -1.5, turn: -0.42 };
  const counter = new Build();
  for (let i = 0; i < 8; i++) counter.add(slab(0.22, 0.86, 0.1, 0.03), i % 2 ? "#b9794b" : "#a96a40", { p: [-0.77 + i * 0.22, 0.43, 0.24], to: i % 2 ? "#cf9264" : "#bd8052" });
  counter.add(slab(1.7, 0.84, 0.44, 0.04), "#8a5534", { p: [0, 0.42, 0] }).add(slab(1.98, 0.09, 0.72, 0.035), "#fff3da", { p: [0, 0.9, 0] });
  for (const x of [-0.92, 0.92]) counter.add(tube(0.04, 0.045, 2.15, 7), "#8f5c38", { p: [x, 1.07, -0.24], to: "#b07a50" });
  // Striped awning
  for (let i = 0; i < 9; i++) counter.add(slab(0.232, 0.05, 1.02, 0.02), i % 2 ? "#fffaf0" : "#ef6a55", { p: [-0.93 + i * 0.2325, 2.2, 0.08], r: [0.3, 0, 0] }).add(orb(1), i % 2 ? "#fffaf0" : "#ef6a55", { p: [-0.93 + i * 0.2325, 2.03, 0.57], s: [0.116, 0.1, 0.03] });
  for (const [x, z, c] of [[-0.66, -0.05, "#2f7a4f"], [-0.48, 0.06, "#2f7a4f"], [-0.3, -0.08, "#7c3344"], [0.56, -0.06, "#2f7a4f"]] as [number, number, string][]) counter.add(tube(0.07, 0.07, 0.26, 8), c, { p: [x, 1.07, z] }).add(tube(0.025, 0.06, 0.12, 8), c, { p: [x, 1.26, z] }).add(tube(0.03, 0.03, 0.09, 6), "#f5cf52", { p: [x, 1.35, z] }).add(tube(0.073, 0.073, 0.1, 8), "#fff6e6", { p: [x, 1.06, z] });
  for (const x of [0, 0.16, 0.32]) counter.add(tube(0.05, 0.03, 0.15, 7), "#ffe08a", { p: [x, 1.1, 0.12], to: "#fff3c4" }).add(tube(0.035, 0.035, 0.05, 6), "#ffffff", { p: [x, 0.97, 0.12] });
  // One is asleep under it.
  counter.add(orb(2), "#3a2a22", { p: [0.62, 0.07, 0.62], s: [0.09, 0.075, 0.17], r: [0, 0.3, 0] }).add(orb(2), "#3a2a22", { p: [0.42, 0.07, 0.6], s: [0.09, 0.075, 0.17], r: [0, -0.35, 0] });
  extra.add(counter.merge(), bar.x, 0, bar.z, { yaw: bar.turn });

  // Wedding list: three toasters, one of which has given up on its wrapping
  const gift = (x: number, z: number, w: number, h: number, y: number, paper: string, tie: string, yaw = 0) => {
    const g = new Build().add(slab(w, h, w, 0.03), paper, { p: [0, h / 2, 0] }).add(slab(w * 1.03, h * 1.01, w * 0.16, 0.01), tie, { p: [0, h / 2, 0] }).add(slab(w * 0.16, h * 1.01, w * 1.03, 0.01), tie, { p: [0, h / 2, 0] });
    for (const k of [-1, 1]) g.add(orb(1), tie, { p: [k * w * 0.16, h + 0.04, 0], s: [w * 0.18, w * 0.09, w * 0.1], r: [0, 0, k * 0.4] });
    extra.add(g.merge(), x, y, z, { yaw });
  };
  const list = { x: -3.05, z: -6.35 };
  gift(list.x, list.z, 0.56, 0.42, 0, "#64b3a7", "#fff3da", 0.2);
  gift(list.x + 0.02, list.z, 0.4, 0.28, 0.42, "#f7a9b8", "#ffffff", -0.3);
  gift(list.x + 0.5, list.z + 0.16, 0.34, 0.24, 0, "#ffd24a", "#ef5a48", 0.5);
  b.add(slab(0.34, 0.24, 0.2, 0.06), "#aeb8c4", { p: [list.x - 0.42, 0.13, list.z + 0.34], r: [0, 0.5, 0], to: "#e6ebf0" });
  for (const k of [-0.05, 0.05]) b.add(slab(0.2, 0.12, 0.04, 0.015), "#d9a05c", { p: [list.x - 0.42 + k * 0.5, 0.27, list.z + 0.34 + k], r: [0, 0.5, 0], to: "#f0c890" });

  // Lanterns that lead up the path
  const lanterns: THREE.Vector3Tuple[] = [];
  const lantern = (x: number, z: number, h = 0.62) => {
    b.add(tube(0.028, 0.035, h, 5), "#7a5238", { p: [x, h / 2, z] }).add(tube(0.02, 0.125, 0.09, 6), "#3f4a5c", { p: [x, h + 0.26, z] }).add(tube(0.1, 0.08, 0.04, 6), "#3f4a5c", { p: [x, h + 0.02, z] });
    lights.add(tube(0.095, 0.08, 0.18, 6), "#ffd98a", { p: [x, h + 0.13, z], to: "#fff0bf" });
    lanterns.push([x, h + 0.14, z]);
  };
  for (const [x, z] of [[1.25, 6.2], [-1.3, 2.6], [-3.55, -5.2], [3.2, -5.05]]) lantern(x, z);

  // Confetti left on the grass by a rehearsal
  for (let i = 0; i < 12; i++) {
    const a = random() * 6.283;
    const r = 0.5 + random() * 1.3;
    extra.add(plants.petal, Math.cos(a) * r, 0.005, -1.9 + Math.sin(a) * r * 0.7, { yaw: random() * 6, s: 0.6 + random() * 0.5, tint: ["#ffb3c6", "#ffffff", "#ff8fa8"][i % 3] });
  }
  const rough = new Build().add(tube(0.6, 0.66, 0.66, 9), "#fff", { p: at(0, 0.33, 0) }).add(tube(0.18, 0.4, 0.8, 8), "#fff", { p: at(0, 1.05, 0) });
  rough.add(slab(1.8, 0.86, 0.5, 0.02), "#fff", { p: [bar.x, 0.45, bar.z], r: [0, bar.turn, 0] }).add(slab(2, 0.05, 1, 0.02), "#fff", { p: [bar.x, 2.2, bar.z], r: [0, bar.turn, 0] }).add(slab(0.5, 0.66, 0.5, 0.02), "#fff", { p: [list.x, 0.34, list.z] });
  for (const [x, z, yaw] of chairs) rough.add(slab(0.44, 0.05, 0.42, 0.02), "#fff", { p: [x, 0.44, z], r: [0, yaw, 0] }).add(slab(0.4, 0.5, 0.04, 0.01), "#fff", { p: [x + Math.sin(yaw) * 0.2, 0.72, z + Math.cos(yaw) * 0.2], r: [0, yaw, 0] });
  for (const [x, y, z] of lanterns) rough.add(tube(0.03, 0.03, y, 3), "#fff", { p: [x, y / 2, z] }).add(orb(0), "#fff", { p: [x, y, z], s: 0.11 });
  return { solid: join(b.merge(), extra.merge()), lights, lanterns, bar, cake, rough };
}

/** Flags and bulbs from one point to another. */
export function garland(lights: Build, a: THREE.Vector3Tuple, z: THREE.Vector3Tuple, sag: number, count: number, flags = true) {
  const points = hang(a, z, sag, count);
  const bulbs: THREE.Vector3Tuple[] = [];
  const colours = ["#ff7f8f", "#ffd24a", "#64c3b8", "#fffaf0", "#c58bf0"];
  const cloth: number[] = [];
  const paint: number[] = [];
  const index: number[] = [];
  const c = new THREE.Color();
  points.forEach((p, i) => {
    if (i === 0 || i === count) return;
    if (!flags || i % 2) {
      lights.add(orb(1), "#ffe48a", { p: [p[0], p[1] - 0.07, p[2]], s: 0.062 });
      bulbs.push([p[0], p[1] - 0.07, p[2]]);
      return;
    }
    // A pennant that follows the string, both sides painted.
    const n = points[i + 1];
    const [dx, dy, dz] = [0, 1, 2].map((k) => (n[k] - p[k]) * 0.36);
    const s = cloth.length / 3;
    cloth.push(p[0] - dx, p[1] - dy, p[2] - dz, p[0] + dx, p[1] + dy, p[2] + dz, p[0] + 0.02, p[1] - 0.27, p[2] + 0.03);
    c.set(colours[(i / 2) % 5]);
    for (let k = 0; k < 3; k++) paint.push(c.r, c.g, c.b);
    index.push(s, s + 1, s + 2, s, s + 2, s + 1);
  });
  const parts = [rope(points, 0.013, "#fff3da")];
  if (cloth.length) parts.push(shape(cloth, cloth.map((_, i) => (i % 3 === 1 ? 0.55 : i % 3 ? 0.83 : 0)), paint, index));
  return { cloth: join(...parts), bulbs };
}
