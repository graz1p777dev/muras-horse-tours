"use client";

import Image from "next/image";
import { copy } from "@/data/copy";
import { reviews } from "@/data/reviews";
import { site } from "@/data/site";
import { useLanguage } from "@/lib/language";
import { SaddleSection } from "./SaddleSection";
import styles from "./ReviewsSection.module.css";

const published = reviews.filter((review) => review.published);

export function ReviewsSection() {
  const { t } = useLanguage();

  return (
    <section id="reviews" className={styles.section} aria-labelledby="reviews-heading">
      <div className={styles.inner}>
        <header className={styles.header} data-reveal="text">
          <h2 id="reviews-heading" className={styles.title}>
            {t(copy.reviews.title)}
          </h2>
          <p className={styles.intro}>{t(copy.reviews.intro)}</p>
        </header>

        <SaddleSection />

        <div className={styles.words} data-reveal="text">
          <h3 className={styles.wordsTitle}>{t(copy.reviews.wordsTitle)}</h3>

          {published.length === 0 ? (
            <p className={styles.empty}>{t(copy.reviews.empty)}</p>
          ) : (
            <div className={styles.quotes}>
              {published.map((review) => (
                <figure key={review.id}>
                  <blockquote className={styles.quote}>
                    <p>{t(review.text)}</p>
                  </blockquote>
                  <figcaption className={styles.caption}>
                    {review.photo && <Image src={review.photo} alt="" width={56} height={56} className={styles.face} />}
                    <span>
                      {review.name}, {t(review.country)}
                    </span>
                    {review.source && (
                      <a href={review.source.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
                        {review.source.label}
                      </a>
                    )}
                  </figcaption>
                </figure>
              ))}
            </div>
          )}

          {site.reviewLinks.length > 0 && (
            <p className={styles.links}>
              {t(copy.reviews.links)}:
              {site.reviewLinks.map((link) => (
                <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className={styles.link}>
                  {link.label}
                </a>
              ))}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
