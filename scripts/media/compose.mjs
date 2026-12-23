#!/usr/bin/env node
/**
 * Finishes the film: media/smooth in, media/scenes out.
 * The camera flies from the running horse into its eye; the pupil runs out as paint, dries into the map and opens on the camp.
 * Needs the installed Chrome. Run after `media:smooth`.
 *
 *   node scripts/media/compose.mjs                          all clips
 *   node scripts/media/compose.mjs eye-to-map             one clip
 *   node scripts/media/compose.mjs eye-to-map 150,200 DIR single frames as JPEG
 */
import { spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { CAMP_GLSL, FLAGS_AT_FILM_END } from "../../src/cinematic/flags.ts";
import { ROOT, openStudio } from "./chrome.mjs";
import { RIDE, SPLIT, camera } from "./gallop.mjs";

const [WIDTH, HEIGHT, FPS] = [2560, 1440, 60];
/** The ride comes in full size, because the camera moves into it. */
const [WIDE, HIGH] = [3840, 2160];
const SIZE = WIDE * HIGH * 4;

/** Clip: the first frame of the ride it needs, how many of them, and its length in frames. */
export const CLIPS = {
  "muras-horse": { from: 0, used: SPLIT, length: SPLIT },
  "eye-to-map": { from: SPLIT, used: RIDE - SPLIT, length: 440 },
  "song-kol": { from: 0, used: 0, length: 330 },
};

const [only, wanted, folder] = process.argv.slice(2);
const picked = wanted?.split(",").map(Number);
const names = only ? [only] : Object.keys(CLIPS);
const out = path.join(ROOT, "media/scenes");
await mkdir(out, { recursive: true });

const cameras = Array.from({ length: RIDE }, (_, frame) => camera(frame));
const { country } = JSON.parse(await readFile(path.join(ROOT, "scripts/media/studio/border.json"), "utf8"));

/** Frames of the footage as raw pictures, one after another. */
async function* footage({ from, used }) {
  if (!used) return;
  const chosen = picked ? `select='${picked.map((frame) => `eq(n,${Math.min(frame, used - 1)})`).join("+")}',` : "";
  const reader = spawn("ffmpeg", ["-nostdin", "-v", "error", "-i", path.join(ROOT, "media/smooth/ride.mp4"), "-vf", `trim=start_frame=${from}:end_frame=${from + used},setpts=PTS-STARTPTS,${chosen}scale=${WIDE}:${HIGH}`, "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { stdio: ["ignore", "pipe", "inherit"] });
  let picture = Buffer.allocUnsafe(SIZE);
  let filled = 0;
  for await (const chunk of reader.stdout) {
    for (let at = 0; at < chunk.length; ) {
      const taken = chunk.copy(picture, filled, at);
      at += taken;
      filled += taken;
      if (filled < SIZE) break;
      yield picture;
      picture = Buffer.allocUnsafe(SIZE);
      filled = 0;
    }
  }
}

async function compose(name) {
  const clip = CLIPS[name];
  const frames = picked ?? Array.from({ length: clip.length }, (_, i) => i);
  const source = footage(clip);
  let given = -1;
  const encoder =
    !picked &&
    spawn(
      "ffmpeg",
      [
        ...["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${WIDTH}x${HEIGHT}`, "-r", String(FPS), "-i", "-"],
        ...["-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "fast", "-crf", "10"],
        ...["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", path.join(out, `${name}.mp4`)],
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
  let done;
  const finished = new Promise((resolve) => (done = resolve));
  let taken = 0;

  const studio = await openStudio({
    async "/footage"(request, response) {
      const frame = Number(request.url.split("=")[1]);
      const next = Math.min(frame, clip.used - 1);
      if (next === given || !clip.used) return response.writeHead(204).end();
      given = next;
      response.end((await source.next()).value);
    },
    "/frame"(request, response) {
      const chunks = [];
      request.on("data", (chunk) => chunks.push(chunk));
      request.on("end", async () => {
        const picture = Buffer.concat(chunks);
        if (picked) await sharp(picture, { raw: { width: WIDTH, height: HEIGHT, channels: 4 } }).removeAlpha().jpeg({ quality: 90 }).toFile(path.join(folder, `${name}-${String(frames[taken]).padStart(3, "0")}.jpg`));
        else if (!encoder.stdin.write(picture)) await new Promise((resolve) => encoder.stdin.once("drain", resolve));
        response.end();
        if (++taken === frames.length) done();
      });
    },
  });
  try {
    const page = await studio.page();
    await page.evaluate(
      async ([scene, list, length, given]) => {
        const { prepare } = await import("/scripts/media/studio/page.js");
        const studio = await prepare(given);
        for (const frame of list) {
          const answer = await fetch(`/footage?frame=${frame}`);
          const picture = answer.status === 200 ? new Uint8Array(await answer.arrayBuffer()) : null;
          await fetch("/frame", { method: "POST", body: studio.draw(scene, frame, length, picture) });
        }
      },
      [name, frames, clip.length, { cameras, split: SPLIT, flagsAtEnd: FLAGS_AT_FILM_END, border: country, campCode: CAMP_GLSL }],
    );
    await finished;
    if (encoder) {
      encoder.stdin.end();
      await new Promise((resolve, reject) => encoder.on("close", (code) => (code ? reject(new Error(`ffmpeg stopped with code ${code}`)) : resolve())));
      console.log(`${name}: ${clip.length} frames, ${(clip.length / FPS).toFixed(3)} s`);
    }
  } finally {
    await studio.close();
  }
}

await Promise.all(names.map(compose));
