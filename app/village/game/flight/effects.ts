import * as THREE from "three";
import { soft } from "./scenery";

const POINTS = 26;
const EVERY = 0.028;

/** Two ribbons of mist from the tips of the wings: they show up in bends and at speed. */
export function createEffects(parent: THREE.Object3D, calm: boolean) {
  const TIPS = [-1.68, 1.68];
  const position = new THREE.BufferAttribute(new Float32Array(2 * POINTS * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const colour = new THREE.BufferAttribute(new Float32Array(2 * POINTS * 2 * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const index: number[] = [];
  for (let tip = 0; tip < 2; tip++) for (let i = 0; i < POINTS - 1; i++) {
    const a = (tip * POINTS + i) * 2;
    index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geometry = new THREE.BufferGeometry().setIndex(index);
  geometry.setAttribute("position", position);
  geometry.setAttribute("color", colour);
  const mesh = new THREE.Mesh(geometry, soft);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  parent.add(mesh);

  /** Newest first: where each tip was, and how much mist it left. */
  const trail = TIPS.map(() => Array.from({ length: POINTS }, () => ({ at: new THREE.Vector3(), mist: 0 })));
  const tip = new THREE.Vector3();
  const white = new THREE.Color("#ffffff");
  const gold = new THREE.Color("#ffd75e");
  const tone = new THREE.Color();
  let wait = 0;
  let fresh = true;
  return {
    /** Forget where the plane was, before it jumps somewhere else. */
    clear() {
      fresh = true;
    },
    update(dt: number, plane: THREE.Object3D, mist: number, turbo: number) {
      plane.updateMatrix();
      wait += dt;
      const step = wait > EVERY;
      if (step) wait = 0;
      tone.copy(white).lerp(gold, turbo);
      trail.forEach((points, side) => {
        tip.set(TIPS[side], -0.12, 0.3).applyMatrix4(plane.matrix);
        if (fresh) points.forEach((p) => {
          p.at.copy(tip);
          p.mist = 0;
        });
        if (step) {
          const last = points.pop()!;
          last.at.copy(points[0].at);
          last.mist = points[0].mist;
          points.unshift(last);
        }
        points[0].at.copy(tip);
        points[0].mist = mist * (calm ? 0.4 : 1);
        points.forEach((p, i) => {
          const n = (side * POINTS + i) * 2;
          const age = i / (POINTS - 1);
          const wide = 0.025 + age * 0.07;
          for (const k of [0, 1]) {
            position.setXYZ(n + k, p.at.x, p.at.y + (k ? wide : -wide), p.at.z);
            colour.setXYZW(n + k, tone.r, tone.g, tone.b, p.mist * (1 - age) ** 1.5 * 0.75);
          }
        });
      });
      fresh = false;
      position.needsUpdate = colour.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
    },
  };
}
