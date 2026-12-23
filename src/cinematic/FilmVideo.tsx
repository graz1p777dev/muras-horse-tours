"use client";

import { useEffect, useRef } from "react";
import type { SequenceId } from "@/types";
import { AMBIENT, CAMP, campClock } from "./ambient";
import { coverFit, type Focus } from "./coverFit";
import { film, filmTime } from "./film";
import { master } from "./master";
import { createRenderer, loadPicture } from "./renderer";
import { sceneStart, sequencePosition, sequenceRange } from "./timeline";
import styles from "./Journey.module.css";

const CAMP_START = sceneStart("camp");
const LAKE_START = sequenceRange("song-kol")[0];
/** Closer than this to the wanted time needs no seek, s. */
const SEEK_TOLERANCE = 0.03;

interface Props {
  focusAt: (position: number) => Focus;
  onReady: (placeholder: boolean) => void;
}

/** The sharper film where the hardware decodes it with ease and the screen has the pixels to show it. */
async function pickFilm(small: boolean) {
  if (small) return "/media/film/phone.mp4";
  const hevc = { contentType: 'video/mp4; codecs="hvc1.1.6.L153.B0"', width: 2560, height: 1440, bitrate: 8_000_000, framerate: 60 };
  const able =
    window.innerWidth * window.devicePixelRatio > 1920 &&
    (await navigator.mediaCapabilities?.decodingInfo({ type: "file", video: hevc }).catch(() => null));
  return able && able.supported && able.smooth && able.powerEfficient ? "/media/film/desktop-hevc.mp4" : "/media/film/desktop.mp4";
}

/** One video for the whole journey, with sharp stills where the camera rests: the first screen and the camp. */
export function FilmVideo({ focusAt, onReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const focusRef = useRef(focusAt);
  const drawRef = useRef(() => {});

  useEffect(() => {
    focusRef.current = focusAt;
    drawRef.current();
  }, [focusAt]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;
    const renderer = createRenderer(canvas);
    if (!renderer) return;

    const small = Math.min(window.innerWidth, window.innerHeight) <= 820;
    const maxDpr = small ? 1.5 : 1.75;
    const abort = new AbortController();
    const pictures: Partial<Record<"first" | "last" | "flags" | SequenceId, ImageBitmap>> = {};
    let masked: SequenceId | null = null;
    const clock = campClock();
    let ready = false;
    let onScreen = true;
    let raf = 0;

    const draw = (now: number) => {
      raf = 0;
      if (!onScreen) return;
      const position = master.position;
      const time = filmTime(position);
      const playing = film.state === "playing";
      if (!playing && !video.seeking && video.readyState > 0 && Math.abs(video.currentTime - time) > SEEK_TOLERANCE) {
        video.currentTime = Math.min(time, video.duration);
      }

      const still = position >= CAMP_START ? (renderer.live && pictures.flags ? pictures.last : undefined) : !playing && time < SEEK_TOLERANCE ? pictures.first : undefined;
      const source = still ?? (video.readyState >= 2 ? video : undefined);
      if (!source) return;

      const id: SequenceId = position < LAKE_START ? "muras-horse" : "song-kol";
      const ambient = AMBIENT[id]!;
      const mask = pictures[id];
      if (mask && masked !== id) {
        renderer.setMode(ambient.mode);
        renderer.setMask(mask);
        masked = id;
      }
      const life = clock(now, still !== undefined && still === pictures.last);
      const strength = masked === id ? (life?.ambient ?? ambient.weight(sequencePosition(id, position))) : 0;
      const [width, height] = source === video ? [video.videoWidth, video.videoHeight] : [source.width, source.height];
      renderer.draw({
        from: source,
        to: source,
        blend: 0,
        fit: coverFit(width, height, canvas.width, canvas.height, focusRef.current(position)),
        time: now / 1000,
        ambient: strength,
        rush: 0,
        camp: life?.camp,
      });
      if (!ready) {
        ready = true;
        onReady(false);
      }
      if (playing || life || strength > 0) schedule();
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    drawRef.current = schedule;

    const resizer = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      schedule();
    });
    resizer.observe(canvas);
    const viewer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      schedule();
    });
    viewer.observe(canvas);

    const files = { first: "/media/film/first.webp", last: CAMP.still, flags: CAMP.flags, "muras-horse": AMBIENT["muras-horse"]!.mask!, "song-kol": AMBIENT["song-kol"]!.mask! };
    for (const key of Object.keys(files) as (keyof typeof files)[]) {
      loadPicture(files[key], abort.signal)
        .then((picture) => {
          if (abort.signal.aborted) return picture.close();
          pictures[key] = picture;
          if (key === "flags") renderer.setFlags(picture);
          schedule();
        })
        .catch((error: unknown) => {
          // The video alone still tells the story.
          if (!abort.signal.aborted) console.warn(error);
        });
    }

    for (const event of ["loadeddata", "seeked"]) video.addEventListener(event, schedule, { signal: abort.signal });
    void pickFilm(small).then((film) => {
      if (!abort.signal.aborted) video.src = film;
    });
    const removePlayer = film.setPlayer(video);
    const unsubscribe = master.subscribe(schedule);

    return () => {
      abort.abort();
      unsubscribe();
      removePlayer();
      resizer.disconnect();
      viewer.disconnect();
      cancelAnimationFrame(raf);
      renderer.dispose();
      Object.values(pictures).forEach((picture) => picture.close());
      drawRef.current = () => {};
      video.removeAttribute("src");
      video.load();
    };
  }, [onReady]);

  return (
    <>
      <video ref={videoRef} className={styles.source} muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} />
      <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
    </>
  );
}
