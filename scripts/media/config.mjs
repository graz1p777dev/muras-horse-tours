/**
 * Media pipeline configuration for scroll-driven AVIF sequences and posters.
 *
 * Per-run overrides can be supplied via CLI flags (--width, --quality, --max-frames)
 * or environment variables (MEDIA_WIDTH, MEDIA_QUALITY, MEDIA_MAX_FRAMES).
 */

/** @typedef {"muras-horse" | "eye-to-arrow" | "arrow-to-map" | "song-kol"} SequenceId */

/**
 * @typedef {object} DesktopProfile
 * @property {number} width
 * @property {number} quality
 */

/**
 * @typedef {object} MobileProfile
 * @property {number} width
 * @property {number} quality
 * @property {number} frameStep
 */

/**
 * @typedef {object} SceneConfig
 * @property {SequenceId} id
 * @property {number} maxFrames
 * @property {"first" | "last"} poster
 * @property {number} [stillWidth] Desktop width of the poster frame, where the scene rests and sharpness shows.
 * @property {DesktopProfile} desktop
 * @property {MobileProfile} mobile
 */

export const RAW_EXTENSIONS = [".mp4", ".mov", ".webm"];
export const POSTER_QUALITY = 80;
export const ENCODE_CONCURRENCY = 6;

/** @type {{ desktop: DesktopProfile; mobile: MobileProfile }} */
export const DEFAULTS = {
  desktop: { width: 1600, quality: 40 },
  mobile: { width: 1120, quality: 38, frameStep: 2 },
};

/** @type {readonly SceneConfig[]} */
export const SCENES = [
  {
    id: "muras-horse",
    maxFrames: 288,
    poster: "first",
    stillWidth: 3072,
    desktop: { width: 1600, quality: 40 },
    mobile: { ...DEFAULTS.mobile },
  },
  {
    id: "eye-to-arrow",
    maxFrames: 288,
    poster: "first",
    desktop: { width: 1600, quality: 40 },
    mobile: { ...DEFAULTS.mobile },
  },
  {
    id: "arrow-to-map",
    maxFrames: 324,
    poster: "last",
    desktop: { width: 1600, quality: 40 },
    mobile: { ...DEFAULTS.mobile },
  },
  {
    id: "song-kol",
    maxFrames: 220,
    poster: "last",
    desktop: { width: 1600, quality: 40 },
    mobile: { ...DEFAULTS.mobile },
  },
];
