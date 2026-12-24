import * as THREE from "three";
import { bent } from "./kit";

type Puff = { colour: THREE.Color; at: number[]; v: number[]; age: number; life: number; size: number; grow: number; fall: number; drag: number };
export type PuffOptions = { v?: number[]; life?: number; size?: number; grow?: number; fall?: number; drag?: number };

/** One pool of little balls for smoke, dust, water and petals: a single draw call. */
export class Puffs {
  readonly mesh: THREE.InstancedMesh;
  private readonly material = bent(new THREE.MeshLambertMaterial({ emissive: "#ffffff", emissiveIntensity: 0.12 }), { rim: 0.3 });
  private readonly list: (Puff | undefined)[];
  private next = 0;
  private alive = 0;
  private readonly matrix = new THREE.Matrix4();

  constructor(private readonly count = 220) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), this.material, count);
    this.mesh.frustumCulled = false;
    this.list = new Array(count).fill(undefined);
    // Makes room for the colours before the shader is prepared.
    this.mesh.setColorAt(count - 1, new THREE.Color());
    this.mesh.count = 0;
  }

  emit(colour: string, at: number[], { v = [0, 0, 0], life = 1, size = 0.2, grow = 0, fall = 0, drag = 0 }: PuffOptions = {}) {
    const i = this.next++ % this.count;
    this.alive = Math.max(this.alive, life);
    this.list[i] = { colour: new THREE.Color(colour), at: [...at], v: [...v], age: 0, life, size, grow, fall, drag };
  }

  /** A ring of puffs thrown outwards, for a landing or a surprise. */
  burst(colours: string[], [x, y, z]: number[], n: number, speed: number, options: PuffOptions = {}) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const s = speed * (0.6 + Math.random() * 0.6);
      this.emit(colours[i % colours.length], [x, y, z], { ...options, v: [Math.cos(a) * s, s * (0.35 + Math.random() * 0.75), Math.sin(a) * s] });
    }
  }

  update(dt: number) {
    // One frame more than the longest life, to clear the last ones away.
    if (this.alive < -0.1) return;
    this.alive -= dt;
    // The living are drawn first and the rest not at all: an empty sky costs nothing.
    let drawn = 0;
    this.list.forEach((p, i) => {
      if (!p) return;
      p.age += dt;
      const t = p.age / p.life;
      if (t >= 1) {
        this.list[i] = undefined;
        return;
      }
      p.v[1] -= p.fall * dt;
      for (let k = 0; k < 3; k++) {
        p.v[k] *= Math.exp(-p.drag * dt);
        p.at[k] += p.v[k] * dt;
      }
      const s = (p.size + p.grow * p.age) * Math.min(1, t * 9 + 0.3) * Math.min(1, (1 - t) * 2.6);
      this.matrix.makeScale(s, s, s).setPosition(p.at[0], p.at[1], p.at[2]);
      this.mesh.setMatrixAt(drawn, this.matrix);
      this.mesh.setColorAt(drawn++, p.colour);
    });
    this.mesh.count = drawn;
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = true;
  }
}
