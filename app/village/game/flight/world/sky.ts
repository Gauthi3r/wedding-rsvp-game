import * as THREE from "three";
import { air, SKY_GLSL, uniforms } from "../../kit";
import type { Sky } from "./types";

const COLOURS = ["top", "mid", "low", "glow", "disc", "light", "fill", "ground", "shallow", "deep", "foam", "nearRidge", "farRidge"] as const;
const NUMBERS = ["size", "stars", "veil", "power", "fillPower", "hazeNear", "hazeFar"] as const;
const AROUND = 180;
const FAR = 300;

type Mixed = {
  colours: Record<(typeof COLOURS)[number], THREE.Color>;
  numbers: Record<(typeof NUMBERS)[number], number>;
  /** Directions, in the world. */
  sun: THREE.Vector3;
  light: THREE.Vector3;
  /** Heights of the far and near skyline, in degrees. */
  ridges: Float32Array;
};
const direction = (heading: number, bearing: number, height: number) => {
  const a = heading + THREE.MathUtils.degToRad(bearing);
  const up = THREE.MathUtils.degToRad(height);
  return new THREE.Vector3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up));
};
/** `heading` is the way the plane flies in the middle of the region, so that "ahead" means something. */
export function prepareSky(sky: Sky, heading: number): Mixed {
  const c = (hex: string) => new THREE.Color(hex);
  const ridges = new Float32Array(AROUND * 2);
  for (let i = 0; i < AROUND; i++) {
    ridges[i] = sky.skyline?.far(i / AROUND) ?? -4;
    ridges[AROUND + i] = sky.skyline?.near(i / AROUND) ?? -4;
  }
  return {
    colours: {
      top: c(sky.top), mid: c(sky.mid), low: c(sky.low), glow: c(sky.glow), disc: c(sky.sun.colour), light: c(sky.light.colour), fill: c(sky.fill.sky), ground: c(sky.fill.ground),
      shallow: c(sky.water.shallow), deep: c(sky.water.deep), foam: c(sky.water.foam), nearRidge: c(sky.skyline?.nearColour ?? sky.low), farRidge: c(sky.skyline?.farColour ?? sky.low),
    },
    numbers: { size: sky.sun.size, stars: sky.stars, veil: sky.veil, power: sky.light.power, fillPower: sky.fill.power, hazeNear: sky.haze[0], hazeFar: sky.haze[1] },
    sun: direction(heading, sky.sun.bearing, sky.sun.height),
    light: direction(heading, sky.light.bearing, sky.light.height),
    ridges,
  };
}

