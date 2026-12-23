"use client";

import { useEffect } from "react";

/** Plays the entrance of every `data-reveal` element once, when it scrolls into view. */
export function Reveal() {
  useEffect(() => {
    const root = document.documentElement;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-shown", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    document.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));
    root.dataset.motion = "";
    return () => {
      observer.disconnect();
      delete root.dataset.motion;
    };
  }, []);
  return null;
}
