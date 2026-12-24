import styles from "./Logo.module.css";

/** The mark of the family: a galloping horse next to the name. `travel` adds the second line. */
export const Logo = ({ travel = false }: { travel?: boolean }) => (
  <span className={styles.logo}>
    <span className={styles.horse} aria-hidden="true" />
    <span className={styles.name}>
      MURAS
      {travel && <span className={styles.travel}>Travel</span>}
    </span>
  </span>
);
