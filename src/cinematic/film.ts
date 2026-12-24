import type Lenis from "lenis";
import { master } from "./master";
import { SCENES, sceneStart, sequencePosition } from "./timeline";

/** Length of each clip in the film, as printed by `npm run media:compose`. */
const CLIP_SECONDS = { "muras-horse": 413 / 60, "eye-to-map": 486 / 60, "song-kol": 5.5 };
const FILM_END = sceneStart("camp");
/** Smallest finger movement that counts as a swipe, px. */
const SWIPE = 8;
/** Scrolling on while the film runs hurries it; it calms down this long after the last movement, ms. */
const HURRY = { rate: 2.5, calm: 700 };

type FilmState = "ready" | "playing" | "paused" | "done";
let state: FilmState = "ready";
const listeners = new Set<() => void>();
let player: HTMLVideoElement | null = null;
let controls = { play: () => {}, skip: () => {} };

/** The journey up to the yurts plays like a video: one scroll starts it, scrolling back pauses it. */
export const film = {
  get state() {
    return state;
  },
  /** The video whose clock moves the page. */
  setPlayer(video: HTMLVideoElement) {
    player = video;
    return () => {
      if (player === video) player = null;
    };
  },
  play: () => controls.play(),
  skip: () => controls.skip(),
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

function setState(next: FilmState) {
  if (next === state) return;
  state = next;
  listeners.forEach((listener) => listener());
}

/** Time in the video for a scroll position. A sequence that has not begun counts as 0, a finished one as 1. */
export function filmTime(position: number): number {
  const order = ["muras-horse", "eye-to-map", "song-kol"] as const;
  return order.reduce((sum, id) => sum + sequencePosition(id, position) * CLIP_SECONDS[id], 0);
}

/** Moves a scroll position forward by some seconds of footage. */
export function advance(position: number, seconds: number): number {
  let start = 0;
  let left = seconds;
  let at = position;
  for (const scene of SCENES) {
    for (const clip of scene.clips) {
      const from = start + clip.at[0] * scene.length;
      const to = start + clip.at[1] * scene.length;
      const duration = (clip.frames[1] - clip.frames[0]) * CLIP_SECONDS[clip.sequence];
      if (at >= to || duration === 0) continue;
      const speed = (to - from) / duration;
      const needed = (to - at) / speed;
      if (needed > left) return Math.min(FILM_END, at + left * speed);
      left -= needed;
      at = to;
    }
    start += scene.length;
  }
  return FILM_END;
}

export function connectFilm(lenis: Lenis) {
  let touchY = 0;
  /** The gesture that started the film, or was still rolling when it ended, must not scroll on. */
  let swallowTouch = false;
  let endedAt = -Infinity;
  let lastWheel = -Infinity;
  /** The wheel movement that started the film does not hurry it, only the next one. */
  let firstFlick = false;
  let hurriedAt = -Infinity;

  const before = () => master.position < FILM_END - 0.01;
  const modal = () => document.querySelector("dialog[open]") !== null;
  const pause = () => {
    if (state !== "playing") return;
    setState("paused");
    player?.pause();
  };
  const play = () => {
    if (state === "playing" || !player || !before()) return;
    const time = filmTime(master.position);
    if (Math.abs(player.currentTime - time) > 0.1) player.currentTime = time;
    setState("playing");
    hurriedAt = -Infinity;
    // Some phones refuse to start a video from a swipe; the button then offers to continue.
    player.play().catch(pause);
  };
  const moveTo = (next: number) => lenis.scrollTo(next * window.innerHeight, { immediate: true, force: true });
  controls = {
    play,
    skip: () => {
      pause();
      lenis.scrollTo((FILM_END + 0.02) * window.innerHeight, { duration: 1.2, force: true });
    },
  };

  const stop = (event: Event) => {
    if (event.cancelable) event.preventDefault();
    event.stopImmediatePropagation();
  };
  const onWheel = (event: WheelEvent) => {
    if (event.ctrlKey || modal()) return;
    const now = performance.now();
    // One long trackpad flick keeps sending events after the film has ended.
    const sameFlick = now - lastWheel < 120 && now - endedAt < 1500;
    if (now - lastWheel > 120) firstFlick = false;
    lastWheel = now;
    if (event.deltaY < 0) return pause();
    if (before() && event.deltaY > 0) {
      if (state !== "playing") firstFlick = true;
      else if (!firstFlick) hurriedAt = now;
      play();
      stop(event);
    } else if (sameFlick) stop(event);
  };
  const onTouchStart = (event: TouchEvent) => {
    touchY = event.touches[0].clientY;
    swallowTouch = false;
  };
  const onTouchMove = (event: TouchEvent) => {
    if (event.touches.length > 1 || modal()) return;
    const up = touchY - event.touches[0].clientY;
    if (!swallowTouch && before() && up > SWIPE) {
      swallowTouch = true;
      if (state === "playing") hurriedAt = performance.now();
      play();
    }
    if (up < -SWIPE) {
      pause();
      swallowTouch = false;
    } else if (swallowTouch || (before() && up > 0)) stop(event);
  };
  const onKey = (event: KeyboardEvent) => {
    if (modal() || (event.target as Element).closest("a, button, input, textarea, select")) return;
    if (["ArrowUp", "PageUp", "Home", "End"].includes(event.key)) return pause();
    if (!["ArrowDown", "PageDown", " "].includes(event.key) || event.shiftKey || !before()) return;
    event.preventDefault();
    if (event.key === " " && state === "playing") pause();
    else play();
  };
  /** Links to another section and the scrollbar take over from the film. */
  const onPointer = (event: Event) => {
    const target = event.target as Element;
    if (target === document.documentElement || target.closest("a[href]")) pause();
  };

  const abort = new AbortController();
  const options = { capture: true, passive: false, signal: abort.signal } as const;
  window.addEventListener("wheel", onWheel, options);
  window.addEventListener("touchstart", onTouchStart, options);
  window.addEventListener("touchmove", onTouchMove, options);
  window.addEventListener("keydown", onKey, options);
  window.addEventListener("pointerdown", onPointer, options);
  window.addEventListener("click", onPointer, options);
  const unsubscribe = master.subscribe(() => {
    if (state === "playing") return;
    setState(!before() ? "done" : master.position < 0.02 ? "ready" : "paused");
  });

  return {
    /** Called once per screen refresh: the page follows the video, so waiting for the network pauses both. */
    tick() {
      if (state !== "playing" || !player) return;
      player.playbackRate = performance.now() - hurriedAt < HURRY.calm ? HURRY.rate : 1;
      const position = player.ended ? FILM_END : advance(0, player.currentTime);
      if (position >= FILM_END) {
        endedAt = performance.now();
        setState("done");
        moveTo(FILM_END + 0.02);
      } else moveTo(position);
    },
    disconnect() {
      abort.abort();
      unsubscribe();
      controls = { play: () => {}, skip: () => {} };
      state = "ready";
    },
  };
}
