import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Colors } from "@/constants/theme";

export type PillStatus = "okay" | "waiting" | "late" | "missed" | "paused";

// Soft background, then the dot and text colour, which always reach 4.5:1 on it
const TONES: Record<PillStatus, { bg: string; fg: string }> = {
  okay: { bg: Colors.mint, fg: Colors.mintInk },
  waiting: { bg: Colors.lilac, fg: Colors.indigo },
  late: { bg: Colors.amberPale, fg: Colors.amberInk2 },
  missed: { bg: Colors.alertBg, fg: Colors.alertText },
  paused: { bg: Colors.border, fg: Colors.slate },
};

/**
 * A status in colour and words (Figma redesign: Status pill), e.g.
 * "Waiting for Lin's YES". The label always says what the colour means.
 */
export function StatusPill({
  status,
  label,
  style,
}: {
  status: PillStatus;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const tone = TONES[status];
  return (
    <View style={[styles.pill, { backgroundColor: tone.bg }, style]} accessibilityRole="text">
      <View style={[styles.dot, { backgroundColor: tone.fg }]} />
      <AppText style={[styles.label, { color: tone.fg }]}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 32,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontFamily: FigtreeFont.extraBold,
    fontSize: 14,
    lineHeight: 18,
  },
});
