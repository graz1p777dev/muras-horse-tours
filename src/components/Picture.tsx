"use client";

import Image from "next/image";
import { useState } from "react";
import previews from "@/data/photo-previews.json";
import styles from "./Picture.module.css";

/** Widths made by scripts/media/prepare-photos.mjs besides the full one. */
const WIDTHS = [480, 800];

/**
 * A photograph of the family. A blurred preview stands in its place at once, and the photo comes
 * into focus over it when it has loaded. The files are ready-made, so no visitor waits for a server.
 */
export function Picture({
  src,
  alt,
  width,
  height,
  sizes,
  className = "",
  preload = false,
  eager = false,
  onLoad,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes: string;
  className?: string;
  /** The first picture of a page: loads before everything else and is shown without an entrance. */
  preload?: boolean;
  /** Load now, even though it is not on the screen yet. */
  eager?: boolean;
  onLoad?: () => void;
}) {
  const [loaded, setLoaded] = useState(preload);
  const [plain, setPlain] = useState(false);
  const file = src.replace(/\.webp$/, "");
  const preview = (previews as Record<string, string>)[file.slice(file.lastIndexOf("/") + 1)];

  return (
    <span
      className={`${styles.frame} ${className}`}
      data-loaded={loaded}
      style={{ "--ratio": `${width} / ${height}`, "--preview": `url(${preview})` } as React.CSSProperties}
    >
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        draggable={false}
        loader={({ width: wanted }) => `${file}-${WIDTHS.find((w) => w >= wanted) ?? width}.avif`}
        unoptimized={plain}
        {...(preload ? { preload } : { loading: eager ? "eager" : "lazy" })}
        onLoad={() => {
          setLoaded(true);
          onLoad?.();
        }}
        onError={() => setPlain(true)}
        className={styles.image}
      />
    </span>
  );
}
