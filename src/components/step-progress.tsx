import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { StyleSheet, View } from "react-native";

import { Colors } from "@/constants/theme";

/**
 * Where you are in a short flow (Figma redesign: Step progress): one rounded
 * bar per step, filled in indigo up to this one, with "2 of 3" beside it.
 * `step` is 1-based. Sits next to the back button.
 */
export function StepProgress({ step, total }: { step: number; total: number }) {
  return (
    <View
      style={styles.container}
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${step} of ${total}`}
      accessibilityValue={{ min: 1, max: total, now: step }}
    >
      <View style={styles.bar}>
        {Array.from({ length: total }, (_, i) => (
          <View key={i} style={[styles.segment, i < step && styles.segmentDone]} />
        ))}
      </View>
      <AppText style={styles.label}>
        {step} of {total}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  bar: {
    flex: 1,
    flexDirection: "row",
    gap: 8,
  },
  segment: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  segmentDone: {
    backgroundColor: Colors.indigo,
  },
  label: {
    color: Colors.slate,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 14,
    lineHeight: 18,
  },
});
