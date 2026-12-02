import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { DotSays } from "@/components/dot-says";
import PhoneSquareIcon from "@/components/icons/PhoneSquareIcon";
import { OptionCard } from "@/components/option-card";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { StepProgress } from "@/components/step-progress";
import { TextField } from "@/components/text-field";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { toE164 } from "@/utils/phone";
import { router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/**
 * Self setup step 1 (Figma redesign 26): your name and number. Someone using
 * Mira for themselves checks in with the app: it's the one way that really
 * reaches them in free/test mode, so it's the only (already chosen) option.
 */
export default function SelfSetup1() {
  const { yourFirstName, yourPhone, update } = useCaregiverSetup();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/whoUsesMira");
  };

  // Errors show only after Continue is tapped once
  const [tried, setTried] = useState(false);
  const errors = {
    name: yourFirstName.trim() ? null : "Add your first name",
    // This number becomes how they sign in, so it has to be a full one
    phone: toE164(yourPhone) ? null : "Enter your 10-digit phone number",
  };
  const next = () => {
    setTried(true);
    if (errors.name || errors.phone) return;
    router.push("/selfSetup2");
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <BackButton onPress={goBack} />
        <StepProgress step={1} total={3} />
      </View>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Rise style={styles.intro}>
          <DotSays text="Nice to meet you!" />
          <AppText style={styles.title} accessibilityRole="header">
            Tell us about you
          </AppText>
        </Rise>
        <Rise delay={80} style={styles.section}>
          <View style={styles.field}>
            <TextField
              label="Your first name"
              value={yourFirstName}
              onChangeText={(text) => update({ yourFirstName: text })}
              placeholder="e.g. Ana"
              error={tried ? errors.name : null}
              autoCapitalize="words"
              autoComplete="given-name"
              textContentType="givenName"
            />
            <AppText style={styles.hint}>Mira will greet you by this name.</AppText>
          </View>
          <View style={styles.field}>
            <TextField
              label="Your phone number"
              value={yourPhone}
              onChangeText={(text) => update({ yourPhone: text })}
              placeholder="(555) 123-4567"
              error={tried ? errors.phone : null}
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
            />
            <AppText style={styles.hint}>You&apos;ll sign in with this number.</AppText>
          </View>
        </Rise>
        <Rise delay={140}>
          <View style={styles.section} accessibilityRole="radiogroup">
            <AppText style={styles.sectionLabel} accessibilityRole="header">
              How you&apos;ll check in
            </AppText>
            <OptionCard
              title="Mira app"
              description="Tap one button each day."
              icon={<PhoneSquareIcon size={24} color={Colors.indigo} />}
              selected
              onPress={() => {}}
            />
          </View>
        </Rise>
        <View style={styles.spacer} />
        <PrimaryButton label="Continue" onPress={next} />
      </ScrollView>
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
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 8,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 28,
  },
  intro: {
    gap: 20,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.7,
  },
  section: {
    gap: 14,
  },
  field: {
    gap: 8,
  },
  hint: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  sectionLabel: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 19,
    lineHeight: 24,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 4,
  },
});
