import { useEffect, useSyncExternalStore } from "react";
import { copy } from "@/data/copy";
import { useLanguage } from "@/lib/language";
import { sound } from "./sound";
import styles from "./Journey.module.css";

export function SoundButton() {
  const { t } = useLanguage();
  const on = useSyncExternalStore(
    sound.subscribe,
    () => sound.on,
    () => false,
  );
  useEffect(() => sound.close, []);
  const label = t(on ? copy.journey.soundOff : copy.journey.soundOn);
  return (
    <button type="button" className={`button-quiet ${styles.sound}`} aria-label={label} title={label} onClick={sound.toggle}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
        <path d={on ? "M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" : "M16 9.5l5 5M21 9.5l-5 5"} />
      </svg>
    </button>
  );
}
