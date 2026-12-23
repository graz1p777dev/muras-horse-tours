#!/usr/bin/env node
/**
 * Prepares the sounds of the journey: `node scripts/media/prepare-sound.mjs`.
 * The hoofbeats come from the audio of the filmed gallop, the rest from media/raw/sound (docs/MEDIA.md, section 7).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const raw = (name) => `${ROOT}media/raw/${name}`;
const out = `${ROOT}public/media/sound`;
/** A loop repeats its first moments at the end, so the gap that MP3 adds is never heard. Same value in sound.ts. */
const OVERLAP = 0.2;

/** Loop length and melting of the tail into the head in seconds, Hz below which it is cleaned, loudness in LUFS. */
const LOOPS = [
  // 52.545 s is where the rhythm of the strumming meets its beginning again.
  { name: "music", length: 52.545, melt: 0.04, start: 0.12, loudness: -20, channels: 2 },
  { name: "wind", length: 16, rumble: 160, loudness: -32, channels: 1 },
  { name: "birds", length: 16, rumble: 300, loudness: -28, channels: 2 },
  { name: "lake", length: 14, rumble: 120, loudness: -28, channels: 2 },
  { name: "flags", length: 10, rumble: 100, loudness: -28, channels: 2 },
];
const SHOTS = ["bow", "arrow", "hit", "paint", "paper", "neigh", "breath", "heart"];

const ffmpeg = (args) => execFileSync("ffmpeg", ["-hide_banner", ...args], { stdio: ["ignore", "ignore", "pipe"] });
const save = (name, input, filter, channels, rate = "96k") => {
  const file = `${out}/${name}.mp3`;
  ffmpeg(["-v", "error", "-y", "-i", input, "-vn", "-filter_complex", filter, "-ac", channels, "-ar", "44100", "-b:a", rate, file]);
  console.log(`${name}.mp3 ${Math.round(statSync(file).size / 1024)} KB`);
};
/** Gain that brings the loudest moment to -3 dB. */
const toPeak = (input) => {
  const log = execFileSync("sh", ["-c", 'ffmpeg -hide_banner -i "$0" -af volumedetect -f null - 2>&1', input]).toString();
  return -3 - Number(log.match(/max_volume: ([-\d.]+)/)[1]);
};

mkdirSync(out, { recursive: true });
for (const { name, length, melt = 0, start = 0, rumble = 30, loudness, channels } of LOOPS) {
  const cycle = melt
    ? `[0]asplit[a][b];[a]atrim=${start + melt}:${start + length + melt},asetpts=N/SR/TB[a1];[b]atrim=${start}:${start + melt},asetpts=N/SR/TB[b1];[a1][b1]acrossfade=d=${melt}:c1=qsin:c2=qsin`
    : `[0]atrim=0:${length}`;
  const clean = `highpass=f=${rumble},highpass=f=${rumble}`;
  const samples = Math.round(length * 44100);
  // One gain for the whole file: a changing one would be heard at the seam.
  const measured = execFileSync("sh", ["-c", 'ffmpeg -hide_banner -i "$0" -af "$1,ebur128" -f null - 2>&1', raw(`sound/${name}.mp3`), clean]).toString();
  const gain = loudness - Number([...measured.matchAll(/I:\s+([-\d.]+) LUFS/g)].at(-1)[1]);
  save(name, raw(`sound/${name}.mp3`), `${cycle},aresample=44100,${clean},volume=${gain}dB,alimiter=limit=0.8:level=0,aloop=loop=1:size=${samples},atrim=0:${length + OVERLAP}`, channels, name === "music" ? "128k" : "80k");
}
for (const name of SHOTS) {
  const input = raw(`sound/${name}.mp3`);
  save(name, input, `[0]volume=${toPeak(input)}dB`, 1);
}
save("hooves", raw("muras-horse.mp4"), "[0]atrim=0:7,highpass=f=35,volume=2dB", 1, "128k");
