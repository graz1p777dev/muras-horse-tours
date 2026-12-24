import Image from "next/image";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import { Sign } from "@/components/Heritage";
import { followLight } from "@/lib/followLight";
import styles from "./HeroTitle.module.css";

export function HeroTitle({ ready = true }: { ready?: boolean }) {
  const { t } = useLanguage();
  return (
    <div className={styles.hero}>
      <h1 className={styles.title}>
        <span className="visually-hidden">MURAS Horse Tours, horse riding and yurt stays at Song-Kol, Kyrgyzstan</span>
        <Image
          src="/media/images/muras-wordmark.webp"
          alt=""
          width={2276}
          height={549}
          preload
          sizes="(orientation: portrait) 90vw, 46vw"
          className={styles.word}
        />
      </h1>
      <ul className={styles.links}>
        {copy.hero.links.map(({ href, sign, label }) => (
          <li key={href}>
            <a href={href} className={styles.link} onPointerMove={followLight}>
              <Sign name={sign} className={styles.sign} />
              <span className={styles.label}>{t(label)}</span>
              <span className={styles.arrow} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      <p className={styles.scroll}>{t(ready ? copy.hero.scroll : copy.journey.loading)}</p>
    </div>
  );
}
