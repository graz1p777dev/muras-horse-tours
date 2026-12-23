"use client";

import { useEffect, useRef, useState } from "react";
import type { Photo } from "@/types";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import { PhotoSlider, type SliderHandle } from "./PhotoSlider";
import styles from "./PhotoViewer.module.css";

/** Photos over the whole screen. `start` is the photo to open, null keeps it closed. */
export function PhotoViewer({ photos, start, onClose }: { photos: Photo[]; start: number | null; onClose: () => void }) {
  const { t } = useLanguage();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const sliderRef = useRef<SliderHandle>(null);
  const open = start !== null;
  // Stays rendered while the viewer fades out; every opening starts afresh.
  const [shown, setShown] = useState<{ start: number; opening: number; open: boolean }>({ start: 0, opening: 0, open: false });
  if (open !== shown.open) setShown({ start: start ?? shown.start, opening: shown.opening + (open ? 1 : 0), open });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.viewer}
      aria-label={t(copy.photos.photo)}
      data-lenis-prevent=""
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") sliderRef.current?.step(-1);
        else if (event.key === "ArrowRight") sliderRef.current?.step(1);
        else return;
        event.preventDefault();
      }}
    >
      {shown.opening > 0 && (
        <div className={styles.stage}>
          <button type="button" className={styles.close} onClick={onClose} aria-label={t(copy.photos.close)}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M4.5 4.5L15.5 15.5M15.5 4.5L4.5 15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <PhotoSlider key={shown.opening} ref={sliderRef} photos={photos} start={shown.start} sizes="100vw" large />
        </div>
      )}
    </dialog>
  );
}
