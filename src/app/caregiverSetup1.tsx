import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { DotSays } from "@/components/dot-says";
import MessageIcon from "@/components/icons/MessageIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import PhoneSquareIcon from "@/components/icons/PhoneSquareIcon";
import { OptionCard } from "@/components/option-card";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { StepProgress } from "@/components/step-progress";
import { TextField } from "@/components/text-field";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { CheckInMethod, useCaregiverSetup } from "@/context/caregiver-setup";
import { toE164 } from "@/utils/phone";
import { router } from "expo-router";
import { ReactNode, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const METHODS: {
  id: CheckInMethod;
  title: string;
  description: string;
  icon: ReactNode;
}[] = [
  {
    id: "text",
    title: "Text reply",
    description: "Replies OK to a daily text.",
    icon: <MessageIcon size={24} color={Colors.indigo} />,
  },
  {
    id: "call",
    title: "Phone call",
    description: "Presses 1 on a short call.",
    icon: <PhoneIcon size={24} color={Colors.indigo} />,
  },
  {
    id: "app",
    title: "Mira app",
    description: "Taps one button in the app.",
    icon: <PhoneSquareIcon size={24} color={Colors.indigo} />,
  },
];

/**
 * Setup step 1 (Figma redesign 17): who you're caring for, how to reach you,
 * and how they'll check in. Errors show only after Continue is tapped once.
 */
export default function CaregiverSetup1() {
  const {
    firstName,
    phone,
    yourFirstName,
    yourPhone,
    method,
    update,
    displayName,
  } = useCaregiverSetup();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/whoUsesMira");
  };

  // Check the details here, not two steps later
  const [tried, setTried] = useState(false);
  const errors = {
    firstName: firstName.trim() ? null : "Add their first name",
    phone: toE164(phone) ? null : "Enter their 10-digit phone number",
    yourFirstName: yourFirstName.trim() ? null : "Add your first name",
    yourPhone: toE164(yourPhone) ? null : "Enter your 10-digit phone number",
  };
  const shown = (key: keyof typeof errors) => (tried ? errors[key] : null);
  const next = () => {
    setTried(true);
    if (Object.values(errors).some(Boolean)) return;
    router.push("/caregiverSetup2");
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
          <DotSays text="First, who will I be checking on?" />
          <AppText style={styles.title} accessibilityRole="header">
            Who are you caring for?
          </AppText>
        </Rise>

        <Rise delay={80} style={styles.section}>
          <TextField
            label="Their first name"
            value={firstName}
            onChangeText={(text) => update({ firstName: text })}
            placeholder="e.g. Lin"
            error={shown("firstName")}
            autoCapitalize="words"
            autoComplete="off"
          />
          <TextField
            label="Their phone number"
            value={phone}
            onChangeText={(text) => update({ phone: text })}
            placeholder="(555) 123-4567"
            error={shown("phone")}
            keyboardType="phone-pad"
            autoComplete="off"
          />
        </Rise>

        <Rise delay={140} style={styles.section}>
          <AppText style={styles.sectionLabel} accessibilityRole="header">
            About you
          </AppText>
          <TextField
            label="Your first name"
            value={yourFirstName}
            onChangeText={(text) => update({ yourFirstName: text })}
            placeholder="e.g. Jordan"
            error={shown("yourFirstName")}
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
          />
          <TextField
            label="Your phone number"
            value={yourPhone}
            onChangeText={(text) => update({ yourPhone: text })}
            placeholder="(555) 123-4567"
            error={shown("yourPhone")}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
          />
        </Rise>

        <Rise delay={200}>
          <View style={styles.section} accessibilityRole="radiogroup">
            <AppText style={styles.sectionLabel} accessibilityRole="header">
              How will {displayName} check in?
            </AppText>
            {METHODS.map((m) => (
              <OptionCard
                key={m.id}
                title={m.title}
                description={m.description}
                icon={m.icon}
                selected={method === m.id}
                onPress={() => update({ method: m.id })}
              />
            ))}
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
