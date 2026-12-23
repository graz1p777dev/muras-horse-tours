/** Where the arrow is in every frame of its flight, px of the 2560 px wide clips. */
import path from "node:path";
import { ROOT } from "./chrome.mjs";
import { COLLAR, track } from "./track.mjs";

/** Marked by eye: frame, nock x y, tip x y. The search for the shaft starts from here. */
const FOREST = [
  [196, -1052, 723, 1190, 723],
  [210, -613, 723, 1583, 723],
  [217, -344, 723, 1771, 723],
  [224, -127, 723, 1907, 723],
  [231, 49, 723, 1996, 723],
  [241, 188, 723, 2040, 723],
  [259, 292, 724, 1999, 724],
  [286, 384, 724, 1891, 724],
  [322, 508, 724, 1846, 724],
  [376, 658, 724, 1836, 723],
  [430, 760, 723, 1819, 721],
  [477, 804, 721, 1804, 720],
];
const MEADOW = [
  [0, 799, 721, 1799, 719],
  [16, 785, 709, 1836, 720],
  [32, 762, 690, 1840, 728],
  [40, 722, 674, 1843, 740],
  [50, 708, 656, 1848, 756],
  [60, 688, 630, 1852, 778],
  [72, 666, 580, 1843, 817],
  [80, 652, 542, 1824, 849],
  [88, 630, 493, 1794, 885],
  [96, 617, 434, 1780, 985],
  [104, 620, 382, 1720, 1064],
  [112, 666, 352, 1663, 1162],
  [115, 696, 342, 1638, 1212],
  [125, 644, 258, 1518, 1212],
  [135, 660, 111, 1475, 1177],
  [145, 628, 87, 1471, 1161],
  [155, 640, 80, 1467, 1157],
  [172, 636, 112, 1464, 1190],
];

export function between(keys, frame) {
  const next = Math.max(1, keys.findIndex(([at]) => at >= frame));
  const [a, b] = [keys[next - 1], keys[next]];
  const part = Math.min(1, Math.max(0, (frame - a[0]) / (b[0] - a[0])));
  const [, ...values] = a.map((value, i) => value + (b[i] - value) * part);
  return { nock: values.slice(0, 2), tip: values.slice(2) };
}

const smooth = (list, reach) =>
  list.map((_, i) => {
    let [sum, total] = [0, 0];
    for (let j = Math.max(0, i - reach * 2); j <= Math.min(list.length - 1, i + reach * 2); j++) {
      const weight = Math.exp(-(((j - i) / reach) ** 2));
      sum += list[j] * weight;
      total += weight;
    }
    return sum / total;
  });

async function place(clip, keys, first, last) {
  const guess = (frame) => between(keys, frame);
  const found = await track(path.join(ROOT, `media/smooth/${clip}.mp4`), first, last, guess);
  // Collar and direction come from the footage, the length from the marks: the nock is often out of the picture.
  const rows = found.map((shaft, i) => {
    const { nock, tip } = guess(first + i);
    const length = Math.hypot(tip[0] - nock[0], tip[1] - nock[1]);
    const angle = Math.atan2(tip[1] - nock[1], tip[0] - nock[0]);
    const marked = [nock[0] + Math.cos(angle) * length * COLLAR, nock[1] + Math.sin(angle) * length * COLLAR];
    const good = shaft && Math.hypot(shaft.collar[0] - marked[0], shaft.collar[1] - marked[1]) < 60;
    const [x, y] = good ? shaft.collar : marked;
    return [x, y, good ? Math.atan2(shaft.dy, shaft.dx) : angle, length, good];
  });
  const columns = [0, 1, 2, 3].map((column) => smooth(rows.map((row) => row[column]), 3));
  const lost = rows.filter((row) => !row[4]).length;
  if (lost) console.log(`${clip}: arrow marked by hand in ${lost} of ${rows.length} frames`);
  return rows.map((_, i) => {
    const [x, y, angle, length] = columns.map((column) => column[i]);
    const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
    return { x: x - dx * length * COLLAR, y: y - dy * length * COLLAR, dx, dy, length };
  });
}

export const FOREST_FIRST = 196;
export const MEADOW_LAST = 116;

export async function flight() {
  const [forest, meadow] = await Promise.all([place("eye-to-arrow", FOREST, FOREST_FIRST, 477), place("song-kol", MEADOW, 0, MEADOW_LAST)]);
  const landed = Array.from({ length: 173 }, (_, frame) => between(MEADOW, frame));
  return { forest, meadow, landed };
}
