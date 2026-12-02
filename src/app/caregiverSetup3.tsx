import { AlertOrder } from "@/components/alert-order";
import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { BackupSheet } from "@/components/backup-sheet";
import { BottomSheet } from "@/components/bottom-sheet";
import { Chip } from "@/components/chip";
import { DotSays } from "@/components/dot-says";
import {
  ExtraTimePicker,
  formatMinutes,
  RECOMMENDED_EXTRA_MINUTES,
} from "@/components/extra-time-picker";
import AlertCircleIcon from "@/components/icons/AlertCircleIcon";
import { InviteEditorSheet, INVITE_SUFFIX } from "@/components/invite-editor-sheet";
import { InviteMessage } from "@/components/invite-message";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { StepProgress } from "@/components/step-progress";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { Backup, useCaregiverSetup } from "@/context/caregiver-setup";
import { defaultInviteMessage } from "@/lib/invites";
import { toE164 } from "@/utils/phone";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
// Gesture Handler's ScrollView coordinates with the drag/swipe gestures inside it
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

// The quick choices for the wait before alerts; anything else goes through "Other"
const WAIT_OPTIONS = [15, 30, 60];

/**
 * Setup step 3 (Figma redesign 18b): who gets alerted and in what order, how
 * long to wait first, and the invite text. Sending asks for the caregiver's
 * own code first (verifyCode), then the invite goes out.
 */
