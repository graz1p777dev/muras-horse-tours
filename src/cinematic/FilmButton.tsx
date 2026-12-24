import { useSyncExternalStore } from "react";
import { copy } from "@/data/copy";
import { site } from "@/data/site";
import { useLanguage } from "@/lib/language";
import { film } from "./film";
import { sound } from "./sound";
import styles from "./Journey.module.css";

/** Play before the start or after a pause; jump to the yurts while the film runs. */
export function FilmButton({ ready }: { ready: boolean }) {
  const { t } = useLanguage();
  const state = useSyncExternalStore(
    film.subscribe,
    () => film.state,
    () => "ready",
  );
  if (state === "done" || !ready) return null;
  const playing = state === "playing";
  const play = () => {
    if (site.sound) sound.startWithFilm();
    film.play();
  };
  return (
    <button type="button" className={`button-quiet ${styles.film}`} onClick={playing ? film.skip : play}>
      {t(playing ? copy.journey.skip : state === "ready" ? copy.journey.play : copy.journey.resume)}
    </button>
  );
}
