"use client";

import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import { Border, Sign } from "./Heritage";
import { Picture } from "./Picture";
import styles from "./AboutSection.module.css";

export function AboutSection() {
  const { t } = useLanguage();
  const [first, ...rest] = copy.about.paragraphs;

  return (
    <section id="about" className={`melt ${styles.section}`} aria-labelledby="about-heading">
      <Border className={styles.border} />
      <div className={styles.inner}>
        <h2 id="about-heading" className={styles.title} data-reveal="text">
          {t(copy.about.title)}
        </h2>

        <p className={styles.lead} data-reveal="text">{t(copy.about.lead)}</p>

        <div className={styles.spread}>
          <div className={styles.portraitWrap} data-reveal="image">
            <Picture
              src="/media/images/flag-portrait.webp"
              alt={t(copy.about.portraitAlt)}
              width={900}
              height={1200}
              sizes="(max-width: 860px) 100vw, 42vw"
              className={styles.portrait}
            />
          </div>

          <div className={styles.body} data-reveal="text">
            <p className={styles.opening}>{t(first)}</p>
            {rest.map((paragraph) => (
              <p key={paragraph.en}>{t(paragraph)}</p>
            ))}
          </div>
        </div>

        <div className={styles.photos}>
          {copy.about.photos.map(({ name, alt }) => (
            <div key={name} className={styles.photoWrap} data-reveal="image">
              <Picture src={`/media/images/${name}.webp`} alt={t(alt)} width={1200} height={900} sizes="(max-width: 860px) 100vw, 48vw" className={styles.photo} />
            </div>
          ))}
        </div>

        <h3 className={styles.valuesTitle} data-reveal="text">
          {t(copy.about.valuesTitle)}
        </h3>
        <ul className={styles.values}>
          {copy.about.values.map((value) => (
            <li key={value.sign} className={styles.value} data-reveal="text">
              <span className={styles.signBox}>
                <Sign name={value.sign} className={styles.sign} />
              </span>
              <h4 className={styles.valueName}>{t(value.title)}</h4>
              <p className={styles.valueText}>{t(value.text)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
