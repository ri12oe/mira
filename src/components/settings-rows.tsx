import { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { AppText } from "@/components/app-test";
import { ToggleSwitch } from "@/components/toggle-switch";
import { FigtreeFont } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";

/**
 * The building blocks of both Settings screens (Figma redesign 22 and 33):
 * an uppercase heading, then one white card per setting.
 */
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText style={styles.sectionTitle} accessibilityRole="header">
        {title.toUpperCase()}
      </AppText>
      {children}
    </View>
  );
}

/** A setting that opens something (a sheet or a screen). Without onPress it's read-only. */
export function SettingsRow({
  icon,
  label,
  value,
  accessibilityLabel,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  value?: string;
  accessibilityLabel?: string;
  onPress?: () => void;
}) {
  const a11y = accessibilityLabel ?? (value ? `${label}, ${value}` : label);
  const content = (
    <>
      <View style={styles.iconTile}>{icon}</View>
      <AppText style={styles.label}>{label}</AppText>
      {value ? <AppText style={styles.value}>{value}</AppText> : null}
      {onPress && (
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
          <Path d="m9 6 6 6-6 6" stroke={Colors.slate} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      )}
    </>
  );
  if (!onPress) {
    return (
      <View style={styles.row} accessible accessibilityLabel={a11y}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y}
    >
      {content}
    </Pressable>
  );
}

/** An on/off setting with a line saying what it does */
export function SettingsSwitch({
  label,
  hint,
  value,
  onValueChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.switchText}>
        <AppText style={styles.switchLabel}>{label}</AppText>
        <AppText style={styles.hint}>{hint}</AppText>
      </View>
      <ToggleSwitch value={value} onValueChange={onValueChange} label={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  sectionTitle: {
    color: Colors.slate,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 14,
    letterSpacing: 0.8,
  },
  row: {
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 22,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.lilac,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  label: {
    flex: 1,
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
    lineHeight: 22,
  },
  value: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
  },
  switchText: {
    flex: 1,
    gap: 2,
  },
  switchLabel: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
    lineHeight: 22,
  },
  hint: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 20,
  },
});
