import { Pressable, StyleProp, StyleSheet, ViewStyle } from "react-native";

import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/use-entrance";

type Props = {
  label: string;
  onPress: () => void;
  /** Greyed out and not tappable (e.g. while the main action is busy) */
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * The second choice on a screen (Figma redesign: Button "Secondary"): a white
 * pill with a firm border, the same size as the main button but quieter.
 */
export function SecondaryButton({ label, onPress, disabled = false, accessibilityHint, style }: Props) {
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ disabled }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      style={({ pressed }) => [styles.button, pressed && (reduceMotion ? styles.pressedStill : styles.pressed), disabled && styles.disabled, style]}
    >
      <AppText style={styles.label}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 58,
    alignSelf: "stretch",
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  pressedStill: {
    opacity: 0.85,
  },
  label: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 19,
    lineHeight: 23,
    textAlign: "center",
  },
  disabled: {
    opacity: 0.5,
  },
});
