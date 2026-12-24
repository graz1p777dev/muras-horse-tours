import Image from "next/image";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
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
      <ul className={styles.lines}>
        {copy.hero.lines.map((line) => (
          <li key={line.en}>{t(line)}</li>
        ))}
      </ul>
      <p className={styles.scroll}>{t(ready ? copy.hero.scroll : copy.journey.loading)}</p>
    </div>
  );
}
