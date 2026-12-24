import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/**
 * One small picture that repeats without a seam, read by water, clouds and grass instead of working
 * out noise for every pixel: slope of the waves (red, green), soft clouds (blue), finer ones (alpha).
 */
function createNoise() {
  const n = 128;
  const data = new Uint8Array(n * n * 4);
  const wave = Float32Array.from({ length: n }, (_, i) => Math.sin((i / n) * Math.PI * 2));
  const random = seeded(4242);
  const add = (into: Float32Array, kx: number, ky: number, size: number, phase: number) => {
    for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) into[i] += wave[(kx * x + ky * y + phase) & (n - 1)] * size;
  };
  const layers = [0, 1, 2, 3].map(() => new Float32Array(n * n));
  // Waves of every direction, long ones high and short ones low.
  for (let i = 0; i < 16; i++) {
    const [a, k, phase] = [random() * 6.283, 1.5 + random() * 8, Math.floor(random() * n)];
    const [kx, ky] = [Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k)];
    const size = 1 / (1 + Math.hypot(kx, ky) * 0.35);
    add(layers[0], kx, ky, (kx / k) * size, phase);
    add(layers[1], kx, ky, (ky / k) * size, phase);
  }
  // Clouds: points on a grid, melted into each other, three sizes over one another.
  const cloud = (into: Float32Array, first: number) => {
    for (let o = 0; o < 3; o++) {
      const cells = first << o;
      const grid = Float32Array.from({ length: cells * cells }, random);
      const size = n / cells;
      for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) {
        const [gx, gy] = [Math.floor(x / size), Math.floor(y / size)];
        let [fx, fy] = [x / size - gx, y / size - gy];
        fx *= fx * (3 - 2 * fx);
        fy *= fy * (3 - 2 * fy);
        const at = (u: number, v: number) => grid[((gy + v) % cells) * cells + ((gx + u) % cells)];
        into[i] += ((at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy) * 0.5 ** (o + 1);
      }
    }
  };
  cloud(layers[2], 4);
  cloud(layers[3], 16);
  layers.forEach((layer, c) => {
    const most = layer.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    for (let i = 0; i < n * n; i++) data[i * 4 + c] = c < 2 ? 127.5 + (layer[i] / most) * 127 : (layer[i] / most) * 255;
  });
  const texture = new THREE.DataTexture(data, n, n);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** Shared by every material: the world rolls away like a log beyond the player. */
export const uniforms = {
  uFocusZ: { value: 0 },
  uBend: { value: 0 },
  uTime: { value: 0 },
  /** In flight the world curves away in every direction from this point, like a very small planet. */
  uEye: { value: new THREE.Vector2() },
  uRound: { value: 0 },
  uNoise: { value: createNoise() },
};

/** The sky, and the haze that things far away fade into. Off (0) in the village. */
export const air = {
  uSkyTop: { value: new THREE.Color() },
  uSkyMid: { value: new THREE.Color() },
  uSkyLow: { value: new THREE.Color() },
  uSkyGlow: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  /** Where the haze starts and where it hides everything. */
  uHaze: { value: new THREE.Vector2() },
};
/** Haze takes the colour of the sky behind it, so things come out of nothing at the horizon. */
export const SKY_GLSL = /* glsl */ `
uniform vec3 uSkyTop; uniform vec3 uSkyMid; uniform vec3 uSkyLow; uniform vec3 uSkyGlow; uniform vec3 uSunDir;
vec3 skyTone(vec3 d) {
  float h = max(0., d.y + .1);
  vec3 c = mix(mix(uSkyLow, uSkyMid, smoothstep(0., .24, h)), uSkyTop, smoothstep(.18, .8, h));
  float near = max(0., dot(d, uSunDir));
  return c + uSkyGlow * (pow(near, 5.) * .45 + pow(near, 40.) * .35);
}`;

/** Coloured dance floor lights on the grass, 0 by day. */
export const disco = { value: 0 };

