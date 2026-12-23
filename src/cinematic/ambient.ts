import type { SequenceId } from "@/types";

/**
 * Motion that continues while the visitor is not scrolling. The masks fit media/stills/hero.jpg and
 * song-kol.jpg, which are also the first and last frames of the footage. `rush` only helps stand-ins:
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
  "song-kol": { mode: 2, mask: "/media/masks/song-kol.webp", weight: (p) => ease((p - 0.86) / 0.12) },
};
