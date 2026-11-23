import { randomUUID } from "expo-crypto";
import { AppText } from "@/components/app-test";
import { AlertOrder } from "@/components/alert-order";
import { BackButton } from "@/components/back-button";
import { BackupSheet } from "@/components/backup-sheet";
import { InviteEditorSheet, INVITE_SUFFIX } from "@/components/invite-editor-sheet";
import { InviteMessage } from "@/components/invite-message";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import {
  Backup,
  useCaregiverSetup,
} from "@/context/caregiver-setup";
import { router } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  View,
} from "react-native";
// Gesture Handler's ScrollView coordinates with the drag/swipe gestures inside it
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import { StepProgress } from "@/components/step-progress";
import { defaultInviteMessage } from "@/lib/invites";
import { toE164 } from "@/utils/phone";
import Svg, { Path } from "react-native-svg";
import { Colors } from "@/constants/theme";
const INK = Colors.ink;
const SUBTITLE = Colors.slate;
const PRIMARY = Colors.indigo;
const BACKGROUND = Colors.canvas;

export default function CaregiverSetup3() {
  const {
    firstName,
    method,
    displayName,
    phone,
    yourFirstName,
    yourPhone,
    takerId,
    queueInvite,
    windowStart,
    windowEnd,
    backups,
    update,
  } = useCaregiverSetup();
  const recipientName = firstName.trim() || "Caregiver";
  const [sheet, setSheet] = useState<null | "backup" | "editInvite">(null);
  const [editingBackup, setEditingBackup] = useState<Backup | null>(null);

  const defaultInvite = defaultInviteMessage(firstName, yourFirstName);
  const [savedInvite, setSavedInvite] = useState<string | null>(null); // null = use the default
  const [badPhone, setBadPhone] = useState<null | "yours" | "theirs">(null);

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
    router.push({
      pathname: "/verifyCode",
      params: { phone: e164, context: "setup" },
    });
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
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <BackButton />
          <StepProgress step={3} total={3} />
        </View>
        <View style={styles.callout}>
          <AppText style={styles.calloutText}>Who should we alert?</AppText>
          <AppText style={styles.calloutSubtext}>
            If {recipientName} misses a check-in, we&apos;ll reach out in this
            order.
          </AppText>
        </View>
        <AlertOrder
          style={styles.alertOrder}
          recipientName={recipientName}
          method={method}
          backups={backups}
          onChangeBackups={(next) => update({ backups: next })}
          onEditBackup={openEditBackup}
          onAddBackup={openAddBackup}
        />
        <InviteMessage
          style={styles.invites}
          recipientName={displayName}
          phone={phone}
          message={`${savedInvite ?? defaultInvite} ${INVITE_SUFFIX}`}
          onEdit={() => setSheet("editInvite")}
        />
        <View style={styles.buttons}>
          {badPhone && (
            <AppText style={styles.problemText} accessibilityRole="alert">
              {badPhone === "yours"
                ? "Your"
                : firstName.trim()
                  ? `${firstName.trim()}'s`
                  : "Their"}{" "}
              phone
              number in step 1 looks too short. Go back and enter all 10 digits.
            </AppText>
          )}
          <Pressable
            style={({ pressed }) => [
              styles.nextButton,
              pressed && styles.pressed,
            ]}
            accessibilityLabel={`Send invite to ${displayName}`}
            accessibilityRole="button"
            onPress={sendInvite}
          >
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
              <Path
                d="M3.33337 10L16.6667 3.33337L11.6667 16.6667L9.16671 10.8334L3.33337 10Z"
                stroke="white"
                strokeWidth={1.83333}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <AppText style={styles.nextButtonText}>Send invite to {displayName}</AppText>
          </Pressable>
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
  header: {
    flexDirection: "row",
    gap: 16,
    alignSelf: "stretch",
    alignItems: "center",
    marginTop: 36,
  },
  callout: {
    alignSelf: "stretch",
    marginTop: 24,
    gap: 8,
    flexDirection: "column",
    alignItems: "flex-start",
  },
  calloutText: {
    color: INK,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 35.2,
    letterSpacing: -0.7,
  },
  calloutSubtext: {
    color: SUBTITLE,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24.65,
  },
  alertOrder: {
    marginTop: 22,
  },

  invites: {
    marginTop: 22,
  },
  buttons: {
    marginTop: 49,
    gap: 12,
  },
  problemText: {
    color: Colors.alertDeep,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 23,
  },
  nextButton: {
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "stretch",
    flexShrink: 0,
    borderRadius: 18,
    backgroundColor: PRIMARY,
    flexDirection: "row",
    gap: 10,
  },
  nextButtonText: {
    color: Colors.white,
    fontFamily: FigtreeFont.bold,
    fontSize: 19,
    lineHeight: 22.8,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.4,
  },
});
