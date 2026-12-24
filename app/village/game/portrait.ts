import * as THREE from "three";

/**
 * The picture over the fireplace: a couple on a beach at sunset, seen from behind.
 * For a wedding of your own, return `new THREE.TextureLoader().load("/us.jpg")` instead (4:3, in `public/`).
 */
export function paintPortrait() {
  const canvas = document.createElement("canvas");
  const [w, h] = [(canvas.width = 640), (canvas.height = 480)];
  const g = canvas.getContext("2d")!;
  const fade = (from: number, to: number, ...colours: string[]) => {
    const paint = g.createLinearGradient(0, from, 0, to);
    colours.forEach((colour, i) => paint.addColorStop(i / (colours.length - 1), colour));
    return paint;
  };
  const shape = (fill: string | CanvasGradient, draw: () => void) => {
    g.fillStyle = fill;
    g.beginPath();
    draw();
    g.fill();
  };
  const SEA = 268;
  g.fillStyle = fade(0, SEA, "#6f7fc4", "#f29a8e", "#ffd98a");
  g.fillRect(0, 0, w, SEA);
  shape("#fff0b8", () => g.arc(w / 2, SEA - 12, 62, 0, Math.PI * 2));
  g.fillStyle = fade(SEA, 380, "#f0a08a", "#4f9fb5");
  g.fillRect(0, SEA, w, h - SEA);
  // The sun on the water
  for (let i = 0; i < 8; i++) shape("#ffe9a8", () => g.roundRect(w / 2 - 66 + i * 5 + (i % 2) * 14, SEA + 8 + i * 13, 118 - i * 11, 5, 3));
  shape(fade(372, h, "#f7dca2", "#e2b26e"), () => {
    g.moveTo(0, 392);
    g.bezierCurveTo(w * 0.3, 362, w * 0.7, 402, w, 374);
    g.lineTo(w, h);
    g.lineTo(0, h);
  });

  const [bride, groom] = [262, 378];
  // Arms first, meeting in the middle
  g.lineCap = "round";
  g.lineWidth = 19;
  for (const [from, colour] of [[bride + 24, "#efc09a"], [groom - 34, "#2b3558"]] as const) {
    g.strokeStyle = colour;
    g.beginPath();
    g.moveTo(from, 262);
    g.quadraticCurveTo((from + 320) / 2, 312, 320, 316);
    g.stroke();
  }
  shape("#f3c9a3", () => g.arc(320, 316, 12, 0, Math.PI * 2));
  // The groom
  shape("#26304f", () => g.roundRect(groom - 33, 322, 30, 112, 10));
  shape("#26304f", () => g.roundRect(groom + 3, 322, 30, 112, 10));
  shape(fade(226, 350, "#3a4774", "#2b3558"), () => g.roundRect(groom - 44, 226, 88, 122, [34, 34, 14, 14]));
  shape("#f3c9a3", () => g.arc(groom, 184, 46, 0, Math.PI * 2));
  shape("#5b3a28", () => g.ellipse(groom, 172, 50, 44, 0, 0, Math.PI * 2));
  // The bride, under her veil
  shape(fade(232, 436, "#ffffff", "#f6dfe4"), () => {
    g.moveTo(bride - 28, 236);
    g.quadraticCurveTo(bride, 222, bride + 28, 236);
    g.bezierCurveTo(bride + 24, 310, bride + 66, 380, bride + 78, 434);
    g.quadraticCurveTo(bride, 452, bride - 78, 434);
    g.bezierCurveTo(bride - 66, 380, bride - 24, 310, bride - 28, 236);
  });
  shape("#6b4028", () => g.arc(bride, 186, 47, 0, Math.PI * 2));
  shape("#6b4028", () => g.arc(bride, 138, 20, 0, Math.PI * 2));
  shape("#ffffffb0", () => {
    g.moveTo(bride - 34, 156);
    g.quadraticCurveTo(bride, 136, bride + 34, 156);
    g.bezierCurveTo(bride + 58, 230, bride + 52, 300, bride + 60, 356);
    g.quadraticCurveTo(bride, 374, bride - 60, 356);
    g.bezierCurveTo(bride - 52, 300, bride - 58, 230, bride - 34, 156);
  });
  for (const [i, colour] of ["#ff9ec4", "#fff6e0", "#ffd24a", "#fff6e0", "#ff9ec4"].entries()) shape(colour, () => g.arc(bride - 30 + i * 15, 155 - Math.sin((i / 4) * Math.PI) * 9, 9, 0, Math.PI * 2));

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
