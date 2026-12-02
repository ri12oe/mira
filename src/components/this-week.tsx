import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import type { CheckInRow } from "@/lib/check-ins";
import { dayIndex, weekdayName } from "@/utils/local-date";
import { StyleSheet, View } from "react-native";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

type Props = {
  /** Monday..Sunday "YYYY-MM-DD" keys */
  week: string[];
  todayKey: string;
  checkIns: CheckInRow[];
  /** Days Mira checks in (0 = Monday) */
  days: number[];
};

type Look = { bg: string; fg: string; border?: string; words: string };

/**
 * Home's "This week" (Figma redesign 04): the date in a circle for each day,
 * tinted by how the check-in went, with "3 of 3 on time" at the top.
 */
export function ThisWeek({ week, todayKey, checkIns, days }: Props) {
  const done = checkIns.filter(
    (c) => week.includes(c.local_date) && c.status !== "pending" && c.status !== "skipped",
  );
  const onTime = done.filter((c) => c.status === "on_time").length;
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <AppText style={styles.title}>This week</AppText>
        {done.length > 0 && (
          <AppText style={styles.summary}>
            {onTime} of {done.length} on time
          </AppText>
        )}
      </View>
      <View style={styles.days}>
        {week.map((key, i) => {
          const row = checkIns.find((c) => c.local_date === key);
          const l = look(row, key, todayKey, days);
          const isToday = key === todayKey;
          return (
            <View
              key={key}
              style={styles.day}
              accessible
              accessibilityLabel={`${weekdayName(key)}${isToday ? ", today" : ""}: ${l.words}`}
            >
              <View
                style={[
                  styles.circle,
                  { backgroundColor: l.bg },
                  l.border ? { borderWidth: 2, borderColor: l.border } : null,
                  isToday && !l.border && styles.todayRing,
                ]}
              >
                <AppText style={[styles.date, { color: l.fg }]}>{Number(key.slice(8))}</AppText>
              </View>
              <AppText style={[styles.dayLabel, isToday && styles.today]}>{LETTERS[i]}</AppText>
            </View>
          );
        })}
      </View>
      <View style={styles.legend}>
        <Legend color={Colors.mint} label="On time" />
        <Legend color={Colors.amberPale} label="Late" />
        <Legend color={Colors.alertBg} label="Missed" />
      </View>
    </View>
  );
}

function look(row: CheckInRow | undefined, key: string, todayKey: string, days: number[]): Look {
  switch (row?.status) {
    case "on_time":
      return { bg: Colors.mint, fg: Colors.mintInk, words: "checked in on time" };
    case "late":
      return { bg: Colors.amberPale, fg: Colors.amberInk2, words: "checked in late" };
    case "missed":
      return { bg: Colors.alertBg, fg: Colors.alertText, words: "missed" };
    case "skipped":
      return { bg: Colors.border, fg: Colors.slate, words: "paused" };
    case "pending":
      return { bg: Colors.lilac, fg: Colors.indigo, border: Colors.indigo, words: "waiting for a check-in" };
  }
  if (!days.includes(dayIndex(key))) return { bg: "transparent", fg: Colors.muted, words: "no check-in this day" };
  if (key >= todayKey) return { bg: "transparent", fg: Colors.slate, words: "coming up" };
  return { bg: "transparent", fg: Colors.muted, words: "no check-in" };
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <AppText style={styles.legendLabel}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 18,
    paddingHorizontal: 18,
    gap: 14,
    alignSelf: "stretch",
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  title: {
    fontSize: 18,
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    lineHeight: 23,
  },
  summary: {
    fontSize: 15,
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
  },
  days: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignSelf: "stretch",
  },
  day: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  circle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
  },
  todayRing: {
    borderWidth: 2,
    borderColor: Colors.indigo,
  },
  date: {
    fontSize: 16,
    fontFamily: FigtreeFont.extraBold,
    fontVariant: ["tabular-nums"],
  },
  dayLabel: {
    fontSize: 14,
    color: Colors.slate,
    lineHeight: 18,
    fontFamily: FigtreeFont.bold,
  },
  today: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
  },
  legend: {
    flexDirection: "row",
    gap: 16,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendLabel: {
    color: Colors.slate,
    fontSize: 14,
    lineHeight: 19.6,
    fontFamily: FigtreeFont.semiBold,
  },
});
