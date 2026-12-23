"use client";

import gsap from "gsap";
import { useEffect, useRef } from "react";
import styles from "./Cursor.module.css";

const LINKS = "a, button, summary, label, [role='button']";
/** Here the system cursor stays: text fields need the caret, and the map is another document. */
const NATIVE = "input, textarea, select, iframe";

/** Gold ring that follows the mouse. Not used with touch or reduced motion. */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = ref.current;
    const allowed = window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    if (!cursor || !allowed.matches || !cursor.showPopover) return;
    const root = document.documentElement;
    const [ring, dot] = Array.from(cursor.children) as HTMLElement[];
    const label = ring.firstElementChild!;

    const slow = { duration: 0.45, ease: "power3" };
    const ringX = gsap.quickTo(ring, "x", slow);
    const ringY = gsap.quickTo(ring, "y", slow);
    let seen = false;
    let point: { x: number; y: number } | null = null;

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const { clientX: x, clientY: y } = event;
      if (!seen) {
        seen = true;
        gsap.set(ring, { x, y });
        root.dataset.cursor = "";
      }
      gsap.set(dot, { x, y });
      ringX(x);
      ringY(y);

      point = { x, y };
      describe(event.target as Element);
    };
    const describe = (target: Element) => {
      const text = target.closest<HTMLElement>("[data-cursor]:not(html)")?.dataset.cursor;
      if (text) label.textContent = text;
      cursor.dataset.state = target.closest(NATIVE) ? "native" : text ? "label" : target.closest(LINKS) ? "link" : "idle";
    };
    // The page also moves under a resting mouse: scrolling, the camera, an opening card.
    const recheck = window.setInterval(() => {
      const target = point && document.elementFromPoint(point.x, point.y);
      if (target) describe(target);
    }, 160);
    const press = () => cursor.setAttribute("data-down", "");
    const lift = () => cursor.removeAttribute("data-down");
    const leave = () => {
      point = null;
      cursor.dataset.state = "native";
    };

    // A modal dialog opens above everything, so the cursor has to be raised again after it.
    const raise = () => {
      if (cursor.matches(":popover-open")) cursor.hidePopover();
      cursor.showPopover();
    };
    raise();
    const dialogs = new MutationObserver(raise);
    dialogs.observe(document.body, { subtree: true, attributeFilter: ["open"] });

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press);
    window.addEventListener("pointerup", lift);
    root.addEventListener("pointerleave", leave);
    return () => {
      window.clearInterval(recheck);
      dialogs.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", lift);
      root.removeEventListener("pointerleave", leave);
      gsap.killTweensOf(ring);
      delete root.dataset.cursor;
    };
  }, []);

  return (
    <div ref={ref} popover="manual" className={styles.cursor} data-state="native" aria-hidden="true">
      <span className={styles.ring}>
        <span className={styles.label} />
      </span>
      <span className={styles.dot} />
    </div>
  );
}
