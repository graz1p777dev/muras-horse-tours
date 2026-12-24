"use client";

import { useEffect, useRef, useState } from "react";
import { WhatsAppLink } from "@/booking/WhatsAppLink";
import { useLightMode } from "@/cinematic/useLightMode";
import { Picture } from "@/components/Picture";
import { copy } from "@/data/copy";
import { tours } from "@/data/tours";
import { useLanguage } from "@/lib/language";
import { createArrowScene, type Palette } from "./arrowScene";
import { CARDS, cardAt, FLIGHT_LENGTH, flightAt, smooth } from "./flight";
import styles from "./ArrowJourney.module.css";

const DAY: Palette = {
  paper: [1, 1, 1], cold: [0.84, 0.885, 0.895], streak: [0.36, 0.47, 0.54], rock: [0.482, 0.29, 0.141],
  page: [0.969, 0.957, 0.929], ember: [0.96, 0.8, 0.58], drawing: 0.34, night: false,
};
const NIGHT: Palette = {
  paper: [0.09, 0.094, 0.106], cold: [0.1, 0.16, 0.2], streak: [0.66, 0.77, 0.83], rock: [0.788, 0.592, 0.416],
  page: [0.122, 0.129, 0.145], ember: [0.6, 0.4, 0.25], drawing: 0.26, night: true,
};
/** The picture follows the finger with this inertia, s. */
const INERTIA = 0.09;
/** Slower than this per frame on average, the picture is drawn with fewer pixels, s. */
const SLOW = 1 / 42;

