import { AppText } from "@/components/app-test";
import { Dot } from "@/components/dot";
import LockIcon from "@/components/icons/LockIcon";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { SecondaryButton } from "@/components/secondary-button";
import { SpeechBubble } from "@/components/speech-bubble";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { useScreenScale } from "@/hooks/use-screen-scale";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Welcome (Figma redesign 01): Dot greets on an indigo block, and a white
 * sheet below says what Mira is, with one main action and a way back in.
 */
export default function HomeScreen() {
  const { space, font } = useScreenScale();
  const insets = useSafeAreaInsets();
  // Dot and its glow shrink on short phones so the sheet always fits
  const dotSize = Math.max(130, Math.round(space(200)));
  const glowSize = Math.round(dotSize * 1.5);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <SafeAreaView edges={["top", "left", "right"]} style={styles.hero}>
        <View style={[styles.glow, { width: glowSize, height: glowSize, borderRadius: glowSize / 2 }]} />
        <Rise>
          <SpeechBubble text="Hi, I'm Dot!" />
        </Rise>
        <Rise delay={150}>
          <Dot size={dotSize} pose="wave" ringColor={Colors.white} fillColor={Colors.lilac} label="Dot, Mira's helper, waving hello" />
        </Rise>
      </SafeAreaView>

      <View style={[styles.sheet, { paddingTop: space(32), paddingBottom: insets.bottom + space(24), gap: space(16) }]}>
        <Rise delay={400} style={styles.headline}>
          <AppText
            style={[styles.title, { fontSize: font(46), lineHeight: font(48) }]}
            accessibilityRole="header"
          >
            One tap a day.
          </AppText>
          <View style={styles.highlight}>
            <AppText style={[styles.highlightText, { fontSize: font(38), lineHeight: font(41) }]}>
              Peace of mind.
            </AppText>
          </View>
        </Rise>
        <Rise delay={520}>
          <AppText style={styles.body}>
            Mira checks in with someone you love each day. If they don&apos;t answer, you&apos;ll know.
          </AppText>
        </Rise>
        <Rise delay={640} style={styles.buttons}>
          <PrimaryButton label="Get started" onPress={() => router.push("/whoUsesMira")} />
          <SecondaryButton label="I already have an account" onPress={() => router.push("/signIn")} />
          <View style={styles.privacy}>
            <LockIcon size={16} color={Colors.slate} />
            <AppText style={styles.privacyText}>Only whether they checked in, and when.</AppText>
          </View>
        </Rise>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.indigo,
  },
  // Takes the space above the sheet; Dot sits in the middle of it
  hero: {
    flex: 1,
    minHeight: 220,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  // A soft white circle behind Dot
  glow: {
    position: "absolute",
    alignSelf: "center",
    backgroundColor: Colors.white,
    opacity: 0.12,
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingHorizontal: 24,
  },
  headline: {
    gap: 8,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.extraBold,
    fontSize: 46,
    lineHeight: 48,
    letterSpacing: -1.4,
  },
  // "Peace of mind." on a peach highlight
  highlight: {
    alignSelf: "flex-start",
    backgroundColor: Colors.sun,
    borderRadius: 12,
    paddingTop: 2,
    paddingBottom: 4,
    paddingHorizontal: 12,
  },
  highlightText: {
    color: Colors.rust,
    fontFamily: FontFamily.bold,
    fontSize: 38,
    lineHeight: 41,
    letterSpacing: -1,
  },
  body: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 19,
    lineHeight: 28.5,
  },
  buttons: {
    gap: 16,
  },
  privacy: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  privacyText: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
});
