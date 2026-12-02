import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";

/**
 * What Dot says (Figma redesign: Speech bubble): one short, friendly sentence
 * in a white bubble with a small tail pointing down at Dot.
 */
export function SpeechBubble({ text }: { text: string }) {
  return (
    <View style={styles.wrap}>
      <View style={styles.bubble}>
        <AppText style={styles.text}>{text}</AppText>
      </View>
      <View style={styles.tail} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
  },
  bubble: {
    backgroundColor: Colors.white,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 16,
    ...Shadows.card,
  },
  text: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
    lineHeight: 22,
    textAlign: "center",
  },
  // A small rotated square, half hidden behind the bubble
  tail: {
    width: 14,
    height: 14,
    marginTop: -8,
    backgroundColor: Colors.white,
    transform: [{ rotate: "45deg" }],
  },
});
