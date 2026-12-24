#!/usr/bin/env node
/**
 * The ribbon of flags behind the choice of yurts: about an eighth of each flag, sewn side by side.
 * node scripts/media/ribbon.mjs. To change the countries, edit PIECES.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "./chrome.mjs";

const [WIDTH, HEIGHT] = [200, 256];
/** Country and the part of its flag that is shown: left, top, width and height as shares of the flag. */
const PIECES = [
  ["kg", 0.31, 0.19, 0.36, 0.62], ["de", 0.3, 0.17, 0.36, 0.62], ["us", 0.2, 0.2, 0.34, 0.58], ["fr", 0.18, 0.2, 0.36, 0.6],
  ["th", 0.3, 0.1, 0.45, 0.78], ["it", 0.48, 0.2, 0.36, 0.6], ["ch", 0.3, 0.16, 0.4, 0.68], ["es", 0.14, 0.18, 0.36, 0.62],
  ["gb", 0.2, 0.1, 0.42, 0.72], ["kz", 0.32, 0.18, 0.38, 0.64], ["nl", 0.3, 0.18, 0.36, 0.62], ["se", 0.22, 0.2, 0.36, 0.6],
  ["jp", 0.34, 0.2, 0.36, 0.6], ["pl", 0.3, 0.2, 0.36, 0.6], ["be", 0.16, 0.2, 0.36, 0.6], ["cz", 0.18, 0.2, 0.36, 0.6],
  ["kr", 0.3, 0.16, 0.4, 0.68], ["at", 0.3, 0.18, 0.36, 0.62], ["fi", 0.18, 0.2, 0.36, 0.6], ["ca", 0.3, 0.16, 0.4, 0.68],
];

const pieces = await Promise.all(
  PIECES.map(async ([code, x, y, w, h]) => {
    const svg = await readFile(path.join(ROOT, `node_modules/flag-icons/flags/4x3/${code}.svg`));
    const area = { left: Math.round(x * 1280), top: Math.round(y * 960), width: Math.round(w * 1280), height: Math.round(h * 960) };
    const drawn = await sharp(svg, { density: 200 }).resize(1280, 960).flatten().png().toBuffer();
    return sharp(drawn).extract(area).resize(WIDTH, HEIGHT, { fit: "cover" }).png().toBuffer();
  }),
);
const { size } = await sharp({ create: { width: WIDTH * pieces.length, height: HEIGHT, channels: 3, background: "#000" } })
  .composite(pieces.map((input, i) => ({ input, left: i * WIDTH, top: 0 })))
  .webp({ quality: 80 })
  .toFile(path.join(ROOT, "public/media/images/ribbon.webp"));
console.log(`ribbon.webp: ${PIECES.length} flags, ${Math.round(size / 1024)} KB`);
