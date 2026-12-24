"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import type { CoverTransform } from "@/types";
import { project } from "@/cinematic/coverFit";
import { accommodations } from "@/data/accommodations";
import { CAMP_YURTS, zoneWidth } from "@/data/camp";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import styles from "./HotspotLayer.module.css";

const DOUBLE_CLICK_DELAY_MS = 220;
const NARROW_VIEWPORT_PX = 700;
const SCREEN_MARGIN_PX = 64;
const MIN_HEIGHT_PX = 44;

export function HotspotLayer({
  fit,
  active,
  covered = false,
  onOpen,
  onExplore,
}: {
  fit: CoverTransform;
  active: boolean;
  /** An open card hides the markers but gives the focus back to one of them when it closes. */
  covered?: boolean;
  onOpen: (id: string) => void;
  onExplore: (id: string) => void;
}) {
  const { t } = useLanguage();
  const layerRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const lastPointerTypeRef = useRef<string | null>(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 720 });

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    const observer = new ResizeObserver(() => {
      setViewport({ width: layer.clientWidth, height: layer.clientHeight });
    });
    observer.observe(layer);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!active && timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [active]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const clearPendingOpen = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const isFinePointer = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: fine)").matches &&
    lastPointerTypeRef.current !== "touch";

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    lastPointerTypeRef.current = event.pointerType;
  };

  const handleClick = (event: MouseEvent<HTMLButtonElement>, id: string) => {
    clearPendingOpen();

    if (event.detail === 0 || !isFinePointer()) {
      onOpen(id);
      return;
    }

    if (event.detail >= 2) return;

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      onOpen(id);
    }, DOUBLE_CLICK_DELAY_MS);
  };

  const handleDoubleClick = (id: string) => {
    if (!isFinePointer()) return;
    clearPendingOpen();
    onExplore(id);
  };

  const narrow = viewport.width <= NARROW_VIEWPORT_PX;

  return (
    <div
      ref={layerRef}
      className={styles.layer}
      data-active={active}
      aria-hidden={!active && !covered}
      inert={!active && !covered}
    >
      {accommodations.map((item, i) => {
        const { x, base, width } = CAMP_YURTS[item.yurt];
        const scale = fit.sourceWidth * fit.scale;
        const { left, top } = project({ x, y: base }, fit);
        const onScreen =
          left >= SCREEN_MARGIN_PX &&
          left <= viewport.width - SCREEN_MARGIN_PX &&
          top >= SCREEN_MARGIN_PX &&
          top <= viewport.height - SCREEN_MARGIN_PX;

        return (
          <button
            key={item.id}
            type="button"
            className={styles.marker}
            data-yurt={item.yurt}
            data-label-hidden={narrow && !onScreen}
            data-cursor={t(copy.camp.open)}
            style={
              {
                "--i": i,
                "--yurt": `${width * scale}px`,
                width: zoneWidth(item.yurt) * scale,
                height: Math.max(MIN_HEIGHT_PX, width * 0.86 * scale),
                transform: `translate3d(${left}px, ${top + width * 0.04 * scale}px, 0) translate(-50%, -100%)`,
              } as CSSProperties
            }
            onPointerDown={handlePointerDown}
            onClick={(event) => handleClick(event, item.id)}
            onDoubleClick={() => handleDoubleClick(item.id)}
          >
            <span className={styles.ring} aria-hidden="true" />
            <span className={styles.stem} aria-hidden="true" />
            <span className={styles.label}>{t(item.name)}</span>
          </button>
        );
      })}
    </div>
  );
}
