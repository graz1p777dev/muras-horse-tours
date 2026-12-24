"use client";

import { useCallback, useState } from "react";
import { AboutSection } from "@/components/AboutSection";
import { ContactSection } from "@/components/ContactSection";
import { Footer } from "@/components/Footer";
import { GuesthouseSection } from "@/components/GuesthouseSection";
import { Header } from "@/components/Header";
import { LocationSection } from "@/components/LocationSection";
import { Reveal } from "@/components/Reveal";
import { ReviewsSection } from "@/components/ReviewsSection";
import { ToursSection } from "@/components/ToursSection";
import { copy } from "@/data/copy";
import { AccommodationStrip } from "@/environment/AccommodationStrip";
import { AccommodationDialog } from "@/interaction/AccommodationDialog";
import { useLanguage } from "@/lib/language";
import { ArrowJourney } from "./ArrowJourney";
import styles from "./MobileHome.module.css";

/** The page for phones: an arrow instead of the horse, then the same guest house, tours and family. */
export function MobileHome() {
  const { t } = useLanguage();
  const [openId, setOpenId] = useState<string | null>(null);
  const close = useCallback(() => setOpenId(null), []);

  return (
    <div className={styles.page}>
      <Header travel />
      <main>
        <ArrowJourney />
        <div className={styles.landing}>
          <GuesthouseSection />
        </div>
        <ToursSection />
        <section id="camp" className={styles.camp} aria-labelledby="camp-heading">
          <div className={styles.campWords} data-reveal="text">
            <h2 id="camp-heading">{t(copy.camp.title)}</h2>
            <p>{t(copy.camp.category)}</p>
          </div>
          <AccommodationStrip onOpen={setOpenId} />
        </section>
        <ReviewsSection />
        <AboutSection />
        <LocationSection />
        <ContactSection />
      </main>
      <Footer />
      <Reveal />
      <AccommodationDialog id={openId} onClose={close} />
    </div>
  );
}
