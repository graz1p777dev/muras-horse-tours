/**
 * Pure helpers for the media preparation pipeline.
 */

/** @typedef {import("./config.mjs").SceneConfig} SceneConfig */
/** @typedef {import("./config.mjs").SequenceId} SequenceId */

/**
 * @typedef {object} FrameSetManifest
 * @property {number} width
 * @property {number} height
 * @property {number} fps
 * @property {number} frameCount
 * @property {string} basePath
 * @property {string[]} files
 * @property {number} totalBytes
 */

/**
 * @typedef {FrameSetManifest & {
 *   id: SequenceId;
 *   sourceFps: number;
 *   placeholder: boolean;
 *   poster: string;
 *   mobile: FrameSetManifest;
 * }} SequenceManifestData
 */

/**
 * @typedef {object} CliOverrides
 * @property {number} [width]
 * @property {number} [quality]
 * @property {number} [maxFrames]
 */

/**
 * @typedef {object} ParsedCliArgs
 * @property {string[]} sceneIds
 * @property {CliOverrides} overrides
 * @property {boolean} help
 */

/**
 * Format a 1-based frame index as a zero-padded filename (e.g. frame_000001.webp).
 * @param {number} index
 * @param {string} [ext="webp"]
 * @returns {string}
 */
export function frameName(index, ext = "webp") {
  if (!Number.isInteger(index) || index < 1) {
    throw new RangeError(`Frame index must be a positive integer, got: ${index}`);
  }
  return `frame_${String(index).padStart(6, "0")}.${ext}`;
}

/**
 * Parse an ffprobe frame-rate value (e.g. "30000/1001", "24/1", "25") into a positive number.
 * Returns null for invalid, zero, or negative values.
 * @param {string | number | null | undefined} value
 * @returns {number | null}
 */
export function parseFps(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0 ? value : null;
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.includes("/")) {
    const parts = trimmed.split("/");
    if (parts.length !== 2) return null;
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || num <= 0 || den <= 0) return null;
    return num / den;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Compute evenly sampled output fps without upsampling beyond sourceFps.
 * @param {number} sourceFps
 * @param {number} duration
 * @param {number} maxFrames
 * @returns {number}
 */
export function outputFps(sourceFps, duration, maxFrames) {
  if (!Number.isFinite(sourceFps) || sourceFps <= 0) {
    throw new RangeError(`sourceFps must be a positive number, got: ${sourceFps}`);
  }
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new RangeError(`duration must be a positive number, got: ${duration}`);
  }
  if (!Number.isInteger(maxFrames) || maxFrames < 1) {
    throw new RangeError(`maxFrames must be a positive integer, got: ${maxFrames}`);
  }
  return Math.min(sourceFps, maxFrames / duration);
}

/**
 * Select 0-based indices for the mobile frame set: every `step`-th desktop frame,
 * always including the final frame (count - 1) without duplication.
 * @param {number} count
 * @param {number} [step=2]
 * @returns {number[]}
 */
export function mobileIndices(count, step = 2) {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`Frame count must be a non-negative integer, got: ${count}`);
  }
  if (!Number.isInteger(step) || step < 1) {
    throw new RangeError(`Frame step must be a positive integer, got: ${step}`);
  }
  if (count === 0) return [];
  /** @type {number[]} */
  const indices = [];
  for (let i = 0; i < count; i += step) {
    indices.push(i);
  }
  const last = count - 1;
  if (indices[indices.length - 1] !== last) {
    indices.push(last);
  }
  return indices;
}

/**
 * Floor a dimension down to the nearest even integer (at least 2).
 * @param {number} value
 * @returns {number}
 */
export function toEvenFloor(value) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`Dimension must be positive, got: ${value}`);
  }
  return Math.max(2, Math.floor(value / 2) * 2);
}

/**
 * Compute even target dimensions that preserve aspect ratio and never upscale beyond the source.
 * @param {number} sourceWidth
 * @param {number} sourceHeight
 * @param {number} maxWidth
 * @returns {{ width: number; height: number }}
 */
export function fitDimensions(sourceWidth, sourceHeight, maxWidth) {
  if (!Number.isFinite(sourceWidth) || sourceWidth <= 0 || !Number.isFinite(sourceHeight) || sourceHeight <= 0) {
    throw new RangeError(`Invalid source dimensions: ${sourceWidth}x${sourceHeight}`);
  }
  if (!Number.isFinite(maxWidth) || maxWidth < 2) {
    throw new RangeError(`maxWidth must be at least 2, got: ${maxWidth}`);
  }
  const width = toEvenFloor(Math.min(sourceWidth, maxWidth));
  const maxHeight = toEvenFloor(sourceHeight);
  const scaledHeight = (sourceHeight * width) / sourceWidth;
  const roundedEvenHeight = Math.max(2, Math.round(scaledHeight / 2) * 2);
  const height = Math.min(maxHeight, roundedEvenHeight);
  return { width, height };
}

/**
 * Round an fps number to 3 decimal places for clean manifest serialization.
 * @param {number} fps
 * @returns {number}
 */
export function roundFps(fps) {
  return Math.round(fps * 1000) / 1000;
}

/**
 * Format a byte count for terminal summary tables.
 * @param {number} bytes
 * @returns {string}
 */
export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Parse a strictly positive integer option within bounds.
 * @param {string} raw
 * @param {string} name
 * @param {number} min
 * @param {number} [max=Infinity]
 * @returns {number}
 */
