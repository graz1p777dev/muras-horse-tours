#!/usr/bin/env node
/**
 * Builds the resting picture of the camp, media/stills/camp.jpg, from an empty meadow and cut-out parts:
 * twenty yurts in a half circle, five equal flag poles and, in the middle, the gazebo, the swing, felt carpets and the fireplace. Where each yurt stands
 * is decided in src/data/camp.ts, which the markers of the site use as well.
 *
 *   node scripts/media/camp.mjs [other output file]
 */
import path from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import sharp from "sharp";
import { CAMP_THINGS, FLAG_POLES } from "../../src/cinematic/flags.ts";
import { CAMP_YURTS } from "../../src/data/camp.ts";
import { ROOT } from "./chrome.mjs";

const [W, H] = [3840, 2160];
const still = (name) => loadImage(path.join(ROOT, "media/stills", name));
const [meadow, left, front, right, ...things] = await Promise.all(["meadow.jpg", "yurt-left.png", "yurt-front.png", "yurt-right.png", ...CAMP_THINGS.map(({ picture }) => `${picture}.png`)].map(still));

const canvas = createCanvas(W, H);
const pen = canvas.getContext("2d");
pen.imageSmoothingQuality = "high";
pen.drawImage(meadow, 0, 0, W, H);

/** Low sun from the right: long soft shadows on the grass to the left. */
const shade = (draw, blur, alpha) => {
  const layer = createCanvas(W, H);
  const brush = layer.getContext("2d");
  brush.filter = `blur(${blur}px)`;
  brush.fillStyle = "rgb(26 32 8)";
  draw(brush);
  pen.save();
  pen.globalCompositeOperation = "multiply";
  pen.globalAlpha = alpha;
  pen.drawImage(layer, 0, 0);
  pen.restore();
};
const ellipse = (brush, x, y, rx, ry) => {
  brush.beginPath();
  brush.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  brush.fill();
};

/** A picture made small in steps, so that the ornament stays clean. */
const resized = (picture, width) => {
  let current = picture;
  while (current.width / 2 > width) {
    const half = createCanvas(Math.round(current.width / 2), Math.round(current.height / 2));
    const brush = half.getContext("2d");
    brush.imageSmoothingQuality = "high";
    brush.drawImage(current, 0, 0, half.width, half.height);
    current = half;
  }
  return current;
};

// Poles: white, all of one height, on one line behind the yurts.
for (const { x, top, foot } of FLAG_POLES) {
  shade((brush) => ellipse(brush, x * W - 22, foot * H, 46, 5), 3, 0.5);
  const tone = pen.createLinearGradient(x * W - 5, 0, x * W + 5, 0);
  [["#8f8a80", 0], ["#d9d3c8", 0.45], ["#fffaf0", 0.8], ["#d8d0c2", 1]].forEach(([colour, at]) => tone.addColorStop(at, colour));
  pen.fillStyle = tone;
  pen.fillRect(x * W - 4.5, top * H, 9, (foot - top) * H);
  pen.fillStyle = "#e9dfc9";
  ellipse(pen, x * W, top * H, 7, 7);
}

const yurts = CAMP_YURTS.map((yurt) => ({ x: yurt.x * W, base: yurt.base * H, width: yurt.width * W, picture: yurt.door < 0 ? left : yurt.door > 0 ? right : front })).sort((a, b) => a.base - b.base);
shade((brush) => {
  for (const { x, base, width } of yurts) {
    brush.beginPath();
    brush.moveTo(x + width * 0.4, base - width * 0.03);
    brush.lineTo(x - width * 0.9, base - width * 0.02);
    brush.lineTo(x - width * 1.3, base - width * 0.07);
    brush.lineTo(x - width * 0.85, base - width * 0.17);
    brush.lineTo(x + width * 0.4, base - width * 0.2);
    brush.fill();
  }
}, 8, 0.7);
yurts.forEach(({ x, base, width, picture }, i) => {
  const height = (width * picture.height) / picture.width;
  shade((brush) => ellipse(brush, x - width * 0.01, base - width * 0.075, width * 0.52, width * 0.095), width * 0.012, 0.75);
  pen.save();
  pen.filter = `brightness(${1.12 + 0.03 * Math.sin(i * 2.4)}) saturate(0.92)`;
  pen.drawImage(resized(picture, width), x - width / 2, base - height, width, height);
  pen.restore();
});

CAMP_THINGS.forEach((thing, i) => {
  const picture = things[i];
  const [x, base, width] = [thing.x * W, thing.base * H, thing.width * W];
  const height = (width * picture.height) / picture.width;
  const small = resized(picture, width);
  const outline = createCanvas(Math.ceil(width), Math.ceil(height));
  const brush = outline.getContext("2d");
  brush.drawImage(small, 0, 0, outline.width, outline.height);
  brush.globalCompositeOperation = "source-in";
  brush.fillStyle = "rgb(26 32 8)";
  brush.fillRect(0, 0, outline.width, outline.height);
  // The shape itself laid on the grass, away from the sun.
  pen.save();
  pen.globalAlpha = 0.5;
  pen.setTransform(1, 0, 1.3, 0.2, x - width / 2 - 1.3 * height, base - 0.2 * height - width * 0.02);
  pen.drawImage(outline, 0, 0);
  pen.restore();
  shade((layer) => ellipse(layer, x - width * 0.02, base - width * 0.05, width * 0.44, width * 0.06), width * 0.02, thing.picture === "gazebo" ? 0.8 : 0.3);
  pen.save();
  pen.filter = "brightness(0.95) saturate(0.86)";
  pen.drawImage(small, x - width / 2, base - height, width, height);
  pen.restore();
});

await sharp(await canvas.encode("png")).jpeg({ quality: 93, chromaSubsampling: "4:4:4" }).toFile(process.argv[2] ?? path.join(ROOT, "media/stills/camp.jpg"));
