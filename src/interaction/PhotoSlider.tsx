"use client";

import { useImperativeHandle, useEffect, useRef, useState, type Ref } from "react";
import type { Photo } from "@/types";
import { Picture } from "@/components/Picture";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import styles from "./PhotoSlider.module.css";

export interface SliderHandle {
  /** One photo on (1) or back (-1). */
  step: (by: number) => void;
}

/** Photos side by side: swipe on a touch screen, arrows and marks for everything else. It never moves by itself. */
export function PhotoSlider({
  photos,
  start = 0,
  sizes,
  large = false,
  onOpen,
  ref,
}: {
  photos: Photo[];
  start?: number;
  sizes: string;
  /** Full screen: the whole photo is visible, with its caption. */
  large?: boolean;
  onOpen?: (index: number) => void;
  ref?: Ref<SliderHandle>;
}) {
  const { t } = useLanguage();
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);
  /** The first photo is here, so its neighbours load too and are ready before anyone turns to them. */
  const [near, setNear] = useState(false);

  // A viewer that is still closed has no width: wait for it before going to the chosen photo.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || start === 0) return;
    const observer = new ResizeObserver(() => {
      if (!track.clientWidth) return;
      track.scrollTo({ left: start * track.clientWidth, behavior: "instant" });
      observer.disconnect();
    });
    observer.observe(track);
    return () => observer.disconnect();
  }, [start]);

  const go = (next: number) => {
    const track = trackRef.current;
    if (!track || next < 0 || next >= photos.length) return;
    track.scrollTo({ left: next * track.clientWidth });
  };
  useImperativeHandle(ref, () => ({ step: (by) => go(index + by) }));

  return (
    <div className={styles.slider} data-large={large}>
      <div className={styles.frame}>
        <div
          ref={trackRef}
          className={styles.track}
          onScroll={({ currentTarget: track }) => setIndex(Math.round(track.scrollLeft / track.clientWidth))}
        >
          {photos.map((photo, i) => {
            const image = (
              <Picture
                src={photo.src}
                alt={t(photo.alt)}
                width={photo.width}
                height={photo.height}
                sizes={sizes}
                eager={near && Math.abs(i - index) <= 1}
                onLoad={() => setNear(true)}
                className={styles.photo}
              />
            );
            return (
              <div key={photo.src} className={styles.slide} inert={i !== index}>
                {onOpen ? (
                  <button type="button" className={styles.enlarge} data-cursor={t(copy.photos.enlarge)} onClick={() => onOpen(i)}>
                    {image}
                    <span className="visually-hidden">{t(copy.photos.enlarge)}</span>
                  </button>
                ) : (
                  image
                )}
              </div>
            );
          })}
        </div>
        {photos.length > 1 &&
          ([-1, 1] as const).map((by) => (
            <button
              key={by}
              type="button"
              className={styles.arrow}
              data-side={by < 0 ? "left" : "right"}
              aria-label={t(by < 0 ? copy.photos.previous : copy.photos.next)}
              aria-disabled={index + by < 0 || index + by >= photos.length}
              onClick={() => go(index + by)}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d={by < 0 ? "M12.5 4L6.5 10L12.5 16" : "M7.5 4L13.5 10L7.5 16"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
      </div>

      {(large || photos.length > 1) && (
        <div className={styles.below}>
          {large && <p className={styles.caption}>{t(photos[index].alt)}</p>}
          {photos.length > 1 && (
            <div className={styles.marks}>
              {photos.map((photo, i) => (
                <button
                  key={photo.src}
                  type="button"
                  className={styles.mark}
                  aria-label={`${t(copy.photos.photo)} ${i + 1}`}
                  aria-current={i === index}
                  onClick={() => go(i)}
                />
              ))}
              <span className={styles.count} aria-live="polite">
                {index + 1} / {photos.length}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
