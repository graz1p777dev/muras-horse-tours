import type { CoverTransform } from "@/types";

export interface Focus {
  /** Source point (0..1) kept as close to the viewport centre as the frame edges allow. */
  x: number;
  y: number;
  /** 1 = plain cover fit. */
  zoom?: number;
  /** 1 = the whole picture but its margins fits the width; the renderer adds paper above and below. */
  whole?: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** The single transform used by both the canvas and the hotspots. */
export function coverFit(
  sourceWidth: number,
  sourceHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  focus: Focus = { x: 0.5, y: 0.5 },
): CoverTransform {
  const cover = Math.max(viewportWidth / sourceWidth, viewportHeight / sourceHeight);
  const whole = Math.min(cover, (viewportWidth / sourceWidth) * 1.1);
  const scale = cover * (whole / cover) ** (focus.whole ?? 0) * (focus.zoom ?? 1);
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  return {
    scale,
    offsetX: clamp(viewportWidth / 2 - focus.x * width, viewportWidth - width, 0),
    offsetY: height < viewportHeight ? (viewportHeight - height) / 2 : clamp(viewportHeight / 2 - focus.y * height, viewportHeight - height, 0),
    sourceWidth,
    sourceHeight,
  };
}

/** Project a normalized source point to viewport pixels. */
export function project(point: { x: number; y: number }, fit: CoverTransform) {
  return {
    left: point.x * fit.sourceWidth * fit.scale + fit.offsetX,
    top: point.y * fit.sourceHeight * fit.scale + fit.offsetY,
  };
}
