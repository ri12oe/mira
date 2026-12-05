import { formatTime } from "@/utils/format-time";

/** What taker_insights() returns (supabase/migrations/20261205120000_insights.sql) */
export type InsightKind = "missed" | "later" | "earlier" | "streak" | "on_time";

export type InsightDay = {
  /** "YYYY-MM-DD", the person's own day */
  date: string;
  /** null: not one of their days */
  status: "on_time" | "late" | "missed" | "skipped" | null;
  /** When they answered, minutes after midnight in their time zone */
  minute: number | null;
};

export type Insights = {
  kind: InsightKind | null;
  usual_minute: number | null;
  recent_minute: number | null;
  shift_minutes: number | null;
  missed_this_week: number;
  streak: number;
  on_time_days: number;
  counted_days: number;
  days: InsightDay[];
};

export type InsightWords = {
  /** Short label for the pill: "Later than usual" */
  label: string;
  /** "Lin has been checking in about 40 minutes later than usual." */
  headline: string;
  /** "Usually around 9:15 AM · lately around 9:55 AM", or null */
  detail: string | null;
  /** How the card is coloured */
  tone: "alert" | "watch" | "good";
};

/** Rounds to the nearest 5 minutes, so it reads "about 40", not "about 37" */
function round5(minutes: number) {
  return Math.round(minutes / 5) * 5;
}

/** "40 minutes", "1 hour", "1.5 hours" */
export function describeShift(minutes: number): string {
  const m = round5(Math.abs(minutes));
  if (m < 60) return `${m} minutes`;
  const hours = Math.round(m / 30) / 2;
  return `${hours} ${hours === 1 ? "hour" : "hours"}`;
}

/**
 * The words for the "Mira noticed" card. `name` is the person's first name,
 * or "they" when we don't know it (then: "They have…", not "they has…").
 * null when there's nothing worth saying.
 */
export function insightWords(insights: Insights, name: string): InsightWords | null {
  const they = name === "they";
  const who = they ? "They" : name;
  const has = they ? "have" : "has";
  const onTime =
    insights.counted_days > 0
      ? `On time ${insights.on_time_days} of the last ${insights.counted_days} days.`
      : null;

  switch (insights.kind) {
    case "missed": {
      const n = insights.missed_this_week;
      return {
        label: "Missed this week",
        headline:
          n === 1
            ? `${who} missed a check-in this week.`
            : `${who} missed ${n} check-ins this week.`,
        detail: onTime,
        tone: "alert",
      };
    }
    case "later":
    case "earlier": {
      if (
        insights.shift_minutes === null ||
        insights.usual_minute === null ||
        insights.recent_minute === null
      ) {
        return null;
      }
      return {
        label: insights.kind === "later" ? "Later than usual" : "Earlier than usual",
        headline: `${who} ${has} been checking in about ${describeShift(insights.shift_minutes)} ${insights.kind} than usual.`,
        detail: `Usually around ${formatTime(round5(insights.usual_minute))} · lately around ${formatTime(round5(insights.recent_minute))}`,
        tone: "watch",
      };
    }
    case "streak":
      return {
        label: "On a roll",
        headline: `${who} ${has} checked in ${insights.streak} days in a row.`,
        detail: onTime,
        tone: "good",
      };
    case "on_time":
      return {
        label: "Steady",
        headline: `${who} checked in on time ${insights.on_time_days} of the last ${insights.counted_days} days.`,
        detail: null,
        tone: "good",
      };
    default:
      return null;
  }
}
