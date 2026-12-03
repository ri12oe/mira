import { AppText } from "@/components/app-test";
import { HistoryCalendar } from "@/components/history-calendar";
import { MonthSummaryCard } from "@/components/month-summary-card";
import { FontFamily } from "@/constants/fonts";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { useTakerActivity } from "@/hooks/use-taker-activity";
import { dayKey, entriesByDay } from "@/utils/check-in-history";
import { useState } from "react";
import { ScrollView, StyleSheet, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors } from "@/constants/theme";
const INK = Colors.ink;
const BACKGROUND = Colors.canvas;
const PRIMARY = Colors.indigo;

export default function SelfHistory() {
  const { days, timeZone, takerId } = useCaregiverSetup();

  const [view, setView] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const { year, month } = view;

  // Check-ins from the server (this month + the last 60 days, live). Missed
  // days are real rows too: the scheduler marks them
    const { activity, todayKey, refresh } = useTakerActivity(takerId, timeZone, { kind: "month", year, month });
  const pull = usePullToRefresh(refresh);
  const entries = entriesByDay(activity?.checkIns ?? [], timeZone);
  const isCurrentMonth = todayKey.startsWith(dayKey(year, month, 1).slice(0, 8));

  const changeMonth = (delta: number) => {
    const next = new Date(year, month + delta, 1);
    setView({ year: next.getFullYear(), month: next.getMonth() });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={pull.refreshing}
            onRefresh={pull.refresh}
            tintColor={PRIMARY}
            colors={[PRIMARY]}
          />
        }
      >
        <AppText style={styles.title} accessibilityRole="header">
          History
        </AppText>
        <HistoryCalendar
          entries={entries}
          days={days}
          todayKey={todayKey}
          year={year}
          month={month}
          onChangeMonth={changeMonth}
          belowMonth={
            <MonthSummaryCard
              entries={entries}
              year={year}
              month={month}
              isCurrentMonth={isCurrentMonth}
            />
          }
          emptyText="No check-ins yet."
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    color: INK,
    fontFamily: FontFamily.bold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.7,
  },
});
