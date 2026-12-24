import * as THREE from "three";
import { Build, glslColour, uniforms } from "./kit";
import { clump, join, orb, slab, Stamps } from "./shapes";

/**
 * The edge of the world: sky, mountains, islets and sails. The ground bends away from the camera,
 * so anything really placed out there would sink. Instead the line where the sea ends is worked out
 * for every picture, and all of this rides on it.
 */
const line = { value: new THREE.Vector2() };

export const SKY = /* glsl */ `
uniform float uNight;
/** Colour of the sky, h radians above the horizon. */
vec3 heaven(float h) {
  vec3 day = mix(mix(${glslColour("#f6f3dd")}, ${glslColour("#c2ebf3")}, smoothstep(0., .1, h)), ${glslColour("#74c9ef")}, smoothstep(.06, .36, h));
  vec3 dusk = mix(mix(${glslColour("#ffb877")}, ${glslColour("#f08a9c")}, smoothstep(0., .09, h)), ${glslColour("#6f6cc0")}, smoothstep(.05, .3, h));
  vec3 dark = mix(mix(${glslColour("#e58f94")}, ${glslColour("#6b5aa8")}, smoothstep(0., .08, h)), mix(${glslColour("#333a84")}, ${glslColour("#141c4a")}, smoothstep(.1, .36, h)), smoothstep(.03, .15, h));
  return mix(mix(day, dusk, smoothstep(.15, .5, uNight)), dark, smoothstep(.5, .95, uNight));
}`;

