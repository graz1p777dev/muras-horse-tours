import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { advance } from "@/cinematic/film";
import { gainAt, LOOPS, SHOTS, shotsBetween, soundClock } from "@/cinematic/sound";
import { TOTAL_LENGTH } from "@/cinematic/timeline";

describe("sound", () => {
  it("has a file for every sound", () => {
    for (const name of [...Object.keys(LOOPS), ...SHOTS.map((shot) => shot.sound)]) {
      expect(existsSync(`public/media/sound/${name}.mp3`), name).toBe(true);
    }
  });

  it("plays every shot once when the film runs, and none backwards or on a jump", () => {
    const heard = [];
    let clock = 0;
    for (let second = 0; second <= 20; second += 1 / 60) {
      const next = soundClock(advance(0, second));
      heard.push(...shotsBetween(clock, next));
      expect(shotsBetween(next, clock)).toEqual([]);
      clock = next;
    }
    expect(heard).toHaveLength(SHOTS.length);
    expect(new Set(heard)).toEqual(new Set(SHOTS));
    expect(shotsBetween(0, 12)).toEqual([]);
  });

  it("is silent when the journey has scrolled away", () => {
    for (const points of Object.values(LOOPS)) expect(gainAt(points, soundClock(TOTAL_LENGTH))).toBeCloseTo(0, 5);
  });
});
