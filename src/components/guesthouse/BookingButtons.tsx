"use client";

import { WhatsAppLink } from "@/booking/WhatsAppLink";
import { guesthouse } from "@/data/guesthouse";
import { site } from "@/data/site";
import { useLanguage } from "@/lib/language";
import styles from "./BookingButtons.module.css";

const { booking } = guesthouse;

export function WhatsAppButton({ source }: { source: string }) {
  const { t } = useLanguage();
  return (
    <WhatsAppLink service="accommodation" message={t(booking.message)} source={source} className={`button ${styles.whatsapp}`}>
      {t(booking.whatsapp)}
    </WhatsAppLink>
  );
}

/** One button for every line of `site.bookingSites`. Without a url it is plain text, not a link. */
export function BookingSites() {
  const { t } = useLanguage();
  return site.bookingSites.map(({ name, url }) =>
    url ? (
      <a key={name} href={url} target="_blank" rel="noopener noreferrer" className={`button-quiet ${styles.site}`}>
        {t(booking.on)} {name}
        <span className="visually-hidden">, {t(booking.newTab)}</span>
      </a>
    ) : (
      <p key={name} className={styles.pending}>
        <span className={styles.name}>{name}:</span> {t(booking.pending)}
      </p>
    ),
  );
}
