import * as THREE from "three";
import { bent, glslColour, WATER_GLSL } from "../../../kit";
import { meshOf, shape } from "../../../shapes";
import { course, floorAt, stageStart, TILE } from "../../course";
import { lerp, smooth } from "../noise";

/**
 * A lake high above the sea, right under the plane. The world only knows water at sea level, so this
 * one is a surface of its own, a hand above the ground, in one piece per tile.
 */
const LAKE = { d: 112, u: -36, long: 68, wide: 45.5 };
export const FIRST = 32;
export const PIECES = 5;
/** 1 on the shore, less on the water. */
export const toLake = (d: number, u: number) => Math.hypot((d - LAKE.d) / LAKE.long, (u - LAKE.u) / LAKE.wide) + Math.sin(d * 0.13 + u * 0.11) * 0.03;

const water = () =>
  bent(new THREE.MeshLambertMaterial({ vertexColors: true }), {
    fragmentHead: WATER_GLSL,
    // Red is not a colour here: it says how far the shore is.
    colour: /* glsl */ `
      vec2 p = vWorld.xz;
      float deep = diffuseColor.r;
      vec3 look = normalize(vSight);
      vec3 col = mix(${glslColour("#b4f5e2")}, ${glslColour("#3fd0cf")}, smoothstep(.0, .14, deep));
      col = mix(col, ${glslColour("#179fb8")}, smoothstep(.12, .75, deep));
      vec2 lean = slope(p, uTime);
      float foam = 1. - smoothstep(.008, .022, abs(deep - .035 - sin(uTime * .8) * .008 + lean.x * .012));
      // The snow on the other side, upside down and trembling
      vec3 back = reflect(look, normalize(vec3(lean.x * .24, 1., lean.y * .24)));
      back.y = abs(back.y);
      col = mix(col * (1. + (lean.x + lean.y) * .1), skyTone(back), .05 + pow(1. - max(0., -look.y), 4.) * .55);
      float sun = max(0., dot(back, uSunDir));
      diffuseColor.rgb = mix(col, vec3(1.), clamp(foam * .8 + pow(sun, 160.) * .8 + pow(sun, 24.) * .12, 0., .95));`,
  });

const across = [-86, -78, -70, -62, -54, -47, -40, -34, -28, -23, -18, -14, -10, -7, -4, -1, 2, 5, 7.5, 10, 13, 17];
/** The piece on one tile, seen from the middle of the way where the tile begins. */
export const lake = (piece: number) => () => {
  const base = stageStart(3) + FIRST + piece * TILE;
  const from = { ...course(base) };
  const [at, code, index]: number[][] = [[], [], []];
  const rows = TILE / 2;
  for (let r = 0; r <= rows; r++) {
    const here = course(base + r * 2);
    const y = floorAt(base + r * 2) - from.floor;
    across.forEach((u, c) => {
      const [x, z] = [here.x - here.tz * u - from.x, here.z + here.tx * u - from.z];
      const shore = toLake(FIRST + piece * TILE + r * 2, u);
      // It slips under the ground at its edge.
      at.push(x * -from.tz + z * from.tx, y + lerp(0.16, -0.7, smooth(0.96, 1.06, shore)), -(x * from.tx + z * from.tz));
      code.push(Math.max(0, 1.015 - shore), 0, 0);
      const p = r * across.length + c;
      if (r < rows && c < across.length - 1) index.push(p, p + 1, p + across.length, p + 1, p + across.length + 1, p + across.length);
    });
  }
  const mesh = meshOf(shape(at, null, code, index), surface, false);
  mesh.receiveShadow = true;
  return mesh;
};
const surface = water();
