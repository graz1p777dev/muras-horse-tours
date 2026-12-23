#!/usr/bin/env node
/**
 * Joins the three clips of media/smooth into the film for the main address, and saves the two sharp
 * resting pictures. Run after `npm run media:smooth`.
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
  { file: "desktop.mp4", width: 1920, crf: 26 },
  { file: "phone.mp4", width: 1440, crf: 28 },
];

const temp = await mkdtemp(path.join(os.tmpdir(), "muras-film-"));
try {
  await mkdir(out, { recursive: true });
  const list = path.join(temp, "clips.txt");
  await writeFile(list, SCENES.map(({ id }) => `file '${path.join(ROOT, "media/smooth", `${id}.mp4`)}'\n`).join(""));
  await Promise.all(
    VERSIONS.map(async ({ file, width, crf }) => {
      await execFile("ffmpeg", [
        ...["-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-an"],
        ...["-vf", `scale=${width}:-2:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "slow"],
        ...["-crf", String(crf), "-g", "60", "-movflags", "+faststart", path.join(out, file)],
      ]);
      console.log(file, `${((await stat(path.join(out, file))).size / 1e6).toFixed(1)} MB`);
    }),
  );
  // The first screen and the camp stay on these, so they come from the full-size clips.
  for (const [file, id, seek] of [["first", "muras-horse", []], ["last", "song-kol", ["-sseof", "-0.5"]]]) {
    const still = path.join(temp, `${file}.png`);
    await execFile("ffmpeg", ["-v", "error", "-y", ...seek, "-i", path.join(ROOT, "media/raw", `${id}.mp4`), ...(seek.length ? ["-update", "1"] : ["-frames:v", "1"]), still]);
    await sharp(still).resize(3072).webp({ quality: 76 }).toFile(path.join(out, `${file}.webp`));
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
