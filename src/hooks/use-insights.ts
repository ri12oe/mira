import { useEffect, useState } from "react";

import { fetchInsights } from "@/lib/insights";
import type { Insights } from "@/utils/insight-words";

/**
 * The "Mira noticed" insight for one person. Loads again when you switch
 * person, and whenever `refreshKey` changes (pass Home's live activity, so a
 * new check-in updates the card too).
 */
export function useInsights(takerId: string | undefined, refreshKey: unknown) {
  const [result, setResult] = useState<{ id: string; data: Insights | null } | null>(null);

  useEffect(() => {
    if (!takerId) return;
    let live = true;
    fetchInsights(takerId).then((data) => {
      if (live) setResult({ id: takerId, data });
    });
    return () => {
      live = false;
    };
  }, [takerId, refreshKey]);

  // Only show what was loaded for the person on screen
  return result && result.id === takerId ? result.data : null;
}
