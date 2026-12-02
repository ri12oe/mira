import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import {
  CheckInStatus,
  HistoryEntry,
  dayKey,
  describeEntry,
  formatEntryDate,
  getMonthGrid,
  getMonthTotals,
  getRecentEntries,
  monthLabel,
} from "@/utils/check-in-history";
import { dateFromKey } from "@/utils/local-date";
import { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { Colors, Shadows } from "@/constants/theme";
const INK = Colors.ink;
const SUBTITLE = Colors.slate;
const PRIMARY = Colors.indigo;
const BORDERCOLOR = Colors.border;
const WEEKDAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const MAX_MONTHS_BACK = 11;

// Dots in the Recent list and the pills
const STATUS_COLORS: Record<CheckInStatus, string> = {
  onTime: Colors.teal,
  late: Colors.amberBright,
  missed: Colors.alert,
  skipped: Colors.skipped, // paused that day
};
// Figma redesign 07: soft tinted day circles with dark numbers
const STATUS_TINTS: Record<CheckInStatus, { bg: string; fg: string }> = {
  onTime: { bg: Colors.mint, fg: Colors.mintInk },
  late: { bg: Colors.amberPale, fg: Colors.amberInk2 },
  missed: { bg: Colors.alertBg, fg: Colors.alertText },
  skipped: { bg: Colors.border, fg: Colors.slate },
};

function TotalPill({ status, label }: { status: CheckInStatus; label: string }) {
  const t = STATUS_TINTS[status];
  return (
    <View style={[styles.pill, { backgroundColor: t.bg }]}>
      <View style={[styles.pillDot, { backgroundColor: t.fg }]} />
      <AppText style={[styles.pillText, { color: t.fg }]}>{label}</AppText>
    </View>
  );
}

type Props = {
  entries: Map<string, HistoryEntry>;
  /** Days of the week they check in, 0 = Monday … 6 = Sunday */
  days: number[];
  /** "YYYY-MM-DD" for today in their time zone */
  todayKey: string;
  year: number;
  month: number;
  onChangeMonth: (delta: number) => void;
  /** Shown right under the month card, above Recent */
  belowMonth?: ReactNode;
  /** Shown in the Recent list when there is nothing yet */
  emptyText: string;
};

/** The month calendar, the on time / late / missed totals and the Recent list. */
export function HistoryCalendar({
  entries,
  days,
  todayKey,
  year,
  month,
  onChangeMonth,
  belowMonth,
  emptyText,
}: Props) {
  const today = dateFromKey(todayKey);
  const weeks = getMonthGrid(year, month);
  const totals = getMonthTotals(entries, year, month);
  const recent = getRecentEntries(entries);

  const monthsBack =
    (today.getFullYear() - year) * 12 + (today.getMonth() - month);
  const canGoBack = monthsBack < MAX_MONTHS_BACK;
  const canGoForward = monthsBack > 0;

  return (
    <>
      <View style={styles.pills}>
        <TotalPill status="onTime" label={`${totals.onTime} on time`} />
        <TotalPill status="late" label={`${totals.late} late`} />
        <TotalPill status="missed" label={`${totals.missed} missed`} />
      </View>
      <View style={styles.month}>
        <View style={styles.monthHeader}>
          <Pressable
            style={[styles.containerMonth, !canGoBack && styles.disabled]}
            disabled={!canGoBack}
            onPress={() => onChangeMonth(-1)}
            accessibilityRole="button"
            accessibilityLabel="Previous month"
          >
            <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
              <Path
                d="M11.25 4.5L6.75 9L11.25 13.5"
                stroke={PRIMARY}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
          <AppText style={styles.monthText}>{monthLabel(year, month)}</AppText>
          <Pressable
            style={[styles.containerMonth, !canGoForward && styles.disabled]}
            disabled={!canGoForward}
            onPress={() => onChangeMonth(1)}
            accessibilityRole="button"
            accessibilityLabel="Next month"
          >
            <Svg width={18} height={18} viewBox="0 0 18 18" fill="none">
              <Path
                d="M6.75 4.5L11.25 9L6.75 13.5"
                stroke={PRIMARY}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Pressable>
        </View>
        <View style={styles.calendarGrid}>
          <View style={styles.weekDays}>
            {WEEKDAY_LETTERS.map((letter, i) => (
              <View key={i} style={styles.letters}>
                <AppText style={styles.lettersText}>{letter}</AppText>
              </View>
            ))}
          </View>
          {weeks.map((week, w) => (
            <View key={w} style={styles.week}>
              {week.map((day, i) => {
                if (day === null) return <View key={i} style={styles.day} />;

                const key = dayKey(year, month, day);
                const entry = entries.get(key);
                const isToday = key === todayKey;
                const isFuture = key > todayKey;
                const scheduled = days.includes(i);

                let dayStyle;
                let textStyle;
                if (entry) {
                  const tint = STATUS_TINTS[entry.status];
                  dayStyle = [{ backgroundColor: tint.bg }, isToday && styles.today];
                  textStyle = { color: tint.fg };
                } else if (isToday) {
                  dayStyle = styles.today;
                  textStyle = { color: PRIMARY };
                } else if (isFuture && scheduled) {
                  textStyle = { color: INK };
                } else {
                  textStyle = { color: Colors.muted };
                }

                return (
                  <View
                    key={i}
                    style={[styles.day, dayStyle]}
                    accessible
                    accessibilityLabel={`${day}${isToday ? ", today" : ""}${entry ? `: ${describeEntry(entry)}` : ""}`}
                  >
                    <AppText style={[styles.dayText, textStyle]}>{day}</AppText>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </View>
      {belowMonth}
      <View style={styles.recent}>
        <AppText style={styles.recentTitle}>Recent</AppText>
        <View style={styles.recentList}>
          {recent.length === 0 ? (
            <View style={styles.row}>
              <AppText style={styles.recentSubText}>{emptyText}</AppText>
            </View>
          ) : (
            recent.map((entry, i) => (
              <View
                key={entry.key}
                style={[styles.row, i === recent.length - 1 && styles.lastRow]}
              >
                <Svg width={12} height={12} viewBox="0 0 12 12" fill="none">
                  <Circle cx={6} cy={6} r={6} fill={STATUS_COLORS[entry.status]} />
                </Svg>
                <AppText style={styles.recentText}>
                  {formatEntryDate(entry.date, today)}
                </AppText>
                <AppText style={styles.recentSubText}>
                  {describeEntry(entry)}
                </AppText>
              </View>
            ))
          )}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  pills: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  pillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 14,
    lineHeight: 18,
    fontFamily: FigtreeFont.extraBold,
  },
  month: {
    padding: 16,
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 12,
    alignSelf: "stretch",
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  monthHeader: {
    justifyContent: "space-between",
    alignItems: "center",
    alignSelf: "stretch",
    flexDirection: "row",
  },
  containerMonth: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 22,
    backgroundColor: Colors.lilac,
  },
  disabled: {
    opacity: 0.35,
  },
  monthText: {
    color: INK,
    fontSize: 19,
    lineHeight: 24,
    fontFamily: FigtreeFont.extraBold,
  },
  calendarGrid: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 6,
    alignSelf: "stretch",
  },
  weekDays: {
    justifyContent: "space-between",
    alignItems: "flex-start",
    alignSelf: "stretch",
    flexDirection: "row",
  },
  letters: {
    width: 36,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  lettersText: {
    color: SUBTITLE,
    fontSize: 14,
    lineHeight: 18.2,
    fontFamily: FigtreeFont.extraBold,
  },
  week: {
    justifyContent: "space-between",
    alignItems: "flex-start",
    alignSelf: "stretch",
    flexDirection: "row",
  },
  day: {
    width: 38,
    height: 38,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 19,
  },
  today: {
    borderWidth: 2,
    borderColor: PRIMARY,
  },
  dayText: {
    fontSize: 15,
    lineHeight: 19,
    fontFamily: FigtreeFont.extraBold,
  },
  recent: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 10,
    alignSelf: "stretch",
  },
  recentTitle: {
    color: INK,
    fontSize: 19,
    lineHeight: 24,
    fontFamily: FigtreeFont.extraBold,
  },
  recentList: {
    flexDirection: "column",
    alignItems: "flex-start",
    alignSelf: "stretch",
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  row: {
    minHeight: 56,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 12,
    alignSelf: "stretch",
    borderBottomWidth: 1,
    borderBottomColor: BORDERCOLOR,
    flexDirection: "row",
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  recentText: {
    flex: 1,
    color: INK,
    fontSize: 16,
    lineHeight: 20.8,
    fontFamily: FigtreeFont.bold,
  },
  recentSubText: {
    color: SUBTITLE,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FigtreeFont.semiBold,
  },
});
