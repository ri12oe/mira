import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { Colors } from "@/constants/theme";
const INK = Colors.ink;
const SUBTITLE = Colors.slate;
const PRIMARY = Colors.indigo;
const SURFACE = Colors.borderStrong;

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const DAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

/** Plain-English summary of the selected days, e.g. "Weekdays" */
export function describeDays(days: number[]): string {
  const key = days.join(",");

  if (days.length === 7) return "Every day";
  if (days.length === 0) return "Pick at least one day";
  if (key === "0,1,2,3,4") return "Weekdays";
  if (key === "5,6") return "Weekends";

  const names = days.map((i) => DAY_NAMES[i]);

  if (names.length === 1) return `Every ${names[0]}`;

  const allButLast = names.slice(0, -1).join(", ");
  const last = names[names.length - 1];
  return `Every ${allButLast} and ${last}`;
}

type Props = {
  /** Selected days, 0 = Monday … 6 = Sunday, sorted ascending */
  days: number[];
  onChange: (days: number[]) => void;
  style?: StyleProp<ViewStyle>;
};

/** "Which days" header with a summary, plus a row of M–S toggles. */
export function WhichDays({ days, onChange, style }: Props) {
  const toggleDay = (i: number) => {
    onChange(
      days.includes(i)
        ? days.filter((d) => d !== i)
        : [...days, i].sort((a, b) => a - b),
    );
  };

  return (
    <View style={[styles.container, style]}>
      <View style={styles.header}>
        <AppText style={styles.headerText}>Which days</AppText>
        <AppText style={styles.headerSubText}>{describeDays(days)}</AppText>
      </View>
      <View style={styles.content}>
        {DAY_LETTERS.map((letter, i) => {
          const on = days.includes(i);

          return (
            // The whole cell is the touch target (48 tall, no gaps between cells);
            // the circle inside is what you see.
            <Pressable
              key={i}
              onPress={() => toggleDay(i)}
              style={styles.cell}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={DAY_NAMES[i]}
            >
              <View style={[styles.day, on ? styles.dayOn : styles.dayOff]}>
                <AppText
                  style={[styles.dayText, on ? styles.dayTextOn : styles.dayTextOff]}
                >
                  {letter}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerText: {
    color: INK,
    fontSize: 19,
    fontFamily: FigtreeFont.extraBold,
    lineHeight: 24,
  },
  headerSubText: {
    color: SUBTITLE,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FigtreeFont.bold,
    flexShrink: 1,
    textAlign: "right",
    marginLeft: 12,
  },
  content: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  cell: {
    flex: 1,
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  day: {
    width: "94%",
    maxWidth: 46,
    aspectRatio: 1,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 23,
  },
  dayOn: {
    backgroundColor: PRIMARY,
  },
  dayOff: {
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: SURFACE,
  },
  dayText: {
    fontSize: 17,
    fontFamily: FigtreeFont.bold,
  },
  dayTextOn: {
    color: Colors.white,
  },
  dayTextOff: {
    color: INK,
  },
});
