"use client";

import Image from "next/image";
import { useState } from "react";
import { copy } from "@/data/copy";
import { moments } from "@/data/reviews";
import { useLanguage } from "@/lib/language";
import styles from "./SaddleSection.module.css";

/** One big photo at a time. Pressing it turns the card over to a few words on the back. */
export function SaddleSection() {
  const { t } = useLanguage();
  const [index, setIndex] = useState(0);
  const [turned, setTurned] = useState(false);
  const current = moments[index];

  const go = (by: number) => {
    setIndex((index + by + moments.length) % moments.length);
    setTurned(false);
  };

  return (
    <div className={styles.saddle}>
      <button
        type="button"
        className={styles.card}
        aria-pressed={turned}
        onClick={() => setTurned(!turned)}
      >
        <span className={styles.sheet}>
          <span className={styles.front} aria-hidden={turned}>
            {moments.map(({ photo }, i) => (
              <Image
                key={photo.src}
                src={photo.src}
                alt={i === index ? t(photo.alt) : ""}
                width={photo.width}
                height={photo.height}
                sizes="(max-width: 1100px) 100vw, 1000px"
                className={styles.photo}
                data-current={i === index}
              />
            ))}
            <span className={styles.caption}>
              <span className={styles.captionTitle}>{t(current.title)}</span>
              <span className={styles.hint}>{t(copy.reviews.turn)}</span>
            </span>
          </span>
          <span className={styles.back} aria-hidden={!turned}>
            <span className={styles.backTitle}>{t(current.title)}</span>
            <span className={styles.backText}>{t(current.text)}</span>
            <span className={styles.hint}>{t(copy.reviews.turnBack)}</span>
          </span>
        </span>
      </button>

      {([-1, 1] as const).map((by) => (
        <button
          key={by}
          type="button"
          className={styles.arrow}
          data-side={by < 0 ? "left" : "right"}
          aria-label={t(by < 0 ? copy.photos.previous : copy.photos.next)}
          onClick={() => go(by)}
        >
          <svg width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d={by < 0 ? "M12.5 4L6.5 10L12.5 16" : "M7.5 4L13.5 10L7.5 16"} stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      ))}

      <p className={styles.count} aria-live="polite">
        <span className="visually-hidden">{t(copy.photos.photo)} </span>
        {index + 1} / {moments.length}
      </p>
      <p className={styles.note}>{t(copy.photos.demo)}</p>
    </div>
  );
}
