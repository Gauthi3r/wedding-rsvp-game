import * as THREE from "three";
import { air, BEND_GLSL, uniforms } from "../../../kit";
import { HALO } from "./clouds-tools";

/** `twinkle` above 0 makes a spark that comes and goes; `forward` brings the light in front of what it stands on. */
export type Light = { p: THREE.Vector3Tuple; colour: string; size: number; power?: number; twinkle?: number; forward?: number };

function lights(list: Light[], vertexShader: string, fragmentShader: string) {
  const n = list.length;
  const [position, corner, lamp, tone] = [3, 2, 4, 3].map((size) => new Float32Array(n * 4 * size));
  const index = new Uint32Array(n * 6);
  const c = new THREE.Color();
  list.forEach(({ p, colour, size, power = 1, twinkle = 0, forward = 0.5 }, i) => {
    c.set(colour);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((at, k) => {
      const v = i * 4 + k;
      position.set(p, v * 3);
      corner.set(at, v * 2);
      lamp.set([size, forward, power, twinkle], v * 4);
      tone.set([c.r, c.g, c.b], v * 3);
    });
    index.set([0, 1, 2, 0, 2, 3].map((k) => i * 4 + k), i * 6);
  });
  const g = new THREE.BufferGeometry();
  g.setIndex(new THREE.BufferAttribute(index, 1));
  for (const [name, array, size] of [["position", position, 3], ["corner", corner, 2], ["lamp", lamp, 4], ["tone", tone, 3]] as const) g.setAttribute(name, new THREE.BufferAttribute(array, size));
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...uniforms, ...air }, vertexShader, fragmentShader }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  return mesh;
}
/** Every lamp of a whole region in one draw. */
export const halos = (list: Light[]) => lights(list, HALO.vertex(BEND_GLSL), HALO.fragment);
/** The same in the water. Heights count from the water, and `forward` is how long the strokes are. */
export const mirrored = (list: Light[]) => lights(list, HALO.water(BEND_GLSL), HALO.ripple);

/** Two long rays from the top of a tower, to be turned. */
export function rays(length: number, wide: number, colour: string) {
  const g = new THREE.BufferGeometry();
  const [position, corner, index]: number[][] = [[], [], []];
  for (const way of [1, -1]) {
    for (const [x, y] of [[1, 0], [0, 1]]) {
      const k = position.length / 3;
      for (const [t, s] of [[0, -1], [1, -1], [1, 1], [0, 1]]) {
        const w = (0.12 + t * wide) * s;
        position.push(t ? way * length : 0, w * y, w * x);
        corner.push(t, s);
      }
      index.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
  }
  g.setIndex(index);
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("corner", new THREE.Float32BufferAttribute(corner, 2));
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { ...uniforms, uTone: { value: new THREE.Color(colour) } },
      vertexShader: `${BEND_GLSL} attribute vec2 corner; varying vec2 vC; void main() { vC = corner; gl_Position = projectionMatrix * viewMatrix * vec4(bendWorld((modelMatrix * vec4(position, 1.)).xyz), 1.); }`,
      fragmentShader: `uniform vec3 uTone; varying vec2 vC; void main() { float k = 1. - abs(vC.y); gl_FragColor = vec4(uTone * k * k * pow(1. - vC.x, 1.5) * .42, 1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}
