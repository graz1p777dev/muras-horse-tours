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
  [0, 160], [60, 170], [130, 160], [165, 146], [215, 163], [265, 168], [300, 156], [350, 148], [385, 139], [430, 153], [487, 178],
  [540, 174], [600, 168], [645, 162], [700, 183], [760, 196], [850, 187], [920, 205], [985, 216], [1050, 240], [1130, 232], [1230, 226], [1290, 240], [1344, 246],
];
await write(
  "song-kol",
  shape(polygon([[-40, -40], [W + 40, -40], [W + 40, 246], ...ridge.toReversed(), [-40, 160]]), 9),
  shape(polygon([[150, 342], [240, 335], [480, 327], [700, 324], [W + 30, 322], [W + 30, 410], [1070, 406], [900, 400], [700, 392], [640, 384], [430, 373], [250, 367], [200, 352]]), 5),
  await vegetation("song-kol", 375),
);
await write(
  "muras-horse",
  shape((c) => { ellipse(925, 205, 52, 125, -0.35)(c); ellipse(860, 95, 45, 38)(c); }, 16),
  shape(ellipse(1090, 430, 120, 120), 45),
  await vegetation("hero", 330),
);