export default function CaregiverSetup3() {
  const {
    firstName,
    displayName,
    phone,
    yourFirstName,
    yourPhone,
    takerId,
    queueInvite,
    windowStart,
    windowEnd,
    extraMinutes,
    backups,
    update,
  } = useCaregiverSetup();
  const name = firstName.trim();
  const recipientName = name || "Caregiver";
  const [sheet, setSheet] = useState<null | "backup" | "editInvite" | "wait">(null);
  const [editingBackup, setEditingBackup] = useState<Backup | null>(null);

  const defaultInvite = defaultInviteMessage(firstName, yourFirstName);
  const [savedInvite, setSavedInvite] = useState<string | null>(null); // null = use the default
  const [badPhone, setBadPhone] = useState<null | "yours" | "theirs">(null);
  const isPreset = WAIT_OPTIONS.includes(extraMinutes);

  // Before the invite goes out, the caregiver confirms their own number with a texted code
  const sendInvite = () => {
    const e164 = toE164(yourPhone);
    if (!toE164(phone)) {
      setBadPhone("theirs");
      return;
    }
    if (!e164) {
      setBadPhone("yours");
      return;
    }
    setBadPhone(null);
    queueInvite(takerId, savedInvite ?? defaultInvite);
    router.push({ pathname: "/verifyCode", params: { phone: e164, context: "setup" } });
  };

  const openAddBackup = () => {
    setEditingBackup(null);
    setSheet("backup");
  };
  const openEditBackup = (backup: Backup) => {
    setEditingBackup(backup);
    setSheet("backup");
  };
  const saveBackup = (data: Omit<Backup, "id">) => {
    update({
      backups: editingBackup
        ? backups.map((b) => (b.id === editingBackup.id ? { ...b, ...data } : b))
        : [...backups, { id: randomUUID(), ...data }],
    });
    setSheet(null);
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
          <DotSays text="If a check-in is missed, I'll let people know." />
          <View style={styles.heading}>
            <AppText style={styles.title} accessibilityRole="header">
              Who should we alert?
            </AppText>
            <AppText style={styles.subtitle}>
              {name ? `If ${name} misses` : "If they miss"} a check-in, we&apos;ll reach out in this
              order.
            </AppText>
          </View>
        </Rise>

        <Rise delay={80}>
          <AlertOrder
            recipientName={recipientName}
            youName={yourFirstName}
            backups={backups}
            onChangeBackups={(next) => update({ backups: next })}
            onEditBackup={openEditBackup}
            onAddBackup={openAddBackup}
          />
        </Rise>

        <Rise delay={140} style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText style={styles.sectionLabel} accessibilityRole="header">
              Wait before alerting you
            </AppText>
            <AppText style={styles.sectionNote}>
              After the window ends, we send {name || "them"} a gentle reminder, then wait this long.
            </AppText>
          </View>
          <View style={styles.chips} accessibilityRole="radiogroup">
            {WAIT_OPTIONS.map((m) => (
              <Chip
                key={m}
                label={m === 60 ? "1 hour" : `${m} min`}
                accessibilityLabel={`${formatMinutes(m)}${m === RECOMMENDED_EXTRA_MINUTES ? ", recommended" : ""}`}
                selected={extraMinutes === m}
                onPress={() => update({ extraMinutes: m })}
              />
            ))}
            <Chip
              label={isPreset ? "Other" : formatMinutes(extraMinutes)}
              accessibilityLabel={isPreset ? "Choose another wait" : `${formatMinutes(extraMinutes)}, change`}
              selected={!isPreset}
              onPress={() => setSheet("wait")}
            />
          </View>
          {extraMinutes === RECOMMENDED_EXTRA_MINUTES && (
            <AppText style={styles.recommended}>30 minutes is what most families pick.</AppText>
          )}
        </Rise>

        <Rise delay={200}>
          <InviteMessage
            recipientName={name || "them"}
            phone={phone}
            message={`${savedInvite ?? defaultInvite} ${INVITE_SUFFIX}`}
            onEdit={() => setSheet("editInvite")}
          />
        </Rise>

        <View style={styles.spacer} />
        <View style={styles.footer}>
          {badPhone && (
            <View style={styles.problem} accessibilityRole="alert">
              <AlertCircleIcon size={20} color={Colors.alertText} />
              <AppText style={styles.problemText}>
                {badPhone === "yours" ? "Your" : name ? `${name}'s` : "Their"} phone number in step
                1 looks too short. Go back and enter all 10 digits.
              </AppText>
            </View>
          )}
          <PrimaryButton
            label={`Send invite to ${name || "them"}`}
            onPress={sendInvite}
            icon={
              <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
                <Path
                  d="M3.33337 10L16.6667 3.33337L11.6667 16.6667L9.16671 10.8334L3.33337 10Z"
                  stroke={Colors.indigo}
                  strokeWidth={1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
            }
          />
        </View>
      </ScrollView>

      <BackupSheet
        visible={sheet === "backup"}
        onClose={() => setSheet(null)}
        recipientName={displayName}
        backup={editingBackup}
        onSave={saveBackup}
      />
      <InviteEditorSheet
        visible={sheet === "editInvite"}
        onClose={() => setSheet(null)}
        recipientName={displayName}
        defaultInvite={defaultInvite}
        invite={savedInvite ?? defaultInvite}
        windowStart={windowStart}
        windowEnd={windowEnd}
        onSave={(text) => {
          setSavedInvite(text);
          setSheet(null);
        }}
      />
      <BottomSheet
        visible={sheet === "wait"}
        title="Wait before alerting you"
        subtitle="After the window ends, how long should we wait before alerting you?"
        onClose={() => setSheet(null)}
      >
        <ExtraTimePicker
          extraMinutes={extraMinutes}
          onChange={(m) => update({ extraMinutes: m })}
          windowEnd={windowEnd}
        />
        <PrimaryButton label="Save" arrow={false} onPress={() => setSheet(null)} />
      </BottomSheet>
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
  heading: {
    gap: 8,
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
  section: {
    gap: 12,
  },
  sectionHeader: {
    gap: 4,
  },
  sectionLabel: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 19,
    lineHeight: 24,
  },
  sectionNote: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  chips: {
    flexDirection: "row",
    gap: 8,
  },
  recommended: {
    color: Colors.mintText,
    fontFamily: FigtreeFont.bold,
    fontSize: 15,
    lineHeight: 20,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 4,
  },
  footer: {
    gap: 12,
  },
  problem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  problemText: {
    flex: 1,
    color: Colors.alertDeep,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 23,
  },
});
