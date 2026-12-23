#!/usr/bin/env node
/**
 * Joins the three clips of media/raw into the film for the main address, and copies the two sharp
 * resting pictures. Run after `npm run media:prepare`.
 */
import { execFile as execFileCb } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { SCENES } from "./config.mjs";
import { frameName } from "./lib.mjs";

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
  await writeFile(list, SCENES.map(({ id }) => `file '${path.join(ROOT, "media/raw", `${id}.mp4`)}'\n`).join(""));
  await Promise.all(
    VERSIONS.map(async ({ file, width, crf }) => {
      await execFile("ffmpeg", [
        ...["-nostdin", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", list, "-an"],
        ...["-vf", `scale=${width}:-2:flags=lanczos,format=yuv420p`, "-c:v", "libx264", "-preset", "slow"],
        ...["-crf", String(crf), "-g", "24", "-movflags", "+faststart", path.join(out, file)],
      ]);
      console.log(file, `${((await stat(path.join(out, file))).size / 1e6).toFixed(1)} MB`);
    }),
  );
  const generated = path.join(ROOT, "public/media/generated");
  await copyFile(path.join(generated, "muras-horse", frameName(1)), path.join(out, "first.webp"));
  await copyFile(path.join(generated, "song-kol", frameName(SCENES[2].maxFrames)), path.join(out, "last.webp"));
} finally {
  await rm(temp, { recursive: true, force: true });
}
