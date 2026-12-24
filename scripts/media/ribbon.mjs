#!/usr/bin/env node
/**
 * The ribbon of flags behind the choice of yurts: a narrow strip of each flag, sewn side by side.
 * node scripts/media/ribbon.mjs. To change the countries, edit PIECES.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { ROOT } from "./chrome.mjs";

/** 32 pieces of 128 px: a texture wider than 4096 px does not open on every phone. */
const [WIDTH, HEIGHT] = [128, 256];
/** Country and the part of its flag that is shown: left, top and height as shares of the flag. */
const PIECES = [
  ["kg", 0.37, 0.17, 0.66], ["de", 0.3, 0.17, 0.62], ["us", 0.22, 0.16, 0.6], ["fr", 0.22, 0.2, 0.6],
  ["th", 0.3, 0.1, 0.78], ["it", 0.54, 0.2, 0.6], ["ch", 0.375, 0.16, 0.68], ["es", 0.2, 0.18, 0.62],
  ["gb", 0.36, 0.1, 0.72], ["kz", 0.38, 0.18, 0.64], ["nl", 0.3, 0.18, 0.62], ["se", 0.24, 0.2, 0.6],
  ["kr", 0.36, 0.16, 0.68], ["pl", 0.3, 0.2, 0.6], ["be", 0.22, 0.2, 0.6], ["au", 0.1, 0.06, 0.62],
  ["jp", 0.4, 0.2, 0.6], ["cz", 0.22, 0.2, 0.6], ["ie", 0.22, 0.2, 0.6], ["fi", 0.22, 0.2, 0.6],
  ["at", 0.3, 0.18, 0.62], ["tr", 0.24, 0.2, 0.6], ["pt", 0.28, 0.2, 0.6], ["no", 0.2, 0.2, 0.6],
  ["ca", 0.37, 0.16, 0.68], ["hu", 0.3, 0.18, 0.62], ["in", 0.38, 0.18, 0.64], ["dk", 0.24, 0.2, 0.6],
  ["br", 0.38, 0.18, 0.64], ["il", 0.38, 0.16, 0.68], ["uz", 0.1, 0.14, 0.7], ["sg", 0.1, 0.2, 0.6],
];

const pieces = await Promise.all(
  PIECES.map(async ([code, x, y, h]) => {
    const svg = await readFile(path.join(ROOT, `node_modules/flag-icons/flags/4x3/${code}.svg`));
    const area = { left: Math.round(x * 1280), top: Math.round(y * 960), width: Math.round((h * 960 * WIDTH) / HEIGHT), height: Math.round(h * 960) };
    const drawn = await sharp(svg, { density: 200 }).resize(1280, 960).flatten().png().toBuffer();
    return sharp(drawn).extract(area).resize(WIDTH, HEIGHT, { fit: "cover" }).png().toBuffer();
  }),
);
const { size } = await sharp({ create: { width: WIDTH * pieces.length, height: HEIGHT, channels: 3, background: "#000" } })
  .composite(pieces.map((input, i) => ({ input, left: i * WIDTH, top: 0 })))
  .webp({ quality: 80 })
  .toFile(path.join(ROOT, "public/media/images/ribbon.webp"));
console.log(`ribbon.webp: ${PIECES.length} flags, ${Math.round(size / 1024)} KB`);
