import { Pressable, StyleSheet, View } from "react-native";
import { Path, Svg } from "react-native-svg";

import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";

/**
 * One question on a Help screen (Figma redesign 24 and 34): a white card,
 * + to open, × to close. The screen animates the open/close.
 */
export function FaqRow({
  question,
  answer,
  open,
  onToggle,
}: {
  question: string;
  answer: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <View style={styles.faq}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={question}
        style={({ pressed }) => [styles.faqQuestion, pressed && styles.pressed]}
      >
        <AppText style={styles.faqQuestionText}>{question}</AppText>
        {/* + turns into × when open */}
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path
            d={open ? "M6 6l12 12M18 6 6 18" : "M12 5v14M5 12h14"}
            stroke={Colors.indigo}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </Svg>
      </Pressable>
      {open && <AppText style={styles.faqAnswer}>{answer}</AppText>}
    </View>
  );
}

const styles = StyleSheet.create({
  faq: {
    borderRadius: 22,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  faqQuestion: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  faqQuestionText: {
    flex: 1,
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
    lineHeight: 23,
  },
  faqAnswer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    marginTop: -4,
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 16,
    lineHeight: 23,
  },
  pressed: {
    opacity: 0.85,
  },
});
