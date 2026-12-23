"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type MouseEvent, type PointerEvent, type SyntheticEvent } from "react";
import type { Lang, Price } from "@/types";
import { track } from "@/booking/analytics";
import { WhatsAppLink } from "@/booking/WhatsAppLink";
import { accommodations } from "@/data/accommodations";
import { copy } from "@/data/copy";
import { services } from "@/data/site";
import { useLanguage } from "@/lib/language";
import styles from "./AccommodationDialog.module.css";

const ACCOMMODATION_SERVICE = services.find((item) => item.id === "accommodation");

function formatPrice(amount: number, currency: Price["currency"], lang: Lang) {
  return new Intl.NumberFormat(lang, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function AccommodationDialog({
  id,
  onClose,
  onExplore,
}: {
  id: string | null;
  onClose: () => void;
  onExplore: (id: string) => void;
}) {
  const { lang, t } = useLanguage();
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const pointerDownOnBackdropRef = useRef(false);

  const accommodation = id ? accommodations.find((item) => item.id === id) ?? null : null;
  // Stays rendered while the sheet slides out.
  const [shown, setShown] = useState(accommodation);
  if (accommodation && accommodation !== shown) setShown(accommodation);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (accommodation) {
      if (!dialog.open) {
        openerRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        dialog.showModal();
      }
      if (bodyRef.current) {
        bodyRef.current.scrollTop = 0;
      }
      track("accommodation_interest", { category: accommodation.bookingCategory });
    } else if (dialog.open) {
      dialog.close();
      const opener = openerRef.current;
      openerRef.current = null;
      if (opener && opener.isConnected) {
        opener.focus();
      }
    }
  }, [accommodation]);

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    onClose();
  };

  const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pointerDownOnBackdropRef.current = event.target === event.currentTarget;
  };

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget && pointerDownOnBackdropRef.current) {
      onClose();
    }
    pointerDownOnBackdropRef.current = false;
  };

  const serviceMessage = ACCOMMODATION_SERVICE ? t(ACCOMMODATION_SERVICE.message) : "";
  const whatsappMessage = shown
    ? `${serviceMessage} ${t(shown.name)} (${shown.bookingCategory}).`.trim()
    : undefined;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={shown ? titleId : undefined}
      data-lenis-prevent=""
      onCancel={handleCancel}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
    >
      {shown && (
        <div key={shown.id} className={styles.sheet}>
          <header className={styles.header}>
            <div className={styles.titleGroup}>
              <h2 id={titleId} className={styles.title}>
                {t(shown.name)}
              </h2>
              <p className={styles.type}>
                {shown.type === "yurt" ? t(copy.camp.yurt) : t(copy.camp.clayHouse)}
              </p>
            </div>
            <button
              type="button"
              className={styles.close}
              onClick={onClose}
              aria-label={t(copy.camp.close)}
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </header>

          <div ref={bodyRef} className={styles.body} data-lenis-prevent="">
            {shown.photos.length > 1 ? (
              <div key={shown.id} className={styles.gallery}>
                {shown.photos.map((photo, index) => (
                  <div key={`${photo.src}-${index}`} className={styles.slide}>
                    <Image
                      src={photo.src}
                      alt={t(photo.alt)}
                      width={photo.width}
                      height={photo.height}
                      sizes="(max-width: 700px) 88vw, 400px"
                      className={styles.photo}
                    />
                  </div>
                ))}
              </div>
            ) : (
              shown.photos[0] && (
                <div className={styles.singlePhoto}>
                  <Image
                    src={shown.photos[0].src}
                    alt={t(shown.photos[0].alt)}
                    width={shown.photos[0].width}
                    height={shown.photos[0].height}
                    sizes="(max-width: 700px) 100vw, 420px"
                    className={styles.photo}
                  />
                </div>
              )
            )}

            <p className={styles.description}>{t(shown.description)}</p>

            <div className={styles.priceRow}>
              <span className={styles.amount}>
                {formatPrice(shown.price.amount, shown.price.currency, lang)}
              </span>
              <span className={styles.unit}>{t(shown.price.unit)}</span>
              {shown.price.demo && (
                <span className={styles.demoLabel}>{t(copy.tours.demoPrice)}</span>
              )}
            </div>

            <dl className={styles.facts}>
              <div>
                <dt>{t(copy.camp.guests)}</dt>
                <dd>{shown.capacity}</dd>
              </div>
              <div>
                <dt>{t(copy.camp.beds)}</dt>
                <dd>{shown.beds}</dd>
              </div>
              <div className={styles.factWide}>
                <dt>{t(copy.camp.meals)}</dt>
                <dd>{t(shown.meals)}</dd>
              </div>
            </dl>

            <div className={styles.amenitiesBlock}>
              <p className={styles.sectionLabel}>{t(copy.camp.amenities)}</p>
              <ul className={styles.amenities}>
                {shown.amenities.map((amenity, index) => (
                  <li key={index}>{t(amenity)}</li>
                ))}
              </ul>
            </div>

            <p className={styles.note}>{t(copy.camp.category)}</p>
          </div>

          <div className={styles.actions}>
            <WhatsAppLink
              service="accommodation"
              message={whatsappMessage}
              source={`accommodation:${shown.id}`}
              className="button"
            >
              {t(copy.camp.book)}
            </WhatsAppLink>
            <button
              type="button"
              className="button-quiet"
              onClick={() => onExplore(shown.id)}
            >
              {t(copy.camp.explore)}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
