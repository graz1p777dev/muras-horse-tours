"use client";

import { Picture } from "@/components/Picture";
import { accommodations } from "@/data/accommodations";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import styles from "./AccommodationStrip.module.css";

export function AccommodationStrip({ onOpen }: { onOpen: (id: string) => void }) {
  const { t } = useLanguage();

  return (
    <section className={styles.strip} aria-label={t(copy.camp.title)}>
      <ul className={styles.list}>
        {accommodations.map((item) => {
          const photo = item.photos[0];
          return (
            <li key={item.id} className={styles.listItem}>
              <button
                type="button"
                className={styles.card}
                onClick={() => onOpen(item.id)}
              >
                {photo && (
                  <span className={styles.thumbWrap} aria-hidden="true">
                    <Picture
                      src={photo.src}
                      alt=""
                      width={photo.width}
                      height={photo.height}
                      sizes="72px"
                      className={styles.thumb}
                    />
                  </span>
                )}
                <span className={styles.info}>
                  <span className={styles.name}>{t(item.name)}</span>
                  <span className={styles.meta}>
                    {t(copy.camp.places)}: {item.places}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
