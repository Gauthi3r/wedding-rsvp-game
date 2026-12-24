/** Smooth hills out of nothing: the same place always gives the same number, roughly from -1 to 1. */
const grid = (x: number, z: number) => {
  let h = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1;
};
export function noise(x: number, z: number) {
  const [i, j] = [Math.floor(x), Math.floor(z)];
  const [a, b] = [x - i, z - j];
  const u = a * a * a * (a * (a * 6 - 15) + 10);
  const v = b * b * b * (b * (b * 6 - 15) + 10);
  const top = grid(i, j) + (grid(i + 1, j) - grid(i, j)) * u;
  const low = grid(i, j + 1) + (grid(i + 1, j + 1) - grid(i, j + 1)) * u;
  return top + (low - top) * v;
}
/** Several sizes of hill on top of each other. */
export function hills(x: number, z: number, layers = 3) {
  let [sum, size, step] = [0, 0.55, 1];
  for (let i = 0; i < layers; i++) {
    sum += noise(x * step + i * 17.3, z * step - i * 9.1) * size;
    size *= 0.5;
    step *= 2.03;
  }
  return sum;
}
/** Sharp crests with smooth sides, 0 to 1: mountains. */
export function ridges(x: number, z: number, layers = 3) {
  let [sum, size, step, near] = [0, 0.58, 1, 1];
  for (let i = 0; i < layers; i++) {
    const r = 1 - Math.abs(noise(x * step + i * 31.7, z * step + i * 11.9));
    sum += r * r * size * near;
    near = r;
    size *= 0.5;
    step *= 2.1;
  }
  return sum;
}
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
