import type { SequenceId } from "@/types";
import { FLAGS_AT_FILM_END } from "./flags";

/**
 * Motion that continues while the visitor is not scrolling. The masks fit media/stills/hero.jpg and
 * camp.jpg, which are also the first and last frames of the footage. `rush` only helps stand-ins:
 * real footage moves by itself.
 */
interface Ambient {
  /** Shader branch. */
  mode: 1 | 2 | 3;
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
  "eye-to-arrow": { mode: 3, weight: () => 0, rush: (p) => ease((p - 0.56) / 0.1) * (1 - ease((p - 0.88) / 0.1)) },
  "song-kol": { mode: 2, mask: "/media/masks/song-kol.webp", weight: () => 0 },
};

/** The camp without its flags, which the shader draws over it, and the cloth for them. */
export const CAMP = { still: "/media/film/last.webp", flags: "/media/images/flags.webp" };

/** Life of the camp once the camera rests: the cloth goes on from the last frame, wind and water set in gently. */
export function campClock() {
  let arrived = 0;
  return (now: number, resting: boolean) => {
    if (!resting) {
      arrived = 0;
      return null;
    }
    arrived ||= now;
    const seconds = (now - arrived) / 1000;
    return { camp: FLAGS_AT_FILM_END + seconds, ambient: ease(seconds / 2) };
  };
}
