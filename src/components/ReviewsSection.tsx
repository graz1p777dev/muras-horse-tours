"use client";

import Image from "next/image";
import { copy } from "@/data/copy";
import { reviews } from "@/data/reviews";
import { site } from "@/data/site";
import { tours } from "@/data/tours";
import { useLanguage } from "@/lib/language";
import styles from "./ReviewsSection.module.css";

const tourGroupAlt = tours.find((tour) => tour.photo.src === "/media/images/tour-group.webp")?.photo.alt;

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

        <div className={styles.gallery}>
          <div className={styles.frameLead} data-reveal="image">
            <Image
              src="/media/images/guests-riding.webp"
              alt=""
              width={1200}
              height={900}
              sizes="(max-width: 760px) 100vw, 42vw"
              className={styles.photo}
            />
          </div>

          <div className={styles.frameMiddle} data-reveal="image">
            <Image
              src="/media/images/guests-tea.webp"
              alt=""
              width={1200}
              height={900}
              sizes="(max-width: 760px) 50vw, 28vw"
              className={styles.photo}
            />
          </div>

          <div className={styles.frameEnd} data-reveal="image">
            <Image
              src="/media/images/tour-group.webp"
              alt={tourGroupAlt ? t(tourGroupAlt) : ""}
              width={1200}
              height={900}
              sizes="(max-width: 760px) 50vw, 33vw"
              className={styles.photo}
            />
          </div>
        </div>

        <p className={`${styles.demo} ${styles.galleryNote}`}>{t(copy.reviews.demoPhotos)}</p>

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
    </section>
  );
}
