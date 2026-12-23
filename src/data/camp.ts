/**
 * The twenty yurts of the camp picture, from the left end of the half circle to the right one.
 * All numbers are shares of the picture: x and base are where a yurt meets the grass, width is its width.
 * scripts/media/camp.mjs draws the camp from this list and the markers of the site stand on it.
 */
export interface CampYurt {
  x: number;
  base: number;
  width: number;
  /** Side the door is on, always towards the middle of the camp: -1 left, 0 straight ahead, 1 right. */
  door: -1 | 0 | 1;
}

/** Distance from the middle, ground line and width in px of a 2576 x 1449 picture, from the middle outwards. */
const HALF: [number, number, number][] = [
  [49, 790, 89],
  [148, 792, 90],
  [249, 797, 93],
  [353, 805, 97],
  [460, 816, 102],
  [571, 831, 109],
  [688, 852, 119],
  [813, 885, 134],
  [950, 945, 160],
  [770, 1112, 236],
];

const yurt = (side: -1 | 1, [away, base, width]: [number, number, number]): CampYurt => ({
  x: (1288 + side * away) / 2576,
  base: base / 1449,
  width: width / 2576,
  door: away < 300 ? 0 : side === 1 ? -1 : 1,
});

export const CAMP_YURTS: CampYurt[] = [...HALF.map((place) => yurt(-1, place)).reverse(), ...HALF.map((place) => yurt(1, place))];

/** Width of the click area of a yurt: it reaches out to its neighbours but never into their areas. */
export function zoneWidth(index: number) {
  const { x, width } = CAMP_YURTS[index];
  const next = [index - 1, index + 1].flatMap((i) => (CAMP_YURTS[i] ? Math.abs(CAMP_YURTS[i].x - x) : []));
  return Math.max(width * 0.9, Math.min(...next));
}
