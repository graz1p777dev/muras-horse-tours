#!/usr/bin/env node
/**
 * Turns the 24 fps clips of media/raw into even 60 fps clips in media/smooth.
 * Drops frames where the footage stands still by mistake and draws the pictures in between.
 * Needs an Apple silicon Mac with the Swift compiler. Run before `media:prepare` and `media:film`.
 */
import { execFile as execFileCb, spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Transform } from "node:stream";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { repair, track } from "./arrow.mjs";
import { SCENES } from "./config.mjs";

const execFile = promisify(execFileCb);
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const OUT = path.join(ROOT, "media/smooth");
const SOURCE_FPS = 24;
const FPS = 60;
const [WIDTH, HEIGHT] = [2560, 1440];

/** Frames used from each 192-frame clip. The horse freezes from frame 171; the arrow clip ends on a near-repeat. */
const USED = {
  "muras-horse": (frame) => frame <= 170 || frame === 181,
  "eye-to-arrow": (frame) => frame <= 190,
  "song-kol": () => true,
};

/** Source frames of the arrow clip where the arrow races through the forest, and its head in the first of them, px. */
const ARROW = { clip: 1, first: 78, last: 107, head: 813 };

/** Lays the aligned arrow over the drawn pictures as they pass by. */
async function arrowRepair(plan, used) {
  const size = WIDTH * HEIGHT * 4;
  const count = ARROW.last - ARROW.first + 1;
  const { stdout } = await execFile(
    "ffmpeg",
    ["-v", "error", "-i", path.join(ROOT, "media/raw", `${SCENES[ARROW.clip].id}.mp4`), "-vf", `trim=start_frame=${ARROW.first},setpts=PTS-STARTPTS,scale=${WIDTH}:${HEIGHT}:flags=lanczos`, "-frames:v", String(count), "-f", "rawvideo", "-pix_fmt", "bgra", "-"],
    { encoding: "buffer", maxBuffer: size * (count + 1) },
  );
  const frames = Array.from({ length: count }, (_, i) => stdout.subarray(i * size, (i + 1) * size));
  const steps = track(frames, WIDTH, ARROW.head);
  const first = used.indexOf(ARROW.clip * 192 + ARROW.first);

  const picture = Buffer.alloc(size);
  let filled = 0;
  let index = 0;
  return new Transform({
    transform(chunk, _, done) {
      for (let at = 0; at < chunk.length; ) {
        const taken = chunk.copy(picture, filled, at);
        at += taken;
        filled += taken;
        if (filled < size) break;
        filled = 0;
        const position = plan[index++] - first;
        const step = Math.floor(position);
        const phase = position - step;
        if (steps[step] && phase > 0.01) repair(picture, frames[step], frames[step + 1], steps[step], phase, WIDTH);
        this.push(Buffer.from(picture));
      }
      done();
    },
  });
}

const temp = await mkdtemp(path.join(os.tmpdir(), "muras-smooth-"));
try {
  await mkdir(OUT, { recursive: true });
  const tool = path.join(temp, "interpolate");
  await execFile("swiftc", ["-O", path.join(ROOT, "scripts/media/interpolate.swift"), "-o", tool]);

  // All clips go through as one film, so the joins are drawn in as well.
  const plan = [];
  const used = [];
  const parts = [];
  for (const [clip, { id }] of SCENES.entries()) {
    const frames = Array.from({ length: 192 }, (_, i) => i).filter(USED[id]);
    const count = Math.round((frames.length / SOURCE_FPS) * FPS);
    parts.push({ id, start: plan.length, end: plan.length + count });
    for (let i = 0; i < count; i++) plan.push(used.length + (i * frames.length) / count);
    used.push(...frames.map((frame) => clip * 192 + frame));
  }
  const planFile = path.join(temp, "plan.txt");
  await writeFile(planFile, plan.map((position) => position.toFixed(4)).join("\n"));
  const list = path.join(temp, "clips.txt");
  await writeFile(list, SCENES.map(({ id }) => `file '${path.join(ROOT, "media/raw", `${id}.mp4`)}'\n`).join(""));

  const dropped = Array.from({ length: SCENES.length * 192 }, (_, i) => i).filter((i) => !used.includes(i));
  const select = `select='not(${dropped.map((i) => `eq(n,${i})`).join("+")})'`;
  const repairer = await arrowRepair(plan, used);
  const raw = ["-f", "rawvideo", "-pix_fmt", "bgra"];
  const reader = spawn(
    "ffmpeg",
    ["-nostdin", "-v", "error", "-f", "concat", "-safe", "0", "-i", list, "-an", "-vf", `${select},scale=${WIDTH}:${HEIGHT}:flags=lanczos`, "-fps_mode", "passthrough", ...raw, "-"],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  const drawer = spawn(tool, [String(WIDTH), String(HEIGHT), planFile], { stdio: ["pipe", "pipe", "inherit"] });
  const split = parts.map(({ start, end }, i) => `[c${i}]trim=start_frame=${start}:end_frame=${end},setpts=PTS-STARTPTS,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[o${i}]`);
  const writer = spawn(
    "ffmpeg",
    [
      ...["-v", "error", "-y", ...raw, "-s", `${WIDTH}x${HEIGHT}`, "-r", String(FPS), "-i", "-"],
      ...["-filter_complex", `split=${parts.length}${parts.map((_, i) => `[c${i}]`).join("")};${split.join(";")}`],
      ...parts.flatMap(({ id }, i) => ["-map", `[o${i}]`, "-c:v", "libx264", "-preset", "fast", "-crf", "10", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", path.join(OUT, `${id}.mp4`)]),
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  reader.stdout.pipe(drawer.stdin);
  drawer.stdout.pipe(repairer).pipe(writer.stdin);
  await Promise.all(
    [reader, drawer, writer].map(
      (child) => new Promise((resolve, reject) => child.on("error", reject).on("close", (code) => (code ? reject(new Error(`${child.spawnfile} stopped with code ${code}`)) : resolve()))),
    ),
  );
  for (const { id, start, end } of parts) console.log(`${id}: ${end - start} frames, ${((end - start) / FPS).toFixed(3)} s`);
} finally {
  await rm(temp, { recursive: true, force: true });
}
