"use client";

import { WhatsAppLink } from "@/booking/WhatsAppLink";
import { copy } from "@/data/copy";
import { guesthouse, guesthousePhotos } from "@/data/guesthouse";
import { useLanguage } from "@/lib/language";
import { Picture } from "./Picture";
import styles from "./GuesthouseSection.module.css";

const PAGE = "/guesthouse";

/** A short introduction; everything else is on the page of the guest house. */
export function GuesthouseSection() {
  const { t } = useLanguage();
  const { title, text, button } = guesthouse.teaser;
  const { table } = guesthousePhotos;

  return (
    <section className={`melt ${styles.section}`} aria-labelledby="guesthouse-teaser-heading">
      <div className={styles.inner}>
        <div className={styles.photoWrap} data-reveal="image">
          <Picture {...table} alt={t(table.alt)} sizes="(max-width: 860px) 100vw, 56vw" className={styles.photo} />
        </div>
        <div className={styles.copy} data-reveal="text">
          <h2 id="guesthouse-teaser-heading" className={styles.title}>
            {t(title)}
          </h2>
          <p className={styles.text}>{t(text)}</p>
          <div className={styles.actions}>
            {/* A plain link: after a jump to a section, the router cannot come back from another page. */}
            <a href={PAGE} className="button">
              {t(button)}
            </a>
            <WhatsAppLink service="accommodation" source="guesthouse-teaser" className="button-quiet">
              {t(copy.camp.book)}
            </WhatsAppLink>
          </div>
        </div>
      </div>
    </section>
  );
}
