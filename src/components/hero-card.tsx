import { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/app-test";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";

export type HeroTone = "okay" | "waiting" | "missed" | "invite" | "plain" | "paused";

const TONES: Record<HeroTone, { bg: string; label: string; title: string; line: string }> = {
  okay: { bg: Colors.mint, label: Colors.mintText, title: Colors.mintDeep, line: Colors.mintInk },
  waiting: { bg: Colors.lilac, label: Colors.indigo, title: Colors.ink, line: Colors.slate },
  missed: { bg: Colors.sun, label: Colors.rust, title: Colors.rust, line: Colors.rust },
  invite: { bg: Colors.sun, label: Colors.rust, title: Colors.ink, line: Colors.slate },
  plain: { bg: Colors.white, label: Colors.indigo, title: Colors.ink, line: Colors.slate },
  paused: { bg: Colors.border, label: Colors.slate, title: Colors.ink, line: Colors.slate },
};

/**
 * The big coloured card at the top of Home (Figma redesign: Hero card):
 * mint when okay, lilac while waiting, peach when missed. Used by the
 * caregiver's Today card and the self user's check-in card.
 */
export function Hero({
  tone,
  label,
  title,
  line,
  art,
  children,
}: {
  tone: HeroTone;
  label: string;
  title: string;
  line?: string;
  art?: ReactNode;
  children?: ReactNode;
}) {
  const t = TONES[tone];
  return (
    <View
      style={[styles.hero, { backgroundColor: t.bg }, tone === "plain" && Shadows.card]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.heroTop}>
        <View style={styles.heroTexts}>
          <AppText style={[styles.heroLabel, { color: t.label }]}>{label.toUpperCase()}</AppText>
          <AppText style={[styles.heroTitle, { color: t.title }]} accessibilityRole="header">
            {title}
          </AppText>
          {line ? <AppText style={[styles.heroLine, { color: t.line }]}>{line}</AppText> : null}
        </View>
        {art}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    padding: 22,
    gap: 16,
    alignSelf: "stretch",
    borderRadius: 28,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  heroTexts: {
    flex: 1,
    gap: 6,
  },
  heroLabel: {
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.8,
    fontFamily: FigtreeFont.extraBold,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.6,
    fontFamily: FontFamily.bold,
  },
  heroLine: {
    fontSize: 16,
    lineHeight: 23,
    fontFamily: FigtreeFont.medium,
  },
});
