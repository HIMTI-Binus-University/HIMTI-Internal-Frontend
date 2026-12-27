import { useEffect } from "react";
import type { RefObject } from "react";
import { flushSync } from "react-dom";

interface DrawerSwipeOptions {
  layoutRef: RefObject<HTMLElement>;
  mainRef: RefObject<HTMLElement>;
  enabled: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Movement needed before a touch counts as a swipe instead of a tap or scroll. */
const SLOP = 10;
/** A quick flick opens or closes the drawer before it is dragged halfway. */
const FLICK = 0.4;

/** Things on the page that already use a sideways drag. */
const usesSidewaysDrag = (target: Element, boundary: Element) => {
  if (target.closest("input, textarea, canvas, [contenteditable='true']")) {
    return true;
  }
  for (
    let element: Element | null = target;
    element && element !== boundary;
    element = element.parentElement
  ) {
    // Scrolled to its start, a swipe to the right has nothing left to reveal.
    if (element.scrollLeft > 0) return true;
  }
  return false;
};

/** The drawer follows a finger: right from the left half opens it, left closes it. */
export const useDrawerSwipe = ({
  layoutRef,
  mainRef,
  enabled,
  isOpen,
  onOpenChange,
}: DrawerSwipeOptions) => {
  useEffect(() => {
    const layout = layoutRef.current;
    const drawer = layout?.querySelector<HTMLElement>(".dashboard-sidebar");
    const overlay = layout?.querySelector<HTMLElement>(".sidebar-overlay");
    if (!enabled || !layout || !drawer || !overlay) return;

    let start: { x: number; y: number; time: number } | null = null;
    let dragging = false;
    let shown = 0;

    const clear = () => {
      for (const element of [drawer, overlay]) {
        element.style.transition = "";
        element.style.visibility = "";
        element.style.transform = "";
        element.style.opacity = "";
      }
      start = null;
      dragging = false;
    };

    const handleStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        if (start) clear();
        return;
      }
      const touch = event.touches[0];
      const target = event.target as Element;
      const main = mainRef.current;
      if (
        !isOpen &&
        (!main?.contains(target) ||
          touch.clientX > window.innerWidth / 2 ||
          usesSidewaysDrag(target, main))
      ) {
        return;
      }
      start = { x: touch.clientX, y: touch.clientY, time: event.timeStamp };
    };

    const handleMove = (event: TouchEvent) => {
      if (!start) return;
      const dx = event.touches[0].clientX - start.x;
      const dy = event.touches[0].clientY - start.y;

      if (!dragging) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return;
        const isRightWay = isOpen ? dx < 0 : dx > 0;
        if (!isRightWay || Math.abs(dx) < Math.abs(dy) * 1.5) {
          start = null;
          return;
        }
        dragging = true;
      }

      if (event.cancelable) event.preventDefault();
      const width = drawer.offsetWidth;
      const offset = Math.min(0, Math.max(-width, isOpen ? dx : dx - width));
      shown = 1 + offset / width;
      for (const element of [drawer, overlay]) {
        element.style.transition = "none";
        element.style.visibility = "visible";
      }
      drawer.style.transform = `translateX(${offset}px)`;
      overlay.style.opacity = String(shown);
    };

    const handleEnd = (event: TouchEvent) => {
      if (!start || !dragging) {
        start = null;
        return;
      }
      const speed =
        (event.changedTouches[0].clientX - start.x) /
        Math.max(1, event.timeStamp - start.time);
      const open =
        Math.abs(speed) > FLICK ? speed > 0 : shown > (isOpen ? 0.6 : 0.4);
      // The new state lands before the inline styles go, so the drawer glides
      // on from where the finger left it.
      if (open !== isOpen) flushSync(() => onOpenChange(open));
      clear();
    };

    layout.addEventListener("touchstart", handleStart, { passive: true });
    layout.addEventListener("touchmove", handleMove, { passive: false });
    layout.addEventListener("touchend", handleEnd);
    layout.addEventListener("touchcancel", clear);
    return () => {
      clear();
      layout.removeEventListener("touchstart", handleStart);
      layout.removeEventListener("touchmove", handleMove);
      layout.removeEventListener("touchend", handleEnd);
      layout.removeEventListener("touchcancel", clear);
    };
  }, [enabled, isOpen, layoutRef, mainRef, onOpenChange]);
};
