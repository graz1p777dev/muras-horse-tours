/** The flight of the arrow on a phone, as one function of the scroll position. */

/** How far the visitor scrolls through it, in screen heights. */
export const FLIGHT_LENGTH = 7.4;

/** Moments of the flight, 0..1. */
export const MOMENT = { off: 0.03, line: 0.68, hit: 0.77, burst: 0.795, covered: 0.905 } as const;

/** Where the line of the next page comes to rest, share of the screen height from the top. */
export const LINE = 0.72;

interface Pose {
  /** The tip on the screen, shares of its width and height. */
  x: number;
  y: number;
  /** Length of the arrow, in screen heights. */
  size: number;
  /** How far the tip leans towards the visitor and to the side, radians. */
  pitch: number;
  tilt: number;
}

const key = (at: number, x: number, y: number, size: number, pitch: number, tilt: number) => ({ at, pose: { x, y, size, pitch, tilt } });
/** The arrow keeps to the side that a card leaves free. */
const KEYS = [
  key(0, 0.5, 0.33, 1.3, 0.22, 0.05),
  key(0.03, 0.5, 0.345, 1.3, 0.24, 0.05),
  key(0.12, 0.52, 0.8, 1.02, 0.95, -0.12),
  key(0.2, 0.74, 0.72, 0.8, 0.55, -0.16),
  key(0.33, 0.26, 0.7, 0.8, 0.42, 0.15),
  key(0.46, 0.75, 0.73, 0.82, 0.6, -0.15),
  key(0.58, 0.27, 0.69, 0.8, 0.4, 0.14),
  key(0.69, 0.5, 0.55, 0.74, 0.2, 0.06),
  key(0.742, 0.5, 0.6, 0.72, 0.13, 0.05),
  key(MOMENT.hit, 0.5, LINE, 0.72, 0.1, 0.05),
  key(0.795, 0.5, LINE + 0.08, 0.72, 0.1, 0.05),
  key(0.815, 0.5, LINE + 0.085, 0.72, 0.1, 0.05),
  key(1, 0.5, LINE + 0.085, 0.72, 0.1, 0.05),
];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const smooth = (from: number, to: number, value: number) => {
  const t = clamp01((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Smooth through every key without swinging past it. */
function between(name: keyof Pose, at: number) {
  const next = KEYS.findIndex((item) => item.at > at);
  if (next === -1) return KEYS[KEYS.length - 1].pose[name];
  const slope = (i: number) => {
    if (i <= 0 || i >= KEYS.length - 1) return 0;
    const step = (j: number) => (KEYS[j + 1].pose[name] - KEYS[j].pose[name]) / (KEYS[j + 1].at - KEYS[j].at);
    const [left, right] = [step(i - 1), step(i)];
    return left * right <= 0 ? 0 : (2 * left * right) / (left + right);
  };
  const [a, b] = [KEYS[next - 1], KEYS[next]];
  const width = b.at - a.at;
  const t = (at - a.at) / width;
  const [t2, t3] = [t * t, t * t * t];
  return (
    (2 * t3 - 3 * t2 + 1) * a.pose[name] + (t3 - 2 * t2 + t) * width * slope(next - 1) +
    (3 * t2 - 2 * t3) * b.pose[name] + (t3 - t2) * width * slope(next)
  );
}

export interface Flight extends Pose {
  /** Turning around its own axis, radians. */
  spin: number;
  /** 0..1, how strongly it cuts the air. */
  air: number;
  /** Way flown, in screen heights: moves the drawings behind it. */
  way: number;
  /** Height of the line of the next page, share of the screen; above 1 it is not seen yet. */
  line: number;
  /** 0..1, how far the arrow has pressed the line in. */
  dent: number;
  /** 0..1, how far the hot air has spread, and how much it still glows. */
  burst: number;
  heat: number;
}

export function flightAt(progress: number): Flight {
  const at = clamp01(progress);
  const pose = Object.fromEntries((["x", "y", "size", "pitch", "tilt"] as const).map((name) => [name, between(name, at)])) as unknown as Pose;
  return {
    ...pose,
    spin: 0.35 + smooth(MOMENT.off, MOMENT.hit, at) * 9.4,
    air: smooth(MOMENT.off, 0.14, at) * (1 - smooth(0.725, 0.785, at)),
    way: smooth(0, 0.16, at) * 0.5 + at * 3.6 - Math.max(0, at - MOMENT.hit) * 3.6,
    line: 1.2 - (1.2 - LINE) * smooth(MOMENT.line - 0.02, 0.755, at),
    dent: smooth(0.75, 0.802, at) - 0.45 * smooth(0.802, 0.835, at),
    burst: clamp01((at - MOMENT.burst) / (MOMENT.covered - MOMENT.burst)),
    heat: smooth(MOMENT.hit, 0.825, at) * (1 - smooth(0.865, 0.94, at)),
  };
}

/** Cards rise past the arrow: the middle of each one's way, and the side it takes. */
export const CARDS = [
  { at: 0.225, side: "left" },
  { at: 0.34, side: "right" },
  { at: 0.455, side: "left" },
  { at: 0.57, side: "right" },
] as const;
/** Part of the flight during which a card can be seen. */
const VISIBLE = 0.17;

/** Height of the middle of a card on the screen (share, 0 = top) and how clearly it is seen. */
export function cardAt(at: number, progress: number): { y: number; shown: number } {
  const t = ((progress - at) / VISIBLE) * 2;
  // It slows down in the middle, where it is read.
  const eased = 0.45 * t + 0.55 * t * t * t;
  return { y: 0.5 - eased * 0.86, shown: Math.abs(t) >= 1 ? 0 : 1 - smooth(0.6, 1, Math.abs(t)) };
}
