import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import HeartIcon from "@/components/icons/HeartIcon";
import LockIcon from "@/components/icons/LockIcon";
import MessageIcon from "@/components/icons/MessageIcon";
import UserIcon from "@/components/icons/UserIcon";
import { OptionCard } from "@/components/option-card";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { useScreenScale } from "@/hooks/use-screen-scale";
import { Href, router } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Choice = "caregiver" | "self" | "invited";

const NEXT: Record<Choice, Href> = {
  caregiver: "/caregiverSetup1",
  self: "/selfSetupindex",
  invited: "/invited",
};

/**
 * Who's using Mira (Figma redesign 02): pick one of three, then Continue.
 * The privacy promise sits here because this is where people decide to trust Mira.
 */
export default function WhoUsesMira() {
  const { space } = useScreenScale();
  const [choice, setChoice] = useState<Choice>("caregiver");

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={[styles.scrollContent, { gap: space(20) }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <BackButton style={{ marginTop: space(8) }} />
        <Rise style={styles.heading}>
          <AppText style={styles.title} accessibilityRole="header">
            Who&apos;s using Mira?
          </AppText>
          <AppText style={styles.subtitle}>Pick the one that fits you best.</AppText>
        </Rise>
        <Rise delay={120} style={styles.options}>
          <OptionCard
            title="I'm looking after someone"
            description="Set up daily check-ins for a parent or friend."
            icon={<HeartIcon size={24} color={Colors.indigo} />}
            selected={choice === "caregiver"}
            onPress={() => setChoice("caregiver")}
          />
          <OptionCard
            title="I'm checking in for myself"
            description="Let my people know I'm okay each day."
            icon={<UserIcon size={24} color={Colors.indigo} />}
            selected={choice === "self"}
            onPress={() => setChoice("self")}
          />
          <OptionCard
            title="Someone invited me"
            description="I got a text asking me to check in."
            icon={<MessageIcon size={24} color={Colors.indigo} />}
            selected={choice === "invited"}
            onPress={() => setChoice("invited")}
          />
        </Rise>
        <Rise delay={240} style={styles.privacy}>
          <LockIcon size={20} color={Colors.mintInk} />
          <AppText style={styles.privacyText}>
            Mira only shares whether a check-in happened, and when. Never messages or location.
          </AppText>
        </Rise>
        <View style={styles.spacer} />
        <PrimaryButton label="Continue" onPress={() => router.push(NEXT[choice])} />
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
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  heading: {
    gap: 8,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 35.2,
    letterSpacing: -0.7,
  },
  subtitle: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24.65,
  },
  options: {
    gap: 12,
  },
  privacy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 18,
    backgroundColor: Colors.mint,
  },
  privacyText: {
    flex: 1,
    color: Colors.mintInk,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  // Pushes Continue to the bottom on tall phones; collapses when the content needs the room
  spacer: {
    flexGrow: 1,
    minHeight: 8,
  },
});
