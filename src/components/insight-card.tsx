import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Line } from "react-native-svg";

import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { formatTimeShort } from "@/utils/format-time-short";
import { insightWords, type InsightDay, type Insights } from "@/utils/insight-words";

const CHART_HEIGHT = 84;
const DOT = 5; // radius

const TONES = {
  alert: { bg: Colors.alertBg, fg: Colors.alertText },
  watch: { bg: Colors.amberPale, fg: Colors.amberInk2 },
  good: { bg: Colors.mint, fg: Colors.mintInk },
};

type Props = {
  insights: Insights;
  /** First name, or "they" */
  name: string;
};

/**
 * Home's "Mira noticed" card: the one most useful thing about how someone's
 * check-ins are going (missed days, checking in later or earlier than usual,
 * a streak), with their check-in times over the last 2 weeks.
 */
export function InsightCard({ insights, name }: Props) {
  const words = insightWords(insights, name);
  if (!words) return null;
  const tone = TONES[words.tone];

  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={["Mira noticed", words.headline, words.detail].filter(Boolean).join(". ")}
    >
      <View style={styles.header}>
        <AppText style={styles.title}>MIRA NOTICED</AppText>
        <View style={[styles.pill, { backgroundColor: tone.bg }]}>
          <AppText style={[styles.pillText, { color: tone.fg }]}>{words.label}</AppText>
        </View>
      </View>
      <AppText style={styles.headline}>{words.headline}</AppText>
      {words.detail && <AppText style={styles.detail}>{words.detail}</AppText>}
      <TimesChart days={insights.days} usual={insights.usual_minute} />
    </View>
  );
}

/**
 * One dot per day for the last 2 weeks: higher is earlier in the day, lower
 * is later. The dashed line is their usual time. Missed days are a red dot
 * on the bottom edge.
 */
function TimesChart({ days, usual }: { days: InsightDay[]; usual: number | null }) {
  const [width, setWidth] = useState(0);

  const minutes = days.flatMap((d) => (d.minute === null ? [] : [d.minute]));
  if (usual !== null) minutes.push(usual);
  if (minutes.length < 2) return null;

  const low = Math.min(...minutes) - 10;
  const high = Math.max(...minutes) + 10;
  const top = DOT + 2;
  const bottom = CHART_HEIGHT - DOT - 2;
  const y = (minute: number) => top + ((minute - low) / (high - low)) * (bottom - top);
  const step = days.length > 1 ? (width - DOT * 2 - 4) / (days.length - 1) : 0;
  const x = (i: number) => DOT + 2 + i * step;

  return (
    <View style={styles.chartBlock}>
      <View style={styles.chartRow}>
        <View style={styles.axis}>
          <AppText style={styles.axisText}>{formatTimeShort(Math.ceil(low / 5) * 5)}</AppText>
          <AppText style={styles.axisText}>{formatTimeShort(Math.floor(high / 5) * 5)}</AppText>
        </View>
        <View
          style={styles.chart}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          importantForAccessibility="no-hide-descendants"
        >
          {width > 0 && (
            <Svg width={width} height={CHART_HEIGHT}>
              {usual !== null && (
                <Line
                  x1={0}
                  x2={width}
                  y1={y(usual)}
                  y2={y(usual)}
                  stroke={Colors.borderStrong}
                  strokeWidth={2}
                  strokeDasharray="5 5"
                />
              )}
              {days.map((d, i) => {
                if (d.minute !== null) {
                  return (
                    <Circle
                      key={d.date}
                      cx={x(i)}
                      cy={y(d.minute)}
                      r={DOT}
                      fill={d.status === "late" ? Colors.amberInk2 : Colors.teal}
                    />
                  );
                }
                if (d.status === "missed") {
                  return <Circle key={d.date} cx={x(i)} cy={bottom} r={DOT} fill={Colors.alertText} />;
                }
                return null;
              })}
            </Svg>
          )}
        </View>
      </View>
      <View style={styles.chartFooter}>
        <AppText style={styles.axisText}>2 weeks ago</AppText>
        <AppText style={styles.axisText}>Today</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingVertical: 18,
    paddingHorizontal: 18,
    gap: 10,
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
    fontSize: 14,
    color: Colors.slate,
    fontFamily: FigtreeFont.extraBold,
    letterSpacing: 0.6,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 14,
    fontFamily: FigtreeFont.bold,
  },
  headline: {
    fontSize: 18,
    lineHeight: 24,
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
  },
  detail: {
    fontSize: 15,
    lineHeight: 21,
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
  },
  chartBlock: {
    marginTop: 6,
    gap: 4,
  },
  chartRow: {
    flexDirection: "row",
    gap: 10,
  },
  axis: {
    height: CHART_HEIGHT,
    justifyContent: "space-between",
  },
  chart: {
    flex: 1,
    height: CHART_HEIGHT,
  },
  chartFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  axisText: {
    fontSize: 14,
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
  },
});
