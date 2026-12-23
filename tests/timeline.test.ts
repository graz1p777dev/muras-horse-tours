import { describe, expect, it } from "vitest";
import { advance, filmTime } from "@/cinematic/film";
import {
  clipAt,
  locate,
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
    for (const time of [0.5, 4, 9, 13, 17, 21]) expect(filmTime(advance(0, time))).toBeCloseTo(time, 5);
  });

  it("ends at the camp", () => {
    expect(advance(0, 24)).toBe(sceneStart("camp"));
  });
});
