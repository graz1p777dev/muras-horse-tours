import { describe, expect, it } from "vitest";
import type { SequenceManifest } from "../src/types";
import { POSTER_QUALITY, RAW_EXTENSIONS, SCENES } from "../scripts/media/config.mjs";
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
} from "../scripts/media/lib.mjs";

describe("frameName", () => {
  it("pads 1-based indices to six digits with .webp by default", () => {
    expect(frameName(1)).toBe("frame_000001.webp");
    expect(frameName(42)).toBe("frame_000042.webp");
    expect(frameName(150)).toBe("frame_000150.webp");
    expect(frameName(123456)).toBe("frame_123456.webp");
  });

  it("accepts a custom extension", () => {
    expect(frameName(7, "png")).toBe("frame_000007.png");
  });

  it("rejects zero, negative, or non-integer indices", () => {
    expect(() => frameName(0)).toThrow(RangeError);
    expect(() => frameName(-3)).toThrow(RangeError);
    expect(() => frameName(1.5)).toThrow(RangeError);
  });
});

describe("parseFps", () => {
  it("parses rational ffprobe frame rates", () => {
    expect(parseFps("30000/1001")).toBeCloseTo(29.97003, 5);
    expect(parseFps("24000/1001")).toBeCloseTo(23.97602, 5);
    expect(parseFps("24/1")).toBe(24);
    expect(parseFps(" 60 / 2 ")).toBe(30);
  });

  it("parses plain decimal strings and numbers", () => {
    expect(parseFps("25")).toBe(25);
    expect(parseFps("29.97")).toBe(29.97);
    expect(parseFps(30)).toBe(30);
  });

  it("returns null for invalid, zero, or negative inputs", () => {
    expect(parseFps("0/0")).toBeNull();
    expect(parseFps("30/0")).toBeNull();
    expect(parseFps("0/1")).toBeNull();
    expect(parseFps("-24/1")).toBeNull();
    expect(parseFps("1/2/3")).toBeNull();
    expect(parseFps("")).toBeNull();
    expect(parseFps("abc")).toBeNull();
    expect(parseFps(0)).toBeNull();
    expect(parseFps(Number.NaN)).toBeNull();
    expect(parseFps(null)).toBeNull();
    expect(parseFps(undefined)).toBeNull();
  });
});

describe("outputFps", () => {
  it("caps fps to fit within maxFrames across duration", () => {
    expect(outputFps(30, 10, 150)).toBe(15);
    expect(outputFps(60, 5, 130)).toBe(26);
  });

  it("never upsamples beyond sourceFps", () => {
    expect(outputFps(24, 4, 150)).toBe(24);
    expect(outputFps(25, 5, 130)).toBe(25);
  });

  it("rejects non-positive values", () => {
    expect(() => outputFps(0, 5, 130)).toThrow(RangeError);
    expect(() => outputFps(30, 0, 130)).toThrow(RangeError);
    expect(() => outputFps(30, 5, 0)).toThrow(RangeError);
  });
});

describe("mobileIndices", () => {
  it("picks every 2nd frame and always includes the last frame without duplicating it", () => {
    expect(mobileIndices(0, 2)).toEqual([]);
    expect(mobileIndices(1, 2)).toEqual([0]);
    expect(mobileIndices(2, 2)).toEqual([0, 1]);
    expect(mobileIndices(3, 2)).toEqual([0, 2]);
    expect(mobileIndices(4, 2)).toEqual([0, 2, 3]);
    expect(mobileIndices(5, 2)).toEqual([0, 2, 4]);
    expect(mobileIndices(6, 2)).toEqual([0, 2, 4, 5]);
  });

  it("handles full scene counts and custom steps", () => {
    const indices150 = mobileIndices(150, 2);
    expect(indices150[0]).toBe(0);
    expect(indices150[indices150.length - 2]).toBe(148);
    expect(indices150[indices150.length - 1]).toBe(149);
    expect(indices150).toHaveLength(76);

    expect(mobileIndices(10, 3)).toEqual([0, 3, 6, 9]);
    expect(mobileIndices(11, 3)).toEqual([0, 3, 6, 9, 10]);
    expect(mobileIndices(4, 1)).toEqual([0, 1, 2, 3]);
  });

  it("rejects invalid counts or steps", () => {
    expect(() => mobileIndices(-1, 2)).toThrow(RangeError);
    expect(() => mobileIndices(10, 0)).toThrow(RangeError);
  });
});

