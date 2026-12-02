import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { AppText } from "@/components/app-test";
import { Dot } from "@/components/dot";
import { FigtreeFont } from "@/constants/fonts";
import { Colors } from "@/constants/theme";

/**
 * Dot asking the question on a setup step (Figma redesign: "Dot says"): a
 * small Dot beside a lilac bubble with one short, friendly sentence.
 */
export function DotSays({ text, style }: { text: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.row, style]}>
      <Dot size={64} pose="wave" label={null} />
      <View style={styles.bubble}>
        <AppText style={styles.text}>{text}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bubble: {
    flex: 1,
    backgroundColor: Colors.lilac,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  text: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
    lineHeight: 22,
  },
});
