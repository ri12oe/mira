import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { Dot } from "@/components/dot";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { SpeechBubble } from "@/components/speech-bubble";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { router } from "expo-router";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const STEPS = ["Tell us your name", "Pick a time each day", "Choose who we tell"];

/**
 * "I'm checking in": the intro before self setup (Figma redesign: 25 Self
 * setup · Intro). "Someone invited me" lives on Who's using Mira.
 */
export default function SelfSetupIndex() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <Rise style={styles.dot}>
          <SpeechBubble text="Hi, I'm Dot!" />
          <Dot size={128} pose="wave" label="Dot, Mira's helper, waving hello" />
        </Rise>
        <Rise delay={200} style={styles.heading}>
          <AppText style={styles.title} accessibilityRole="header">
            Let&apos;s set up your daily check-in
          </AppText>
          <AppText style={styles.subtitle}>It takes about a minute.</AppText>
        </Rise>
        <Rise delay={350}>
          <View style={styles.card}>
            {STEPS.map((step, index) => (
              <View key={step} style={styles.step}>
                <View style={styles.number}>
                  <AppText style={styles.numberText}>{index + 1}</AppText>
                </View>
                <AppText style={styles.stepText}>{step}</AppText>
              </View>
            ))}
          </View>
        </Rise>
        <View style={styles.footer}>
          <PrimaryButton label="Let's start" onPress={() => router.push("/selfSetup1")} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    gap: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  dot: {
    alignItems: "center",
    gap: 4,
  },
  heading: {
    gap: 8,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.8,
  },
  subtitle: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24,
  },
  card: {
    gap: 14,
    padding: 18,
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  number: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.lilac,
    alignItems: "center",
    justifyContent: "center",
  },
  numberText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 16,
  },
  stepText: {
    flex: 1,
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
  },
  footer: {
    marginTop: "auto",
  },
});
