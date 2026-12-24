import type * as THREE from "three";
import type { RegionId } from "../course";

/** Colours are hex strings. The world mixes the skies of two regions as the plane goes from one to the next. */
export type Sky = {
  top: string;
  mid: string;
  /** At the horizon, and so the colour that everything far away fades into. */
  low: string;
  /** Around the sun or the moon. Black for none. */
  glow: string;
  /** Where the sun or moon is seen: degrees to the right of the way ahead, and degrees up. */
  sun: { bearing: number; height: number; size: number; colour: string };
  stars: number;
  /** Thin high clouds, 0 to 1. */
  veil: number;
  /** The light on things. It may come from elsewhere than the sun in the picture: best from behind the camera. */
  light: { colour: string; power: number; bearing: number; height: number };
  /** Light from the sky and light sent back by the ground. */
  fill: { sky: string; ground: string; power: number };
  haze: [near: number, far: number];
  water: { shallow: string; deep: string; foam: string };
  /** Far mountains or towns around the horizon, as heights in degrees: one number per direction (0 to 1 around). */
  skyline?: { near: (turn: number) => number; far: (turn: number) => number; nearColour: string; farColour: string };
};

export type Ground = {
  /** Distance into the region, and distance to the right of the way. */
  d: number;
  u: number;
  x: number;
  z: number;
  /** Height of the surface right under the plane at this distance. */
  floor: number;
  /** Total length of the region. */
  length: number;
};
/** What the ground looks like at one point. `b` shows through `a` in the patterns. */
export type Paint = {
  a: THREE.Color;
  b: THREE.Color;
  /** Little triangles of grass, as in the village. */
  tufts: number;
  /** Rows of planting: above 0 along the way, below 0 across it. */
  rows: number;
  /** Fine speckles: scree, sand, petals. */
  specks: number;
};

export type PropOptions = {
  size?: number;
  /** Radians. Leave out for a random turn. 0 faces back towards the plane. */
  turn?: number;
  tilt?: [number, number];
  /** Extra height above the ground, or `y` for an exact height. */
  lift?: number;
  y?: number;
  stretch?: number;
  tint?: string;
};
/** One tile of the world, being furnished. */
export type Tile = {
  /** This tile covers distances `from` to `to` into the region. */
  from: number;
  to: number;
  /** True the second time round and later. */
  again: boolean;
  random: () => number;
  between: (a: number, b: number) => number;
  /** The ground at a place: its height, and the way things there should turn to face the plane. */
  at: (d: number, u: number) => { x: number; y: number; z: number; turn: number };
  /** True when `d` is on this tile, for things that exist once. */
  here: (d: number) => boolean;
  /** One more of a repeated thing (see `props`). */
  put: (prop: string, d: number, u: number, options?: PropOptions) => void;
  /** Something that exists once, from `sights`. `move` is called on every frame while it can be seen. */
  sight: (name: string, d: number, u: number, options?: PropOptions, move?: (object: THREE.Object3D, time: number) => void) => void;
};
export type Prop = {
  build: () => THREE.BufferGeometry;
  /** The most that can be on screen at once, over all the tiles in view (about eight). */
  most: number;
  material?: "solid" | "leafy" | "glow";
  shadow?: boolean;
};

export type Region = {
  id: RegionId;
  sky: Sky;
  /**
   * Height of the land. Below SEA it is under water. The world itself levels the ground to `floor`
   * near the way, so that nothing but the game is ever in front of the plane.
   */
  land: (at: Ground) => number;
  /** `h` is the height, `slope` 0 for flat and 1 for a cliff. */
  paint: (at: Ground, h: number, slope: number, out: Paint) => void;
  props: Record<string, Prop>;
  sights?: Record<string, () => THREE.Object3D>;
  furnish: (tile: Tile) => void;
};
