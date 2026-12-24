/**
 * The ride from the open meadow into the eye, as one camera movement.
 * The footage is two clips: the horse runs, slows down and turns its head; then the camera reaches the eye.
 * Here the slow part passes quickly and the camera is already flying in, so the horse never seems to stop.
 */
import { readFileSync } from "node:fs";

/** Source frames used, counted through both clips: 0-170 and 181 of the first, then the second. */
export const CLIP_TWO = 172;
/**
 * The ride is planned below in the frames of its first cut: how many there are, where the second sequence of the
 * site begins, and where the pupil begins to run. The way into the eye then takes longer than planned (`CALM`).
 */
const PLAN = { ride: 560, split: 386, spill: 476 };
/** Speed of the flight into the eye next to the plan, and the planned frames where it slows down and recovers. */
const CALM = { speed: 0.66, from: [318, 346], to: [468, 492] };

/** Eye in every source frame from 84 on: x, y and width as shares of the picture. */
const FIRST = 84;
const track = JSON.parse(readFileSync(new URL("./studio/eye.json", import.meta.url), "utf8"));

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const at = (list, position) => {
  const i = clamp(position - FIRST, 0, list.length - 1);
  const low = Math.min(list.length - 2, Math.floor(i));
  return list[low].map((v, k) => v + (list[low + 1][k] - v) * (i - low));
};
/** Weighted mean of neighbours, so the camera glides while the horse bounces in it. */
const calm = (list, reach) =>
  list.map((_, i) => {
    const sum = [0, 0, 0];
    let weight = 0;
    for (let j = -reach * 3; j <= reach * 3; j++) {
      const w = Math.exp(-0.5 * (j / reach) ** 2);
      list[clamp(i + j, 0, list.length - 1)].forEach((v, k) => (sum[k] += v * w));
      weight += w;
    }
    return sum.map((v) => v / weight);
  });
const glide = calm(track, 8);

// 24 source frames fill 60 film frames; while the horse turns its head they pass twice as fast.
const positions = [0];
for (let n = 1; n <= PLAN.ride; n++) {
  const speed = 0.4 + 0.42 * smooth(334, 352, n) * (1 - smooth(400, 432, n)) - 0.36 * smooth(494, 522, n);
  positions.push(positions[n - 1] + speed);
}

/** Planned frame, with a fraction, for every film frame. */
const planned = [0];
while (planned.at(-1) < PLAN.ride + 1) {
  const now = planned.at(-1);
  planned.push(now + 1 - (1 - CALM.speed) * smooth(...CALM.from, now) * (1 - smooth(...CALM.to, now)));
}
const filmed = (plan) => planned.findIndex((frame) => frame >= plan);
/** Film frames of the whole ride, where the second sequence begins and where the pupil begins to run. */
export const RIDE = filmed(PLAN.ride);
export const SPLIT = filmed(PLAN.split);
export const SPILL = filmed(PLAN.spill);

/** Source position at a planned frame, and the one shown in a film frame. */
const sourceAt = (plan) => {
  const low = Math.min(Math.floor(plan), PLAN.ride - 1);
  return Math.min(positions[low] + (positions[low + 1] - positions[low]) * Math.min(1, plan - low), CLIP_TWO + 64);
};
export const source = (frame) => sourceAt(planned[Math.min(frame, RIDE)]);

/** Extra magnification of the camera at some planned frames (natural logarithm). */
const ZOOM = [[250, 0], [335, Math.log(1.42)], [372, Math.log(1.72)], [402, Math.log(2.1)], [435, Math.log(1.55)], [465, Math.log(1.1)], [492, 0.03], [560, 0.36], [640, 0.9]];
const slopes = ZOOM.map((point, i) => {
  const [before, after] = [ZOOM[i - 1], ZOOM[i + 1]];
  if (!before || !after) return 0;
  const [a, b] = [(point[1] - before[1]) / (point[0] - before[0]), (after[1] - point[1]) / (after[0] - point[0])];
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
});
function zoomAt(frame) {
  if (frame <= ZOOM[0][0]) return 0;
  const i = Math.min(ZOOM.length - 2, ZOOM.findIndex((point) => point[0] >= frame) - 1);
  const [[x0, y0], [x1, y1]] = [ZOOM[i], ZOOM[i + 1]];
  const h = x1 - x0;
  const t = (frame - x0) / h;
  return y0 * (1 + 2 * t) * (1 - t) ** 2 + h * slopes[i] * t * (1 - t) ** 2 + y1 * t * t * (3 - 2 * t) + h * slopes[i + 1] * t * t * (t - 1);
}
const width = (plan) => Math.log(at(track, sourceAt(plan))[2]) + zoomAt(plan);

/** What the camera sees in a film frame: left, top and size of the window, the eye on the screen, zoom per frame. */
export function camera(filmFrame) {
  const frame = planned[filmFrame];
  const size = Math.exp(-zoomAt(frame));
  const eye = at(glide, sourceAt(frame));
  const aim = smooth(262, 400, frame);
  const wanted = [eye[0] + (0.5 - eye[0]) * aim, eye[1] + (0.46 - eye[1]) * aim];
  // The bounce of the run goes on until the eye fills the screen.
  const run = smooth(345, 372, frame) * (1 - smooth(425, 476, frame));
  const beat = ((frame - 347) / 46) * Math.PI * 2;
  const bounce = [0.007 * Math.sin(beat / 2) * run, 0.022 * Math.cos(beat) * run];
  const window = [0, 1].map((k) => clamp(eye[k] - (wanted[k] + bounce[k]) * size, 0, 1 - size));
  const real = at(track, sourceAt(frame));
  return {
    view: [...window, size],
    eye: [0, 1].map((k) => (real[k] - window[k]) / size),
    rate: frame > 262 ? width(planned[filmFrame + 1]) - width(frame) : 0,
  };
}
