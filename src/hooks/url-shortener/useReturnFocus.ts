import { useRef, type RefObject } from "react";

/**
 * Props for dialogs opened from state. Without a trigger element the dialog
 * drops keyboard focus when it closes; this puts it back where it was.
 */
export const useReturnFocus = (fallback?: RefObject<HTMLElement>) => {
  const opener = useRef<Element | null>(null);

  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement;
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault();
      const last = opener.current;
      // The page body means the opener itself was already gone.
      const target =
        last?.isConnected && last !== document.body ? last : fallback?.current;
      if (target instanceof HTMLElement) target.focus();
    },
  };
};