export const bendAt = (z: number, x = 0) => {
  const { x: ex, y: ez } = uniforms.uEye.value;
  const d = Math.max(0, uniforms.uRound.value ? Math.hypot(x - ex, z - ez) - 6 : uniforms.uFocusZ.value - z - 1);
  return uniforms.uBend.value * d * d;
};

export const BEND_GLSL = /* glsl */ `
uniform float uFocusZ; uniform float uBend; uniform float uTime; uniform vec2 uEye; uniform float uRound;
vec3 bendWorld(vec3 w) { float d = max(0., mix(uFocusZ - w.z - 1., length(w.xz - uEye) - 6., uRound)); w.y -= uBend * d * d; return w; }`;

/** Soft edges from nine even samples. The usual way draws them with random dots, which crawl like sand. */
const SHADOW = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/,
  /* glsl */ `
  vec2 o = radius * .5; vec3 q = shadowCoord.xyz;
  shadow = texture(shadowMap, q) * .25
    + (texture(shadowMap, q + vec3(o.x, 0., 0.)) + texture(shadowMap, q - vec3(o.x, 0., 0.)) + texture(shadowMap, q + vec3(0., o.y, 0.)) + texture(shadowMap, q - vec3(0., o.y, 0.))) * .125
    + (texture(shadowMap, q + vec3(o, 0.)) + texture(shadowMap, q - vec3(o, 0.)) + texture(shadowMap, q + vec3(o.x, -o.y, 0.)) + texture(shadowMap, q + vec3(-o.x, o.y, 0.))) * .0625;`,
);
/**
 * What makes plain clay look lit: light that bends a little round every shape, so the shaded side
 * keeps its form; a bright edge towards the sky; and highlights that settle under white instead of
 * burning out.
 */
const FINISH = (rim: number) => /* glsl */ `
vec3 facing = normalize(normal);
#if NUM_DIR_LIGHTS > 0
  outgoingLight += diffuseColor.rgb * directionalLights[0].color * vec3(1., .9, .86) * (.1 * smoothstep(-.8, .9, dot(facing, directionalLights[0].direction)));
#endif
outgoingLight += diffuseColor.rgb * hemisphereLights[0].skyColor * ${rim.toFixed(2)} * pow(1. - abs(dot(facing, normalize(vViewPosition))), 3.) * (.6 + .4 * dot(facing, viewMatrix[1].xyz));
outgoingLight = min(outgoingLight, vec3(.7)) + .3 * (1. - exp(-max(outgoingLight - .7, vec3(0.)) / .3));
`;

type Options = { sway?: boolean; vertexHead?: string; vertex?: string; fragmentHead?: string; colour?: string; rim?: number; uniforms?: Record<string, THREE.IUniform> };

export function bent<M extends THREE.Material>(material: M, { sway, vertexHead = "", vertex = "", fragmentHead = "", colour, rim = 0, uniforms: extra }: Options = {}): M {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, air, extra);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${BEND_GLSL}\n${SKY_GLSL}\nuniform vec2 uHaze; varying vec3 vWorld; varying vec3 vSight; varying vec4 vHaze;\n${vertexHead}`)
      .replace(
        "#include <project_vertex>",
        /* glsl */ `
        vec4 mvPosition = vec4(transformed, 1.);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        vec4 bentWorld = modelMatrix * mvPosition;
        ${sway ? "float sw = max(0., transformed.y - .15) * .028; bentWorld.x += sin(uTime * 1.5 + bentWorld.z * .6 + bentWorld.x * .4) * sw; bentWorld.z += cos(uTime * 1.2 + bentWorld.x * .7) * sw * .6;" : ""}
        vWorld = bentWorld.xyz;
        bentWorld.xyz = bendWorld(bentWorld.xyz);
        vSight = bentWorld.xyz - cameraPosition;
        // The haze changes slowly from one corner of a shape to the next: no need to ask every pixel.
        vHaze = uHaze.y > 0. ? vec4(skyTone(normalize(vSight)), smoothstep(uHaze.x, uHaze.y, length(vSight))) : vec4(0.);
        ${vertex}
        mvPosition = viewMatrix * bentWorld;
        gl_Position = projectionMatrix * mvPosition;`,
      );
    const lit = material instanceof THREE.MeshLambertMaterial;
    const own = fragmentHead + (colour ?? "");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vWorld; varying vec3 vSight; varying vec4 vHaze; uniform float uTime; uniform sampler2D uNoise;\n${/skyTone|uSky|uSun/.test(own) ? SKY_GLSL : ""}\n${fragmentHead}`)
      .replace("#include <shadowmap_pars_fragment>", SHADOW)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${colour ?? ""}`)
      .replace("#include <opaque_fragment>", `${lit ? FINISH(rim) : ""}outgoingLight = mix(outgoingLight, vHaze.rgb, vHaze.a);\n#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `bent${sway}${rim}${vertex.length}${fragmentHead.length}${colour?.length}`;
  return material;
}

