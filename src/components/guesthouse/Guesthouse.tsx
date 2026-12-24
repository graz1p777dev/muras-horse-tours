"use client";

import { WhatsAppLink } from "@/booking/WhatsAppLink";
import { Ornament } from "@/components/Heritage";
import { Picture } from "@/components/Picture";
import { copy } from "@/data/copy";
import { guesthouse, guesthousePhotos as photos } from "@/data/guesthouse";
import { site } from "@/data/site";
import { useLanguage } from "@/lib/language";
import type { Localized } from "@/types";
import { BookingSites, WhatsAppButton } from "./BookingButtons";
import styles from "./Guesthouse.module.css";

const { hero, rooms, table, yard, stays, conditions, booking } = guesthouse;
const answered = conditions.topics.filter((topic) => topic.value);
const open = conditions.topics.filter((topic) => !topic.value);

/** The lattice wall of a yurt behind a section. `className` places it and fades it out. */
const Kerege = ({ className }: { className: string }) => <span className={`${styles.kerege} ${className}`} aria-hidden="true" />;

export function Guesthouse() {
  const { t } = useLanguage();
  const text = (paragraphs: Localized[]) => paragraphs.map((paragraph) => <p key={paragraph.en}>{t(paragraph)}</p>);

  return (
    <>
      <section className={styles.hero} aria-labelledby="guesthouse-heading">
        <Kerege className={styles.keregeHero} />
        <figure className={styles.heroFigure}>
          <Picture {...photos.house} alt={t(photos.house.alt)} sizes="(max-width: 860px) 100vw, 88vw" preload className={styles.heroPhoto} />
          <figcaption className={styles.note}>{t(hero.sample)}</figcaption>
        </figure>
        <div className={styles.heroCopy}>
          <h1 id="guesthouse-heading" className={styles.heroTitle}>
            {t(hero.title)}
          </h1>
          <div className={styles.heroSide}>
            <p className={styles.lead}>{t(hero.lead)}</p>
            <div className={styles.buttons}>
              <WhatsAppButton source="guesthouse-hero" />
              <BookingSites />
            </div>
          </div>
        </div>
      </section>

      <section className={styles.rooms} aria-labelledby="rooms-heading">
        <Kerege className={styles.keregeRooms} />
        <div className={styles.roomsInner}>
          <div className={styles.copy} data-reveal="text">
            <h2 id="rooms-heading" className={styles.title}>
              {t(rooms.title)}
            </h2>
            {text(rooms.paragraphs)}
          </div>
          <figure className={styles.roomsFigure}>
            <div className={styles.photo} data-reveal="image">
              <Picture {...photos.room} alt={t(photos.room.alt)} sizes="(max-width: 860px) 100vw, 56vw" />
            </div>
            <figcaption className={styles.note}>{t(rooms.sample)}</figcaption>
          </figure>
        </div>
      </section>

      <section className={styles.day}>
        <div className={styles.table}>
          <div className={styles.photo} data-reveal="image">
            <Picture {...photos.table} alt={t(photos.table.alt)} sizes="(max-width: 860px) 100vw, 60vw" />
          </div>
          <div className={styles.copy} data-reveal="text">
            <h2 className={styles.title}>{t(table.title)}</h2>
            {text(table.paragraphs)}
          </div>
        </div>
        <div className={styles.yard}>
          <div className={styles.copy} data-reveal="text">
            <h2 className={styles.title}>{t(yard.title)}</h2>
            {text(yard.paragraphs)}
          </div>
          <div className={styles.photo} data-reveal="image">
            <Picture {...photos.yard} alt={t(photos.yard.alt)} sizes="(max-width: 860px) 100vw, 46vw" />
          </div>
        </div>
      </section>

      <Ornament className={styles.ornament} />

      <section className={styles.stays} aria-labelledby="stays-heading">
        <h2 id="stays-heading" className={styles.title} data-reveal="text">
          {t(stays.title)}
        </h2>
        <ul className={styles.stayList}>
          {stays.items.map((item) => (
            <li key={item.name.en} className={styles.stay}>
              <h3 className={styles.stayName}>{t(item.name)}</h3>
              <p>{t(item.text)}</p>
              {item.link ? (
                <a href={item.link.href} className={styles.textLink}>
                  {t(item.link.label)}
                </a>
              ) : null}
            </li>
          ))}
        </ul>
        <div className={`${styles.photo} ${styles.stayPhoto}`} data-reveal="image">
          <Picture {...photos.clayHouse} alt={t(photos.clayHouse.alt)} sizes="(max-width: 860px) 100vw, 40vw" className={styles.fill} />
        </div>
      </section>

      <section className={styles.conditions} aria-labelledby="conditions-heading">
        <div className={styles.conditionsHead} data-reveal="text">
          <h2 id="conditions-heading" className={styles.title}>
            {t(conditions.title)}
          </h2>
          {open.length ? <p>{t(conditions.ask)}</p> : null}
        </div>
        <div>
          {answered.length ? (
            <dl className={styles.answers}>
              {answered.map((topic) => (
                <div key={topic.id} className={styles.answer}>
                  <dt>{t(topic.name)}</dt>
                  <dd>{topic.value ? t(topic.value) : null}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {open.length ? (
            <ul className={styles.questions}>
              {open.map((topic) => (
                <li key={topic.id}>
                  <WhatsAppLink service="accommodation" message={t(topic.question)} source={`guesthouse-${topic.id}`} className={styles.question}>
                    {t(topic.name)}
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4 12h15M13 6l6 6-6 6" />
                    </svg>
                  </WhatsAppLink>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>

      <section className={styles.booking} aria-labelledby="booking-heading">
        <Kerege className={styles.keregeBooking} />
        <div className={styles.bookingInner}>
          <h2 id="booking-heading" className={styles.bookingTitle} data-reveal="text">
            {t(booking.title)}
          </h2>
          <div className={styles.ways}>
            <div className={styles.family}>
              <h3 className={styles.wayTitle}>{t(booking.family.title)}</h3>
              <p>{t(booking.family.text)}</p>
              <div className={styles.buttons}>
                <WhatsAppButton source="guesthouse-booking" />
              </div>
              {site.whatsappNumber ? null : <p className={styles.note}>{t(copy.contact.numberPending)}</p>}
            </div>
            <div className={styles.sites}>
              <h3 className={styles.wayTitle}>{t(booking.sites.title)}</h3>
              <p>{t(booking.sites.text)}</p>
              <div className={styles.buttons}>
                <BookingSites />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