function buildSky(night: THREE.IUniform) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthWrite: false,
      uniforms: { uNight: night, uTime: uniforms.uTime, uLine: line, uLens: { value: new THREE.Matrix4() }, uTurn: { value: new THREE.Matrix4() } },
      vertexShader: "uniform mat4 uLens; uniform mat4 uTurn; varying vec3 vRay; void main() { vec4 v = uLens * vec4(position.xy, 1., 1.); vRay = mat3(uTurn) * (v.xyz / v.w); gl_Position = vec4(position.xy, 1., 1.); }",
      fragmentShader: /* glsl */ `
        uniform float uTime; uniform vec2 uLine; varying vec3 vRay;
        ${SKY}
        float ridge(float a, float k) { return sin(a * k) * .5 + sin(a * k * 2.3 + 1.7) * .3 + sin(a * k * 5.1 + .6) * .14 + abs(sin(a * k * 3.7)) * .3; }
        void main() {
          float a = atan(vRay.x, -vRay.z);
          float h = atan(vRay.y, length(vRay.xz)) + atan(uLine.y);
          vec3 col = heaven(h);
          float soft = fwidth(h) * 1.2;
          // Sun by day, moon by night, over the same point.
          vec2 disc = vec2(a - .07, h - .175);
          float far = length(disc);
          col += mix(${glslColour("#fff1c4")} * .3, ${glslColour("#c9b8ff")} * .3, uNight) * exp(-far * 13.);
          float moon = 1. - smoothstep(.0235, .0245 + soft, far);
          float crater = (1. - smoothstep(.004, .007, length(disc - vec2(-.007, .006)))) + (1. - smoothstep(.003, .005, length(disc - vec2(.008, -.004))));
          col = mix(col, ${glslColour("#fff6da")} * (1. - crater * .09), moon * smoothstep(.45, .8, uNight));
          vec2 g = vec2(a, h) * 46.; vec2 cell = floor(g);
          float r = fract(sin(dot(cell, vec2(41.3, 17.7))) * 9137.);
          float star = (1. - smoothstep(.02, .075 + r * .04, length(fract(g) - .5 - (r - .5) * .6))) * step(.72, r) * (.6 + .4 * sin(uTime * (1. + r * 2.) + r * 40.));
          col += star * smoothstep(.55, 1., uNight) * smoothstep(.05, .16, h) * (1. - moon);
          // Three ranges, each closer one a little darker, all of them standing in mist.
          vec3 mist = heaven(.012);
          for (int i = 0; i < 3; i++) {
            float n = float(i);
            float top = (.05 - n * .0145) + ridge(a + n * 1.9, 9. + n * 5.) * (.017 - n * .0045);
            vec3 rock = mix(mix(${glslColour("#a9d3ea")}, ${glslColour("#86bfcf")}, n * .5), mix(${glslColour("#7a62a8")}, ${glslColour("#3b3a78")}, n * .5), smoothstep(.2, .9, uNight));
            float snow = i == 0 ? smoothstep(top - .016, top - .006, h + sin(a * 190.) * .002) * .55 : 0.;
            rock = mix(rock, mix(vec3(1.), ${glslColour("#c9a9d8")}, uNight), snow);
            rock = mix(mist, rock, smoothstep(-.012, .04, h) * .8 + .12);
            col = mix(rock, col, smoothstep(top - soft, top + soft, h));
          }
          gl_FragColor = vec4(col, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  // Last of the solid things, so it only paints what is still empty.
  mesh.renderOrder = 9;
  const { uLens, uTurn } = mesh.material.uniforms;
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    uLens.value.copy(camera.projectionMatrixInverse);
    uTurn.value.copy(camera.matrixWorld);
  };
  return mesh;
}

/** Marks a shape as something that lights up in the evening. */
const lit = (g: THREE.BufferGeometry) => {
  const colour = g.attributes.color.array;
  for (let i = 0; i < colour.length; i++) colour[i] = colour[i] * 2 + 1;
  return g;
};
const tube = (a: number, b: number, h: number, n = 10) => new THREE.CylinderGeometry(a, b, h, n);

function buildIslets(night: THREE.IUniform) {
  const parts: THREE.BufferGeometry[] = [];
  /** Everything in it moves together, at this speed, and comes back round the other side. */
  const put = (g: THREE.BufferGeometry, x: number, z: number, s = 1, drift = 0) => {
    const placed = g.clone().scale(s, s, s).translate(x, 0, z);
    const ride = new Float32Array(g.attributes.position.count * 2);
    for (let i = 0; i < ride.length; i += 2) ride.set([drift, x], i);
    placed.setAttribute("aRide", new THREE.BufferAttribute(ride, 2));
    parts.push(placed);
  };
  const mound = (blobs: [number, number, number, number][], detail = 3) => clump(blobs, { detail, low: "#74bd63", high: "#b0df80", dark: "#4d9a63", core: [0, 0.1, 0], flat: -0.1 });
  const sand = (r: number, x = 0) => new Build().add(tube(r, r * 1.12, 0.22, 18), "#e9d296", { p: [x, 0, 0], to: "#fbeec0" }).merge();
  const round = new Build().add(orb(1), "#3d9a52", { p: [0, 0.4, 0], s: [0.6, 0.62, 0.6], to: "#97db70" }).merge();
  const fir = new Build().add(new THREE.ConeGeometry(0.8, 1.5, 7), "#22705a", { p: [0, 0.8, 0], to: "#46a27a" }).add(new THREE.ConeGeometry(0.58, 1.4, 7), "#2f8a68", { p: [0, 1.7, 0], to: "#7ccf8b" }).merge();
  const wood = (list: [number, number, number, number][]) => {
    const s = new Stamps();
    list.forEach(([x, y, z, size], i) => s.add(i % 3 ? round : fir, x, y, z, { s: size, yaw: i }));
    return s.merge();
  };

  // The lighthouse
  const tower = new Build();
  for (let i = 0; i < 5; i++) tower.add(tube(0.3 - i * 0.032, 0.332 - i * 0.032, 0.52, 12), i % 2 ? "#ef5a48" : "#fffaf0", { p: [0, 1.25 + i * 0.52, 0] });
  tower.add(tube(0.3, 0.26, 0.09, 12), "#fffaf0", { p: [0, 3.64, 0] }).add(tube(0.02, 0.24, 0.3, 12), "#ef5a48", { p: [0, 4.13, 0] }).add(slab(0.7, 0.44, 0.5), "#fff3da", { p: [0.55, 1.1, 0.1] }).add(tube(0, 0.52, 0.34, 4), "#e8604c", { p: [0.55, 1.48, 0.1], r: [0, 0.78, 0] });
  const lamp = lit(new Build().add(tube(0.15, 0.15, 0.32, 10), "#ffe48a", { p: [0, 3.83, 0] }).merge());
  put(join(sand(2.1), mound([[0, 0.1, 0, 1.15], [-0.9, 0, 0.1, 0.8], [1, 0, 0.1, 0.75]]), tower.merge(), lamp, wood([[-1.1, 0.7, 0.1, 0.34], [-0.75, 0.7, 0.5, 0.4], [1.2, 0.55, 0.3, 0.42], [-1.5, 0.35, 0.2, 0.24]])), 7.2, -48, 0.86);

  // A village across the water, with its own steeple
  const town = new Build();
  const windows = new Build();
  for (const [x, y, z, w, h, roof] of [[-1.9, 0.62, 0.5, 0.62, 0.5, "#e8604c"], [-1.1, 0.95, 0.2, 0.6, 0.6, "#d98a5a"], [0.75, 1, 0.1, 0.7, 0.56, "#e8604c"], [1.55, 0.72, 0.45, 0.6, 0.46, "#c9614f"], [-0.35, 0.72, 0.9, 0.62, 0.5, "#e8604c"], [2.3, 0.42, 0.4, 0.5, 0.42, "#d98a5a"]] as [number, number, number, number, number, string][]) {
    town.add(slab(w, h, 0.5, 0.02), "#e9d8bd", { p: [x, y + h / 2, z], to: "#fff6e4" }).add(tube(0, w * 0.82, 0.34, 4), roof, { p: [x, y + h + 0.16, z], r: [0, 0.785, 0], s: [1, 1, 0.8] });
    for (const k of [-0.14, 0.14]) windows.add(slab(0.1, 0.14, 0.03, 0.005), "#ffdf85", { p: [x + k, y + h * 0.55, z + 0.25] });
  }
  town.add(slab(0.42, 1.5, 0.42, 0.02), "#fff6e4", { p: [0.15, 1.7, 0] }).add(tube(0, 0.32, 0.85, 4), "#7a86a8", { p: [0.15, 2.85, 0], r: [0, 0.785, 0] });
  put(join(sand(3.3), mound([[0, 0, 0, 1.25], [-1.6, -0.1, 0.1, 0.95], [1.5, -0.1, 0, 1]]), town.merge(), lit(windows.merge()), wood([[-2.6, 0.2, 0.4, 0.5], [2.9, 0.1, 0.5, 0.4], [0.3, 0.9, 0.8, 0.4], [-1.5, 0.4, 0.95, 0.4]])), -8.6, -60, 0.95);

  // Chalk cliffs with an arch and a needle, for anyone who has been to Étretat
  const cliff = new THREE.Shape().moveTo(-3.4, -0.2).lineTo(-3.4, 1.7).lineTo(-1.4, 1.95).quadraticCurveTo(0.2, 2.05, 0.6, 1.5).quadraticCurveTo(0.95, 0.8, 1, -0.2).lineTo(0.55, -0.2).quadraticCurveTo(0.45, 1, 0, 1.05).quadraticCurveTo(-0.45, 1, -0.5, -0.2);
  const chalk = new Build()
    .add(new THREE.ExtrudeGeometry(cliff, { depth: 0.7, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.08, bevelSegments: 1, curveSegments: 5 }), "#d9cdb4", { to: "#fffaf0" })
    .add(tube(0.03, 0.34, 1.55, 7), "#d9cdb4", { p: [1.75, 0.6, 0.3], to: "#fffdf6" });
  for (let i = 0; i < 3; i++) chalk.add(slab(2.2 - i * 0.2, 0.03, 0.82, 0.01), "#d3c6ab", { p: [-2.2 + i * 0.1, 0.5 + i * 0.42, 0.36] });
  put(join(chalk.merge(), clump([[-2.6, 1.72, 0.35, 0.5], [-1.7, 1.8, 0.35, 0.52], [-0.8, 1.84, 0.35, 0.42], [-3.2, 1.62, 0.35, 0.4]], { detail: 3, low: "#6fb95f", high: "#aede7d", dark: "#4d9a63", core: [-1.8, 1.8, 0.35], flat: 1.6 })), 1.2, -72, 1.15);
  put(join(sand(1.4), mound([[0, -0.1, 0, 0.8], [0.6, -0.2, 0, 0.6]], 2), wood([[0.1, 0.6, 0, 0.5], [-0.5, 0.35, 0.2, 0.42], [0.6, 0.3, 0.1, 0.4]])), 15, -55, 1);
  put(join(sand(1.8), mound([[0, -0.1, 0, 1], [-0.8, -0.2, 0, 0.7]], 2), wood([[0.1, 0.8, 0, 0.6], [-0.7, 0.4, 0.2, 0.5], [0.7, 0.4, 0.1, 0.42], [-1, 0.3, 0.3, 0.4]])), -19, -50, 1);

  const boat = (hull: string, sail: string) => {
    const b = new Build().add(orb(1), hull, { p: [0, 0.05, 0], s: [0.62, 0.2, 0.22] }).add(tube(0.02, 0.02, 1.6, 4), "#8a5b3c", { p: [0.05, 0.9, 0] });
    for (const [side, w, h] of [[1, 0.72, 1.35], [-1, 0.42, 1.05]]) b.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(w * side, 0.05), new THREE.Vector2(0, h)]), { depth: 0.03, bevelEnabled: false }), sail, { p: [0.05 + side * 0.05, 0.3, 0] });
    return b.merge();
  };
  put(boat("#2f5d8a", "#fffaf0"), -3.4, -42, 0.8, 0.16);
  put(boat("#c9483a", "#ffe0a0"), 11, -52, 0.95, -0.12);
  put(boat("#2f8f88", "#ffd3dc"), 4, -58, 0.8, 0.1);
  put(boat("#8a5b3c", "#fffaf0"), -22, -46, 0.9, 0.14);

  // Something in the bay has heard there was a buffet. It dressed for the occasion.
  const beast = new Build();
  const neck = new THREE.CatmullRomCurve3([[0.9, -0.2, 0], [1.05, 0.55, 0], [1.3, 1.1, 0], [1.62, 1.15, 0]].map((p) => new THREE.Vector3(...(p as THREE.Vector3Tuple))));
  beast.add(new THREE.TubeGeometry(neck, 8, 0.15, 7), "#3f8f88", { to: "#6cc0ad" }).add(orb(2), "#6cc0ad", { p: [1.72, 1.16, 0], s: [0.3, 0.19, 0.2] });
  for (const [x, s] of [[0.1, 0.42], [-0.75, 0.32], [-1.4, 0.2]]) beast.add(orb(2), "#3f8f88", { p: [x, 0.02, 0], s: [s, s * 0.95, 0.22], to: "#6cc0ad" });
  beast.add(tube(0.15, 0.14, 0.3, 10), "#2d2f3a", { p: [1.62, 1.47, 0] }).add(tube(0.25, 0.25, 0.03, 12), "#2d2f3a", { p: [1.62, 1.33, 0] }).add(tube(0.155, 0.155, 0.06, 10), "#ef5a48", { p: [1.62, 1.38, 0] });
  put(beast.merge(), -14, -64, 1.05, 0.09);

  const mesh = new THREE.Mesh(
    join(...parts),
    new THREE.ShaderMaterial({
      vertexColors: true,
      uniforms: { uNight: night, uTime: uniforms.uTime, uLine: line },
      vertexShader: /* glsl */ `
        uniform vec2 uLine; uniform float uTime; uniform float uNight; attribute vec2 aRide; varying vec3 vCol; varying float vFar; varying float vLit;
        void main() {
          vec3 w = (modelMatrix * vec4(position, 1.)).xyz;
          w.x += mod(aRide.y + uTime * aRide.x + 36., 72.) - 36. - aRide.y;
          w.y += uLine.x + uLine.y * w.z + (aRide.x == 0. ? 0. : sin(uTime * 1.3 + aRide.y) * .05);
          vLit = step(1., min(color.r, min(color.g, color.b)));
          float sun = .62 + .5 * max(0., dot(normalize(normal), normalize(vec3(-.45, .75, .5))));
          vCol = mix(color * sun, (color - 1.) * .5 * mix(.75, 1.5, uNight) * (1. - .12 * sin(uTime * 2.4) * uNight), vLit);
          vFar = smoothstep(45., 105., distance(w, cameraPosition));
          gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vCol; varying float vFar; varying float vLit;
        ${SKY}
        void main() {
          vec3 col = mix(vCol, vCol * vec3(.2, .23, .5) + vec3(.025, .02, .06), uNight * (1. - vLit));
          gl_FragColor = vec4(mix(col, heaven(.03), (.16 + vFar * .5) * (1. - vLit * .8)), 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}

export function buildHorizon(night: THREE.IUniform) {
  const group = new THREE.Group();
  const sky = buildSky(night);
  const islets = buildIslets(night);
  group.add(islets, sky);
  /** Finds where the curved sea meets the sky: a straight sight line that just touches the curve. */
  islets.onBeforeRender = (_renderer, _scene, camera) => {
    const { y, z } = camera.position;
    const bend = Math.max(1e-5, uniforms.uBend.value);
    const before = z - uniforms.uFocusZ.value + 1;
    const slope = 2 * bend * (Math.sqrt(before * before + Math.max(0, y + 0.3) / bend) - before);
    line.value.set(y - slope * z - 0.12, slope);
  };
  return group;
}
