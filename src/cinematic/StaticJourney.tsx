import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { SequenceId } from "@/types";
import { copy } from "@/data/copy";
import { FlagRibbon } from "@/environment/FlagRibbon";
import { HotspotLayer } from "@/interaction/HotspotLayer";
import { useLanguage } from "@/lib/language";
import { coverFit } from "./coverFit";
import { HeroTitle } from "./HeroTitle";
import styles from "./Journey.module.css";

const Still = ({ id, alt, priority }: { id: SequenceId; alt: string; priority?: boolean }) => (
  <Image src={`/media/posters/${id}.webp`} alt={alt} fill sizes="100vw" priority={priority} className={styles.poster} />
);

/** The same story without scroll-driven motion. */
export function StaticJourney({ onOpen }: { onOpen: (id: string) => void }) {
  const { t } = useLanguage();
  const campRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 1600, height: 900 });

  useEffect(() => {
    const camp = campRef.current;
    if (!camp) return;
    const observer = new ResizeObserver(() => setSize({ width: camp.clientWidth, height: camp.clientHeight }));
    observer.observe(camp);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <section id="hero" className={styles.still}>
        <Still id="muras-horse" alt={t(copy.hero.imageAlt)} priority />
        <div className={styles.heroShade} />
        <HeroTitle />
      </section>
      <section id="eye" className={styles.still}>
        <Still id="eye-to-map" alt="" />
        <div className={styles.stillCaption}>
          <p>{t(copy.about.lead)}</p>
        </div>
      </section>
      <section id="camp" ref={campRef} className={styles.still}>
        <Still id="song-kol" alt={t(copy.journey.songKol)} />
        <div className={styles.campTitle} data-active="true">
          <FlagRibbon active />
          <h2>{t(copy.camp.title)}</h2>
          <p>{t(copy.camp.hint)}</p>
        </div>
        <HotspotLayer fit={coverFit(1600, 900, size.width, size.height)} active onOpen={onOpen} onExplore={onOpen} />
      </section>
    </>
  );
}
