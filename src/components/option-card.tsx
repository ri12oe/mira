import { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/use-entrance";

type Props = {
  title: string;
  description: string;
  /** An icon drawn in Colors.indigo, about 24px; it sits on a lilac tile. */
  icon: ReactNode;
  selected: boolean;
  onPress: () => void;
};

/**
 * One choice from a short list (Figma redesign: Option card). The whole card
 * is the tap target; selected shows a lilac fill, an indigo ring and a ticked
 * radio, so it never relies on colour alone.
 */
export function OptionCard({ title, description, icon, selected, onPress }: Props) {
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={`${title}. ${description}`}
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => [
        styles.card,
        selected ? styles.selected : Shadows.card,
        pressed && (reduceMotion ? styles.pressedStill : styles.pressed),
      ]}
    >
      <View style={styles.tile}>{icon}</View>
      <View style={styles.text}>
        <AppText style={styles.title}>{title}</AppText>
        <AppText style={styles.description}>{description}</AppText>
      </View>
      <View style={[styles.radio, selected && styles.radioOn]}>
        {selected && (
          <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
            <Path d="M20 6 9 17l-5-5" stroke={Colors.white} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 16,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.white,
  },
  selected: {
    backgroundColor: Colors.lilacPale,
    borderColor: Colors.indigo,
  },
  pressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  pressedStill: {
    opacity: 0.85,
  },
  tile: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: Colors.lilac,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 19,
    lineHeight: 24.7,
  },
  description: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  radio: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOn: {
    backgroundColor: Colors.indigo,
    borderColor: Colors.indigo,
  },
});
