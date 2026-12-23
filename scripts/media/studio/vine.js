/** A hop vine hangs across the way of the arrow. Everything is worked out before the first frame is drawn. */
const SCALE = 1.5;
const TOP = -510; // texture px; the vine repeats above its picture
const CUT = 381;
const STEP = 21; // texture px between two knots
const SPEED = 28; // px the forest passes per frame
const HIT = 372;
const AXIS = 723;

const random = (seed) => {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

/** @param {(frame: number) => { x: number; y: number; dx: number; length: number }} arrowAt */
export function growVine(arrowAt) {
  const tipAt = (frame) => {
    const arrow = arrowAt(Math.min(477, Math.max(200, frame)));
    return arrow.x + arrow.dx * arrow.length;
  };
  const forest = (frame) => SPEED * (frame - HIT);
  const count = Math.floor((1344 - TOP) / STEP);
  const rest = STEP * SCALE;
  const cutKnot = Math.round((CUT - TOP) / STEP);
  const anchor = [tipAt(HIT), AXIS - cutKnot * rest];
  const knots = Array.from({ length: count }, (_, i) => {
    const [x, y] = [anchor[0] + 16 * Math.sin(i * 0.33), anchor[1] + i * rest];
    return { x, y, px: x, py: y };
  });
  let severed = false;
  let slack = 1;
  const frames = {};
  const [first, last] = [HIT - 70, 477];
  const sub = 6;
  for (let frame = first; frame <= last; frame++) {
    for (let part = 0; part < sub; part++) {
      const now = frame + part / sub;
      const breeze = 0.0011 * Math.sin(now * 0.07);
      for (const [i, knot] of knots.entries()) {
        const drag = 0.9975;
        const [vx, vy] = [(knot.x - knot.px) * drag, (knot.y - knot.py) * drag];
        knot.px = knot.x;
        knot.py = knot.y;
        knot.x += vx + (breeze * (1 + Math.sin(i * 0.4))) / 2;
        knot.y += vy + 0.34 / (sub * sub);
      }
      const tip = tipAt(now) + forest(now);
      if (!severed && tip > anchor[0] + 88) {
        severed = true;
        // The tight fibres let go: the upper end springs back, the lower one drops.
        for (let k = 0; k < 9; k++) {
          const weight = (1 - k / 9) ** 1.5;
          knots[cutKnot - 1 - k].py += (3.6 * weight) / sub;
          knots[cutKnot - 1 - k].px += (2.4 * weight) / sub;
          knots[cutKnot + k].py -= (2.6 * weight) / sub;
          knots[cutKnot + k].px -= (1.4 * weight) / sub;
        }
      }
      if (severed) slack = Math.max(0.945, slack - 0.0012);
      for (let pass = 0; pass < 50; pass++) {
        knots[0].x = anchor[0];
        knots[0].y = anchor[1];
        if (!severed) {
          for (const k of [cutKnot - 1, cutKnot]) knots[k].x = Math.max(knots[k].x, tip - 2);
        }
        for (let i = 1; i < count; i++) {
          if (severed && i === cutKnot) continue;
          const [a, b] = [knots[i - 1], knots[i]];
          const goal = rest * (i < cutKnot ? slack : 1);
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const off = ((Math.hypot(dx, dy) || 1) - goal) / (Math.hypot(dx, dy) || 1) / 2;
          a.x += dx * off;
          a.y += dy * off;
          b.x -= dx * off;
          b.y -= dy * off;
        }
        // The stem is stiff: it bends in a curve, not in a corner.
        for (let i = 2; i < count; i++) {
          if (severed && (i === cutKnot || i === cutKnot + 1)) continue;
          const [a, m, b] = [knots[i - 2], knots[i - 1], knots[i]];
          const [ox, oy] = [((a.x + b.x) / 2 - m.x) * 0.05, ((a.y + b.y) / 2 - m.y) * 0.05];
          m.x += ox;
          m.y += oy;
          a.x -= ox / 2;
          a.y -= oy / 2;
          b.x -= ox / 2;
          b.y -= oy / 2;
        }
      }
    }
    frames[frame] = { severed, knots: knots.map(({ x, y }) => [x - forest(frame), y]) };
  }

  const cutFrame = Object.keys(frames).map(Number).find((frame) => frames[frame].severed);
  const leaves = Array.from({ length: 6 }, (_, i) => {
    const r = (k) => random(i * 7 + k + 1);
    return { x: anchor[0] + 60 + 60 * r(1), y: AXIS + (r(2) - 0.5) * 150, vx: 7 + 9 * r(3), vy: -4.5 + 5 * r(4), spin: (r(5) - 0.5) * 0.16, flip: 0.07 + 0.07 * r(6), size: 0.45 + 0.45 * r(7), kind: i % 2, phase: r(8) * 6 };
  });

  return {
    speed: SPEED,
    cut: CUT,
    /** Triangle strips in screen px with their texture places. */
    parts(frame) {
      const state = frames[frame];
      if (!state) return [];
      const strip = (from, to, before, after) => {
        const list = state.knots.slice(from, to).map((spot, i) => ({ spot, y: TOP + (from + i) * STEP }));
        const [a, b, y, z] = [list[0], list[1], list.at(-1), list.at(-2)];
        const beyond = (end, inner, sign) => ({ spot: [2 * end.spot[0] - inner.spot[0], 2 * end.spot[1] - inner.spot[1]], y: end.y + sign * STEP });
        if (before) list.unshift(beyond(a, b, -1));
        if (after) list.push(beyond(y, z, 1));
        const out = [];
        for (const [i, { spot, y: row }] of list.entries()) {
          const [p, n] = [list[Math.max(0, i - 1)].spot, list[Math.min(list.length - 1, i + 1)].spot];
          const length = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1;
          const [nx, ny] = [((n[1] - p[1]) / length) * 150 * SCALE, (-(n[0] - p[0]) / length) * 150 * SCALE];
          out.push(spot[0] - nx, spot[1] - ny, 228, row, spot[0] + nx, spot[1] + ny, 528, row);
        }
        return new Float32Array(out);
      };
      if (!state.severed) return [{ side: 0, points: strip(0, count, false, false) }];
      return [
        { side: -1, points: strip(cutKnot, count, true, false) },
        { side: 1, points: strip(0, cutKnot, false, true) },
      ];
    },
    /** Torn leaves, painted on a 2D canvas. */
    leaves(frame, context, picture) {
      const t = frame - cutFrame;
      if (t < 0) return;
      const boxes = [[247, 55, 105, 130], [400, 55, 104, 122]];
      for (const leaf of leaves) {
        const slow = (1 - 0.965 ** t) / 0.035;
        const x = leaf.x + leaf.vx * slow + 14 * Math.sin(t * 0.09 + leaf.phase) - forest(frame);
        const y = leaf.y + leaf.vy * slow + 0.045 * t * t;
        const [sx, sy, w, h] = boxes[leaf.kind];
        context.save();
        context.translate(x, y);
        context.rotate(leaf.phase + leaf.spin * t);
        const tilt = Math.cos(t * leaf.flip + leaf.phase);
        context.scale(leaf.size * SCALE * (Math.abs(tilt) < 0.12 ? 0.12 : tilt), leaf.size * SCALE);
        context.drawImage(picture, sx, sy, w, h, -w / 2, -h / 2, w, h);
        context.restore();
      }
    },
  };
}

/** Clods and blades thrown up by the arrow. @param {number} t frames since the blow */
export function throwSoil(context, tip, t) {
  if (t < 0 || t > 80) return;
  context.filter = "blur(1.4px)";
  for (let i = 0; i < 110; i++) {
    const r = (k) => random(i * 11 + k + 3);
    const blade = i % 6 === 0;
    const speed = 5 + 15 * r(1) ** 1.6;
    // Most of the soil flies on, the way the arrow came.
    const angle = -Math.PI / 2 + 0.35 + (r(2) - 0.5) * 2.1;
    const x = tip[0] + (r(3) - 0.5) * 46 + Math.cos(angle) * speed * t * 0.86;
    const y = tip[1] + 4 + Math.sin(angle) * speed * t + 0.36 * t * t;
    const floor = tip[1] + 10 + 70 * r(4);
    const size = blade ? 3 : 1.6 + 7.5 * r(5) ** 3.2;
    const landed = y > floor && Math.sin(angle) * speed + 0.72 * t > 0;
    if (landed) continue;
    const fall = Math.sin(angle) * speed + 0.72 * t;
    context.save();
    context.translate(x, y);
    context.globalAlpha = Math.min(1, t / 2);
    if (blade) {
      context.rotate(r(6) * 6 + t * 0.12);
      context.fillStyle = r(7) > 0.5 ? "#7a7f3a" : "#a39a55";
      context.fillRect(-15, -1.5, 30, 3);
    } else {
      context.rotate(Math.atan2(fall, Math.cos(angle) * speed * 0.86));
      const long = size * (1 + Math.min(1.4, Math.hypot(fall, Math.cos(angle) * speed) * 0.05));
      const light = context.createLinearGradient(0, -size, 0, size);
      const tone = 22 + 14 * r(8);
      light.addColorStop(0, `hsl(28 38% ${tone + 12}%)`);
      light.addColorStop(1, `hsl(24 42% ${tone * 0.45}%)`);
      context.fillStyle = light;
      context.beginPath();
      for (let k = 0; k < 9; k++) {
        const turn = (k / 9) * Math.PI * 2;
        const rough = 0.7 + 0.5 * r(20 + k);
        context.lineTo(Math.cos(turn) * long * rough, Math.sin(turn) * size * rough);
      }
      context.fill();
    }
    context.restore();
  }
  context.filter = "none";
}
