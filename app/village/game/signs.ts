import * as THREE from "three";
import { bent, uniforms } from "./kit";

/** Painted lettering. All the words of a place share one picture and one material. */
export function createSigns(words: { text: string; ink: string; paper: string; lines?: string[] }[]) {
  const canvas = document.createElement("canvas");
  const cell = 256;
  canvas.width = cell * 2;
  canvas.height = cell * Math.ceil(words.length / 2);
  const g = canvas.getContext("2d")!;
  // The game's own typeface, which the title has already loaded.
  const font = getComputedStyle(document.querySelector("canvas") ?? document.body).fontFamily;
  g.textAlign = "center";
  g.textBaseline = "middle";
  words.forEach(({ text, ink, paper, lines }, i) => {
    const [x, y] = [(i % 2) * cell, Math.floor(i / 2) * cell];
    g.fillStyle = paper;
    g.fillRect(x, y, cell, cell);
    g.fillStyle = ink;
    const rows = [text, ...(lines ?? [])];
    rows.forEach((row, k) => {
      g.font = `700 ${lines ? (k ? 40 : 50) : 88}px ${font}`;
      g.fillText(row, x + cell / 2, y + (cell / (rows.length + 0.6)) * (k + 0.8), cell - 24);
    });
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const night = { value: 0 };
  const material = bent(new THREE.MeshBasicMaterial({ map: texture }), {
    fragmentHead: "uniform float uDark;",
    colour: "diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .46, .62), uDark);",
    uniforms: { uDark: night, uTime: uniforms.uTime },
  });
  const rows = Math.ceil(words.length / 2);
  /** `tall` keeps only the middle of the square, for wide boards. */
  const sign = (i: number, w: number, h: number) => {
    const plane = new THREE.PlaneGeometry(w, h);
    const uv = plane.attributes.uv;
    const tall = Math.min(1, h / w);
    for (let k = 0; k < 4; k++) uv.setXY(k, ((i % 2) + 0.01 + uv.getX(k) * 0.98) / 2, 1 - (Math.floor(i / 2) + 0.5 - (uv.getY(k) - 0.5) * tall * 0.98) / rows);
    const mesh = new THREE.Mesh(plane, material);
    mesh.frustumCulled = false;
    return mesh;
  };
  return { sign, night };
}
