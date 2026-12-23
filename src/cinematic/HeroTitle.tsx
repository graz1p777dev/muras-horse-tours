import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import styles from "./HeroTitle.module.css";

const DEPTH = 14;

/** The wordmark is built from real stacked layers, so it has side walls when it turns. */
export function HeroTitle({ ready = true }: { ready?: boolean }) {
  const { t } = useLanguage();
  return (
    <div className={styles.hero}>
      <h1 className={styles.title}>
        <span className="visually-hidden">MURAS Horse Tours</span>
        <span className={styles.word} aria-hidden="true">
          {Array.from({ length: DEPTH }, (_, i) => (
            <span key={i} className={styles.layer} style={{ "--i": i } as React.CSSProperties}>
              MURAS
            </span>
          ))}
          <span className={styles.face}>MURAS</span>
        </span>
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
