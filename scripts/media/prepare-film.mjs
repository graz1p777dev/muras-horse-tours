#!/usr/bin/env node
/**
 * Joins the clips of media/scenes into the film for the main address, and saves the two sharp
 * resting pictures. Run after `npm run media:compose`.
 */
import { execFile as execFileCb } from "node:child_process";
import { mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { SCENES } from "./config.mjs";

const execFile = promisify(execFileCb);
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const out = path.join(ROOT, "public/media/film");
const VERSIONS = [
  // Sharper and lighter, for devices that decode HEVC in hardware.
  { file: "desktop-hevc.mp4", width: 3200, crf: 24, codec: ["libx265", "-tag:v", "hvc1", "-x265-params", "log-level=error"] },
  { file: "desktop.mp4", width: 2560, crf: 23, codec: ["libx264"] },
  { file: "phone.mp4", width: 1440, crf: 25, codec: ["libx264"] },
];
const COLOUR = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"];

const temp = await mkdtemp(path.join(os.tmpdir(), "muras-film-"));
try {
  await mkdir(out, { recursive: true });
  const list = path.join(temp, "clips.txt");
  await writeFile(list, SCENES.map(({ id }) => `file '${path.join(ROOT, "media/scenes", `${id}.mp4`)}'\n`).join(""));
  await Promise.all(
    VERSIONS.map(async ({ file, width, crf, codec }) => {
      await execFile("ffmpeg", [
        ...["-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-an"],
        ...["-vf", `scale=${width}:-2:flags=lanczos,format=yuv420p`, "-c:v", ...codec, ...COLOUR, "-preset", codec[0] === "libx265" ? "medium" : "slow"],
        ...["-crf", String(crf), "-g", "60", "-movflags", "+faststart", path.join(out, file)],
      ]);
      console.log(file, `${((await stat(path.join(out, file))).size / 1e6).toFixed(1)} MB`);
    }),
  );
  // The first screen and the camp stay on these, so they come from the full-size pictures.
  const first = path.join(temp, "first.png");
  await execFile("ffmpeg", ["-v", "error", "-y", "-i", path.join(ROOT, "media/raw/muras-horse.mp4"), "-frames:v", "1", first]);
  for (const [file, picture, width] of [["first", first, 3840], ["last", path.join(ROOT, "media/stills/camp.jpg"), 3840]]) {
    await sharp(picture).resize(width).webp({ quality: 84 }).toFile(path.join(out, `${file}.webp`));
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
