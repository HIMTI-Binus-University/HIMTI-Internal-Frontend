import { useEffect, useRef, useState } from "react";

import { useNotification } from "@/components/notification";

export const useCopyLink = () => {
  const notify = useNotification();
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      notify("Could not copy the link. Copy it by hand instead.", "error");
      return;
    }
    window.clearTimeout(timer.current);
    setCopiedUrl(url);
    timer.current = window.setTimeout(() => setCopiedUrl(null), 1500);
  };

  return { copiedUrl, copy };
};
