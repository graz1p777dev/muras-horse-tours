import { CAMP_YURTS, zoneWidth } from "@/data/camp";
import { accommodations } from "@/data/accommodations";
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { coverFit } from "@/cinematic/coverFit";
import { advance, filmTime } from "@/cinematic/film";
import {
  clipAt,
  locate,
  portraitFocus,
  SCENES,
  sceneStart,
  sequencePosition,
  TOTAL_LENGTH,
} from "@/cinematic/timeline";

describe("timeline", () => {
  it("has contiguous scene starts summing to TOTAL_LENGTH", () => {
    expect(SCENES.length).toBeGreaterThan(0);
    expect(sceneStart(SCENES[0].id)).toBe(0);

    let expectedStart = 0;
    for (const scene of SCENES) {
      expect(scene.length).toBeGreaterThan(0);
      expect(sceneStart(scene.id)).toBeCloseTo(expectedStart, 10);
      expectedStart += scene.length;
    }

    expect(expectedStart).toBeCloseTo(TOTAL_LENGTH, 10);
  });

  it("keeps clipAt continuous across adjacent scenes that share a sequence", () => {
    let sharedBoundaries = 0;

    for (const scene of SCENES) {
      expect(scene.clips[0].at[0]).toBe(0);
      expect(scene.clips[scene.clips.length - 1].at[1]).toBe(1);
      for (let i = 1; i < scene.clips.length; i += 1) {
        expect(scene.clips[i].at[0]).toBeCloseTo(scene.clips[i - 1].at[1], 10);
      }
    }

    for (let i = 0; i < SCENES.length - 1; i += 1) {
      const prevEnd = clipAt(SCENES[i], 1);
      const nextStart = clipAt(SCENES[i + 1], 0);
      if (prevEnd.sequence === nextStart.sequence) {
        sharedBoundaries += 1;
        expect(prevEnd.position).toBeCloseTo(nextStart.position, 10);
      }
    }

    expect(sharedBoundaries).toBeGreaterThan(0);
  });

  it("holds the last frame of song-kol throughout the camp scene", () => {
    const camp = SCENES.find((scene) => scene.id === "camp");
    expect(camp).toBeDefined();
    if (!camp) return;

    for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
      expect(clipAt(camp, progress)).toEqual({ sequence: "song-kol", position: 1 });
    }

    const start = sceneStart("camp");
    for (const fraction of [0, 0.5, 1]) {
      expect(sequencePosition("song-kol", start + camp.length * fraction)).toBe(1);
    }
  });

  it("locates scenes accurately and clamps outside the timeline", () => {
    expect(locate(-1)).toEqual({ scene: SCENES[0], progress: 0 });
    expect(locate(TOTAL_LENGTH + 5)).toEqual({
      scene: SCENES[SCENES.length - 1],
      progress: 1,
    });

    for (const scene of SCENES) {
      const midpoint = sceneStart(scene.id) + scene.length / 2;
      const result = locate(midpoint);
      expect(result.scene.id).toBe(scene.id);
      expect(result.progress).toBeCloseTo(0.5, 10);
    }
  });
});

describe("film clock", () => {
  it("turns video time into a scroll position and back", () => {
    for (const time of [0.5, 4, 7, 9, 12, 15, 19]) expect(filmTime(advance(0, time))).toBeCloseTo(time, 5);
  });

  it("ends at the camp", () => {
    expect(advance(0, 30)).toBe(sceneStart("camp"));
  });
});

describe("map on a narrow screen", () => {
  const map = SCENES.find((scene) => scene.id === "map")!;
  const at = (progress: number) => portraitFocus(sceneStart("map") + map.length * progress);

  it("steps back to show the whole country and returns to the lake", () => {
    const phone = coverFit(1600, 900, 390, 844, at(0.4));
    expect(1600 * phone.scale).toBeCloseTo(390 * 1.1, 5);
    expect(phone.offsetY).toBeCloseTo((844 - 900 * phone.scale) / 2, 5);
    for (const progress of [0, 0.06, 0.85, 1]) expect(900 * coverFit(1600, 900, 390, 844, at(progress)).scale).toBeCloseTo(844, 5);
  });

  it("changes nothing on a wide screen", () => {
    for (const [w, h] of [[1440, 810], [2200, 1000], [1600, 900]]) expect(coverFit(1600, 900, w, h, at(0.5))).toEqual(coverFit(1600, 900, w, h));
  });
});

describe("prepared frames", () => {
  it.each(["muras-horse", "eye-to-map", "song-kol"])("%s covers its clip and belongs to the real footage", (id) => {
    const manifest = JSON.parse(readFileSync(`public/media/generated/${id}/manifest.json`, "utf8"));
    expect(manifest.placeholder).toBe(false);
    expect(manifest.files).toHaveLength(manifest.frameCount);
  });
});

describe("yurts of the camp", () => {
  it("marks four of the twenty, one for each kind", () => {
    expect(CAMP_YURTS).toHaveLength(20);
    expect(accommodations.map((item) => item.id).sort()).toEqual(["family-yurt", "group-yurt", "shared-yurt", "two-yurt"]);
    expect(new Set(accommodations.map((item) => CAMP_YURTS[item.yurt])).size).toBe(4);
  });

  it("keeps the click areas apart", () => {
    const zones = CAMP_YURTS.map(({ x, base, width }, i) => {
      const half = zoneWidth(i) / 2;
      const bottom = base * 9 / 16 + width * 0.04;
      return { left: x - half, right: x + half, top: bottom - width * 0.86, bottom };
    });
    zones.forEach((a, i) =>
      zones.slice(i + 1).forEach((b) => {
        const wide = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const high = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        expect(Math.min(wide, high)).toBeLessThan(0.0005);
      }),
    );
  });
});
