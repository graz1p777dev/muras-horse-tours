"use client";

import { useCallback, useMemo, useRef, useState, type PointerEvent } from "react";

const DRAG_THRESHOLD_PX = 8;
const PAN_SPAN_PER_VIEWPORT = 0.55;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startFocus: number;
  dragging: boolean;
}

export function usePan({ enabled, initial }: { enabled: boolean; initial: number }) {
  const [focusX, setFocusXState] = useState(() => clamp01(initial));
  const dragRef = useRef<DragState | null>(null);

  const setFocusX = useCallback((x: number) => {
    setFocusXState(clamp01(x));
  }, []);

  const onPointerDown = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (!enabled || event.button !== 0) return;
      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startFocus: focusX,
        dragging: false,
      };
    },
    [enabled, focusX],
  );

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (!enabled) {
        if (drag.dragging && event.currentTarget.hasPointerCapture?.(event.pointerId)) {
          event.currentTarget.releasePointerCapture?.(event.pointerId);
        }
        dragRef.current = null;
        return;
      }

      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;

      if (!drag.dragging) {
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);
        if (absX < DRAG_THRESHOLD_PX && absY < DRAG_THRESHOLD_PX) return;
        if (absY >= absX) {
          dragRef.current = null;
          return;
        }
        drag.dragging = true;
        try {
          event.currentTarget.setPointerCapture?.(event.pointerId);
        } catch {
          // Synthetic or already-released pointers cannot be captured.
        }
      }

      const width = window.innerWidth || event.currentTarget.clientWidth || 1;
      const next = clamp01(drag.startFocus - (dx / width) * PAN_SPAN_PER_VIEWPORT);
      setFocusXState(next);
    },
    [enabled],
  );

  const endDrag = useCallback((event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.dragging && event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture?.(event.pointerId);
    }
    dragRef.current = null;
  }, []);

  const handlers = useMemo(
    () => ({
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
    }),
    [onPointerDown, onPointerMove, endDrag],
  );

  return { focusX, setFocusX, handlers };
}
