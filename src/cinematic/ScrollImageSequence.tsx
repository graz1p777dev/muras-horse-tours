"use client";

import { useEffect, useRef, useState } from "react";
import type { SequenceId, SequenceManifest } from "@/types";
import { AMBIENT, CAMP_STILL, campLife } from "./ambient";
import { coverFit, type Focus } from "./coverFit";
import { FrameStore } from "./FrameStore";
import { master } from "./master";
import { createRenderer, loadPicture } from "./renderer";
import { sequencePosition, sequenceRange } from "./timeline";
import styles from "./Journey.module.css";

/** Start loading this many viewport heights before the sequence appears, and release as far after it. */
const LOAD_MARGIN = 1.6;
/** Length of the dissolve into a sequence, in viewport heights. */
const DISSOLVE = 0.14;

interface Props {
  id: SequenceId;
  /** Framing for a scroll position. Shared with the hotspots. */
  focusAt: (position: number) => Focus;
  /** Bumped when the framing changes without scrolling (panning, exploring). */
  focusVersion?: number;
  /** Position at which the next sequence fully covers this one. */
  hiddenFrom?: number;
  /** First frame is on screen; tells whether the footage is a stand-in. */
  onReady?: (placeholder: boolean) => void;
}

export function ScrollImageSequence({ id, focusAt, focusVersion, hiddenFrom = Infinity, onReady }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef<() => void>(() => {});
  const focusRef = useRef(focusAt);
  const readyRef = useRef(onReady);
  const [start, end] = sequenceRange(id);
  const [near, setNear] = useState(start === 0);

  useEffect(() => {
    focusRef.current = focusAt;
    readyRef.current = onReady;
    drawRef.current();
  }, [focusAt, onReady, focusVersion]);

  useEffect(
    () =>
      master.subscribe((position) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        setNear(position > start - LOAD_MARGIN && position < Math.min(hiddenFrom, end + LOAD_MARGIN) + DISSOLVE);
        const opacity = start === 0 ? 1 : Math.min(1, Math.max(0, (position - start) / DISSOLVE));
        canvas.style.opacity = String(opacity);
        canvas.style.visibility = opacity === 0 || position > hiddenFrom + DISSOLVE ? "hidden" : "visible";
      }),
    [start, end, hiddenFrom],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!near || !canvas) return;
    const renderer = createRenderer(canvas);
    if (!renderer) return;

    const controller = new AbortController();
    const small = Math.min(window.innerWidth, window.innerHeight) <= 820;
    const maxDpr = small ? 1.5 : 2;
    let store: FrameStore | null = null;
    let raf = 0;
    let ready = false;
    let placeholder = false;
    const ambient = AMBIENT[id];
    let ambientReady = false;
    /** The camp in full sharpness. */
    let still: ImageBitmap | null = null;
    const campAt = campLife();
    let onScreen = true;
    let movedAt = 0;
    let shown = 0;

    const draw = (now: number) => {
      raf = 0;
      if (!store || !onScreen || canvas.style.visibility === "hidden") return;
      const position = sequencePosition(id, master.position);
      const exact = position * (store.count - 1);
      // Legs in motion look doubled between two frames, so footage settles on a whole frame at rest.
      const moving = placeholder || now - movedAt < 120;
      const goal = moving ? exact : Math.round(exact);
      shown = moving || Math.abs(goal - shown) < 0.01 || Math.abs(goal - shown) > 1 ? goal : shown + (goal - shown) * 0.2;
      // Between two frames both are mixed, so slow scrolling moves on every screen refresh.
      const pair = store.around(shown);
      if (!pair) return;
      const life = campAt(now, still !== null && shown === store.count - 1);
      const { from, to, blend } = life !== null && still ? { from: still, to: still, blend: 0 } : pair;
      const rush = placeholder ? (ambient?.rush?.(position) ?? 0) : 0;
      const strength = ambient && ambientReady ? (life ?? ambient.weight(position)) : 0;
      renderer.draw({
        from,
        to,
        blend,
        fit: coverFit(from.width, from.height, canvas.width, canvas.height, focusRef.current(master.position)),
        time: now / 1000,
        ambient: strength,
        rush,
      });
      if (!ready) {
        ready = true;
        readyRef.current?.(placeholder);
      }
      // Only a living or settling scene keeps the loop running; otherwise wait for the next scroll.
      if (life !== null || strength > 0 || rush > 0 || shown !== Math.round(exact)) schedule();
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    /** Scroll updates already arrive once per screen refresh: draw at once instead of one refresh later. */
    const drawNow = () => {
      cancelAnimationFrame(raf);
      draw(performance.now());
    };
    drawRef.current = schedule;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      schedule();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(canvas);
    const viewer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      schedule();
    });
    viewer.observe(canvas);

    const loadAmbient = async () => {
      if (!ambient?.mask || typeof createImageBitmap !== "function") return;
      const files = id === "song-kol" ? [ambient.mask, CAMP_STILL] : [ambient.mask];
      const [mask, camp] = await Promise.all(files.map((file) => loadPicture(file, controller.signal)));
      if (!controller.signal.aborted) {
        renderer.setMask(mask);
        ambientReady = true;
        still = camp ?? null;
        schedule();
      } else camp?.close();
      mask.close();
    };

    let unsubscribe = () => {};
    fetch(`/media/generated/${id}/manifest.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Manifest for ${id}: ${response.status}`);
        return response.json() as Promise<SequenceManifest>;
      })
      .then((manifest) => {
        placeholder = manifest.placeholder;
        if (ambient) renderer.setMode(ambient.mode);
        const set = small ? manifest.mobile : manifest;
        store = new FrameStore(set, small ? 20 : 18, small ? 7 : 6, schedule);
        let last = -1;
        unsubscribe = master.subscribe((position) => {
          const index = Math.floor(sequencePosition(id, position) * (set.frameCount - 1));
          if (index !== last) store?.seek(index);
          last = index;
          movedAt = performance.now();
          drawNow();
        });
        return loadAmbient();
      })
      .catch((error: unknown) => {
        // The poster behind the canvas stays visible.
        if (!controller.signal.aborted) console.warn(error);
      });

    return () => {
      controller.abort();
      unsubscribe();
      resizer.disconnect();
      viewer.disconnect();
      cancelAnimationFrame(raf);
      store?.dispose();
      still?.close();
      renderer.dispose();
      drawRef.current = () => {};
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [id, near]);

  // Whoever jumps straight to the yurts sees them at once, before the frames have arrived.
  const poster = near && id === "song-kol" ? { background: `url(/media/posters/${id}.webp) center / cover` } : undefined;
  return <canvas ref={canvasRef} className={styles.canvas} style={poster} aria-hidden="true" />;
}
