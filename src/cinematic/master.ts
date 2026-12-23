import type { SceneId } from "@/types";
import { DOCUMENT_SECTIONS, SCENES, locate } from "./timeline";

type DocumentId = (typeof DOCUMENT_SECTIONS)[number];

/** Single source of scroll truth. Written only by useMasterScroll, read by everything else. */
let position = 0;
let scene: SceneId = "hero";
const documentProgress = new Map<DocumentId, number>();
const frameListeners = new Set<(position: number) => void>();
const sceneListeners = new Set<() => void>();

export const master = {
  /** Scroll position inside the journey, in viewport heights. */
  get position() {
    return position;
  },
  get scene() {
    return scene;
  },
  /** Normalized 0..1 progress of any scene or page section. */
  progress(id: SceneId | DocumentId): number {
    if ((DOCUMENT_SECTIONS as readonly string[]).includes(id)) return documentProgress.get(id as DocumentId) ?? 0;
    const current = locate(position);
    if (current.scene.id === id) return current.progress;
    const order = SCENES.map((s) => s.id);
    return order.indexOf(id as SceneId) < order.indexOf(current.scene.id) ? 1 : 0;
  },
  setPosition(next: number) {
    position = next;
    const nextScene = locate(next).scene.id;
    const changed = nextScene !== scene;
    scene = nextScene;
    frameListeners.forEach((listener) => listener(position));
    if (changed) sceneListeners.forEach((listener) => listener());
  },
  setDocumentProgress(id: DocumentId, value: number) {
    documentProgress.set(id, value);
  },
  /** Called on every scroll update, and once immediately. */
  subscribe(listener: (position: number) => void) {
    frameListeners.add(listener);
    listener(position);
    return () => {
      frameListeners.delete(listener);
    };
  },
  subscribeScene(listener: () => void) {
    sceneListeners.add(listener);
    return () => {
      sceneListeners.delete(listener);
    };
  },
};
