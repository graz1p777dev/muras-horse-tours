"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "./themeScript";

const listeners = new Set<() => void>();
const isDark = () => document.documentElement.dataset.theme === "dark";

export function toggleTheme() {
  const dark = !isDark();
  if (dark) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
  localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  listeners.forEach((listener) => listener());
}

/** The site is white; dark is the visitor's own choice. */
export const useDark = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    isDark,
    () => false,
  );
