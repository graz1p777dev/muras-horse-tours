import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import { toggleTheme, useDark } from "@/lib/theme";
import styles from "./Header.module.css";

export function ThemeButton() {
  const { t } = useLanguage();
  const dark = useDark();
  return (
    <button type="button" className={styles.theme} aria-label={t(copy.header.dark)} aria-pressed={dark} onClick={toggleTheme}>
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? (
          <>
            <circle cx="10" cy="10" r="3.5" />
            <path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6L16 16M4 16l1.4-1.4M14.6 5.4L16 4" />
          </>
        ) : (
          <path d="M16.5 12A7 7 0 0 1 8 3.5a7 7 0 1 0 8.5 8.5z" />
        )}
      </svg>
    </button>
  );
}
