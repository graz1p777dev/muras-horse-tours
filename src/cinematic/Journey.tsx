"use client";

import Image from "next/image";
import gsap from "gsap";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CoverTransform, SceneId } from "@/types";
import { accommodations } from "@/data/accommodations";
import { CAMP_YURTS } from "@/data/camp";
import { copy } from "@/data/copy";
import { site } from "@/data/site";
import { AccommodationStrip } from "@/environment/AccommodationStrip";
import { FlagRibbon } from "@/environment/FlagRibbon";
import { AccommodationDialog } from "@/interaction/AccommodationDialog";
import { HotspotLayer } from "@/interaction/HotspotLayer";
import { usePan } from "@/interaction/panning";
import { useLanguage } from "@/lib/language";
import { coverFit, type Focus } from "./coverFit";
import { FilmButton } from "./FilmButton";
import { FilmVideo } from "./FilmVideo";
import { HeroTitle } from "./HeroTitle";
import { master } from "./master";
import { ScrollImageSequence } from "./ScrollImageSequence";
import { SoundButton } from "./SoundButton";
import { StaticJourney } from "./StaticJourney";
import { TourTeasers } from "./TourTeasers";
import { SCENES, TOTAL_LENGTH, portraitFocus, sceneStart, sequenceRange } from "./timeline";
import { useLightMode } from "./useLightMode";
import { useMasterScroll } from "./useMasterScroll";
import styles from "./Journey.module.css";

/** Every sequence is prepared at this aspect ratio; hotspots only need the ratio, not the pixel size. */
const SOURCE = { width: 1600, height: 900 };
const CAMP_START = sceneStart("camp");
/** Extra magnification when fully moved in: more for the small yurts far away. */
const zoomTo = (width: number) => Math.min(2.2, Math.max(1.2, 0.11 / width - 1));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** "film" plays by itself up to the yurts, "scroll" moves with the visitor's scrolling. */
export type JourneyMode = "film" | "scroll";

const useScene = () =>
  useSyncExternalStore<SceneId>(
    master.subscribeScene,
    () => master.scene,
    () => "hero",
  );

export function Journey({ mode }: { mode: JourneyMode }) {
  const light = useLightMode();
  const [openId, setOpenId] = useState<string | null>(null);
  const close = useCallback(() => setOpenId(null), []);

  return (
    <>
      {light ? (
        <StaticJourney onOpen={setOpenId} />
      ) : (
        <CinematicJourney mode={mode} openId={openId} onOpen={setOpenId} onClose={close} />
      )}
      <AccommodationStrip onOpen={setOpenId} />
      {light && <AccommodationDialog id={openId} onClose={close} onExplore={close} />}
    </>
  );
}

