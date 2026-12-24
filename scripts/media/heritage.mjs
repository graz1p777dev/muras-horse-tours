#!/usr/bin/env node
/**
 * Rock drawings and the felt ornament as masks: black drawings in media/heritage become transparent
 * pictures, and the page fills them with a colour of its theme. node scripts/media/heritage.mjs
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "./chrome.mjs";

const out = path.join(ROOT, "public/media/heritage");
await mkdir(out, { recursive: true });

/** Dark lines become the opaque part. Drawn twice as large first, so that the edges stay clean. */
async function mask(source, name, width, area) {
  let picture = sharp(path.join(ROOT, "media/heritage", `${source}.jpg`)).greyscale();
  if (area) picture = picture.extract(area);
  const { data, info } = await sharp(await picture.png().toBuffer()).resize({ width: width * 2, kernel: "lanczos3" }).blur(1.2).raw().toBuffer({ resolveWithObject: true });
  const pixels = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0; i < info.width * info.height; i++) pixels[i * 4 + 3] = Math.min(255, Math.max(0, (150 - data[i * info.channels]) * 3.2));
  const drawn = await sharp(pixels, { raw: { width: info.width, height: info.height, channels: 4 } }).trim({ background: "#0000", threshold: 20 }).png().toBuffer();
  const { width: w, height: h, size } = await sharp(drawn).resize({ width }).webp({ quality: 60, alphaQuality: 80 }).toFile(path.join(out, `${name}.webp`));
  console.log(`${name}.webp ${w}x${h} ${Math.round(size / 1024)} KB`);
}

const FIGURES = ["horse", "ibex", "sun", "rider", "archer", "yurt", "family", "deer", "spiral"];
await Promise.all([
  mask("hunt", "hunt", 1600),
  mask("caravan", "caravan", 1600),
  mask("ornament", "ornament", 640),
  ...FIGURES.map((name, i) => mask("figures", name, 320, { left: (i % 3) * 341, top: Math.floor(i / 3) * 341, width: 341, height: 341 })),
]);
