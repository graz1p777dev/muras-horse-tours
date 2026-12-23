import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

interface DeviceHints {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

function subscribe(listener: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

function snapshot() {
  const hints = navigator as Navigator & DeviceHints;
  return (
    window.matchMedia(QUERY).matches ||
    hints.connection?.saveData === true ||
    (hints.deviceMemory !== undefined && hints.deviceMemory <= 2) ||
    !document.createElement("canvas").getContext
  );
}

/** Reduced motion, data saver or a weak device: tell the story with stills. */
export const useLightMode = () => useSyncExternalStore(subscribe, snapshot, () => false);
