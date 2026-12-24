"use client";

import { copy } from "@/data/copy";
import { site } from "@/data/site";
import { useLanguage } from "@/lib/language";
import { RockDrawing } from "./Heritage";
import styles from "./LocationSection.module.css";

function buildEmbedUrl() {
  const halfLng = 0.35;
  const halfLat = 0.2;
  const west = (site.lake.lng - halfLng).toFixed(4);
  const south = (site.lake.lat - halfLat).toFixed(4);
  const east = (site.lake.lng + halfLng).toFixed(4);
  const north = (site.lake.lat + halfLat).toFixed(4);
  const base = `https://www.openstreetmap.org/export/embed.html?bbox=${west}%2C${south}%2C${east}%2C${north}&layer=mapnik`;

  if (site.guestHouse) {
    return `${base}&marker=${site.guestHouse.lat}%2C${site.guestHouse.lng}`;
  }
  return base;
}

function buildMapLink() {
  if (site.guestHouse) {
    return `https://www.openstreetmap.org/?mlat=${site.guestHouse.lat}&mlon=${site.guestHouse.lng}#map=12/${site.guestHouse.lat}/${site.guestHouse.lng}`;
  }
  return `https://www.openstreetmap.org/#map=11/${site.lake.lat}/${site.lake.lng}`;
}

const EMBED_URL = buildEmbedUrl();
const MAP_LINK = buildMapLink();

export function LocationSection() {
  const { t } = useLanguage();

  return (
    <section id="location" className={`melt ${styles.section}`} aria-labelledby="location-heading">
      <RockDrawing name="sun" className={styles.sun} />
      <RockDrawing name="ibex" className={styles.ibex} />
      <div className={styles.inner}>
        <div className={styles.copy} data-reveal="text">
          <h2 id="location-heading" className={styles.title}>
            {t(copy.location.title)}
          </h2>

          <p className={styles.text}>{t(copy.location.lake)}</p>

          {!site.guestHouse ? <p className={styles.pending}>{t(copy.location.pending)}</p> : null}

          <div className={styles.actions}>
            <a
              href={MAP_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="button-quiet"
            >
              {t(copy.location.openMap)}
            </a>
          </div>
        </div>

        <div className={styles.mapWrap} data-reveal="image">
          <iframe
            src={EMBED_URL}
            title={t(copy.location.mapTitle)}
            loading="lazy"
            referrerPolicy="no-referrer"
            className={styles.map}
          />
        </div>
      </div>
    </section>
  );
}
