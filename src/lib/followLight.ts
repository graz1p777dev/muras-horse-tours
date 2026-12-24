import type { PointerEvent } from "react";

/** Tells the styles of a button where the pointer is, so that a soft light can lie under it. */
export function followLight({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>) {
  const box = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty("--x", `${clientX - box.left}px`);
  currentTarget.style.setProperty("--y", `${clientY - box.top}px`);
}
