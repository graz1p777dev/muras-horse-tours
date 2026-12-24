"use client";

import Link from "next/link";
import { guesthouse, guesthousePhotos } from "@/data/guesthouse";
import { useLanguage } from "@/lib/language";
import { Picture } from "./Picture";
import styles from "./GuesthouseSection.module.css";

/** A short introduction; everything else is on the page of the guest house. */
export function GuesthouseSection() {
  const { t } = useLanguage();
  const { title, text, button } = guesthouse.teaser;
  const { table } = guesthousePhotos;

  return (
    <section className={styles.section} aria-labelledby="guesthouse-teaser-heading">
      <div className={styles.inner}>
        <div className={styles.photoWrap} data-reveal="image">
          <Picture {...table} alt={t(table.alt)} sizes="(max-width: 860px) 100vw, 56vw" className={styles.photo} />
        </div>
        <div className={styles.copy} data-reveal="text">
          <h2 id="guesthouse-teaser-heading" className={styles.title}>
            {t(title)}
          </h2>
          <p className={styles.text}>{t(text)}</p>
          <Link href="/guesthouse" className="button">
            {t(button)}
          </Link>
        </div>
      </div>
    </section>
  );
}
