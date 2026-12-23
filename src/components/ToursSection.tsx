"use client";

import Image from "next/image";
import { useState } from "react";
import { WhatsAppLink } from "@/booking/WhatsAppLink";
import { copy } from "@/data/copy";
import { services } from "@/data/site";
import { tours } from "@/data/tours";
import { PhotoViewer } from "@/interaction/PhotoViewer";
import { useLanguage } from "@/lib/language";
import styles from "./ToursSection.module.css";

const photos = tours.map((tour) => tour.photo);

export function ToursSection() {
  const { t } = useLanguage();
  const [photo, setPhoto] = useState<number | null>(null);

  return (
    <section id="tours" className={styles.section} aria-labelledby="tours-heading">
      <div className={styles.inner}>
        <header className={styles.header} data-reveal="text">
          <h2 id="tours-heading" className={styles.title}>
            {t(copy.tours.title)}
          </h2>
          <p className={styles.intro}>{t(copy.tours.intro)}</p>
        </header>

        <div className={styles.list}>
          {tours.map((tour, index) => {
            const serviceEntry = services.find((item) => item.id === tour.service);
            const tourName = t(tour.name);
            const baseMessage = serviceEntry ? t(serviceEntry.message) : "";
            const message = baseMessage ? `${baseMessage} — ${tourName}` : tourName;
            const amount = tour.price.currency === "USD" ? `$${tour.price.amount}` : `${tour.price.amount} ${tour.price.currency}`;

            return (
              <article
                key={tour.id}
                id={`tour-${tour.id}`}
                className={`${styles.row} ${index % 2 === 1 ? styles.rowReverse : ""}`}
              >
                <div className={styles.media} data-reveal="image">
                  <button type="button" className={styles.enlarge} data-cursor={t(copy.photos.enlarge)} onClick={() => setPhoto(index)}>
                    <Image
                      src={tour.photo.src}
                      alt={t(tour.photo.alt)}
                      width={tour.photo.width}
                      height={tour.photo.height}
                      sizes="(max-width: 860px) 100vw, 52vw"
                      className={styles.photo}
                    />
                    <span className="visually-hidden">{t(copy.photos.enlarge)}</span>
                  </button>
                </div>

                <div className={styles.content} data-reveal="text">
                  <h3 className={styles.name}>{tourName}</h3>
                  <p className={styles.summary}>{t(tour.summary)}</p>

                  <dl className={styles.details}>
                    <div className={styles.detailRow}>
                      <dt className={styles.term}>{t(copy.tours.duration)}</dt>
                      <dd className={styles.value}>{t(tour.duration)}</dd>
                    </div>
                    <div className={styles.detailRow}>
                      <dt className={styles.term}>{t(copy.tours.route)}</dt>
                      <dd className={styles.value}>{t(tour.route)}</dd>
                    </div>
                    <div className={styles.detailRow}>
                      <dt className={styles.term}>{t(copy.tours.capacity)}</dt>
                      <dd className={styles.value}>{t(tour.capacity)}</dd>
                    </div>
                  </dl>

                  <div className={styles.footer}>
                    <div className={styles.priceBlock}>
                      <div className={styles.priceLine}>
                        <span className={styles.amount}>{amount}</span>
                        <span className={styles.unit}>{t(tour.price.unit)}</span>
                      </div>
                      {tour.price.demo ? (
                        <span className={styles.demo}>{t(copy.tours.demoPrice)}</span>
                      ) : null}
                    </div>

                    <WhatsAppLink
                      service={tour.service}
                      message={message}
                      source={`tour-${tour.id}`}
                      className="button"
                    >
                      {t(copy.tours.book)}
                    </WhatsAppLink>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <p className={styles.demo}>{t(copy.photos.demo)}</p>
      </div>
      <PhotoViewer photos={photos} start={photo} onClose={() => setPhoto(null)} />
    </section>
  );
}
