"use client";

import { EnquiryForm } from "@/booking/EnquiryForm";
import { WhatsAppLink } from "@/booking/WhatsAppLink";
import { copy } from "@/data/copy";
import { services, site } from "@/data/site";
import { useLanguage } from "@/lib/language";
import styles from "./ContactSection.module.css";

export function ContactSection() {
  const { t } = useLanguage();

  return (
    <section id="contact" className={styles.section} aria-labelledby="contact-heading">
      <div className={styles.inner}>
        <div className={styles.lead} data-reveal="text">
          <h2 id="contact-heading" className={styles.title}>
            {t(copy.contact.title)}
          </h2>

          <p className={styles.intro}>{t(copy.contact.intro)}</p>

          {!site.whatsappNumber ? (
            <p className={styles.pending}>{t(copy.contact.numberPending)}</p>
          ) : null}

          <div className={styles.topics} data-reveal="text">
            <h3 className={styles.topicsHeading}>{t(copy.contact.quick)}</h3>
            <ul className={styles.topicList}>
              {services.map((service) => (
                <li key={service.id} className={styles.topicItem}>
                  <WhatsAppLink
                    service={service.id}
                    source="contact-topics"
                    className={styles.topicLink}
                  >
                    <span>{t(service.label)}</span>
                    <span className={styles.arrow} aria-hidden="true">
                      &rarr;
                    </span>
                  </WhatsAppLink>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={styles.formColumn} data-reveal="text">
          <EnquiryForm />
        </div>
      </div>
    </section>
  );
}
