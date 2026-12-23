/**
 * Region masks that let the stand-in stills move by themselves (src/cinematic/ambient.ts).
 * song-kol: R sky, G water, B grass.   muras-horse: R mane, G body, B grass.
 */
import path from "node:path";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import sharp from "sharp";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const W = 1344;
const H = 756;
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function shape(draw, blur) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.filter = `blur(${blur}px)`;
  draw(ctx);
  return ctx.getImageData(0, 0, W, H).data;
}
const polygon = (points) => (ctx) => {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
};
const ellipse = (x, y, rx, ry, angle = 0) => (ctx) => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.fill();
};

/** Green to yellow vegetation; leaves out white felt, coats and clay. */
async function vegetation(name, from) {
  const image = await loadImage(path.join(root, "media/stills", `${name}.jpg`));
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0, W, H);
  const { data } = ctx.getImageData(0, 0, W, H);
  return (i, y) => {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    return smooth(1.35, 1.9, g / (b + 8)) * smooth(0.82, 0.98, g / (r + 1)) * smooth(from, from + 40, y);
  };
}

async function write(name, red, green, blue) {
  const out = Buffer.alloc(W * H * 3);
  for (let p = 0; p < W * H; p++) {
    out[p * 3] = red[p * 4 + 3];
    out[p * 3 + 1] = green[p * 4 + 3];
    out[p * 3 + 2] = 255 * blue(p * 4, Math.floor(p / W));
  }
  const info = await sharp(out, { raw: { width: W, height: H, channels: 3 } })
    .blur(2)
    .resize(672, 378)
    .webp({ quality: 82 })
    .toFile(path.join(root, "public/media/masks", `${name}.webp`));
  console.log(`${name}: ${Math.round(info.size / 1024)} KB`);
}

await mkdir(path.join(root, "public/media/masks"), { recursive: true });

const ridge = [
  [0, 205], [60, 192], [120, 196], [215, 190], [262, 200], [300, 222], [385, 203], [440, 222], [500, 221], [555, 227],
  [600, 231], [660, 223], [720, 233], [790, 236], [820, 247], [890, 236], [960, 242], [1050, 251], [1150, 254], [1230, 268], [1344, 262],
];
/** The poles stand still in front of moving sky and water. */
const without = (draw, strips, blur) => (ctx) => {
  draw(ctx);
  ctx.globalCompositeOperation = "destination-out";
  ctx.filter = `blur(${blur}px)`;
  for (const [x, half] of strips) ctx.fillRect(x - half, 0, half * 2, H);
};
await write(
  "song-kol",
  shape(without(polygon([[-40, -40], [W + 40, -40], [W + 40, 262], ...ridge.toReversed(), [-40, 205]]), [[1183, 34]], 10), 7),
  shape(without(polygon([[60, 345], [170, 331], [480, 326], [700, 322], [W + 30, 321], [W + 30, 374], [900, 374], [720, 372], [430, 372], [290, 364], [240, 352]]), [[1108, 11], [1143, 11], [1181, 12], [1222, 11], [1268, 11]], 3), 4),
  await vegetation("camp", 392),
);
await write(
  "muras-horse",
  shape((c) => { ellipse(925, 205, 52, 125, -0.35)(c); ellipse(860, 95, 45, 38)(c); }, 16),
  shape(ellipse(1090, 430, 120, 120), 45),
  await vegetation("hero", 330),
);