function parseIntOption(raw, name, min, max = Infinity) {
  if (!/^\d+$/.test(raw.trim())) {
    throw new Error(`Invalid value for ${name}: "${raw}" (expected an integer)`);
  }
  const value = Number(raw.trim());
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    const bound = Number.isFinite(max) ? `${min}..${max}` : `>= ${min}`;
    throw new Error(`Invalid value for ${name}: ${raw} (expected ${bound})`);
  }
  return value;
}

/**
 * Parse CLI arguments and environment variable overrides.
 * CLI flags (--width, --quality, --max-frames) take precedence over MEDIA_* env vars.
 * @param {readonly string[]} argv
 * @param {Record<string, string | undefined>} [env={}]
 * @returns {ParsedCliArgs}
 */
export function parseCliArgs(argv, env = {}) {
  /** @type {CliOverrides} */
  const overrides = {
    width: env.MEDIA_WIDTH?.trim() ? parseIntOption(env.MEDIA_WIDTH, "MEDIA_WIDTH", 2) : undefined,
    quality: env.MEDIA_QUALITY?.trim() ? parseIntOption(env.MEDIA_QUALITY, "MEDIA_QUALITY", 1, 100) : undefined,
    maxFrames: env.MEDIA_MAX_FRAMES?.trim() ? parseIntOption(env.MEDIA_MAX_FRAMES, "MEDIA_MAX_FRAMES", 1) : undefined,
  };
  /** @type {string[]} */
  const sceneIds = [];
  let help = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      help = true;
      continue;
    }
    if (arg === "--") {
      sceneIds.push(...argv.slice(i + 1));
      break;
    }
    if (arg.startsWith("--")) {
      const eq = arg.indexOf("=");
      const flag = eq === -1 ? arg : arg.slice(0, eq);
      const inlineValue = eq === -1 ? undefined : arg.slice(eq + 1);
      const nextValue = () => {
        if (inlineValue !== undefined) return inlineValue;
        const value = argv[++i];
        if (value === undefined) throw new Error(`Missing value for ${flag}`);
        return value;
      };

      if (flag === "--width") {
        overrides.width = parseIntOption(nextValue(), "--width", 2);
      } else if (flag === "--quality") {
        overrides.quality = parseIntOption(nextValue(), "--quality", 1, 100);
      } else if (flag === "--max-frames") {
        overrides.maxFrames = parseIntOption(nextValue(), "--max-frames", 1);
      } else {
        throw new Error(`Unknown option: ${flag}`);
      }
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`Unknown option: ${arg}`);
    }
    sceneIds.push(arg);
  }

  return { sceneIds, overrides, help };
}

/**
 * Apply CLI/env overrides to a scene config without mutating the original.
 * @param {SceneConfig} scene
 * @param {CliOverrides} overrides
 * @returns {SceneConfig}
 */
export function applyOverrides(scene, overrides) {
  const desktopWidth = overrides.width ?? scene.desktop.width;
  const desktopQuality = overrides.quality ?? scene.desktop.quality;
  const mobileWidth = Math.min(scene.mobile.width, desktopWidth);
  const mobileQuality = overrides.quality ?? scene.mobile.quality;
  return {
    ...scene,
    maxFrames: overrides.maxFrames ?? scene.maxFrames,
    desktop: {
      width: desktopWidth,
      quality: desktopQuality,
    },
    mobile: {
      width: mobileWidth,
      quality: mobileQuality,
      frameStep: scene.mobile.frameStep,
    },
  };
}

/**
 * Build a SequenceManifest object matching src/types/index.ts.
 * @param {object} params
 * @param {SequenceId} params.id
 * @param {number} params.sourceFps
 * @param {boolean} params.placeholder
 * @param {{ width: number; height: number; fps: number; files: string[]; totalBytes: number }} params.desktop
 * @param {{ width: number; height: number; fps: number; files: string[]; totalBytes: number }} params.mobile
 * @returns {SequenceManifestData}
 */
export function buildManifest({ id, sourceFps, placeholder, desktop, mobile }) {
  return {
    id,
    width: desktop.width,
    height: desktop.height,
    fps: roundFps(desktop.fps),
    sourceFps: roundFps(sourceFps),
    frameCount: desktop.files.length,
    basePath: `/media/generated/${id}`,
    files: desktop.files,
    totalBytes: desktop.totalBytes,
    placeholder,
    poster: `/media/posters/${id}.webp`,
    mobile: {
      width: mobile.width,
      height: mobile.height,
      fps: roundFps(mobile.fps),
      frameCount: mobile.files.length,
      basePath: `/media/generated/${id}/mobile`,
      files: mobile.files,
      totalBytes: mobile.totalBytes,
    },
  };
}

/**
 * Run an async mapper over `items` with at most `limit` concurrent tasks, preserving order.
 * @template T, R
 * @param {readonly T[]} items
 * @param {number} limit
 * @param {(item: T, index: number) => Promise<R>} fn
 * @returns {Promise<R[]>}
 */
export async function mapConcurrent(items, limit, fn) {
  /** @type {R[]} */
  const results = new Array(items.length);
  let nextIndex = 0;
  const workerCount = Math.min(Math.max(1, limit), items.length);
  const workers = Array.from({ length: workerCount }, async () => {
    while (nextIndex < items.length) {
      const current = nextIndex++;
      results[current] = await fn(items[current], current);
    }
  });
  await Promise.all(workers);
  return results;
}
