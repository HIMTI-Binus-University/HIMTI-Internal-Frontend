import { useEffect, useState } from "react";

/**
 * True only during the first session check. Returning to the tab checks again,
 * and that must not take the buttons away.
 */
export const useFirstCheck = (isPending: boolean) => {
  const [hasChecked, setHasChecked] = useState(!isPending);
  useEffect(() => {
    if (!isPending) setHasChecked(true);
  }, [isPending]);
  return isPending && !hasChecked;
};
