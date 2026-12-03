import { AppText } from "@/components/app-test";
import { BackupSheet } from "@/components/backup-sheet";
import { SyncBanner } from "@/components/sync-banner";
import { SwipeToDelete } from "@/components/swipe-to-delete";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Backup, useCaregiverSetup } from "@/context/caregiver-setup";
import {
  backupConfirmations,
  backupInviteMessage,
  confirmBackup,
  manualInviteText,
  openMessages,
  sendBackupInvite,
} from "@/lib/invites";
import { avatarColors } from "@/utils/avatar-colors";
import { toE164 } from "@/utils/phone";
import * as Linking from "expo-linking";
import { randomUUID } from "expo-crypto";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
// Gesture Handler's ScrollView coordinates with the swipe gesture inside it
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import LockIcon from "@/components/icons/LockIcon";
import MessageIcon from "@/components/icons/MessageIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import PlusIcon from "@/components/icons/PlusIcon";

import { StatusPill } from "@/components/status-pill";
import { formatMinutes } from "@/components/extra-time-picker";
import { Colors, Shadows } from "@/constants/theme";
const PRIMARY = Colors.indigo;

export default function SelfPeople() {
  const { yourFirstName, backups, update, takerId, applyBackupConfirmations } =
    useCaregiverSetup();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingBackup, setEditingBackup] = useState<Backup | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** Good news, e.g. "Invite sent to Sam." */
  const [notice, setNotice] = useState<string | null>(null);
  /** The backup whose invite / "said yes" is being sent right now */
  const [busyId, setBusyId] = useState<string | null>(null);

  // Each time this screen shows, check who has said yes since (a YES text
  // to Mira, in live mode, can arrive at any time)
  useFocusEffect(
    useCallback(() => {
      let active = true;
      backupConfirmations(takerId).then((confirmed) => {
        if (active && confirmed) applyBackupConfirmations(confirmed);
      });
      return () => {
        active = false;
      };
    }, [takerId, applyBackupConfirmations]),
  );

  const say = (problemText: string | null, noticeText: string | null = null) => {
    setProblem(problemText);
    setNotice(noticeText);
  };

  const openSheet = (backup: Backup | null) => {
    setEditingBackup(backup);
    setSheetOpen(true);
  };

  const saveBackup = (data: Omit<Backup, "id">) => {
    update({
      backups: editingBackup
        ? backups.map((b) =>
            b.id !== editingBackup.id
              ? b
              : // A new number hasn't said yes to anything (the server agrees)
                {
                  ...b,
                  ...data,
                  confirmed: b.confirmed && toE164(b.phone) === toE164(data.phone),
                },
          )
        : [...backups, { id: randomUUID(), ...data, confirmed: false }],
    });
    setSheetOpen(false);
  };

  const deleteBackup = () => {
    if (!editingBackup) return;
    removeBackup(editingBackup.id);
    setSheetOpen(false);
  };

  const removeBackup = (id: string) => {
    update({ backups: backups.filter((b) => b.id !== id) });
  };

  /**
   * Records the invite on the server. Live mode: Mira texts it. Free mode:
   * Messages opens with it filled in, and the yes comes back to this phone.
   */
  const sendInvite = async (backup: Backup) => {
    if (busyId) return;
    setBusyId(backup.id);
    say(null);
    const message = backupInviteMessage(backup.name, yourFirstName);
    const { outcome, freeMode } = await sendBackupInvite(backup.id, randomUUID(), message);
    setBusyId(null);
    switch (outcome) {
      case "sent":
        if (!freeMode) {
          say(null, `Invite sent to ${backup.name}. We'll show it here when they say yes.`);
          return;
        }
        openMessages(toE164(backup.phone) ?? backup.phone, manualInviteText(message))
          .then(() =>
            say(null, `When ${backup.name} replies yes to you, tap "${backup.name} said yes".`),
          )
          .catch(() =>
            say(`We couldn't open Messages. Text ${backup.name} at ${backup.phone} and ask them to be your backup.`),
          );
        return;
      case "joined":
        applyBackupConfirmations({ [backup.id]: true });
        say(null, `${backup.name} has already said yes.`);
        return;
      case "tooMany":
        say("You've sent a lot of invites today. Please try again tomorrow.");
        return;
      case "notSaved":
        say(`We're still saving ${backup.name}. Please try again in a moment.`);
        return;
      case "offline":
        say("We couldn't reach Mira. Check that you're online, then try again.");
        return;
      default:
        say(`We couldn't send the invite to ${backup.name}. Please try again in a few minutes.`);
    }
  };

  /** Free mode: they replied yes to this phone's text */
  const markConfirmed = async (backup: Backup) => {
    if (busyId) return;
    setBusyId(backup.id);
    say(null);
    const result = await confirmBackup(backup.id);
    setBusyId(null);
    if (result === "joined") {
      applyBackupConfirmations({ [backup.id]: true });
      say(null, `${backup.name} will be told if you miss a check-in.`);
    } else if (result === "noInvite") {
      // Maybe they were confirmed elsewhere; otherwise an invite is needed first
      const confirmed = await backupConfirmations(takerId);
      if (confirmed) applyBackupConfirmations(confirmed);
      if (!confirmed?.[backup.id]) {
        say(`Send ${backup.name} the invite first, then tap this once they say yes.`);
      }
    } else if (result === "offline") {
      say("We couldn't reach Mira. Check that you're online, then try again.");
    } else {
      say("Something went wrong. Please try again.");
    }
  };

  const reach = (backup: Backup, action: "call" | "text") => {
    const number = backup.phone.trim().replace(/[^\d+]/g, "");
    if (!/\d/.test(number)) {
      setProblem(`We don't have a phone number for ${backup.name}.`);
      return;
    }
    say(null);
    const opening =
      action === "call"
        ? Linking.openURL(`tel:${number}`)
        : Linking.openURL(`sms:${number}`);
    opening.catch(() =>
      setProblem(`We couldn't open that. You can reach ${backup.name} at ${backup.phone}.`),
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <SyncBanner />
        <View style={styles.header}>
          <AppText style={styles.title} accessibilityRole="header">
            My people
          </AppText>
          <AppText style={styles.subtitle}>
            If you miss a check-in, Mira tells them in this order.
          </AppText>
        </View>

        {backups.map((backup, index) => {
          const isConnected = !!backup.confirmed;
          const busy = busyId === backup.id;
          const colors = avatarColors(index);
          return (
            <View key={backup.id} style={styles.cardShadow}>
              <View style={styles.cardClip}>
                <SwipeToDelete label={backup.name} onDelete={() => removeBackup(backup.id)}>
                  <View style={styles.card}>
              <Pressable
                onPress={() => openSheet(backup)}
                style={styles.cardTop}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${backup.name}`}
              >
                <View style={[styles.avatar, { backgroundColor: colors.background }]}>
                  <AppText style={[styles.avatarText, { color: colors.text }]}>
                    {backup.name.charAt(0).toUpperCase()}
                  </AppText>
                </View>
                <View style={styles.cardText}>
                  <AppText style={styles.name}>{backup.name}</AppText>
                  <AppText style={styles.subtext}>
                    {backup.relationship} ·{" "}
                    {index === 0 ? "first" : `${formatMinutes(backup.alertAfter).replace("minutes", "min")} later`}
                  </AppText>
                </View>
                <StatusPill
                  status={isConnected ? "okay" : "waiting"}
                  label={isConnected ? "Said yes" : "Not yet"}
                />
              </Pressable>

              {isConnected ? (
                <View style={styles.actions}>
                  <Pressable
                    onPress={() => reach(backup, "call")}
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${backup.name}`}
                    style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                  >
                    <PhoneIcon size={20} color={PRIMARY} />
                    <AppText style={styles.actionText}>Call</AppText>
                  </Pressable>
                  <Pressable
                    onPress={() => reach(backup, "text")}
                    accessibilityRole="button"
                    accessibilityLabel={`Text ${backup.name}`}
                    style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                  >
                    <MessageIcon size={20} color={PRIMARY} />
                    <AppText style={styles.actionText}>Text</AppText>
                  </Pressable>
                </View>
              ) : (
                <View style={styles.actions}>
                  {busy ? (
                    <ActivityIndicator color={PRIMARY} accessibilityLabel="Sending" />
                  ) : (
                    <>
                      <Pressable
                        onPress={() => sendInvite(backup)}
                        accessibilityRole="button"
                        accessibilityLabel={`Send the invite to ${backup.name}`}
                        style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                      >
                        <AppText style={styles.actionText}>Send invite</AppText>
                      </Pressable>
                      <Pressable
                        onPress={() => markConfirmed(backup)}
                        accessibilityRole="button"
                        accessibilityLabel={`${backup.name} said yes`}
                        style={({ pressed }) => [styles.action, styles.actionOutline, pressed && styles.pressed]}
                      >
                        <AppText style={styles.actionText} numberOfLines={1}>
                          {backup.name} said yes
                        </AppText>
                      </Pressable>
                    </>
                  )}
                </View>
              )}
                  </View>
                </SwipeToDelete>
              </View>
            </View>
          );
        })}

        {problem && (
          <AppText style={styles.problem} accessibilityRole="alert">
            {problem}
          </AppText>
        )}
        {notice && (
          <AppText style={styles.notice} accessibilityLiveRegion="polite">
            {notice}
          </AppText>
        )}

        <Pressable
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
          onPress={() => openSheet(null)}
          accessibilityRole="button"
          accessibilityLabel="Add someone"
        >
          <PlusIcon size={20} color={Colors.indigo} />
          <AppText style={styles.addButtonText}>Add someone</AppText>
        </Pressable>

        <View style={styles.privacy}>
          <LockIcon size={22} color={Colors.mintInk} />
          <AppText style={styles.privacyText}>
            They only see whether you checked in, and when. Nothing else.
          </AppText>
        </View>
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
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  header: {
    gap: 6,
    marginBottom: 4,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.7,
  },
  subtitle: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24,
  },
  // The shadow and the rounded clip are separate layers: clipping would cut the shadow off
  cardShadow: {
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  cardClip: {
    borderRadius: 24,
    overflow: "hidden",
  },
  card: {
    padding: 16,
    gap: 14,
    backgroundColor: Colors.white,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 20,
    fontFamily: FigtreeFont.extraBold,
  },
  cardText: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: Colors.ink,
    fontSize: 18,
    fontFamily: FigtreeFont.extraBold,
  },
  subtext: {
    color: Colors.slate,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FigtreeFont.medium,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  action: {
    flexGrow: 1,
    flexBasis: 120,
    minHeight: 50,
    paddingHorizontal: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    backgroundColor: Colors.lilac,
  },
  actionOutline: {
    backgroundColor: Colors.white,
    borderWidth: 1.5,
    borderColor: Colors.lilacLine,
  },
  actionText: {
    color: PRIMARY,
    fontSize: 16,
    fontFamily: FigtreeFont.extraBold,
  },
  problem: {
    color: Colors.alertDeep,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  notice: {
    color: Colors.mintInk,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  addButton: {
    minHeight: 58,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    borderRadius: 999,
    backgroundColor: Colors.lilac,
  },
  addButtonText: {
    color: PRIMARY,
    fontSize: 18,
    fontFamily: FigtreeFont.extraBold,
  },
  privacy: {
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 20,
    backgroundColor: Colors.mint,
  },
  privacyText: {
    flex: 1,
    color: Colors.mintInk,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
});