/** The sky dome and the far skyline. They travel with the camera and are drawn behind everything. */
export function createSky(parent: THREE.Object3D) {
  const own = { uDisc: { value: new THREE.Color() }, uSize: { value: 0 }, uStars: { value: 0 }, uVeil: { value: 0 }, uTime: { value: 0 }, uNoise: uniforms.uNoise };
  const group = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(FAR + 60, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { ...air, ...own },
      vertexShader: "varying vec3 vD; void main() { vD = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }",
      fragmentShader: /* glsl */ `
        ${SKY_GLSL}
        uniform vec3 uDisc; uniform float uSize; uniform float uStars; uniform float uVeil; uniform float uTime; uniform sampler2D uNoise; varying vec3 vD;
        float hash(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.7))) * 43758.5); }
        void main() {
          vec3 d = normalize(vD);
          vec3 c = skyTone(d);
          if (uStars > 0. && d.y > -.05) {
            vec3 q = d * 46.; vec3 cell = floor(q); float k = hash(cell);
            float far = length(fract(q) - .5 - (vec3(hash(cell + 3.), hash(cell + 5.), hash(cell + 9.)) - .5) * .5);
            c += step(.93, k) * smoothstep(.16, .02, far) * uStars * (.55 + .45 * sin(uTime * 2. + k * 900.)) * smoothstep(-.02, .2, d.y);
          }
          if (uVeil > 0. && d.y > 0.) {
            vec2 p = d.xz / (d.y + .22) * vec2(.09, .13) + uTime * .0006;
            float v = texture2D(uNoise, p).b * .72 + texture2D(uNoise, p * 2.3).a * .28;
            c = mix(c, mix(vec3(1.), uSkyLow, .35) + uSkyGlow * .25, smoothstep(.46, .86, v) * uVeil * smoothstep(.02, .22, d.y));
          }
          float off = degrees(acos(clamp(dot(d, uSunDir), -1., 1.)));
          c = mix(c, uDisc, 1. - smoothstep(uSize * .94, uSize, off));
          c += uDisc * .22 * (1. - smoothstep(uSize, uSize * 2.6, off));
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
        }`,
    }),
  );
  // After everything solid, on the far side of the depth: only what is still empty gets painted.
  dome.renderOrder = 20;
  dome.frustumCulled = false;

  // Two rows of hills far away: a strip of quads for each.
  const wall = new THREE.BufferGeometry();
  const at = new Float32Array(AROUND * 2 * 2 * 3);
  const shade = new Float32Array(AROUND * 2 * 2 * 2);
  const index: number[] = [];
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < AROUND; i++) {
      const k = (row * AROUND + i) * 2;
      const next = (row * AROUND + ((i + 1) % AROUND)) * 2;
      index.push(k, next, k + 1, next, next + 1, k + 1);
      shade.set([row, 0, row, 1], k * 2);
    }
  }
  wall.setIndex(index);
  wall.setAttribute("position", new THREE.BufferAttribute(at, 3));
  wall.setAttribute("shade", new THREE.BufferAttribute(shade, 2));
  const ridge = { uNear: { value: new THREE.Color() }, uFarther: { value: new THREE.Color() } };
  const skyline = new THREE.Mesh(
    wall,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: { ...air, ...ridge },
      vertexShader: "attribute vec2 shade; varying vec2 vS; varying vec3 vD; void main() { vS = shade; vD = position; gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.)).xyww; }",
      fragmentShader: `${SKY_GLSL} uniform vec3 uNear; uniform vec3 uFarther; varying vec2 vS; varying vec3 vD;
        void main() { vec3 d = normalize(vD); vec3 tone = skyTone(d); gl_FragColor = vec4(mix(tone, mix(uFarther, uNear, step(.5, vS.x)), smoothstep(-.07, .1, d.y) * .75 + .12), 1.);
        #include <colorspace_fragment>
        }`,
    }),
  );
  skyline.renderOrder = 21;
  skyline.frustumCulled = false;
  group.add(dome, skyline);
  parent.add(group);

  const now = { light: new THREE.Color(), fill: new THREE.Color(), ground: new THREE.Color(), power: 1, fillPower: 1, from: new THREE.Vector3(0, 1, 0), stars: 0 };
  const water = { uShallow: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() }, uFoam: { value: new THREE.Color() } };
  let drawn = "";
  return {
    group,
    now,
    water,
    mix(a: Mixed, b: Mixed, k: number, key: string) {
      const blend = (name: (typeof COLOURS)[number], out: THREE.Color) => out.copy(a.colours[name]).lerp(b.colours[name], k);
      const number = (name: (typeof NUMBERS)[number]) => a.numbers[name] + (b.numbers[name] - a.numbers[name]) * k;
      blend("top", air.uSkyTop.value);
      blend("mid", air.uSkyMid.value);
      blend("low", air.uSkyLow.value);
      blend("glow", air.uSkyGlow.value);
      blend("disc", own.uDisc.value);
      blend("light", now.light);
      blend("fill", now.fill);
      blend("ground", now.ground);
      blend("shallow", water.uShallow.value);
      blend("deep", water.uDeep.value);
      blend("foam", water.uFoam.value);
      blend("nearRidge", ridge.uNear.value);
      blend("farRidge", ridge.uFarther.value);
      own.uSize.value = number("size");
      own.uStars.value = now.stars = number("stars");
      own.uVeil.value = number("veil");
      now.power = number("power");
      now.fillPower = number("fillPower");
      air.uHaze.value.set(number("hazeNear"), number("hazeFar"));
      air.uSunDir.value.copy(a.sun).lerp(b.sun, k).normalize();
      now.from.copy(a.light).lerp(b.light, k).normalize();
      const step = `${key}${k.toFixed(2)}`;
      if (step === drawn) return;
      drawn = step;
      for (let i = 0; i < AROUND * 2; i++) {
        const turn = ((i % AROUND) / AROUND) * Math.PI * 2;
        const [x, z] = [Math.cos(turn) * FAR, Math.sin(turn) * FAR];
        const up = Math.tan(THREE.MathUtils.degToRad(a.ridges[i] + (b.ridges[i] - a.ridges[i]) * k)) * FAR;
        at.set([x, -90, z, x, up, z], i * 6);
      }
      wall.attributes.position.needsUpdate = true;
    },
    follow(camera: THREE.Camera, time: number) {
      group.position.copy(camera.position);
      own.uTime.value = time;
    },
    dispose() {
      dome.geometry.dispose();
      dome.material.dispose();
      wall.dispose();
      skyline.material.dispose();
    },
  };
}
