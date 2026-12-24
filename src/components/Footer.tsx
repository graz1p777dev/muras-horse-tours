"use client";

import { copy } from "@/data/copy";
import { navigation, site } from "@/data/site";
import { useLanguage } from "@/lib/language";
import { Logo } from "./Logo";
import styles from "./Footer.module.css";

export function Footer({ base = "" }: { base?: "" | "/" }) {
  const { t } = useLanguage();

  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <a href={`${base}#hero`} className={styles.wordmark}>
            <Logo travel />
          </a>
          <p className={styles.line}>{t(copy.footer.line)}</p>
          {site.email ? (
            <a href={`mailto:${site.email}`} className={styles.email}>
              {site.email}
            </a>
          ) : null}
        </div>

        <nav className={styles.nav} aria-label={t(copy.header.menu)}>
          {navigation.map((item) => (
            <a key={item.id} href={item.page ?? `${base}#${item.id}`} className={styles.navLink}>
              {t(item.label)}
            </a>
          ))}
        </nav>
      </div>
      <p className={styles.drawings}>
        {t(copy.footer.drawings)}{" "}
        <a href="https://commons.wikimedia.org/wiki/Category:Saimaluu-Tash" target="_blank" rel="noopener noreferrer">
          {t(copy.footer.drawingsBy)}
        </a>
        .
      </p>
    </footer>
  );
}
