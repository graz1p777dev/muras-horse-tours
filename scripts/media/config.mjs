/**
 * Media pipeline configuration for scroll-driven AVIF sequences and posters.
 *
 * Per-run overrides can be supplied via CLI flags (--width, --quality, --max-frames)
 * or environment variables (MEDIA_WIDTH, MEDIA_QUALITY, MEDIA_MAX_FRAMES).
 */

/** @typedef {"muras-horse" | "eye-to-map" | "song-kol"} SequenceId */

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
  desktop: { width: 2560, quality: 46 },
  mobile: { width: 1280, quality: 42, frameStep: 2 },
};

/** @type {readonly SceneConfig[]} */
export const SCENES = [
  {
    id: "muras-horse",
    maxFrames: 276,
    poster: "first",
    stillWidth: 3840,
    desktop: { ...DEFAULTS.desktop },
    mobile: { ...DEFAULTS.mobile },
  },
  {
    id: "eye-to-map",
    maxFrames: 324,
    poster: "first",
    desktop: { ...DEFAULTS.desktop },
    mobile: { ...DEFAULTS.mobile },
  },
  {
    id: "song-kol",
    maxFrames: 220,
    poster: "last",
    desktop: { ...DEFAULTS.desktop },
    mobile: { ...DEFAULTS.mobile },
  },
];
