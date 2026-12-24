import type { SequenceId } from "@/types";

/**
 * Motion that continues while the visitor is not scrolling. The masks fit media/stills/hero.jpg and
 * camp.jpg, which are also the first and last frames of the footage. `rush` only helps stand-ins:
 * real footage moves by itself.
 */
interface Ambient {
  /** Shader branch. */
  mode: 1 | 2;
  mask?: string;
  /** Strength at a position in the sequence (0..1). */
  weight: (sequencePosition: number) => number;
  /** Speed at a position in the sequence (0..1). */
  rush?: (sequencePosition: number) => number;
}

const ease = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

export const AMBIENT: Partial<Record<SequenceId, Ambient>> = {
  "muras-horse": { mode: 1, mask: "/media/masks/muras-horse.webp", weight: (p) => 1 - ease(p / 0.05), rush: (p) => ease((p - 0.18) / 0.1) * (1 - ease((p - 0.8) / 0.16)) },
  "song-kol": { mode: 2, mask: "/media/masks/song-kol.webp", weight: () => 0 },
};

/** The camp in full sharpness. */
export const CAMP_STILL = "/media/film/last.webp";

/** Life of the camp once the camera rests: wind and water set in gently. Null while it still moves. */
export function campLife() {
  let arrived = 0;
  return (now: number, resting: boolean) => {
    if (!resting) {
      arrived = 0;
      return null;
    }
    arrived ||= now;
    return ease((now - arrived) / 2000);
  };
}
