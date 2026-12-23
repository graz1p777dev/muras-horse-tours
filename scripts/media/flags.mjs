#!/usr/bin/env node
/** Builds the strip of flags for the camp: node scripts/media/flags.mjs */
import { readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { FLAG_ORDER } from "../../src/cinematic/flags.ts";
import { ROOT } from "./chrome.mjs";

const [TILE, HEIGHT] = [512, 320];
/** Width that gives a 960 px high drawing its true shape; the emblems are not stretched. */
const WIDE = { kg: 1440, kz: 1440, kr: 1440 };

async function flag(code) {
  const svg = await readFile(path.join(ROOT, `node_modules/flag-icons/flags/4x3/${code}.svg`));
  const drawn = await sharp(svg, { density: 200 }).resize(1280, 960).png().toBuffer();
  if (!WIDE[code]) return sharp(drawn).resize(TILE, HEIGHT, { fit: "fill" }).png().toBuffer();
  const width = WIDE[code];
  const { data } = await sharp(drawn).extract({ left: 1276, top: 4, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const field = sharp({ create: { width, height: 960, channels: 3, background: { r: data[0], g: data[1], b: data[2] } } });
  // The Kazakh ornament stays at the pole while the sun moves to the middle.
  const parts =
    code === "kz"
      ? [
          { input: await sharp(drawn).extract({ left: 0, top: 0, width: 210, height: 960 }).toBuffer(), left: 0, top: 0 },
          { input: await sharp(drawn).extract({ left: 230, top: 0, width: 1050, height: 960 }).toBuffer(), left: width / 2 - 410, top: 0 },
        ]
      : [{ input: drawn, left: (width - 1280) / 2, top: 0 }];
  return sharp(await field.composite(parts).png().toBuffer()).resize(TILE, HEIGHT, { fit: "fill" }).png().toBuffer();
}

const tiles = await Promise.all(FLAG_ORDER.map(flag));
const out = path.join(ROOT, "public/media/images/flags.webp");
const { size } = await sharp({ create: { width: TILE * tiles.length, height: HEIGHT, channels: 3, background: "#000" } })
  .composite(tiles.map((input, i) => ({ input, left: i * TILE, top: 0 })))
  .webp({ quality: 88 })
  .toFile(out);
console.log(`flags.webp: ${Math.round(size / 1024)} KB`);
