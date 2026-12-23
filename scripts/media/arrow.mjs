/**
 * The forest rushes past the arrow so fast that the interpolation model doubles the arrowhead.
 * For those frames the arrow is found in both neighbouring source frames, moved to its place in
 * between, and laid over the drawn picture. The forest around it only becomes softer.
 */
const CENTER = 548;
const HALF = 62;
const FEATHER = 18;
/** Distance from the arrowhead back to the feathers, px. */
const LENGTH = 1030;

/** @param {Buffer} frame @param {number} width @param {number} x @param {number} y */
const green = (frame, width, x, y) => frame[(y * width + x) * 4 + 1];

/** How far a patch around x has moved from one frame to the next. */
export function shift(from, to, width, x, half, [low, high]) {
  let best = 0;
  let least = Infinity;
  for (let d = low; d <= high; d++) {
    let sum = 0;
    let count = 0;
    for (let y = CENTER - 40; y <= CENTER + 40; y += 2) {
      for (let px = x - half; px <= x + half; px += 2) {
        if (px < 0 || px + d < 0 || px >= width || px + d >= width) continue;
        sum += Math.abs(green(from, width, px, y) - green(to, width, px + d, y));
        count++;
      }
    }
    if (count > half * 20 && sum / count < least) {
      least = sum / count;
      best = d;
    }
  }
  return best;
}

/** Follows the arrowhead and the feathers. `tip` is the middle of the head in the first frame. */
export function track(frames, width, tip) {
  let x = tip;
  return frames.slice(0, -1).map((frame, i) => {
    const head = shift(frame, frames[i + 1], width, x, 60, [-40, 110]);
    const tail = x - LENGTH;
    const step = { x, head, tail: tail > 40 ? shift(frame, frames[i + 1], width, tail, 60, [head - 30, head + 30]) : head };
    x += head;
    return step;
  });
}

const smooth = (value) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

/** Lays the aligned arrow over `picture`, which lies `phase` of the way between two frames. */
export function repair(picture, from, to, step, phase, width) {
  const tip = step.x + step.head * phase;
  const right = Math.min(width - 1, Math.round(tip + 330));
  for (let x = 0; x <= right; x++) {
    // The arrow also shrinks: the feathers and the head move by different amounts.
    const share = Math.min(1.1, Math.max(-0.2, (x - (tip - LENGTH)) / LENGTH));
    const move = step.tail + (step.head - step.tail) * share;
    const a = x - move * phase;
    const b = x + move * (1 - phase);
    if (a < 0 || b < 0 || a >= width - 1 || b >= width - 1) continue;
    const across = smooth((right - x) / 120);
    const [ai, bi] = [Math.floor(a), Math.floor(b)];
    const [af, bf] = [a - ai, b - bi];
    for (let y = CENTER - HALF; y <= CENTER + HALF; y++) {
      const mix = across * smooth((HALF - Math.abs(y - CENTER)) / FEATHER);
      if (mix === 0) continue;
      const row = y * width;
      for (let c = 0; c < 3; c++) {
        const pa = from[(row + ai) * 4 + c] * (1 - af) + from[(row + ai + 1) * 4 + c] * af;
        const pb = to[(row + bi) * 4 + c] * (1 - bf) + to[(row + bi + 1) * 4 + c] * bf;
        const at = (row + x) * 4 + c;
        picture[at] = picture[at] * (1 - mix) + (pa * (1 - phase) + pb * phase) * mix;
      }
    }
  }
}
