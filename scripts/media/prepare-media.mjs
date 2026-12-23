#!/usr/bin/env node
/**
 * Extracts scroll-driven WebP frame sequences, mobile variants, posters, and manifests.
 *
 * Usage:
 *   npm run media:prepare [sceneId ...] [-- --width 1600 --quality 72 --max-frames 150]
 */
import { execFile as execFileCb } from "node:child_process";
import { realpathSync } from "node:fs";
import { access, mkdir, mkdtemp, readdir, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";
import { ENCODE_CONCURRENCY, POSTER_QUALITY, RAW_EXTENSIONS, SCENES } from "./config.mjs";
import {
  applyOverrides,
  buildManifest,
  fitDimensions,
  formatBytes,
  frameName,
  mapConcurrent,
  mobileIndices,
  outputFps,
  parseCliArgs,
  parseFps,
  roundFps,
  toEvenFloor,
} from "./lib.mjs";

const execFile = promisify(execFileCb);
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const MAX_EXEC_BUFFER = 10 * 1024 * 1024;

/**
 * @typedef {import("./config.mjs").SceneConfig} SceneConfig
 * @typedef {import("./lib.mjs").SequenceManifestData} SequenceManifestData
 */

/**
 * Check whether a filesystem path exists and is readable.
 * @param {string} targetPath
 * @returns {Promise<boolean>}
 */
async function exists(targetPath) {
  try {
    await access(targetPath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve source video for a scene: media/raw/<id>.{mp4,mov,webm} first,
 * falling back to media/placeholder/<id>.mp4 (marked placeholder: true).
 * @param {string} id
 * @param {string} root
 * @returns {Promise<{ path: string; placeholder: boolean } | null>}
 */
export async function resolveSource(id, root = ROOT) {
  for (const ext of RAW_EXTENSIONS) {
    const candidate = path.join(root, "media", "raw", `${id}${ext}`);
    if (await exists(candidate)) return { path: candidate, placeholder: false };
  }
  for (const ext of RAW_EXTENSIONS) {
    const candidate = path.join(root, "media", "placeholder", `${id}${ext}`);
    if (await exists(candidate)) return { path: candidate, placeholder: true };
  }
  return null;
}

/**
 * Probe and validate a video file via ffprobe.
 * @param {string} sourcePath
 * @returns {Promise<{ width: number; height: number; duration: number; sourceFps: number }>}
 */
async function probeVideo(sourcePath) {
  let stdout;
  try {
    ({ stdout } = await execFile(
      "ffprobe",
      ["-v", "error", "-print_format", "json", "-show_format", "-show_streams", sourcePath],
      { maxBuffer: MAX_EXEC_BUFFER },
    ));
  } catch (error) {
    const err = /** @type {NodeJS.ErrnoException & { stderr?: string }} */ (error);
    if (err.code === "ENOENT") {
      throw new Error("ffprobe was not found in PATH. Install ffmpeg/ffprobe to prepare media.");
    }
    throw new Error(`ffprobe failed on ${sourcePath}: ${err.stderr?.trim() || err.message}`);
  }

  const data = JSON.parse(stdout);
  const streams = Array.isArray(data.streams) ? data.streams : [];
  const video = streams.find((stream) => stream?.codec_type === "video");
  if (!video) {
    throw new Error(`No video stream found in ${sourcePath}`);
  }

  const width = Number(video.width);
  const height = Number(video.height);
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    throw new Error(`Invalid video dimensions (${video.width}x${video.height}) in ${sourcePath}`);
  }

  const streamDuration = Number(video.duration);
  const formatDuration = Number(data.format?.duration);
  const duration =
    Number.isFinite(streamDuration) && streamDuration > 0
      ? streamDuration
      : Number.isFinite(formatDuration) && formatDuration > 0
        ? formatDuration
        : NaN;
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error(`Invalid or missing video duration in ${sourcePath}`);
  }

  const sourceFps = parseFps(video.avg_frame_rate) ?? parseFps(video.r_frame_rate);
  if (sourceFps === null) {
    throw new Error(
      `Invalid frame rate (avg=${video.avg_frame_rate}, r=${video.r_frame_rate}) in ${sourcePath}`,
    );
  }

  return { width, height, duration, sourceFps };
}

/**
 * Extract autorotated, evenly sampled PNG frames into a temporary directory via ffmpeg.
 * Never upscales beyond the source; forces even dimensions.
 * @param {string} sourcePath
 * @param {string} extractDir
 * @param {number} fps
 * @param {number} maxWidth
 * @returns {Promise<string[]>}
 */
async function extractFrames(sourcePath, extractDir, fps, maxWidth) {
  const evenMaxWidth = toEvenFloor(maxWidth);
  const vf = `fps=${fps.toFixed(6)},scale='max(2,trunc(min(iw,${evenMaxWidth})/2)*2)':-2`;
  const pattern = path.join(extractDir, "frame_%06d.png");

  try {
    await execFile(
      "ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        sourcePath,
        "-an",
        "-sn",
        "-dn",
        "-vf",
        vf,
        "-compression_level",
        "1",
        "-start_number",
        "1",
        pattern,
      ],
      { maxBuffer: MAX_EXEC_BUFFER },
    );
  } catch (error) {
    const err = /** @type {NodeJS.ErrnoException & { stderr?: string }} */ (error);
    if (err.code === "ENOENT") {
      throw new Error("ffmpeg was not found in PATH. Install ffmpeg to prepare media.");
    }
    throw new Error(`ffmpeg extraction failed on ${sourcePath}: ${err.stderr?.trim() || err.message}`);
  }

  const entries = (await readdir(extractDir))
    .filter((name) => /^frame_\d+\.png$/.test(name))
    .sort();
  if (entries.length === 0) {
    throw new Error(`ffmpeg produced 0 frames for ${sourcePath}`);
  }
  return entries.map((name) => path.join(extractDir, name));
}

/**
 * Encode one frame PNG in the format its name asks for (AVIF for frames, WebP for posters), optionally resizing to exact target dimensions.
 * @param {string} inputPath
 * @param {string} outputPath
 * @param {{ width: number; height: number; resize: boolean; quality: number }} options
 * @returns {Promise<{ width: number; height: number; size: number }>}
 */
async function encodeImage(inputPath, outputPath, options) {
  let pipeline = sharp(inputPath);
  if (options.resize) {
    pipeline = pipeline.resize(options.width, options.height, { fit: "fill" });
  }
  const { quality } = options;
  pipeline = outputPath.endsWith(".avif") ? pipeline.avif({ quality, effort: 4, chromaSubsampling: "4:2:0" }) : pipeline.webp({ quality });
  const info = await pipeline.toFile(outputPath);
  return { width: info.width, height: info.height, size: info.size };
}

/**
 * Atomically replace final sequence directory and poster from staged siblings,
 * restoring the previous directory if swapping fails.
 * @param {string} stagingDir
 * @param {string} finalDir
 * @param {string} posterStaging
 * @param {string} posterFinal
 */
async function swapStagedOutput(stagingDir, finalDir, posterStaging, posterFinal) {
  const backupDir = `${finalDir}.bak-${process.pid}-${Date.now()}`;
  const hadPrevious = await exists(finalDir);

  if (hadPrevious) {
    await rename(finalDir, backupDir);
  }

  let swappedDir = false;
  try {
    await rename(stagingDir, finalDir);
    swappedDir = true;
    await rename(posterStaging, posterFinal);
  } catch (error) {
    if (swappedDir) {
      await rename(finalDir, stagingDir).catch(() => {});
    }
    if (hadPrevious && !(await exists(finalDir)) && (await exists(backupDir))) {
      await rename(backupDir, finalDir).catch(() => {});
    }
    throw error;
  }

  if (hadPrevious) {
    await rm(backupDir, { recursive: true, force: true });
  }
}

/**
 * Prepare a single scene: validate, extract, encode desktop/mobile/poster, write manifest, swap in.
 * @param {SceneConfig} scene
 * @param {string} [root=ROOT]
 * @returns {Promise<{ manifest: SequenceManifestData; posterBytes: number; sourceLabel: string }>}
 */
export async function prepareScene(scene, root = ROOT) {
  // The finished clip (`npm run media:compose`), else the even 60 fps one (`npm run media:smooth`).
  const [scened, smooth] = ["scenes", "smooth"].map((folder) => path.join(root, "media", folder, `${scene.id}.mp4`));
  const drawn = (await exists(scened)) ? scened : (await exists(smooth)) ? smooth : null;
  const source = (await resolveSource(scene.id, root)) ?? (drawn && { path: drawn, placeholder: false });
  if (!source) {
    throw new Error(
      `No source video found (expected media/raw/${scene.id}.{mp4,mov,webm} or media/placeholder/${scene.id}.mp4)`,
    );
  }

  const footage = !source.placeholder && drawn ? drawn : source.path;
  const still = await probeVideo(source.path);
  const probe = await probeVideo(footage);
  const relSource = path.relative(root, footage);
  const sourceTag = source.placeholder ? "placeholder" : "raw";
  console.log(
    `[${scene.id}] source: ${relSource} (${probe.width}x${probe.height}, ${probe.duration.toFixed(2)}s, ${roundFps(probe.sourceFps)} fps, ${sourceTag})`,
  );

  const targetFps = outputFps(probe.sourceFps, probe.duration, scene.maxFrames);
  const generatedRoot = path.join(root, "public", "media", "generated");
  const postersRoot = path.join(root, "public", "media", "posters");
  await mkdir(generatedRoot, { recursive: true });
  await mkdir(postersRoot, { recursive: true });

  const stamp = `${process.pid}-${Date.now()}`;
  const finalDir = path.join(generatedRoot, scene.id);
  const stagingDir = path.join(generatedRoot, `.${scene.id}.tmp-${stamp}`);
  const mobileStagingDir = path.join(stagingDir, "mobile");
  const posterFinal = path.join(postersRoot, `${scene.id}.webp`);
  const posterStaging = path.join(postersRoot, `.${scene.id}.tmp-${stamp}.webp`);
  const extractDir = await mkdtemp(path.join(os.tmpdir(), `muras-media-${scene.id}-`));

  try {
    const extractedPaths = await extractFrames(footage, extractDir, targetFps, scene.desktop.width);

    // Read actual post-autorotation dimensions from the first extracted frame.
    const firstMeta = await sharp(extractedPaths[0]).metadata();
    if (!firstMeta.width || !firstMeta.height) {
      throw new Error(`Could not read dimensions of extracted frame for ${scene.id}`);
    }
    const desktopDims = fitDimensions(firstMeta.width, firstMeta.height, scene.desktop.width);
    const desktopNeedsResize =
      desktopDims.width !== firstMeta.width || desktopDims.height !== firstMeta.height;
    const mobileDims = fitDimensions(desktopDims.width, desktopDims.height, scene.mobile.width);
    const mobileNeedsResize =
      mobileDims.width !== firstMeta.width || mobileDims.height !== firstMeta.height;

    await mkdir(mobileStagingDir, { recursive: true });

    const desktopResults = await mapConcurrent(extractedPaths, ENCODE_CONCURRENCY, async (framePath, i) => {
      const file = frameName(i + 1, "avif");
      const info = await encodeImage(framePath, path.join(stagingDir, file), {
        width: desktopDims.width,
        height: desktopDims.height,
        resize: desktopNeedsResize,
        quality: scene.desktop.quality,
      });
      return { file, size: info.size };
    });

    if (scene.stillWidth) {
      const stillPath = path.join(extractDir, "still.png");
      const seek = scene.poster === "last" ? ["-sseof", "-0.5"] : [];
      const take = scene.poster === "last" ? ["-update", "1"] : ["-frames:v", "1"];
      await execFile("ffmpeg", ["-v", "error", "-y", ...seek, "-i", source.path, ...take, stillPath]);
      const entry = desktopResults[scene.poster === "last" ? desktopResults.length - 1 : 0];
      const dims = fitDimensions(still.width, still.height, scene.stillWidth);
      const info = await encodeImage(stillPath, path.join(stagingDir, entry.file), { ...dims, resize: true, quality: 62 });
      entry.size = info.size;
    }

    const selectedMobile = mobileIndices(extractedPaths.length, scene.mobile.frameStep);
    const mobileResults = await mapConcurrent(selectedMobile, ENCODE_CONCURRENCY, async (srcIndex, i) => {
      const file = frameName(i + 1, "avif");
      const info = await encodeImage(extractedPaths[srcIndex], path.join(mobileStagingDir, file), {
        width: mobileDims.width,
        height: mobileDims.height,
        resize: mobileNeedsResize,
        quality: scene.mobile.quality,
      });
      return { file, size: info.size };
    });

    const posterSource =
      scene.poster === "last" ? extractedPaths[extractedPaths.length - 1] : extractedPaths[0];
    const posterInfo = await encodeImage(posterSource, posterStaging, {
      width: desktopDims.width,
      height: desktopDims.height,
      resize: desktopNeedsResize,
      quality: POSTER_QUALITY,
    });

    const mobileFps =
      mobileResults.length === desktopResults.length ? targetFps : targetFps / scene.mobile.frameStep;

    const manifest = buildManifest({
      id: scene.id,
      sourceFps: probe.sourceFps,
      placeholder: source.placeholder,
      desktop: {
        width: desktopDims.width,
        height: desktopDims.height,
        fps: targetFps,
        files: desktopResults.map((entry) => entry.file),
        totalBytes: desktopResults.reduce((sum, entry) => sum + entry.size, 0),
      },
      mobile: {
        width: mobileDims.width,
        height: mobileDims.height,
        fps: mobileFps,
        files: mobileResults.map((entry) => entry.file),
        totalBytes: mobileResults.reduce((sum, entry) => sum + entry.size, 0),
      },
    });

    await writeFile(path.join(stagingDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
    await swapStagedOutput(stagingDir, finalDir, posterStaging, posterFinal);

    return { manifest, posterBytes: posterInfo.size, sourceLabel: sourceTag };
  } finally {
    await rm(extractDir, { recursive: true, force: true });
    await rm(stagingDir, { recursive: true, force: true });
    await rm(posterStaging, { force: true });
  }
}

/**
 * Print an aligned summary table of generated sequences and any errors.
 * @param {Array<{ manifest: SequenceManifestData; posterBytes: number; sourceLabel: string }>} summaries
 * @param {Array<{ id: string; message: string }>} errors
 */
function printSummary(summaries, errors) {
  if (summaries.length > 0) {
    const header = ["Scene", "Source", "Desktop", "Mobile", "Poster", "Total"];
    const rows = summaries.map(({ manifest, posterBytes, sourceLabel }) => {
      const total = manifest.totalBytes + manifest.mobile.totalBytes + posterBytes;
      return [
        manifest.id,
        sourceLabel,
        `${manifest.frameCount}f ${manifest.width}x${manifest.height} (${formatBytes(manifest.totalBytes)})`,
        `${manifest.mobile.frameCount}f ${manifest.mobile.width}x${manifest.mobile.height} (${formatBytes(manifest.mobile.totalBytes)})`,
        formatBytes(posterBytes),
        formatBytes(total),
      ];
    });

    const grandTotal = summaries.reduce(
      (sum, { manifest, posterBytes }) => sum + manifest.totalBytes + manifest.mobile.totalBytes + posterBytes,
      0,
    );
    rows.push(["TOTAL", "", "", "", "", formatBytes(grandTotal)]);

    const widths = header.map((col, idx) =>
      Math.max(col.length, ...rows.map((row) => row[idx].length)),
    );
    const formatRow = (row) => row.map((cell, idx) => cell.padEnd(widths[idx])).join("  ");
    const divider = widths.map((w) => "-".repeat(w)).join("  ");

    console.log("");
    console.log(formatRow(header));
    console.log(divider);
    for (const row of rows) console.log(formatRow(row));
  }

  if (errors.length > 0) {
    console.error("\nErrors:");
    for (const entry of errors) {
      console.error(`  - ${entry.id}: ${entry.message}`);
    }
  }
}

function printHelp() {
  console.log(`Usage: npm run media:prepare [sceneId ...] [-- options]

Scenes:
  ${SCENES.map((s) => s.id).join(", ")}

Options (or MEDIA_WIDTH / MEDIA_QUALITY / MEDIA_MAX_FRAMES env vars):
  --width <px>        Override desktop max width (mobile width is capped at desktop)
  --quality <1-100>   Override WebP quality for desktop and mobile frames
  --max-frames <n>    Override maximum frame count per scene
  -h, --help          Show this help message`);
}

/**
 * CLI entry point.
 * @param {readonly string[]} [argv=process.argv.slice(2)]
 * @param {Record<string, string | undefined>} [env=process.env]
 */
export async function main(argv = process.argv.slice(2), env = process.env) {
  let parsed;
  try {
    parsed = parseCliArgs(argv, env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
    return;
  }

  if (parsed.help) {
    printHelp();
    return;
  }

  const byId = new Map(SCENES.map((scene) => [scene.id, scene]));
  /** @type {SceneConfig[]} */
  const selected = [];
  /** @type {Array<{ id: string; message: string }>} */
  const errors = [];

  if (parsed.sceneIds.length === 0) {
    selected.push(...SCENES);
  } else {
    const seen = new Set();
    for (const id of parsed.sceneIds) {
      if (seen.has(id)) continue;
      seen.add(id);
      const scene = byId.get(/** @type {import("./config.mjs").SequenceId} */ (id));
      if (!scene) {
        errors.push({
          id,
          message: `Unknown scene id (expected one of: ${SCENES.map((s) => s.id).join(", ")})`,
        });
      } else {
        selected.push(scene);
      }
    }
  }

  /** @type {Array<{ manifest: SequenceManifestData; posterBytes: number; sourceLabel: string }>} */
  const summaries = [];

  for (const baseScene of selected) {
    const scene = applyOverrides(baseScene, parsed.overrides);
    try {
      const result = await prepareScene(scene, ROOT);
      summaries.push(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[${scene.id}] ERROR: ${message}`);
      errors.push({ id: scene.id, message });
    }
  }

  printSummary(summaries, errors);
  if (errors.length > 0) {
    process.exitCode = 1;
  }
}

function isDirectExecution() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isDirectExecution()) {
  await main();
}
