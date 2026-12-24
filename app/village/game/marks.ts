import * as THREE from "three";
import { bent } from "./kit";
import { groundY, paved } from "./village";

const PRINTS = 36;

/** Footprints on sand and dirt, and the ring that answers a tap. */
export function createMarks(parent: THREE.Object3D) {
  const sole = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
  const flat = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const prints = new THREE.InstancedMesh(sole, bent(new THREE.MeshBasicMaterial({ color: "#b98f4e", opacity: 0.42, ...flat })), PRINTS);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 1, 32).rotateX(-Math.PI / 2), bent(new THREE.MeshBasicMaterial({ color: "#ffffff", ...flat })));
  prints.frustumCulled = ring.frustumCulled = false;
  parent.add(prints, ring);
  const list = Array.from({ length: PRINTS }, () => ({ x: 0, y: 0, z: 0, a: 0, age: 99 }));
  const matrix = new THREE.Matrix4();
  const turn = new THREE.Matrix4();
  for (let i = 0; i < PRINTS; i++) prints.setMatrixAt(i, matrix.makeScale(0, 0, 0));
  let next = 0;
  let fresh = 0;
  let tapped = 1;
  ring.visible = false;
  return {
    /** Returns true when the foot landed on something loose enough to mark. */
    print(x: number, z: number, a: number) {
      if (!paved(x, z)) return false;
      Object.assign(list[next++ % PRINTS], { x, y: groundY(x, z) + 0.012, z, a, age: 0 });
      fresh = 5;
      return true;
    },
    tap(x: number, z: number) {
      ring.position.set(x, groundY(x, z) + 0.03, z);
      tapped = 0;
    },
    update(dt: number) {
      if (tapped < 1) {
        tapped = Math.min(1, tapped + dt * 2.2);
        ring.visible = tapped < 1;
        ring.scale.setScalar(0.18 + (1 - (1 - tapped) ** 3) * 0.34);
        ring.material.opacity = (1 - tapped) * 0.9;
      }
      if (fresh <= 0) return;
      fresh -= dt;
      list.forEach((p, i) => {
        if (p.age > 5) return;
        p.age += dt;
        const s = Math.max(0, Math.min(1, (4.6 - p.age) / 1.6));
        matrix.makeRotationY(p.a).multiply(turn.makeScale(0.075 * s, 1, 0.115 * s)).setPosition(p.x, p.y, p.z);
        prints.setMatrixAt(i, matrix);
      });
      prints.instanceMatrix.needsUpdate = true;
    },
  };
}
