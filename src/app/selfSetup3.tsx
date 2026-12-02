import { randomUUID } from "expo-crypto";
import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { BackupSheet } from "@/components/backup-sheet";
import PlusIcon from "@/components/icons/PlusIcon";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { StepProgress } from "@/components/step-progress";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { Backup, useCaregiverSetup } from "@/context/caregiver-setup";
import { joinNames } from "@/utils/day-period";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
// Gesture Handler's ScrollView coordinates with the sheet's drag gesture
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle } from "react-native-svg";

/**
 * Self setup step 3 (Figma redesign 28): who Mira tells if you miss a
 * check-in. Each person gets an invite after setup and is only alerted once
 * they say yes, so the card says "Invite next".
 */
export default function SelfSetup3() {
  const { backups, update } = useCaregiverSetup();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingBackup, setEditingBackup] = useState<Backup | null>(null);
  const [tried, setTried] = useState(false);
  const hasBackup = backups.length > 0;
  const names = hasBackup ? joinNames(backups.map((b) => b.name)) : "the people you add";

  const openBackup = (backup: Backup | null) => {
    setEditingBackup(backup);
    setSheetOpen(true);
  };
  const saveBackup = (data: Omit<Backup, "id">) => {
    update({
      backups: editingBackup
        ? backups.map((b) => (b.id === editingBackup.id ? { ...b, ...data } : b))
        : [...backups, { id: randomUUID(), ...data }],
    });
    setSheetOpen(false);
  };
  const deleteBackup = () => {
    if (!editingBackup) return;
    update({ backups: backups.filter((b) => b.id !== editingBackup.id) });
    setSheetOpen(false);
  };
  const next = () => {
    setTried(true);
    if (hasBackup) router.push("/selfSetup4");
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <BackButton />
        <StepProgress step={3} total={3} />
      </View>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Rise style={styles.intro}>
          <AppText style={styles.title} accessibilityRole="header">
            Who should we tell?
          </AppText>
          <AppText style={styles.subtitle}>
            Add at least one person you trust. They&apos;ll say yes first.
          </AppText>
        </Rise>
        <Rise delay={80}>
          <View style={styles.card}>
            <AppText style={styles.cardTitle}>If you miss a check-in</AppText>
            <Step text="Mira reminds you in the app" />
            <Step text={`Then Mira tells ${names}`} />
          </View>
        </Rise>
        <Rise delay={140} style={styles.people}>
          {backups.map((backup) => (
            <Pressable
              key={backup.id}
              onPress={() => openBackup(backup)}
              accessibilityRole="button"
              accessibilityLabel={`${backup.name}, ${backup.relationship}. Invite next. Edit`}
              style={({ pressed }) => [styles.person, pressed && styles.pressed]}
            >
              <View style={styles.avatar}>
                <AppText style={styles.avatarText}>{backup.name.charAt(0).toUpperCase()}</AppText>
              </View>
              <View style={styles.personText}>
                <AppText style={styles.personName}>{backup.name}</AppText>
                <AppText style={styles.personRelationship}>{backup.relationship}</AppText>
              </View>
              <View style={styles.pill}>
                <View style={styles.pillDot} />
                <AppText style={styles.pillText}>Invite next</AppText>
              </View>
            </Pressable>
          ))}
          <Pressable
            style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
            onPress={() => openBackup(null)}
            accessibilityRole="button"
            accessibilityLabel={hasBackup ? "Add another person" : "Add a person"}
          >
            <PlusIcon size={20} color={Colors.indigo} />
            <AppText style={styles.addButtonText}>{hasBackup ? "Add another person" : "Add a person"}</AppText>
          </Pressable>
          {tried && !hasBackup && (
            <AppText style={styles.error} accessibilityRole="alert">
              Add at least one person so someone knows if you miss a check-in.
            </AppText>
          )}
        </Rise>
        <View style={styles.spacer} />
        <PrimaryButton label="Continue" onPress={next} />
      </ScrollView>
      <BackupSheet
        self
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        recipientName="you"
        backup={editingBackup}
        onSave={saveBackup}
        onDelete={deleteBackup}
      />
    </SafeAreaView>
  );
}

function Step({ text }: { text: string }) {
  return (
    <View style={styles.step}>
      <Svg width={26} height={26} viewBox="0 0 26 26" fill="none">
        <Circle cx={13} cy={13} r={11.5} stroke={Colors.lilacLine} strokeWidth={2} strokeDasharray="3 3" />
      </Svg>
      <AppText style={styles.stepText}>{text}</AppText>
    </View>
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
    gap: 24,
  },
  intro: {
    gap: 10,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.7,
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
  cardTitle: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepText: {
    flex: 1,
    color: Colors.inkSoft,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 23,
  },
  people: {
    gap: 12,
  },
  person: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.sun,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: Colors.rust,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 19,
  },
  personText: {
    flex: 1,
    gap: 2,
  },
  personName: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 18,
  },
  personRelationship: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: Colors.lilac,
  },
  pillDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.indigo,
  },
  pillText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 14,
  },
  addButton: {
    minHeight: 58,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 999,
    backgroundColor: Colors.lilac,
  },
  addButtonText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 18,
  },
  error: {
    color: Colors.alertText,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 4,
  },
  pressed: {
    opacity: 0.85,
  },
});
