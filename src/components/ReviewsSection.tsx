"use client";

import Image from "next/image";
import { useState } from "react";
import { copy } from "@/data/copy";
import { photos, reviews } from "@/data/reviews";
import { site } from "@/data/site";
import { PhotoViewer } from "@/interaction/PhotoViewer";
import { useLanguage } from "@/lib/language";
import styles from "./ReviewsSection.module.css";

const FRAMES = [
  { className: styles.frameLead, sizes: "(max-width: 760px) 100vw, 42vw" },
  { className: styles.frameMiddle, sizes: "(max-width: 760px) 50vw, 28vw" },
  { className: styles.frameEnd, sizes: "(max-width: 760px) 50vw, 33vw" },
];

export function ReviewsSection() {
  const { t } = useLanguage();
  const [photo, setPhoto] = useState<number | null>(null);

  return (
    <section id="reviews" className={styles.section} aria-labelledby="reviews-heading">
      <div className={styles.inner}>
        <header className={styles.header} data-reveal="text">
          <h2 id="reviews-heading" className={styles.title}>
            {t(copy.reviews.title)}
          </h2>
          <p className={styles.intro}>{t(copy.reviews.intro)}</p>
        </header>

        <div className={styles.gallery}>
          {photos.map((item, index) => (
            <div key={item.src} className={FRAMES[index].className} data-reveal="image">
              <button type="button" className={styles.enlarge} data-cursor={t(copy.photos.enlarge)} onClick={() => setPhoto(index)}>
                <Image src={item.src} alt={t(item.alt)} width={item.width} height={item.height} sizes={FRAMES[index].sizes} className={styles.photo} />
                <span className="visually-hidden">{t(copy.photos.enlarge)}</span>
              </button>
            </div>
          ))}
        </div>

        <p className={`${styles.demo} ${styles.galleryNote}`}>{t(copy.photos.demo)}</p>

        <div className={styles.quotes} data-reveal="text">
          {reviews.map((review, index) => (
            <figure
              key={review.id}
              className={`${styles.quoteItem} ${index % 2 === 1 ? styles.quoteOffset : ""}`}
            >
              <blockquote className={styles.quoteText}>
                <p>{t(review.quote)}</p>
              </blockquote>

              <figcaption className={styles.caption}>
                <div className={styles.authorGroup}>
                  <span className={styles.author}>{t(review.author)}</span>
                  {review.source ? (
                    <a
                      href={review.source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.sourceLink}
                    >
                      {review.source.label}
                    </a>
                  ) : null}
                </div>
                {review.demo ? <span className={styles.demo}>{t(copy.reviews.demo)}</span> : null}
              </figcaption>
            </figure>
          ))}
        </div>

        {site.reviewLinks.length > 0 ? (
          <div className={styles.linksBlock} data-reveal="text">
            <h3 className={styles.linksHeading}>{t(copy.reviews.links)}</h3>
            <ul className={styles.linksList}>
              {site.reviewLinks.map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.platformLink}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      <PhotoViewer photos={photos} start={photo} onClose={() => setPhoto(null)} />
    </section>
  );
}
