import type { SceneId, SequenceId } from "@/types";
import type { Focus } from "./coverFit";

/**
 * The one authoritative timeline. Scene lengths are in viewport heights of scroll.
 * Nothing else in the app may create its own scroll controller.
 */
export interface Clip {
  sequence: SequenceId;
  /** Part of the scene's progress during which this clip plays. */
  at: [number, number];
  /** Part of the sequence that is played, 0..1. */
  frames: [number, number];
}

export interface Scene {
  id: SceneId;
  length: number;
  clips: Clip[];
  /** Framing on narrow screens: focus points at given parts of the scene's progress. */
  portrait: (Focus & { at: number })[];
}

export const SCENES: Scene[] = [
  {
    id: "hero",
    length: 0.7,
    clips: [{ sequence: "muras-horse", at: [0, 1], frames: [0, 0.14] }],
    portrait: [
      { at: 0, x: 0.665, y: 0.5 },
      { at: 1, x: 0.6, y: 0.5 },
    ],
  },
  {
    id: "gallop",
    length: 2.8,
    clips: [{ sequence: "muras-horse", at: [0, 1], frames: [0.14, 1] }],
    portrait: [
      { at: 0, x: 0.6, y: 0.5 },
      { at: 0.12, x: 0.55, y: 0.5 },
      { at: 0.7, x: 0.52, y: 0.5 },
      { at: 0.9, x: 0.43, y: 0.5 },
    ],
  },
  {
    id: "eye",
    length: 2,
    clips: [{ sequence: "eye-to-arrow", at: [0, 1], frames: [0, 0.42] }],
    portrait: [
      { at: 0, x: 0.43, y: 0.5 },
      { at: 0.4, x: 0.5, y: 0.5 },
      { at: 0.8, x: 0.5, y: 0.5 },
      { at: 1, x: 0.4, y: 0.5 },
    ],
  },
  {
    id: "arrow",
    length: 2.6,
    clips: [
      { sequence: "eye-to-arrow", at: [0, 0.62], frames: [0.42, 1] },
      { sequence: "arrow-to-map", at: [0.62, 1], frames: [0, 0.32] },
    ],
    portrait: [
      // Travels along the arrow to its tip, follows it into the ground, then rests on the stain.
      { at: 0, x: 0.4, y: 0.5 },
      { at: 0.2, x: 0.6, y: 0.5 },
      { at: 0.78, x: 0.58, y: 0.5 },
      { at: 1, x: 0.56, y: 0.5 },
    ],
  },
  {
    id: "map",
    length: 3.2,
    clips: [{ sequence: "arrow-to-map", at: [0, 1], frames: [0.32, 1] }],
    portrait: [
      { at: 0, x: 0.56, y: 0.5 },
      { at: 0.24, x: 0.54, y: 0.5 },
      // A narrow screen steps back to see the whole country.
      { at: 0.38, x: 0.5, y: 0.5, whole: 1 },
      { at: 0.64, x: 0.5, y: 0.5, whole: 1 },
      { at: 0.84, x: 0.5, y: 0.5 },
    ],
  },
  {
    id: "song-kol",
    length: 2.6,
    clips: [{ sequence: "song-kol", at: [0, 1], frames: [0, 1] }],
    portrait: [{ at: 0, x: 0.5, y: 0.5 }],
  },
  {
    // The camera rests on the last frame so the hotspots stay still.
    id: "camp",
    length: 1.6,
    clips: [{ sequence: "song-kol", at: [0, 1], frames: [1, 1] }],
    portrait: [{ at: 0, x: 0.5, y: 0.5 }],
  },
];

export const TOTAL_LENGTH = SCENES.reduce((sum, s) => sum + s.length, 0);

export function sceneStart(id: SceneId) {
  let start = 0;
  for (const s of SCENES) {
    if (s.id === id) return start;
    start += s.length;
  }
  return start;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Scroll position in viewport heights -> active scene and its 0..1 progress. */
export function locate(position: number): { scene: Scene; progress: number } {
  let start = 0;
  for (const scene of SCENES) {
    if (position < start + scene.length) return { scene, progress: clamp01((position - start) / scene.length) };
    start += scene.length;
  }
  return { scene: SCENES[SCENES.length - 1], progress: 1 };
}

/** Scene progress -> which sequence to show and how far into it (0..1). */
export function clipAt(scene: Scene, progress: number): { sequence: SequenceId; position: number } {
  const clip = scene.clips.find((c) => progress <= c.at[1]) ?? scene.clips[scene.clips.length - 1];
  const local = clamp01((progress - clip.at[0]) / (clip.at[1] - clip.at[0]));
  return { sequence: clip.sequence, position: clip.frames[0] + (clip.frames[1] - clip.frames[0]) * local };
}

/** Normal page sections after the journey. The master exposes the same 0..1 progress for them. */
export const DOCUMENT_SECTIONS = ["tours", "reviews", "about", "location", "contact"] as const;

/** Framing at a scroll position, interpolated between the scene's focus points. */
export function portraitFocus(position: number): Focus {
  const { scene, progress } = locate(position);
  const points = scene.portrait;
  const next = points.findIndex((point) => point.at > progress);
  if (next === 0) return points[0];
  if (next === -1) return points[points.length - 1];
  const [a, b] = [points[next - 1], points[next]];
  const t = (progress - a.at) / (b.at - a.at);
  const [from, to] = [a.whole ?? 0, b.whole ?? 0];
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, whole: from + (to - from) * t * t * (3 - 2 * t) };
}

/** Where a sequence is on screen, in viewport heights. */
export function sequenceRange(sequence: SequenceId): [number, number] {
  let start = Infinity;
  let end = 0;
  for (const scene of SCENES) {
    for (const clip of scene.clips) {
      if (clip.sequence !== sequence) continue;
      start = Math.min(start, sceneStart(scene.id) + clip.at[0] * scene.length);
      end = Math.max(end, sceneStart(scene.id) + clip.at[1] * scene.length);
    }
  }
  return [start, end];
}

/** How far into a sequence the scroll position is; holds the first/last frame outside its range. */
export function sequencePosition(sequence: SequenceId, position: number): number {
  const [start, end] = sequenceRange(sequence);
  if (position <= start) return 0;
  if (position >= end) return 1;
  const { scene, progress } = locate(position);
  return clipAt(scene, progress).position;
}
