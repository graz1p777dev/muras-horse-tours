#!/usr/bin/env node
/**
 * Turns the two 24 fps horse clips of media/raw into one 60 fps clip, media/smooth/ride.mp4,
 * and draws the pictures in between, also across the join. The timing is in gallop.mjs.
 * Needs an Apple silicon Mac with the Swift compiler. Run before `media:compose`.
 */
import { execFile as execFileCb, spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { RIDE, source } from "./gallop.mjs";

const execFile = promisify(execFileCb);
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const OUT = path.join(ROOT, "media/smooth");
/** Full size, because the camera moves into the picture later. */
const [WIDTH, HEIGHT] = [3840, 2160];
/** The horse freezes from frame 171 of the first clip; the second one is needed up to the eye. */
const USED = "lte(n,170)+eq(n,181)+between(n,192,260)";

const temp = await mkdtemp(path.join(os.tmpdir(), "muras-smooth-"));
try {
  await mkdir(OUT, { recursive: true });
  const tool = path.join(temp, "interpolate");
  await execFile("swiftc", ["-O", path.join(ROOT, "scripts/media/interpolate.swift"), "-o", tool]);
  const plan = path.join(temp, "plan.txt");
  await writeFile(plan, Array.from({ length: RIDE }, (_, frame) => source(frame).toFixed(4)).join("\n"));
  const list = path.join(temp, "clips.txt");
  await writeFile(list, ["muras-horse", "eye-to-arrow"].map((id) => `file '${path.join(ROOT, "media/raw", `${id}.mp4`)}'\n`).join(""));

  const raw = ["-f", "rawvideo", "-pix_fmt", "bgra"];
  const reader = spawn(
    "ffmpeg",
    ["-nostdin", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-an", "-vf", `select='${USED}',scale=${WIDTH}:${HEIGHT}:flags=lanczos`, "-fps_mode", "passthrough", ...raw, "-"],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  const drawer = spawn(tool, [String(WIDTH), String(HEIGHT), plan], { stdio: ["pipe", "pipe", "inherit"] });
  const writer = spawn(
    "ffmpeg",
    [
      ...["-v", "error", "-y", ...raw, "-s", `${WIDTH}x${HEIGHT}`, "-r", "60", "-i", "-"],
      ...["-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "10"],
      ...["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", path.join(OUT, "ride.mp4")],
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  reader.stdout.pipe(drawer.stdin);
  drawer.stdout.pipe(writer.stdin);
  await Promise.all(
    [reader, drawer, writer].map(
      (child) => new Promise((resolve, reject) => child.on("error", reject).on("close", (code) => (code ? reject(new Error(`${child.spawnfile} stopped with code ${code}`)) : resolve()))),
    ),
  );
  console.log(`ride: ${RIDE} frames, ${(RIDE / 60).toFixed(3)} s`);
} finally {
  await rm(temp, { recursive: true, force: true });
}
