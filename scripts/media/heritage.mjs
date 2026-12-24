#!/usr/bin/env node
/**
 * Rock drawings traced from photographs of the stones themselves, and the felt border of the family's
 * yurts, as masks: transparent pictures that the page fills with a colour of its theme.
 * Nothing is redrawn. Sources and licences: docs/MEDIA.md. node scripts/media/heritage.mjs
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "./chrome.mjs";

const out = path.join(ROOT, "public/media/heritage");
const source = (name) => path.join(ROOT, "media/heritage", `${name}.jpg`);
await mkdir(out, { recursive: true });

const inside = (outline, x, y) => {
  let within = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [[a, b], [p, q]] = [outline[i], outline[j]];
    if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) within = !within;
  }
  return within;
};

/** One channel, blurred and possibly enlarged. */
const grey = (pixels, width, height, change) => change(sharp(pixels, { raw: { width, height, channels: 1 } })).toColourspace("b-w").raw().toBuffer();

async function save(alpha, width, height, name, size) {
  const pixels = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) pixels[i * 4 + 3] = alpha[i];
  const drawn = await sharp(pixels, { raw: { width, height, channels: 4 } }).trim({ background: "#0000", threshold: 20 }).png().toBuffer();
  const info = await sharp(drawn).resize({ width: size, withoutEnlargement: true }).webp({ quality: 60, alphaQuality: 80 }).toFile(path.join(out, `${name}.webp`));
  console.log(`${name}.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`);
}

/**
 * What is lighter (sign 1) or darker (-1) than the stone around it by more than `level`.
 * `around`: how wide the comparison is, 0 = the whole picture. `specks`: smaller marks are dropped.
 * `keep`: outline of the figure in the photo, without the cracks and edges of the stone.
 */
async function trace(name, file, { area: [x0, y0, x1, y1], channels = [0.3, 0.6, 0.1, 0], sign = 1, level, soften = 1.2, around = 0, specks, keep, scale = 2 }) {
  const [w, h] = [x1 - x0, y1 - y0];
  const [W, H] = [w * scale, h * scale];
  const rgb = await sharp(source(file)).extract({ left: x0, top: y0, width: w, height: h }).removeAlpha().raw().toBuffer();
  const [r, g, b, add = 0] = channels;
  const stone = Buffer.alloc(w * h);
  for (let i = 0; i < w * h; i++) stone[i] = Math.max(0, Math.min(255, r * rgb[i * 3] + g * rgb[i * 3 + 1] + b * rgb[i * 3 + 2] + add));
  const near = await grey(stone, w, h, (picture) => picture.resize(W, H, { kernel: "cubic" }).blur(soften * scale));
  const far = around
    ? await grey(await grey(stone, w, h, (picture) => picture.blur(around)), w, h, (picture) => picture.resize(W, H))
    : Buffer.alloc(W * H, Math.round(stone.reduce((sum, value) => sum + value, 0) / stone.length));

  const alpha = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const depth = sign * (near[i] - far[i]) - level;
    if (depth <= 0 || (keep && !inside(keep, x0 + (i % W) / scale, y0 + Math.floor(i / W) / scale))) continue;
    alpha[i] = Math.min(255, depth * 30);
  }
  const seen = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (!alpha[i] || seen[i]) continue;
    const mark = [i];
    seen[i] = 1;
    for (let at = 0; at < mark.length; at++) {
      for (const next of [mark[at] - 1, mark[at] + 1, mark[at] - W, mark[at] + W]) {
        if (!alpha[next] || seen[next]) continue;
        seen[next] = 1;
        mark.push(next);
      }
    }
    if (mark.length < specks * scale * scale) for (const pixel of mark) alpha[pixel] = 0;
  }
  await save(alpha, W, H, name, name === "scene" ? 1500 : 1000);
}