export const solid = bent(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.35 });
export const leafy = bent(new THREE.MeshLambertMaterial({ vertexColors: true }), { rim: 0.45, sway: true });
export const glow = bent(new THREE.MeshBasicMaterial({ vertexColors: true }));

/** Water seen from above: `slope` leans its surface, `net` is the light that dances on a shallow bottom. */
export const WATER_GLSL = /* glsl */ `
vec2 slope(vec2 p, float t) {
  return texture2D(uNoise, p * .052 + vec2(t * .011, t * .007)).rg + texture2D(uNoise, p.yx * .137 - vec2(t * .017, t * .012)).rg - 1.;
}`;

export const glslColour = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};

type Vec = [number, number, number];
export type Place = { p?: Vec; r?: Vec; s?: Vec | number; to?: string };

/** Collects coloured shapes and merges them, so a whole village is a few draw calls. */
export class Build {
  private parts: THREE.BufferGeometry[] = [];
  private follows?: number;

  /** Everything added from here on moves with this bone. */
  bone(index: number) {
    this.follows = index;
    return this;
  }

  add(source: THREE.BufferGeometry, colour: string, { p = [0, 0, 0], r = [0, 0, 0], s = 1, to }: Place = {}) {
    let geometry = source.clone();
    for (const name of Object.keys(geometry.attributes)) {
      if (name !== "position" && name !== "normal") geometry.deleteAttribute(name);
    }
    // Shared corners are worked out once instead of up to six times.
    if (!geometry.index) geometry = mergeVertices(geometry);
    const from = new THREE.Color(colour);
    const end = new THREE.Color(to ?? colour);
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox!;
    const position = geometry.attributes.position;
    const colours = new Float32Array(position.count * 3);
    const mixed = new THREE.Color();
    for (let i = 0; i < position.count; i++) {
      mixed.copy(from).lerp(end, (position.getY(i) - min.y) / (max.y - min.y || 1)).toArray(colours, i * 3);
    }
    geometry.setAttribute("color", new THREE.BufferAttribute(colours, 3));
    geometry.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),
        typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
      ),
    );
    if (this.follows !== undefined) {
      const bones = new Uint8Array(position.count * 4);
      const weights = new Uint8Array(position.count * 4);
      for (let i = 0; i < position.count; i++) {
        bones[i * 4] = this.follows;
        weights[i * 4] = 255;
      }
      geometry.setAttribute("skinIndex", new THREE.BufferAttribute(bones, 4));
      geometry.setAttribute("skinWeight", new THREE.BufferAttribute(weights, 4, true));
    }
    this.parts.push(geometry);
    return this;
  }

  merge() {
    const geometry = mergeGeometries(this.parts);
    this.parts = [];
    return geometry;
  }

  mesh(material: THREE.Material = solid, shadow = true) {
    const mesh = new THREE.Mesh(this.merge(), material);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    // The bend moves things after culling is decided.
    mesh.frustumCulled = false;
    return mesh;
  }
}

export const damp = (from: number, to: number, speed: number, dt: number) => to + (from - to) * Math.exp(-speed * dt);
