import type { SceneId } from "@/types";
import { copy } from "@/data/copy";
import { tours } from "@/data/tours";
import { useLanguage } from "@/lib/language";
import { followLight } from "@/lib/followLight";
import styles from "./TourTeasers.module.css";

/** When each teaser is on screen: scene and the part of its progress. */
const CUES: { scene: SceneId; from: number; to: number; side: "left" | "right" }[] = [
  { scene: "gallop", from: 0.06, to: 0.3, side: "left" },
  { scene: "gallop", from: 0.32, to: 0.56, side: "right" },
  { scene: "gallop", from: 0.58, to: 0.82, side: "left" },
];

export function TourTeasers() {
  const { t } = useLanguage();
  return tours.slice(0, CUES.length).map((tour, i) => {
    const { scene, from, to, side } = CUES[i];
    return (
      <a
        key={tour.id}
        href={`#tour-${tour.id}`}
        className={styles.teaser}
        data-side={side}
        onPointerMove={followLight}
        style={{ "--p": `var(--${scene}, 0)`, "--from": from, "--to": to } as React.CSSProperties}
      >
        <span className={styles.name}>{t(tour.name)}</span>
        <span className={styles.meta}>{t(tour.duration)}</span>
        <span className={styles.more}>{t(copy.journey.tourTeaser)}</span>
      </a>
    );
  });
}
