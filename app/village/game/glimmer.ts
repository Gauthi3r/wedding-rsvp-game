import * as THREE from "three";
import { BEND_GLSL, uniforms } from "./kit";

type Spark = { at: THREE.Vector3Tuple; size: number; colour: string; roam?: number };

/** Soft light around every bulb and lantern, and fireflies: one draw, evenings only. */
export function buildGlimmer(sparks: Spark[], night: THREE.IUniform<number>) {
  const g = new THREE.BufferGeometry();
  const c = new THREE.Color();
  g.setAttribute("position", new THREE.Float32BufferAttribute(sparks.flatMap((s) => s.at), 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(sparks.flatMap((s) => c.set(s.colour).toArray()), 3));
  g.setAttribute("aSize", new THREE.Float32BufferAttribute(sparks.flatMap((s) => [s.size, s.roam ?? 0]), 2));
  const high = { value: 1 };
  const points = new THREE.Points(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: { ...uniforms, uNight: night, uHigh: high },
      vertexShader: /* glsl */ `
        ${BEND_GLSL}
        attribute vec2 aSize; uniform float uNight; uniform float uHigh; varying vec3 vCol;
        void main() {
          vec3 w = (modelMatrix * vec4(position, 1.)).xyz;
          float own = position.x * 7.3 + position.z * 3.1;
          w += aSize.y * vec3(sin(uTime * .5 + own), .45 * sin(uTime * .8 + own * 2.), cos(uTime * .43 + own * 1.4));
          // Fireflies blink; lamps only breathe.
          float shine = mix(.92 + .08 * sin(uTime * 2.1 + own), smoothstep(-.1, .8, sin(uTime * 1.6 + own * 5.)), step(.001, aSize.y));
          vCol = color * shine * smoothstep(.2, .9, uNight);
          vec4 eye = viewMatrix * vec4(bendWorld(w), 1.);
          // A touch forward, so a lamp does not cut its own light in half.
          eye.z += .25;
          gl_Position = projectionMatrix * eye;
          gl_PointSize = aSize.x * projectionMatrix[1][1] * uHigh / -eye.z;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol;
        void main() {
          float d = length(gl_PointCoord - .5) * 2.;
          float a = max(0., 1. - d);
          gl_FragColor = vec4(vCol * (a * a * a * .75 + smoothstep(.2, .0, d) * .35), 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  points.frustumCulled = false;
  const size = new THREE.Vector2();
  points.onBeforeRender = (renderer) => void (high.value = renderer.getDrawingBufferSize(size).y);
  return points;
}
