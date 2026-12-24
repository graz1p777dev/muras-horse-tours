#!/usr/bin/env node
/** Cuts things of the camp out of their white background: node scripts/media/cutouts.mjs DIR name... (DIR/name.jpg -> media/stills/name.png) */
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "./chrome.mjs";

const [folder, ...names] = process.argv.slice(2);
for (const name of names) {
  const { data, info } = await sharp(path.join(folder, `${name}.jpg`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    // White is the background; what is only partly white is an edge, and its colour is taken back out of the white.
    const dark = 255 - Math.min(data[i], data[i + 1], data[i + 2]);
    const cover = Math.min(1, Math.max(0, (dark - 10) / 46));
    for (let k = 0; k < 3; k++) data[i + k] = cover ? Math.max(0, 255 - (255 - data[i + k]) / cover) : 0;
    data[i + 3] = 255 * cover;
  }
  const { width, height } = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).trim({ background: "#0000", threshold: 40 }).png({ compressionLevel: 9 }).toFile(path.join(ROOT, `media/stills/${name}.png`));
  console.log(name, width, height);
}
