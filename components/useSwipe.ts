import { useRef, type PointerEvent } from "react";

export default function useSwipe(step: (direction: 1 | -1) => void, track = false) {
  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const dragged = useRef(false);

  function reset(event: PointerEvent<HTMLElement>) {
    if (start.current?.id !== event.pointerId) return;
    start.current = null;
    if (track) {
      event.currentTarget.style.removeProperty("--drag");
      delete event.currentTarget.dataset.dragging;
    }
  }

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (!event.isPrimary || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      dragged.current = false;
      start.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (start.current?.id !== event.pointerId) return;
      const delta = event.clientX - start.current.x;
      if (!dragged.current) {
        if (Math.abs(delta) < 8 || Math.abs(delta) < Math.abs(event.clientY - start.current.y)) return;
        dragged.current = true;
      }
      if (track) {
        event.currentTarget.dataset.dragging = "true";
        event.currentTarget.style.setProperty("--drag", String(Math.max(-160, Math.min(delta, 160))));
      }
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (start.current?.id !== event.pointerId) return;
      const delta = event.clientX - start.current.x;
      reset(event);
      if (dragged.current && Math.abs(delta) >= 40) step(delta < 0 ? 1 : -1);
    },
    onPointerCancel: reset,
    onLostPointerCapture: reset,
    onClickCapture(event: React.MouseEvent) {
      if (dragged.current && event.detail) {
        event.preventDefault();
        event.stopPropagation();
      }
    },
  };
}
