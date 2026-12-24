"use client";

import { useEffect, useRef, useState } from "react";
import { WhatsAppLink } from "@/booking/WhatsAppLink";
import { copy } from "@/data/copy";
import { navigation } from "@/data/site";
import { useLanguage } from "@/lib/language";
import { Logo } from "./Logo";
import { ThemeButton } from "./ThemeButton";
import styles from "./Header.module.css";

/**
 * `base` is empty on the main page; other pages pass "/", so that the links lead back to it.
 * `travel` writes the full name; on the first screen of the main page the big lettering says it.
 */
export function Header({ base = "", travel = false }: { base?: "" | "/"; travel?: boolean }) {
  const { lang, setLang, t } = useLanguage();
  const [solid, setSolid] = useState(base !== "");
  const [menuOpen, setMenuOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const target = document.getElementById(travel ? "guesthouse-teaser-heading" : "tours");
    if (!target) return;

    // The tall top margin keeps the section "intersecting" however far past it the visitor jumps.
    const observer = new IntersectionObserver(([entry]) => setSolid(entry.isIntersecting), {
      rootMargin: "100000px 0px -92% 0px",
    });

    observer.observe(target);
    return () => observer.disconnect();
  }, [travel]);

  const openMenu = () => {
    dialogRef.current?.showModal();
    setMenuOpen(true);
  };

  const closeMenu = () => {
    dialogRef.current?.close();
    setMenuOpen(false);
  };

  return (
    <>
      <a href={base ? "#main" : "#tours"} className={styles.skip}>
        {t(base ? copy.header.skipToContent : copy.header.skip)}
      </a>

      <header className={`${styles.header} ${solid ? styles.solid : travel ? styles.clear : ""}`}>
        <div className={styles.inner}>
          <a href={`${base}#hero`} className={styles.wordmark}>
            <Logo travel={travel || base !== ""} />
          </a>

          <nav className={styles.nav} aria-label={t(copy.header.menu)}>
            {navigation.map((item) => (
              <a key={item.id} href={item.page ?? `${base}#${item.id}`} className={styles.navLink}>
                {t(item.label)}
              </a>
            ))}
          </nav>

          <div className={styles.actions}>
            <div className={styles.lang} role="group" aria-label={t(copy.header.language)}>
              <button
                type="button"
                className={styles.langButton}
                aria-pressed={lang === "en"}
                onClick={() => setLang("en")}
              >
                EN
              </button>
              <span className={styles.langDivider} aria-hidden="true">
                |
              </span>
              <button
                type="button"
                className={styles.langButton}
                aria-pressed={lang === "ru"}
                onClick={() => setLang("ru")}
              >
                RU
              </button>
            </div>

            <ThemeButton />

            <WhatsAppLink service="general" source="header" className={`button ${styles.whatsapp}`}>
              {t(copy.header.book)}
            </WhatsAppLink>

            <button
              type="button"
              className={styles.menuButton}
              aria-expanded={menuOpen}
              aria-controls="site-menu"
              onClick={openMenu}
            >
              {t(copy.header.menu)}
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={dialogRef}
        id="site-menu"
        className={styles.dialog}
        aria-label={t(copy.header.menu)}
        onClose={() => setMenuOpen(false)}
      >
        <div className={styles.dialogTop}>
          <a href={`${base}#hero`} className={styles.wordmark} onClick={closeMenu}>
            <Logo travel />
          </a>
          <button type="button" className={styles.closeButton} onClick={closeMenu}>
            {t(copy.header.close)}
          </button>
        </div>

        <div className={styles.dialogBody}>
          <nav className={styles.dialogNav} aria-label={t(copy.header.menu)}>
            {navigation.map((item) => (
              <a key={item.id} href={item.page ?? `${base}#${item.id}`} className={styles.dialogLink} onClick={closeMenu}>
                {t(item.label)}
              </a>
            ))}
          </nav>

          <div className={styles.dialogFoot}>
            <div className={styles.lang} role="group" aria-label={t(copy.header.language)}>
              <button
                type="button"
                className={styles.langButton}
                aria-pressed={lang === "en"}
                onClick={() => setLang("en")}
              >
                EN
              </button>
              <span className={styles.langDivider} aria-hidden="true">
                |
              </span>
              <button
                type="button"
                className={styles.langButton}
                aria-pressed={lang === "ru"}
                onClick={() => setLang("ru")}
              >
                RU
              </button>
            </div>

            <ThemeButton />

            <WhatsAppLink service="general" source="header-menu" className="button">
              {t(copy.header.book)}
            </WhatsAppLink>
          </div>
        </div>
      </dialog>
    </>
  );
}
