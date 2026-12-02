import { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";

import { AppText } from "@/components/app-test";
import ArrowRightIcon from "@/components/icons/ArrowRightIcon";
import { FigtreeFont } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/use-entrance";

type Props = {
  label: string;
  onPress: () => void;
  /** Greyed out and not tappable. Pair it with a visible reason near the button. */
  disabled?: boolean;
  /** Shows a spinner in the chip and ignores taps while something is saving. */
  busy?: boolean;
  /** Replaces the arrow in the white chip (e.g. a send icon). Draw it in Colors.ink. */
  icon?: ReactNode;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * The main action on a screen: an ink pill with a white arrow chip on the
 * right (DESIGN.md → Buttons). One per screen; it is the only thing that lifts.
 * Grows with Bigger text and Dynamic Type: no fixed height, the label wraps.
 */
export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  busy = false,
  icon,
  accessibilityHint,
  style,
}: Props) {
  const reduceMotion = useReduceMotion();
  const inactive = disabled || busy;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy }}
      style={({ pressed }) => [
        styles.button,
        disabled ? styles.disabled : styles.lift,
        pressed && (reduceMotion ? styles.pressedStill : styles.pressed),
        style,
      ]}
    >
      <AppText style={[styles.label, disabled && styles.labelDisabled]}>{label}</AppText>
      <View style={styles.chip}>
        {busy ? (
          <ActivityIndicator color={Colors.ink} />
        ) : (
          (icon ?? <ArrowRightIcon size={24} color={disabled ? Colors.slate : Colors.ink} strokeWidth={2.6} />)
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 64,
    alignSelf: "stretch",
    borderRadius: 999,
    backgroundColor: Colors.ink,
    justifyContent: "center",
    alignItems: "center",
    // room for the chip on the right, mirrored on the left so the label stays centred
    paddingHorizontal: 68,
    paddingVertical: 12,
  },
  // Action lift: the one shadow on the screen
  lift: {
    shadowColor: Colors.ink,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 6,
  },
  disabled: {
    backgroundColor: Colors.lilac,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  pressedStill: {
    opacity: 0.85,
  },
  label: {
    color: Colors.white,
    fontFamily: FigtreeFont.bold,
    fontSize: 18,
    lineHeight: 23,
    textAlign: "center",
  },
  labelDisabled: {
    color: Colors.slate,
  },
  chip: {
    position: "absolute",
    right: 8,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
});
