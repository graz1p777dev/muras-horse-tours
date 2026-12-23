/**
 * Stand-in footage made from stills, so the site works before the real videos arrive.
 *   node scripts/media/placeholder/render.mjs [scene ...]
 * Writes media/placeholder/<scene>.mp4. Real files in media/raw always take priority.
 */
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createCanvas, loadImage } from "@napi-rs/canvas";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const W = 1600;
const H = 900;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
/** Progress of t through [a, b], clamped. */
const seg = (t, a, b) => clamp((t - a) / (b - a));
const smooth = (t) => t * t * (3 - 2 * t);
const smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** 0 -> 1 -> 0 over [a, b]. */
const bump = (t, a, b) => Math.sin(Math.PI * seg(t, a, b));
/** Zoom that feels constant to the eye. */
const zoomMix = (a, b, t) => a * Math.pow(b / a, t);

function random(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const layer = () => {
  const canvas = createCanvas(W, H);
  return { canvas, ctx: canvas.getContext("2d") };
};

/** Draw an image so that source point (x, y) sits at the frame centre as far as the edges allow. */
function shot(ctx, image, { x, y, zoom, dx = 0, dy = 0, rotate = 0 }) {
  const scale = Math.max(W / image.width, H / image.height) * zoom;
  const w = image.width * scale;
  const h = image.height * scale;
  const left = clamp(W / 2 - x * w, W - w, 0);
  const top = clamp(H / 2 - y * h, H - h, 0);
  ctx.save();
  ctx.translate(W / 2 + dx, H / 2 + dy);
  ctx.rotate(rotate);
  // 2.5% overscan hides the frame edge while the camera shakes.
  const over = dx || dy || rotate ? 1.025 : 1;
  ctx.scale(over, over);
  ctx.drawImage(image, left - W / 2, top - H / 2, w, h);
  ctx.restore();
}

/** Average several draws; used for zoom and whip motion blur. */
function blurred(ctx, samples, draw) {
  for (let i = 0; i < samples; i++) {
    ctx.globalAlpha = 1 / (i + 1);
    draw(samples === 1 ? 0 : i / (samples - 1));
  }
  ctx.globalAlpha = 1;
}

function rushShot(ctx, image, camera, rush) {
  if (rush < 0.02) return shot(ctx, image, camera);
  blurred(ctx, 14, (k) => shot(ctx, image, { ...camera, zoom: camera.zoom * (1 + rush * 0.28 * k) }));
}

/** Soft clouds of dust that roll up from the ground. */
function makeDust(seed, count) {
  const next = random(seed);
  const puffs = Array.from({ length: count }, () => ({
    x: next() * 1.3 - 0.15,
    y: 0.62 + next() * 0.5,
    r: 0.12 + next() * 0.3,
    vx: (next() - 0.5) * 0.35,
    vy: -0.12 - next() * 0.4,
    a: 0.35 + next() * 0.65,
  }));
  return (ctx, life, strength) => {
    if (strength <= 0.01) return;
    for (const p of puffs) {
      const x = (p.x + p.vx * life) * W;
      const y = (p.y + p.vy * life) * H;
      const r = p.r * (0.6 + life * 0.9) * W;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const a = 0.2 * p.a * strength;
      g.addColorStop(0, `rgba(222,184,132,${a})`);
      g.addColorStop(0.5, `rgba(204,160,106,${a * 0.45})`);
      g.addColorStop(1, "rgba(190,146,96,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  };
}

/** Dissolve `draw` over the current picture. */
function dissolve(ctx, amount, draw) {
  if (amount <= 0) return;
  const top = layer();
  draw(top.ctx);
  ctx.globalAlpha = clamp(amount);
  ctx.drawImage(top.canvas, 0, 0);
  ctx.globalAlpha = 1;
}

/** The hoofbeat felt by the camera. */
const stride = (t, power) => {
  const beat = t * Math.PI * 2 * 11;
  return { dx: Math.sin(beat * 0.5) * 7 * power, dy: -Math.abs(Math.sin(beat)) * 13 * power, rotate: Math.sin(beat * 0.5) * 0.005 * power };
};

/** The framing where the first sequence ends and the second one begins. */
const FACE = { x: 0.489, y: 0.427, zoom: 1.5 };

const still = (name) => loadImage(path.join(root, "media/stills", `${name}.jpg`));

async function murasHorse() {
  const [hero, far, near, face] = await Promise.all(["hero", "gallop-a", "gallop-b", "face"].map(still));
  const dust = [makeDust(7, 46), makeDust(21, 60), makeDust(43, 60)];
  const cuts = [
    [0.13, 0.27],
    [0.42, 0.54],
    [0.68, 0.81],
  ];
  return (ctx, t) => {
    const rush = cuts.map(([a, b]) => bump(t, a, b));
    const power = seg(t, 0.17, 0.28) * (1 - seg(t, 0.72, 0.9));
    const shake = stride(t, power);

    shot(ctx, hero, { x: 0.62, y: 0.4, zoom: zoomMix(1, 1.16, smooth(seg(t, 0, 0.26))) });
    dissolve(ctx, smooth(seg(t, 0.17, 0.23)), (c) =>
      // Ends with the head where the next shot's head begins.
      rushShot(c, far, { x: mix(0.68, 0.61, smooth(seg(t, 0.2, 0.46))), y: 0.44, zoom: zoomMix(1.02, 1.3, seg(t, 0.16, 0.52)), ...shake }, Math.max(rush[0], rush[1]) * 0.75),
    );
    dissolve(ctx, smooth(seg(t, 0.465, 0.495)), (c) =>
      rushShot(c, near, { x: 0.5, y: 0.34, zoom: zoomMix(1.02, 2.15, seg(t, 0.45, 0.8)), ...shake }, Math.max(rush[1], rush[2]) * 0.75),
    );
    dissolve(ctx, smooth(seg(t, 0.72, 0.78)), (c) => {
      const p = smooth(seg(t, 0.72, 1));
      rushShot(c, face, { ...FACE, zoom: zoomMix(1, FACE.zoom, p), ...shake }, rush[2] * 0.5);
    });
    cuts.forEach(([a, b], i) => dust[i](ctx, seg(t, a - 0.03, b + 0.06), bump(t, a - 0.03, b + 0.06) * 0.95));
    dust[1](ctx, (t * 3) % 1, power * 0.3 * Math.sin(Math.PI * ((t * 3) % 1)));
  };
}

/** Arrow outline measured on arrow-flight.jpg. */
const ARROW = [
  [50, 154], [90, 151], [135, 151], [146, 97], [210, 98], [300, 104], [390, 122], [437, 148], [470, 148], [1420, 148],
  [1490, 156], [1512, 128], [1638, 167], [1512, 206], [1490, 173], [1422, 180], [470, 180], [437, 183], [420, 204],
  [300, 228], [180, 236], [142, 230], [150, 205], [172, 182], [90, 178], [50, 171],
].map(([x, y]) => [400 + x / 3, 325 + y / 3]);
const ARROW_CENTRE = [681.7, 380];
const ARROW_LENGTH = 529;

function cutArrow(image) {
  const margin = 12;
  const box = { x: 410, y: 345, w: 545, h: 72 };
  const up = 3;
  const canvas = createCanvas((box.w + margin * 2) * up, (box.h + margin * 2) * up);
  const ctx = canvas.getContext("2d");
  ctx.scale(up, up);
  ctx.translate(margin - box.x, margin - box.y);
  ctx.filter = "blur(1px)";
  ctx.beginPath();
  ARROW.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.filter = "none";
  ctx.globalCompositeOperation = "source-in";
  ctx.drawImage(image, 0, 0);
  const originX = (ARROW_CENTRE[0] - box.x + margin) * up;
  const originY = (ARROW_CENTRE[1] - box.y + margin) * up;
  /** Draw the arrow with its centre at (x, y) and the given length in px. */
  return (target, x, y, length, angle = 0) => {
    const scale = length / (ARROW_LENGTH * up);
    target.save();
    target.translate(x, y);
    target.rotate(angle);
    target.scale(scale, scale);
    target.drawImage(canvas, -originX, -originY);
    target.restore();
  };
}

/** The valley without the arrow, smeared sideways into an endless loop. */
function makeValley(image) {
  const clean = createCanvas(W, H);
  const c = clean.getContext("2d");
  const s = W / image.width;
  c.drawImage(image, 0, 0, W, H);
  // Paint the arrow out: rows above it melt into rows below it.
  const top = 340 * s;
  const band = 80 * s;
  const above = createCanvas(W, H);
  above.getContext("2d").drawImage(clean, 0, 0);
  const below = createCanvas(W, Math.ceil(band));
  const b = below.getContext("2d");
  b.drawImage(clean, 0, top + band, W, 6, 0, 0, W, band);
  b.globalCompositeOperation = "destination-in";
  const fade = b.createLinearGradient(0, 0, 0, band);
  fade.addColorStop(0, "rgba(0,0,0,0)");
  fade.addColorStop(1, "#000");
  b.fillStyle = fade;
  b.fillRect(0, 0, W, band);
  c.drawImage(above, 0, top - 6, W, 6, 0, top, W, band);
  c.drawImage(below, 0, top);

  const loop = createCanvas(W * 2, H);
  const l = loop.getContext("2d");
  l.drawImage(clean, 0, 0);
  l.translate(W * 2, 0);
  l.scale(-1, 1);
  l.drawImage(clean, 0, 0);
  return (ctx, travel, speed, camera) => {
    const { zoom = 1, dy = 0, rotate = 0 } = camera;
    ctx.save();
    ctx.translate(W / 2, H / 2 + dy);
    ctx.rotate(rotate);
    ctx.scale(zoom, zoom);
    blurred(ctx, 16, (k) => {
      const x = -(((travel + k * speed) % 2) + 2) % 2;
      for (const tile of [0, 2]) ctx.drawImage(loop, (x + tile) * W - W / 2, -H / 2);
    });
    ctx.restore();
  };
}

const PUPIL = { x: 0.506, y: 0.528, w: 0.212, h: 0.118 };

async function eyeToArrow() {
  const [face, eye, flight] = await Promise.all(["face", "eye", "arrow-flight"].map(still));
  const drawArrow = cutArrow(flight);
  const valley = makeValley(flight);
  const dust = makeDust(91, 60);

  /** Everything seen through the pupil, and then on its own. */
  const flightView = (ctx, t, length) => {
    const dive = smooth(seg(t, 0.84, 1));
    const swing = Math.sin(t * 40) * (1 - dive);
    valley(ctx, mix(0, 1.9, seg(t, 0.3, 1)), mix(0.03, 0.12, seg(t, 0.4, 0.75)), {
      zoom: mix(1.06, 1.8, dive),
      dy: swing * 5 - dive * 150,
      rotate: -dive * 0.16,
    });
    drawArrow(ctx, W / 2 + swing * 3 + dive * 60, H / 2 + swing * 5 + dive * 40, length, swing * 0.006 + dive * 0.42);
  };

  return (ctx, t) => {
    if (t < 0.28) {
      const p = seg(t, 0, 0.26);
      rushShot(ctx, face, { ...FACE, zoom: zoomMix(FACE.zoom, 13, p * p) }, bump(t, 0.12, 0.3) * 0.8);
    }
    // Macro of the eye arrives while the face rushes past, then the camera sinks into the pupil.
    const zoom = zoomMix(1, 1.22, smooth(seg(t, 0.2, 0.36))) * zoomMix(1, 7, Math.pow(seg(t, 0.34, 0.64), 1.7));
    const macro = smooth(seg(t, 0.17, 0.25));
    if (macro > 0 && t < 0.64) dissolve(ctx, macro, (c) => rushShot(c, eye, { ...PUPIL, zoom }, bump(t, 0.17, 0.27) * 0.3));

    // The pupil opens: its long axis is the arrow.
    const open = seg(t, 0.34, 0.6);
    if (open > 0) {
      const px = clamp(W / 2 - PUPIL.x * W * zoom, W - W * zoom, 0) + PUPIL.x * W * zoom;
      const py = clamp(H / 2 - PUPIL.y * H * zoom, H - H * zoom, 0) + PUPIL.y * H * zoom;
      const grow = zoomMix(1, 2.4, smooth(open));
      const w = PUPIL.w * W * zoom * grow;
      const h = PUPIL.h * H * zoom * mix(0.92, 3.2, smooth(open)) * grow;
      const length = Math.min(PUPIL.w * W * zoom * 0.86, mix(640, 860, seg(t, 0.5, 0.8)));

      const view = layer();
      view.ctx.save();
      view.ctx.translate(px - W / 2, py - H / 2);
      flightView(view.ctx, t, length);
      view.ctx.restore();
      // Daylight comes up slowly: first a dark pupil, then an arrow in it, then the valley.
      view.ctx.fillStyle = `rgba(8,5,4,${1 - smooth(seg(t, 0.38, 0.55))})`;
      view.ctx.fillRect(0, 0, W, H);
      drawArrowGlint(view.ctx, drawArrow, px, py, length, smooth(seg(t, 0.36, 0.44)) * (1 - seg(t, 0.5, 0.56)));

      if (t < 0.62) {
        const mask = layer();
        const soft = mix(10, 60, open);
        mask.ctx.filter = `blur(${soft}px)`;
        mask.ctx.beginPath();
        mask.ctx.roundRect(px - w / 2, py - h / 2, w, h, Math.min(h / 2, w / 2));
        mask.ctx.fill();
        view.ctx.globalCompositeOperation = "destination-in";
        view.ctx.drawImage(mask.canvas, 0, 0);
      }
      dissolve(ctx, smooth(seg(t, 0.34, 0.38)), (c) => c.drawImage(view.canvas, 0, 0));
    }
    dust(ctx, seg(t, 0.86, 1), smooth(seg(t, 0.9, 1)) * 1.5);
  };
}

function drawArrowGlint(ctx, drawArrow, x, y, length, amount) {
  if (amount <= 0) return;
  ctx.globalAlpha = amount;
  drawArrow(ctx, x, y, length);
  ctx.globalAlpha = 1;
}

async function songKol() {
  const [landed, lake] = await Promise.all(["arrow-landed", "song-kol"].map(still));
  const dust = makeDust(91, 60);
  const settle = makeDust(17, 30);
  return (ctx, t) => {
    // Impact: the camera shudders and settles on the arrow.
    const hit = Math.exp(-t * 34);
    const shake = { dx: Math.sin(t * 420) * 16 * hit, dy: Math.cos(t * 380) * 20 * hit, rotate: Math.sin(t * 300) * 0.01 * hit };
    if (t < 0.5) {
      const away = smoother(seg(t, 0.1, 0.5));
      shot(ctx, landed, { x: 0.5, y: mix(0.56, 0.5, away), zoom: zoomMix(1.16, 1, away), ...(hit > 0.01 ? shake : {}) });
    }
    // The camera climbs along a curve from the grass to the whole valley.
    const rise = 1 - Math.pow(1 - seg(t, 0.3, 1), 2.6);
    const reveal = smooth(seg(t, 0.33, 0.42));
    const climb = bump(t, 0.3, 0.52);
    dissolve(ctx, reveal, (c) =>
      blurred(c, climb > 0.02 ? 14 : 1, (k) =>
        shot(c, lake, {
          x: 0.5 - 0.2 * Math.sin(Math.PI * rise),
          y: mix(0.86, 0.5, smooth(rise)) - climb * 0.035 * k,
          zoom: zoomMix(3, 1, rise),
        }),
      ),
    );
    dust(ctx, 1, (1 - smooth(seg(t, 0, 0.1))) * 1.5);
    settle(ctx, seg(t, 0, 0.3), (1 - seg(t, 0.05, 0.3)) * 0.6);
    settle(ctx, seg(t, 0.26, 0.52), climb * 0.9);
  };
}

const SCENES = {
  "muras-horse": { frames: 150, build: murasHorse },
  "eye-to-arrow": { frames: 130, build: eyeToArrow },
  "song-kol": { frames: 130, build: songKol },
};

async function render(id) {
  const { frames, build } = SCENES[id];
  const output = path.join(root, "media/placeholder", `${id}.mp4`);
  const draw = await build();
  const ffmpeg = spawn(
    "ffmpeg",
    ["-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${W}x${H}`, "-r", "30", "-i", "-", "-c:v", "libx264", "-crf", "12", "-preset", "fast", "-pix_fmt", "yuv420p", output],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = new Promise((resolve, reject) => ffmpeg.on("close", (code) => (code ? reject(new Error(`ffmpeg exited with ${code}`)) : resolve())));
  const { canvas, ctx } = layer();
  for (let i = 0; i < frames; i++) {
    ctx.fillStyle = "#17100b";
    ctx.fillRect(0, 0, W, H);
    draw(ctx, i / (frames - 1));
    if (!ffmpeg.stdin.write(Buffer.from(canvas.data()))) await new Promise((resolve) => ffmpeg.stdin.once("drain", resolve));
  }
  ffmpeg.stdin.end();
  await done;
  console.log(`${id}: ${frames} frames`);
}

await mkdir(path.join(root, "media/placeholder"), { recursive: true });
const requested = process.argv.slice(2);
for (const id of requested.length ? requested : Object.keys(SCENES)) await render(id);
