import { useCallback, useEffect, useRef } from "react";

/**
 * Ignores further presses until the action finishes. A quick double press can
 * land before the button is disabled, so the disabled state is not enough.
 */
export const usePressOnce = (isPending: boolean) => {
  const pressed = useRef(false);

  useEffect(() => {
    if (!isPending) pressed.current = false;
  }, [isPending]);

  return useCallback((action: () => void) => {
    if (pressed.current) return;
    pressed.current = true;
    action();
  }, []);
};
