"use client";

import Image from "next/image";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import styles from "./AboutSection.module.css";

export function AboutSection() {
  const { t } = useLanguage();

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
            {copy.about.paragraphs.map((paragraph) => (
              <p key={paragraph.en} className={styles.paragraph}>
                {t(paragraph)}
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
