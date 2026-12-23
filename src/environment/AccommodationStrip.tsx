"use client";

import Image from "next/image";
import type { Lang, Price } from "@/types";
import { accommodations } from "@/data/accommodations";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import styles from "./AccommodationStrip.module.css";

function formatPrice(amount: number, currency: Price["currency"], lang: Lang) {
  return new Intl.NumberFormat(lang, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function AccommodationStrip({ onOpen }: { onOpen: (id: string) => void }) {
  const { lang, t } = useLanguage();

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
                    <Image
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
                    {t(copy.camp.guests)}: {item.capacity}
                  </span>
                  <span className={styles.price}>
                    <span>{formatPrice(item.price.amount, item.price.currency, lang)}</span>
                    {item.price.demo && (
                      <span className={styles.demo}>{t(copy.tours.demoPrice)}</span>
                    )}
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
