import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Colors } from "@/constants/theme";

type Props = {
  label: string;
  onPress: () => void;
  /** What a screen reader says, when the short label needs context ("Change check-in window"). */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * A small outlined button for secondary actions inside a card ("Change", "Edit").
 * Replaces bare text links: it is at least 48×48 so it's easy to hit with a shaky hand.
 */
export function SmallButton({ label, onPress, accessibilityLabel, style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, style]}
    >
      <AppText style={styles.label}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  pressed: {
    backgroundColor: Colors.lilacPale,
  },
  label: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 16,
    lineHeight: 20.8,
  },
});
