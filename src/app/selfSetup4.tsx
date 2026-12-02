import { AppText } from "@/components/app-test";
import { Rise } from "@/components/rise";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { EASE_OUT, useLoop } from "@/hooks/use-entrance";
import { toE164 } from "@/utils/phone";
import { router } from "expo-router";
import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BackButton } from "@/components/back-button";
import LockIcon from "@/components/icons/LockIcon";
import { Colors } from "@/constants/theme";

// Dot's peach, in three rings (Figma redesign: 29 Self setup · Practice run)
const PEACH_OUTER = Colors.sun;
const PEACH_MIDDLE = "rgba(255, 159, 107, 0.35)";

// The design's sizes: a 310px peach circle, a 264px ring, a 216px button
const DESIGN_SIZE = 310;
const PLATE_RATIO = 264 / 310;
const BUTTON_RATIO = 216 / 310;

/**
 * Self setup, practice run: "Let's try it once".
 * The person taps the big "I'm okay" button once, so they know exactly what
 * to do each day. Nobody is alerted during practice.
 *
 * Canvas animation:
 *   - the heading rises in
 *   - the peach circle gently "breathes" (grows 5% and back, every 2.8s)
 *   - from 1s, a ring pulses out from the button, hinting "tap me" (every 2.2s)
 *   - the button shrinks a little while pressed
 * With Reduce motion on, the circles stay still (useLoop handles that).
 */
export default function SelfSetup4() {
  const { width: screenW } = useWindowDimensions();
  const { yourPhone } = useCaregiverSetup();
  // 310px like the design, but never wider than the screen minus its 24px padding
  const size = Math.max(0, Math.min(DESIGN_SIZE, screenW - 48));
  const plate = size * PLATE_RATIO;
  const button = size * BUTTON_RATIO;

  const breathe = useLoop({ duration: 2800 });
  const hint = useLoop({ delay: 1000, duration: 2200, easing: EASE_OUT });

  const breatheStyle = {
    transform: [{ scale: breathe.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.05, 1] }) }],
  };
  const hintStyle = {
    opacity: hint.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
    transform: [{ scale: hint.interpolate({ inputRange: [0, 1], outputRange: [1, 1.45] }) }],
  };

  // Both buttons finish setup: confirm the phone with a code (that saves
  // everything and signs them in), then "You're all set". Step 1 only lets
  // them past with a full phone number; the fallback is just in case.
  const finish = () => {
    const phone = toE164(yourPhone);
    if (!phone) {
      router.navigate("/selfSetup1");
      return;
    }
    router.push({ pathname: "/verifyCode", params: { phone, context: "self" } });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <BackButton />
        <View style={styles.pill}>
          <View style={styles.pillDot} />
          <AppText style={styles.pillText}>Practice run</AppText>
        </View>
      </View>
      <View style={styles.content}>
        <Rise style={styles.callout}>
          <AppText style={styles.calloutText} accessibilityRole="header">
            Let&apos;s try it once
          </AppText>
          <AppText style={styles.calloutSubtext}>Tap the button the way you will each day.</AppText>
        </Rise>

        {/* the big button, with its circles behind it */}
        <View style={[styles.stage, { width: size, height: size }]}>
          <Animated.View
            pointerEvents="none"
            style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: PEACH_OUTER }, breatheStyle]}
          />
          <View
            pointerEvents="none"
            style={[styles.circle, { width: plate, height: plate, borderRadius: plate / 2, backgroundColor: PEACH_MIDDLE }]}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.circle, styles.hintRing, { width: button, height: button, borderRadius: button / 2 }, hintStyle]}
          />
          <Pressable
            onPress={finish}
            accessibilityRole="button"
            accessibilityLabel="I'm okay"
            accessibilityHint="Practice check-in. Nobody will be alerted."
            style={({ pressed }) => [
              styles.okayButton,
              { width: button, height: button, borderRadius: button / 2 },
              pressed && styles.okayPressed,
            ]}
          >
            <AppText style={styles.okayText}>I&apos;m okay</AppText>
          </Pressable>
        </View>

        <View style={styles.bottom}>
          <View style={styles.note}>
            <LockIcon size={20} color={Colors.mintInk} />
            <AppText style={styles.noteText}>Just practice. Nobody will be alerted.</AppText>
          </View>
          <Pressable
            onPress={finish}
            accessibilityRole="button"
            accessibilityLabel="Skip practice for now"
            style={({ pressed }) => [styles.skip, pressed && styles.pressedText]}
          >
            <AppText style={styles.skipText}>Skip for now</AppText>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  // heading at the top, button in the middle, the note and "Skip" at the bottom
  content: {
    flex: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
  },
  callout: {
    alignSelf: "stretch",
    gap: 8,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: Colors.amberPale,
  },
  pillDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.amberInk2,
  },
  pillText: {
    color: Colors.amberInk2,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 15,
  },
  calloutText: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.7,
  },
  calloutSubtext: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24,
  },
  // every circle is centred in this box
  stage: {
    alignItems: "center",
    justifyContent: "center",
  },
  circle: {
    position: "absolute",
  },
  hintRing: {
    borderWidth: 3,
    borderColor: Colors.dotOrange,
  },
  okayButton: {
    backgroundColor: Colors.dotOrange,
    alignItems: "center",
    justifyContent: "center",
    // soft peach glow under the button (iOS + web), elevation for Android
    shadowColor: Colors.orange,
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  okayPressed: {
    transform: [{ scale: 0.93 }],
  },
  okayText: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  bottom: {
    alignSelf: "stretch",
    alignItems: "center",
    gap: 8,
  },
  note: {
    alignSelf: "stretch",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 18,
    backgroundColor: Colors.mint,
  },
  noteText: {
    flex: 1,
    color: Colors.mintInk,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
  },
  skip: {
    minHeight: 48,
    paddingHorizontal: 16,
    justifyContent: "center",
  },
  pressedText: {
    opacity: 0.6,
  },
  skipText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
});
