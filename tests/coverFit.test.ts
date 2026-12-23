import { describe, expect, it } from "vitest";
import { coverFit, type Focus, project } from "@/cinematic/coverFit";

const VIEWPORTS: ReadonlyArray<readonly [number, number]> = [
  [390, 844],
  [1440, 900],
  [3440, 1440],
];

const FOCUSES: ReadonlyArray<Focus> = [
  { x: 0.5, y: 0.5 },
  { x: 0, y: 0 },
  { x: 1, y: 1 },
  { x: 0.7, y: 0.5 },
  { x: 0.161, y: 0.807 },
  { x: 0.845, y: 0.735 },
  { x: 0.3, y: 0.4, zoom: 1.4 },
];

describe("coverFit", () => {
  it("leaves no gaps on any edge across mobile, desktop and ultrawide viewports", () => {
    for (const [sourceWidth, sourceHeight] of [
      [1920, 1080],
      [1280, 720],
    ] as const) {
      for (const [viewportWidth, viewportHeight] of VIEWPORTS) {
        for (const focus of FOCUSES) {
          const fit = coverFit(sourceWidth, sourceHeight, viewportWidth, viewportHeight, focus);
          const topLeft = project({ x: 0, y: 0 }, fit);
          const bottomRight = project({ x: 1, y: 1 }, fit);

          expect(fit.offsetX).toBeLessThanOrEqual(0);
          expect(fit.offsetY).toBeLessThanOrEqual(0);
          expect(topLeft.left).toBeLessThanOrEqual(0);
          expect(topLeft.top).toBeLessThanOrEqual(0);
          expect(bottomRight.left).toBeGreaterThanOrEqual(viewportWidth - 1e-9);
          expect(bottomRight.top).toBeGreaterThanOrEqual(viewportHeight - 1e-9);
        }
      }
    }
  });

  it("projects the focus point to the viewport centre when edges allow", () => {
    // Centre focus always lands at viewport centre on every viewport.
    for (const [viewportWidth, viewportHeight] of VIEWPORTS) {
      const focus: Focus = { x: 0.5, y: 0.5 };
      const fit = coverFit(1920, 1080, viewportWidth, viewportHeight, focus);
      const point = project(focus, fit);

      expect(point.left).toBeCloseTo(viewportWidth / 2, 6);
      expect(point.top).toBeCloseTo(viewportHeight / 2, 6);
    }

    // Portrait viewport has horizontal slack for off-centre x focuses.
    for (const focus of [
      { x: 0.3, y: 0.5 },
      { x: 0.68, y: 0.5 },
    ]) {
      const fit = coverFit(1920, 1080, 390, 844, focus);
      const point = project(focus, fit);
      expect(point.left).toBeCloseTo(195, 6);
      expect(point.top).toBeCloseTo(422, 6);
    }

    // Ultrawide viewport has vertical slack for off-centre y focuses.
    for (const focus of [
      { x: 0.5, y: 0.45 },
      { x: 0.5, y: 0.6 },
    ]) {
      const fit = coverFit(1920, 1080, 3440, 1440, focus);
      const point = project(focus, fit);
      expect(point.left).toBeCloseTo(1720, 6);
      expect(point.top).toBeCloseTo(720, 6);
    }

    // Zoomed focus has slack on both axes.
    const zoomedFocus: Focus = { x: 0.35, y: 0.65, zoom: 2 };
    const zoomedFit = coverFit(1920, 1080, 1440, 900, zoomedFocus);
    const zoomedPoint = project(zoomedFocus, zoomedFit);
    expect(zoomedPoint.left).toBeCloseTo(720, 6);
    expect(zoomedPoint.top).toBeCloseTo(450, 6);
  });

  it("clamps to the frame edges when centring the focus would expose a gap", () => {
    const fit = coverFit(1920, 1080, 1440, 900, { x: 0.02, y: 0.02 });
    expect(fit.offsetX).toBe(0);
    expect(fit.offsetY).toBe(0);
  });
});