/** The first part of the phone page: the arrow flies through it while the visitor scrolls. */
export function ArrowJourney() {
  const { t } = useLanguage();
  const light = useLightMode();
  const [broken, setBroken] = useState(false);
  const still = light || broken;
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const [section, canvas, words] = [sectionRef.current, canvasRef.current, wordsRef.current];
    if (!section || !canvas || !words) return;
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    let scene: ReturnType<typeof createArrowScene> = null;
    try {
      scene = createArrowScene(canvas, () => schedule());
    } catch (error) {
      console.warn(error);
    }
    if (!scene) {
      // The words and the tours stay; only the flight is missing.
      setBroken(true);
      return;
    }

    const cards = still ? [] : cardRefs.current;
    let quality = Math.min(window.devicePixelRatio || 1, 2);
    let [shown, before, seconds] = [-1, 0, 0];
    let [slow, frames] = [0, 0];
    let onScreen = true;

    const wanted = () => {
      const way = section.offsetHeight - canvas.clientHeight;
      return still || way <= 0 ? 0 : Math.min(1, Math.max(0, -section.getBoundingClientRect().top / way));
    };
    const draw = (now: number) => {
      frame = 0;
      if (!onScreen) {
        before = 0;
        return;
      }
      // Changing the size empties the canvas, so it happens only right before it is drawn.
      const [width, height] = [canvas.clientWidth, canvas.clientHeight].map((side) => Math.round(side * quality));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const step = before ? (now - before) / 1000 : 0;
      before = now;
      seconds += Math.min(step, 0.05);
      const goal = wanted();
      if (shown < 0 || Math.abs(goal - shown) > 0.4) shown = goal;
      else shown += (goal - shown) * (1 - Math.exp(-step / INERTIA));
      if (Math.abs(goal - shown) < 0.00005) shown = goal;

      const flight = flightAt(shown);
      if (!still) {
        // It breathes a little, so that it is never a picture; not while it is stuck.
        const free = 1 - smooth(0.7, 0.77, shown);
        flight.spin += seconds * 0.22 * free;
        flight.tilt += Math.sin(seconds * 0.9) * 0.012 * free;
        flight.y += Math.sin(seconds * 1.3) * 0.004 * free;
      }
      // A phone on its side has little height: the tip stays above the name.
      if (width > height) flight.y -= 0.2 * (1 - smooth(0.02, 0.1, shown));
      const night = document.documentElement.dataset.theme === "dark";
      scene.draw(flight, night ? NIGHT : DAY, seconds, quality);

      if (!still) {
        const gone = smooth(0.02, 0.085, shown);
        words.style.opacity = String(1 - gone);
        words.style.transform = `translate3d(0, ${gone * -9}vh, 0)`;
        words.style.visibility = gone >= 1 ? "hidden" : "visible";
        CARDS.forEach(({ at }, i) => {
          const card = cards[i];
          if (!card) return;
          const { y, shown: seen } = cardAt(at, shown);
          card.style.visibility = seen > 0 ? "visible" : "hidden";
          card.style.opacity = String(seen);
          card.style.transform = `translate3d(0, ${((y - 0.5) * canvas.clientHeight).toFixed(1)}px, 0) scale(${(0.93 + 0.07 * seen).toFixed(3)})`;
        });
      }
      if (still) return;
      // A weak phone gets fewer pixels instead of a jerky flight.
      if (step > 0 && step < 0.2) {
        slow += step;
        if (++frames === 40) {
          if (slow / frames > SLOW) quality = Math.max(1, quality * 0.8);
          [slow, frames] = [0, 0];
        }
      }
      // Covered and at rest there is nothing left to move.
      if (shown < 0.985 || shown !== goal) schedule();
      else before = 0;
    };

    const resizer = new ResizeObserver(schedule);
    resizer.observe(canvas);
    const viewer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      schedule();
    });
    viewer.observe(canvas);
    const theme = new MutationObserver(schedule);
    theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      viewer.disconnect();
      theme.disconnect();
      window.removeEventListener("scroll", schedule);
      scene.dispose();
      words.removeAttribute("style");
      cards.forEach((card) => card?.removeAttribute("style"));
    };
  }, [still]);

  return (
    <section
      ref={sectionRef}
      id="hero"
      className={styles.journey}
      data-still={still}
      style={{ "--length": FLIGHT_LENGTH } as React.CSSProperties}
      aria-labelledby="hero-heading"
    >
      <div className={styles.stage}>
        <canvas ref={canvasRef} className={styles.canvas} data-broken={broken} aria-hidden="true" />
        <div ref={wordsRef} className={styles.words}>
          <h1 id="hero-heading" className={styles.title}>
            MURAS <span>Travel</span>
          </h1>
          <p className={styles.lead}>{t(copy.phone.lead)}</p>
          <WhatsAppLink service="horse-tour" source="phone-hero" className={`button ${styles.book}`}>
            {t(copy.phone.book)}
          </WhatsAppLink>
          <p className={styles.hint}>{t(copy.phone.scroll)}</p>
        </div>

        <ul className={styles.cards}>
          {CARDS.map(({ side }, i) => {
            const tour = tours[i];
            const photo = tour?.photos[0];
            return (
              <li
                key={side + i}
                ref={(element) => {
                  cardRefs.current[i] = element;
                }}
                className={styles.card}
                data-side={side}
              >
                {tour && photo ? (
                  <a href={`#tour-${tour.id}`} className={styles.tour}>
                    <Picture {...photo} alt={t(photo.alt)} sizes="62vw" eager className={styles.photo} />
                    <span className={styles.name}>{t(tour.name)}</span>
                    <span className={styles.duration}>{t(tour.duration)}</span>
                    {tour.prices[0].price && (
                      <span className={styles.price}>
                        {tour.prices[0].price.about && `${t(copy.tours.about)} `}
                        <b>${tour.prices[0].price.amount}</b> {t(tour.prices[0].price.unit)}
                      </span>
                    )}
                  </a>
                ) : (
                  <a href="#location" className={styles.lake}>
                    <span className={styles.name}>{t(copy.journey.songKol)}</span>
                    <span>{t(copy.journey.songKolLine)}</span>
                    <span>{t(copy.phone.season)}</span>
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