describe("fitDimensions", () => {
  it("scales down to even dimensions while preserving aspect ratio", () => {
    expect(fitDimensions(1920, 1080, 1600)).toEqual({ width: 1600, height: 900 });
    expect(fitDimensions(1600, 900, 1120)).toEqual({ width: 1120, height: 630 });
  });

  it("never upscales beyond the source width", () => {
    expect(fitDimensions(1280, 720, 1600)).toEqual({ width: 1280, height: 720 });
    expect(fitDimensions(1080, 1920, 1600)).toEqual({ width: 1080, height: 1920 });
  });

  it("floors odd dimensions to even values without upscaling", () => {
    expect(fitDimensions(1081, 721, 1600)).toEqual({ width: 1080, height: 720 });
    expect(fitDimensions(1920, 1080, 1001)).toEqual({ width: 1000, height: 562 });
  });
});

describe("parseCliArgs & applyOverrides", () => {
  it("parses scene ids, flags, and env fallbacks with CLI precedence", () => {
    const parsed = parseCliArgs(
      ["muras-horse", "--width", "1280", "--quality=68", "song-kol"],
      { MEDIA_WIDTH: "1400", MEDIA_MAX_FRAMES: "90" },
    );
    expect(parsed.help).toBe(false);
    expect(parsed.sceneIds).toEqual(["muras-horse", "song-kol"]);
    expect(parsed.overrides).toEqual({ width: 1280, quality: 68, maxFrames: 90 });
  });

  it("rejects unknown options and invalid values", () => {
    expect(() => parseCliArgs(["--unknown"])).toThrow(/Unknown option/);
    expect(() => parseCliArgs(["--quality", "101"])).toThrow(/Invalid value/);
    expect(() => parseCliArgs(["--max-frames", "abc"])).toThrow(/Invalid value/);
  });

  it("applies overrides without upscaling mobile above desktop", () => {
    const base = SCENES[0];
    const overridden = applyOverrides(base, { width: 960, quality: 65, maxFrames: 80 });
    expect(overridden.maxFrames).toBe(80);
    expect(overridden.desktop).toEqual({ width: 960, quality: 65 });
    expect(overridden.mobile).toEqual({ width: 960, quality: 65, frameStep: 2 });
  });
});

describe("config & manifest", () => {
  it("matches expected scene definitions", () => {
    expect(SCENES.map((s) => [s.id, s.maxFrames, s.poster])).toEqual([
      ["muras-horse", 288, "first"],
      ["eye-to-arrow", 288, "first"],
      ["arrow-to-map", 324, "last"],
      ["song-kol", 220, "last"],
    ]);
    expect(POSTER_QUALITY).toBe(80);
    expect(RAW_EXTENSIONS).toEqual([".mp4", ".mov", ".webm"]);
  });

  it("builds a SequenceManifest matching src/types/index.ts", () => {
    const manifest: SequenceManifest = buildManifest({
      id: "song-kol",
      sourceFps: 30000 / 1001,
      placeholder: false,
      desktop: {
        width: 1600,
        height: 900,
        fps: 21.666666,
        files: ["frame_000001.webp", "frame_000002.webp"],
        totalBytes: 204800,
      },
      mobile: {
        width: 1120,
        height: 630,
        fps: 10.833333,
        files: ["frame_000001.webp", "frame_000002.webp"],
        totalBytes: 98304,
      },
    });

    expect(manifest).toEqual({
      id: "song-kol",
      width: 1600,
      height: 900,
      fps: 21.667,
      sourceFps: 29.97,
      frameCount: 2,
      basePath: "/media/generated/song-kol",
      files: ["frame_000001.webp", "frame_000002.webp"],
      totalBytes: 204800,
      placeholder: false,
      poster: "/media/posters/song-kol.webp",
      mobile: {
        width: 1120,
        height: 630,
        fps: 10.833,
        frameCount: 2,
        basePath: "/media/generated/song-kol/mobile",
        files: ["frame_000001.webp", "frame_000002.webp"],
        totalBytes: 98304,
      },
    });
  });

  it("formats byte sizes and limits async concurrency while preserving order", async () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2.00 MB");

    let active = 0;
    let peak = 0;
    const output = await mapConcurrent([1, 2, 3, 4, 5], 2, async (value) => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active--;
      return value * 10;
    });
    expect(peak).toBeLessThanOrEqual(2);
    expect(output).toEqual([10, 20, 30, 40, 50]);
  });
});
