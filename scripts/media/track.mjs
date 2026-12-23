/** Finds the arrow in every frame of a clip: its shaft is the only orange thing in a green valley. */
import { spawn } from "node:child_process";

const [W, H] = [1280, 720];
/** Where the iron collar begins, as a share of the arrow's length. */
export const COLLAR = 0.852;

/** Line through the orange pixels of the bare shaft near the guess: end points of the wood, px of a 2560 px wide frame. */
function fit(frame, guess) {
  const [ax, ay, bx, by] = [guess.nock[0] / 2, guess.nock[1] / 2, guess.tip[0] / 2, guess.tip[1] / 2];
  const length = Math.hypot(bx - ax, by - ay);
  let line = { mx: ax, my: ay, dx: (bx - ax) / length, dy: (by - ay) / length };
  const wood = [];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const s = ((x - ax) * line.dx + (y - ay) * line.dy) / length;
      const d = (y - ay) * line.dx - (x - ax) * line.dy;
      if (s > -0.05 && s < 0.95 && Math.abs(d) < 16 && frame[i] - frame[i + 1] > 26 && frame[i] > 90 && frame[i + 1] - frame[i + 2] > 12) wood.push([x, y, s]);
    }
  }
  let points = wood.filter(([, , s]) => s > 0.3 && s < 0.82);
  if (points.length < 200) return null;
  for (const reach of [12, 7, 5, 4]) {
    const n = points.length;
    const [mx, my] = [points.reduce((sum, p) => sum + p[0], 0) / n, points.reduce((sum, p) => sum + p[1], 0) / n];
    let [xx, xy, yy] = [0, 0, 0];
    for (const [x, y] of points) {
      xx += (x - mx) ** 2;
      xy += (x - mx) * (y - my);
      yy += (y - my) ** 2;
    }
    const angle = 0.5 * Math.atan2(2 * xy, xx - yy);
    line = { mx, my, dx: Math.cos(angle), dy: Math.sin(angle) };
    points = points.filter(([x, y]) => Math.abs((y - my) * line.dx - (x - mx) * line.dy) < reach);
  }
  const along = wood
    .filter(([x, y]) => Math.abs((y - line.my) * line.dx - (x - line.mx) * line.dy) < 4)
    .map(([x, y]) => (x - line.mx) * line.dx + (y - line.my) * line.dy)
    .sort((a, b) => a - b);
  // A few stray flowers must not lengthen the shaft.
  const at = (s) => [(line.mx + line.dx * s) * 2, (line.my + line.dy * s) * 2];
  return { nock: at(along[Math.floor(along.length * 0.003)]), collar: at(along[Math.floor(along.length * 0.997)]), dx: line.dx, dy: line.dy };
}

/** @param {(frame: number) => { nock: number[]; tip: number[] }} guess Rough place of the arrow in every frame. */
export async function track(file, first, last, guess) {
  const reader = spawn("ffmpeg", ["-nostdin", "-v", "error", "-i", file, "-vf", `trim=start_frame=${first}:end_frame=${last + 1},setpts=PTS-STARTPTS,scale=${W}:${H}`, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { stdio: ["ignore", "pipe", "inherit"] });
  const size = W * H * 3;
  const found = [];
  let rest = Buffer.alloc(0);
  for await (const chunk of reader.stdout) {
    rest = Buffer.concat([rest, chunk]);
    for (; rest.length >= size; rest = rest.subarray(size)) found.push(fit(rest, guess(first + found.length)));
  }
  return found;
}