function CinematicJourney({
  mode,
  openId,
  onOpen,
  onClose,
}: {
  mode: JourneyMode;
  openId: string | null;
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [placeholder, setPlaceholder] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [exploring, setExploring] = useState<string | null>(null);
  /** The yurt pressed last. */
  const [yurt, setYurt] = useState(0);
  /** 0 = the whole camp, 1 = fully moved in on a yurt. */
  const [closeUp, setCloseUp] = useState({ amount: 0, x: 0.5, y: 0.5, zoom: 1 });
  const markReady = useCallback((standIn: boolean) => {
    setReady(true);
    setPlaceholder(standIn);
  }, []);
  const scene = useScene();
  const atCamp = scene === "camp";

  useMasterScroll(rootRef, true, mode === "film");

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => setSize({ width: stage.clientWidth, height: stage.clientHeight }));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const pan = usePan({ enabled: atCamp && !exploring, initial: 0.5 });
  const { focusX } = pan;

  const focusAt = useCallback(
    (position: number): Focus => {
      const base = portraitFocus(position);
      if (position < CAMP_START) return base;
      return {
        x: mix(focusX, closeUp.x, closeUp.amount),
        y: mix(base.y, closeUp.y, closeUp.amount),
        zoom: 1 + closeUp.zoom * closeUp.amount,
      };
    },
    [focusX, closeUp],
  );

  const fit: CoverTransform = coverFit(
    SOURCE.width,
    SOURCE.height,
    size.width || SOURCE.width,
    size.height || SOURCE.height,
    focusAt(CAMP_START),
  );

  // The camera leans towards an opened stay and moves right up to an explored one.
  const camera = useRef({ amount: 0, x: 0.5, y: 0.5, zoom: 1 });
  const { width } = size;
  useEffect(() => {
    const yurts = accommodations.find((item) => item.id === (exploring ?? openId))?.yurts;
    // A type opened from the list shows its first yurt.
    const target = yurts && CAMP_YURTS[yurts.includes(yurt) ? yurt : yurts[0]];
    const view = camera.current;
    const amount = exploring ? 1 : target ? 0.5 : 0;
    // Keep the stay in the part of the screen that the open card leaves free.
    const zoom = target && zoomTo(target.width);
    const panel = zoom && !exploring && width > 700 ? 230 / (width * (1 + zoom * amount)) : 0;
    const goal = target && { x: target.x + panel, y: target.base - target.width * 0.6, zoom };
    if (goal && view.amount < 0.01) Object.assign(view, goal);
    gsap.to(view, {
      amount,
      ...goal,
      duration: 1.4,
      ease: "power3.inOut",
      overwrite: true,
      onUpdate: () => setCloseUp({ ...view }),
    });
  }, [exploring, openId, yurt, width]);

  const explore = useCallback(
    (id: string) => {
      onClose();
      setExploring(id);
    },
    [onClose],
  );
  const leave = useCallback(() => setExploring(null), []);

  // Scrolling away from the camp always restores the wide view.
  useEffect(
    () =>
      master.subscribeScene(() => {
        if (master.scene !== "camp") leave();
      }),
    [leave],
  );

  useStageProgress(stageRef);

  return (
    <section
      ref={rootRef}
      className={styles.journey}
      style={{ "--length": TOTAL_LENGTH + 1 } as React.CSSProperties}
      aria-label={t(copy.hero.imageAlt)}
    >
      {SCENES.map(({ id }) => (
        <div
          key={id}
          id={id}
          className={styles.anchor}
          style={{ "--at": sceneStart(id) + (id === "hero" ? 0 : 0.25) } as React.CSSProperties}
        />
      ))}

      <div
        ref={stageRef}
        className={styles.stage}
        data-pannable={atCamp && !exploring}
        {...pan.handlers}
      >
        <div className={styles.canvas}>
          <Image
            src="/media/posters/muras-horse.webp"
            alt={t(copy.hero.imageAlt)}
            fill
            priority
            sizes="100vw"
            className={styles.poster}
          />
        </div>
        {mode === "film" ? (
          <FilmVideo focusAt={focusAt} onReady={markReady} />
        ) : (
          <>
            <ScrollImageSequence
              id="muras-horse"
              focusAt={focusAt}
              hiddenFrom={sequenceRange("eye-to-map")[0]}
              onReady={markReady}
            />
            <ScrollImageSequence id="eye-to-map" focusAt={focusAt} hiddenFrom={sequenceRange("song-kol")[0]} />
            <ScrollImageSequence id="song-kol" focusAt={focusAt} />
          </>
        )}

        <div className={styles.heroShade} />
        <HeroTitle ready={ready} />
        <TourTeasers />
        {mode === "film" && <FilmButton ready={ready} />}
        {site.sound && <SoundButton />}
        {placeholder && !exploring && <p className={styles.standIn}>{t(copy.journey.demoMedia)}</p>}

        <div className={styles.reveal}>
          <p className={styles.revealName}>{t(copy.journey.songKol)}</p>
          <p className={styles.revealLine}>{t(copy.journey.songKolLine)}</p>
        </div>

        <div className={styles.campTitle} data-active={atCamp && !exploring && !openId}>
          <FlagRibbon active={atCamp} />
          <h2>{t(copy.camp.title)}</h2>
          <p>
            {t(copy.camp.hint)}. {t(copy.camp.category)}
          </p>
          <p className={styles.panHint}>{t(copy.camp.pan)}</p>
        </div>
        <HotspotLayer fit={fit} active={atCamp && !exploring && !openId} covered={openId !== null} onSelect={setYurt} onOpen={onOpen} onExplore={explore} />
        {exploring && (
          <div className={styles.exploreBar}>
            <button type="button" className="button" onClick={() => onOpen(exploring)}>
              {t(accommodations.find((item) => item.id === exploring)!.name)}
            </button>
            <button type="button" className="button-quiet" onClick={leave}>
              {t(copy.camp.leaveExplore)}
            </button>
          </div>
        )}
      </div>
      <AccommodationDialog id={openId} onClose={onClose} onExplore={explore} />
    </section>
  );
}

/** Publishes scene progress to CSS, so overlays are styled declaratively from the one timeline. */
function useStageProgress(stage: React.RefObject<HTMLDivElement | null>) {
  useEffect(
    () =>
      master.subscribe(() => {
        for (const { id } of SCENES) stage.current?.style.setProperty(`--${id}`, master.progress(id).toFixed(4));
      }),
    [stage],
  );
}
