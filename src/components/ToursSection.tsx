"use client";

import { Fragment } from "react";
import { WhatsAppLink } from "@/booking/WhatsAppLink";
import { copy } from "@/data/copy";
import { tours } from "@/data/tours";
import { PhotoSlider } from "@/interaction/PhotoSlider";
import { useLanguage } from "@/lib/language";
import { Ornament, RockDrawing } from "./Heritage";
import styles from "./ToursSection.module.css";

/** The rock drawings behind each tour, in the order of the tours. */
const DRAWINGS = [
  <RockDrawing key="rider" name="rider" className={styles.rider} />,
  <RockDrawing key="plough" name="plough" className={styles.plough} />,
  <Fragment key="wolf">
    <RockDrawing name="wolf" className={styles.wolf} />
    <RockDrawing name="ibex" className={styles.ibex} />
  </Fragment>,
];

export function ToursSection() {
  const { t } = useLanguage();

  return (
    <section id="tours" className={styles.section} aria-labelledby="tours-heading">
      <RockDrawing name="scene" className={styles.scene} />
      <div className={styles.inner}>
        <header className={styles.header} data-reveal="text">
          <h2 id="tours-heading" className={styles.title}>
            {t(copy.tours.title)}
          </h2>
          <p className={styles.intro}>{t(copy.tours.intro)}</p>
        </header>

        {tours.map((tour, index) => (
          <Fragment key={tour.id}>
            {index > 0 && <Ornament className={styles.divider} />}
            <article id={`tour-${tour.id}`} className={styles.row} aria-labelledby={`tour-${tour.id}-name`}>
              {DRAWINGS[index]}
              <div className={styles.media} data-reveal="curtain">
                <PhotoSlider photos={tour.photos} sizes="(max-width: 900px) 100vw, 50vw" />
              </div>

              <div className={styles.content}>
                <header data-reveal="text">
                  <h3 id={`tour-${tour.id}-name`} className={styles.name}>
                    {t(tour.name)}
                  </h3>
                  <p className={styles.duration}>{t(tour.duration)}</p>
                  <p className={styles.summary}>{t(tour.summary)}</p>
                </header>

                {tour.days && (
                  <ol className={styles.days}>
                    {tour.days.map((day) => (
                      <li key={day.label.en} className={styles.day} data-reveal="text">
                        <p className={styles.dayLabel}>{t(day.label)}</p>
                        <div className={styles.dayBody}>
                          <h4 className={styles.dayTitle}>{t(day.title)}</h4>
                          <p>{t(day.text)}</p>
                          {day.points && (
                            <ul className={styles.points}>
                              {day.points.map((point) => (
                                <li key={point.en}>{t(point)}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}

                <dl className={styles.facts} data-reveal="text">
                  {tour.facts.map((fact) => (
                    <div key={fact.term.en} className={styles.fact}>
                      <dt>{t(fact.term)}</dt>
                      <dd>{t(fact.value)}</dd>
                    </div>
                  ))}
                </dl>

                <div className={styles.footer} data-reveal="text">
                  <ul className={styles.prices}>
                    {tour.prices.map(({ label, price }) => (
                      <li key={label?.en ?? tour.id}>
                        {label && <span className={styles.priceLabel}>{t(label)}</span>}
                        {price ? (
                          <>
                            {price.about && <span className={styles.unit}>{t(copy.tours.about)} </span>}
                            <span className={styles.amount}>${price.amount}</span> <span className={styles.unit}>{t(price.unit)}</span>
                          </>
                        ) : (
                          t(copy.tours.onRequest)
                        )}
                      </li>
                    ))}
                  </ul>
                  <WhatsAppLink
                    service={tour.service}
                    message={t(copy.tours.message).replace("{tour}", t(tour.name))}
                    source={`tour-${tour.id}`}
                    className="button"
                  >
                    {t(copy.tours.book)}
                  </WhatsAppLink>
                </div>
              </div>
            </article>
          </Fragment>
        ))}
      </div>
    </section>
  );
}
