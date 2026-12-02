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
import { Colors, Shadows } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/use-entrance";

type Props = {
  label: string;
  onPress: () => void;
  /** Greyed out and not tappable. Pair it with a visible reason near the button. */
  disabled?: boolean;
  /** Shows a spinner in the chip and ignores taps while something is saving. */
  busy?: boolean;
  /** The white arrow chip on the right, for moving forward in a flow. Default on. */
  arrow?: boolean;
  /** Replaces the arrow in the white chip (e.g. a send icon). Draw it in Colors.indigo. */
  icon?: ReactNode;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * The main action on a screen (Figma redesign: Button "Primary arrow" /
 * "Primary"): an indigo pill that glows in its own colour, with a white
 * arrow chip on the right. One per screen.
 * Grows with Bigger text and Dynamic Type: no fixed height, the label wraps.
 */
export function PrimaryButton({
  label,
  onPress,
  disabled = false,
  busy = false,
  arrow = true,
  icon,
  accessibilityHint,
  style,
}: Props) {
  const reduceMotion = useReduceMotion();
  const inactive = disabled || busy;
  const showChip = arrow || busy || !!icon;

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
        showChip && styles.withChip,
        disabled ? styles.disabled : Shadows.glow,
        pressed && (reduceMotion ? styles.pressedStill : styles.pressed),
        style,
      ]}
    >
      <AppText style={[styles.label, disabled && styles.labelDisabled]}>{label}</AppText>
      {showChip && (
        <View style={styles.chip}>
          {busy ? (
            <ActivityIndicator color={Colors.indigo} />
          ) : (
            (icon ?? <ArrowRightIcon size={20} color={disabled ? Colors.slate : Colors.indigo} strokeWidth={2.6} />)
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 58,
    alignSelf: "stretch",
    borderRadius: 999,
    backgroundColor: Colors.indigo,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  // room for the chip on the right, mirrored on the left so the label stays centred
  withChip: {
    paddingHorizontal: 58,
  },
  disabled: {
    backgroundColor: Colors.border,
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
    fontSize: 19,
    lineHeight: 23,
    textAlign: "center",
  },
  labelDisabled: {
    color: Colors.slate,
  },
  chip: {
    position: "absolute",
    right: 10,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
});
