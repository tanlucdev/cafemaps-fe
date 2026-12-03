import { useRef, type Touch, type TouchEvent } from "react";

export function useGallerySwipe(move: (direction: -1 | 1) => void) {
  const start = useRef<Touch | null>(null);

  return {
    onTouchStart(event: TouchEvent) {
      start.current = event.touches.length === 1 ? event.touches[0] : null;
    },
    onTouchCancel() {
      start.current = null;
    },
    onTouchEnd(event: TouchEvent) {
      const first = start.current;
      start.current = null;
      const last = event.changedTouches[0];
      if (!first || !last || first.identifier !== last.identifier || event.touches.length) return;

      const dx = last.clientX - first.clientX;
      const dy = last.clientY - first.clientY;
      if (Math.abs(dx) >= 10 || Math.abs(dy) >= 10) event.preventDefault();
      if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) move(dx < 0 ? 1 : -1);
    },
  };
}
