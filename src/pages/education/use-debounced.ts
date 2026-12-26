import { useEffect, useState } from "react";

/** The value once it has stopped changing for a moment. */
export const useDebounced = (value: string, delay = 300) => {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  // A cleared search applies at once.
  return value ? settled : "";
};
