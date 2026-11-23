import { AppText } from "@/components/app-test";
import { Rise } from "@/components/rise";
import { WelcomeHero } from "@/components/welcome-hero";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { useScreenScale } from "@/hooks/use-screen-scale";
import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MiraIcon from "../components/icons/MiraIcon";
import { PrimaryButton } from "@/components/primary-button";
import { Colors } from "@/constants/theme";
const INK = Colors.ink;
const SUBTITLE = Colors.slate;
const PRIMARY = Colors.indigo;
const BACKGROUND = Colors.canvas;

export default function HomeScreen() {
  const { space, font } = useScreenScale();

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Canvas animation: logo, then the hero plays, then headline, body and buttons rise in */}
        <Rise>
          <View style={[styles.logoheader, { marginTop: space(64) }]}>
            <View>
              <MiraIcon />
            </View>
            <AppText style={styles.headerTitle}>mira</AppText>
          </View>
        </Rise>
        <View style={[styles.welcomeHero, { marginTop: space(48.2) }]}>
          <WelcomeHero />
        </View>
        <View
          style={[styles.callout, { marginTop: space(48.5), gap: space(14) }]}
        >
          <Rise delay={500}>
            <AppText
              style={[
                styles.calloutHeader,
                { fontSize: font(38), lineHeight: font(41.04) },
              ]}
            >
              A daily check-in that keeps family close.
            </AppText>
          </Rise>
          <Rise delay={620}>
            <AppText style={styles.calloutBody}>
              One tap a day lets the people who love you know you&apos;re okay.
            </AppText>
          </Rise>
        </View>
        <Rise delay={750}>
          <View style={[styles.buttons, { marginTop: space(28) }]}>
            <PrimaryButton label="Get Started" onPress={() => router.push("/whoUsesMira")} />
            <Pressable
              style={({ pressed }) => [styles.buttonSecondary, pressed && styles.linkPressed]}
              accessibilityRole="button"
              accessibilityLabel="I already have an account"
              onPress={() => router.push("/signIn")}
            >
              <AppText style={styles.buttonTextSecondary}>
                I already have an account
              </AppText>
            </Pressable>
          </View>
        </Rise>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    backgroundColor: BACKGROUND,
  },
  content: {
    flex: 1,
  },
  // Fills the screen on any phone; only scrolls if a very short phone still cannot fit everything.
  scrollContent: {
    flexGrow: 1,
  },
  logoheader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 64,
  },
  headerTitle: {
    fontFamily: FontFamily.extraBold,
    fontSize: 28,
    color: INK,
  },
  // Takes the space left over: 290 tall at most (the design size), shrinks on short phones.
  welcomeHero: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: 150,
    maxHeight: 290,
    alignItems: "center",
  },
  callout: {
    gap: 14,
    marginTop: 48.5,
  },
  calloutHeader: {
    color: INK,
    fontSize: 38,
    lineHeight: 41.04,
    textAlign: "center",
    letterSpacing: -1,
    fontFamily: FontFamily.extraBold,
  },
  calloutBody: {
    fontSize: 17,
    fontFamily: FigtreeFont.medium,
    color: SUBTITLE,
    lineHeight: 24.65,
    textAlign: "center",
  },
  buttons: {
    marginTop: 28,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  // Text link: indigo, with a full 48px hit area
  buttonTextSecondary: {
    color: PRIMARY,
    fontFamily: FigtreeFont.bold,
    lineHeight: 22.1,
    fontSize: 17,
    textAlign: "center",
  },
  linkPressed: {
    opacity: 0.6,
  },
  buttonSecondary: {
    minHeight: 48,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
});