/** The border sewn on the yurts: half of one repeat, pulled straight from its corners in the photo and mirrored. */
async function border() {
  const [W, H] = [480, 226];
  const { data, info } = await sharp(source("yurt-border")).greyscale().toColourspace("b-w").raw().toBuffer({ resolveWithObject: true });
  const corners = [[138.4, 55.4], [254.1, 59.9], [254.1, 113.4], [138.4, 109.8]];
  const at = (x, y) => {
    const [a, b] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [x - a, y - b];
    const pixel = (i, j) => data[j * info.width + i];
    return (pixel(a, b) * (1 - u) + pixel(a + 1, b) * u) * (1 - v) + (pixel(a, b + 1) * (1 - u) + pixel(a + 1, b + 1) * u) * v;
  };
  // Three repeats in a row, so that the blur runs on over the seams.
  const row = W * 6;
  const cloth = Buffer.alloc(row * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < row; x++) {
      const half = x % (2 * W);
      const [u, v] = [((half < W ? half : 2 * W - 1 - half) + 0.5) / W, (y + 0.5) / H];
      const [px, py] = [0, 1].map((k) => (corners[0][k] * (1 - u) + corners[1][k] * u) * (1 - v) + (corners[3][k] * (1 - u) + corners[2][k] * u) * v);
      cloth[y * row + x] = at(px, py);
    }
  }
  const soft = await grey(cloth, row, H, (picture) => picture.blur(5));
  const alpha = new Uint8Array(2 * W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < 2 * W; x++) alpha[y * 2 * W + x] = Math.max(0, Math.min(255, (75 - soft[y * row + 2 * W + x]) * 12));
  await save(alpha, 2 * W, H, "border", 640);
}

/** Two borders back to back, the teeth towards each other: a felt carpet when it is repeated. */
async function carpet() {
  const file = path.join(out, "border.webp");
  const { width, height } = await sharp(file).metadata();
  const gap = Math.round(height * 0.3);
  const upper = await sharp(file).flip().toBuffer();
  await sharp({ create: { width, height: 2 * height + 3 * gap, channels: 4, background: "#0000" } })
    .composite([{ input: upper, left: 0, top: gap }, { input: file, left: 0, top: height + 2 * gap }])
    .webp({ quality: 60, alphaQuality: 80 })
    .toFile(path.join(out, "carpet.webp"));
}

await Promise.all([
  border().then(carpet),
  trace("rider", "saimaluu-tash-rider", { area: [420, 100, 1020, 720], channels: [1, 0, -1, 100], level: 12, specks: 3000 }),
  trace("scene", "saimaluu-tash-scene", { area: [250, 90, 1060, 840], sign: -1, level: 22, around: 40, specks: 40, scale: 3, keep:[[374, 277], [494, 158], [622, 99], [673, 192], [758, 124], [852, 133], [1005, 192], [1014, 371], [980, 431], [937, 584], [852, 772], [673, 772], [536, 763], [400, 618], [349, 431]] }),
  trace("plough", "saimaluu-tash-plough", { area: [20, 8, 512, 316], sign: -1, level: 26, specks: 50, scale: 3, keep:[[30, 124], [88, 124], [95, 146], [119, 178], [111, 83], [111, 59], [143, 19], [180, 29], [195, 67], [242, 83], [296, 79], [322, 106], [369, 122], [381, 83], [409, 63], [480, 98], [464, 130], [449, 154], [496, 249], [492, 273], [409, 269], [405, 214], [361, 214], [377, 265], [379, 317], [163, 317], [163, 273], [111, 235], [40, 194]] }),
  trace("wolf", "saimaluu-tash-ibex-wolf", { area: [40, 20, 500, 318], sign: -1, level: 28, specks: 300, scale: 3, keep:[[51, 273], [92, 199], [188, 191], [199, 147], [259, 154], [263, 143], [229, 136], [233, 110], [307, 106], [318, 36], [381, 28], [455, 50], [455, 102], [474, 147], [455, 162], [444, 240], [381, 199], [322, 269], [277, 273], [263, 199], [240, 258], [242, 319], [218, 319], [188, 273], [118, 288], [92, 310], [56, 310]] }),
  trace("sun", "saimaluu-tash-sun", { area: [133, 8, 450, 318], channels: [1, 0, -1, 100], level: 14, specks: 40, scale: 3, keep:[[126, 8], [372, 8], [395, 57], [436, 117], [432, 128], [393, 170], [390, 234], [358, 262], [348, 318], [129, 318]] }),
  trace("ibex", "cholpon-ata-ibex", { area: [325, 155, 900, 500], level: 9, soften: 2.2, around: 35, specks: 120, keep:[[336, 263], [399, 272], [548, 295], [566, 281], [534, 235], [538, 221], [555, 193], [585, 179], [622, 174], [664, 179], [685, 202], [689, 263], [664, 323], [640, 318], [608, 328], [640, 369], [626, 420], [640, 499], [538, 499], [538, 420], [436, 355], [469, 467], [399, 481], [357, 420], [362, 323], [336, 290]] }),
]);
