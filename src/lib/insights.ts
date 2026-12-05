import { supabase } from "@/lib/supabase";
import type { Insights } from "@/utils/insight-words";

/**
 * "Mira noticed…" for one of your people (taker_insights on the server).
 * null if it couldn't load (offline): the card just doesn't show.
 */
export async function fetchInsights(takerId: string): Promise<Insights | null> {
  const { data, error } = await supabase.rpc("taker_insights", { p_taker_id: takerId });
  if (error || !data) return null;
  return data as unknown as Insights;
}
