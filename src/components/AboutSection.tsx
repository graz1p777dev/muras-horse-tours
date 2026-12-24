"use client";

import Image from "next/image";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import { Sign } from "./Heritage";
import styles from "./AboutSection.module.css";

export function AboutSection() {
  const { t } = useLanguage();
  const [first, ...rest] = copy.about.paragraphs;

  return (
    <section id="about" className={styles.section} aria-labelledby="about-heading">
      <div className={styles.inner}>
        <h2 id="about-heading" className={styles.title} data-reveal="text">
          {t(copy.about.title)}
        </h2>

        <p className={styles.lead} data-reveal="text">{t(copy.about.lead)}</p>

        <div className={styles.spread}>
          <div className={styles.portraitWrap} data-reveal="image">
            <Image
              src="/media/images/muras-portrait.webp"
              alt={t(copy.hero.imageAlt)}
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
