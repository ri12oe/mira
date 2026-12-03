import { AlertsSheet } from "@/components/alerts-prompt";
import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { ConfirmSheet } from "@/components/confirm-sheet";
import BellIcon from "@/components/icons/BellIcon";
import ClockIcon from "@/components/icons/ClockIcon";
import LockIcon from "@/components/icons/LockIcon";
import PhoneSquareIcon from "@/components/icons/PhoneSquareIcon";
import { SettingsRow, SettingsSection, SettingsSwitch } from "@/components/settings-rows";
import { FigtreeFont } from "@/constants/fonts";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { AlertsStatus, useAlerts } from "@/hooks/use-alerts";
import { deleteAccount } from "@/lib/account";
import { signOut as signOutOfMira } from "@/lib/auth";
import { fetchMyInvitedDay, InvitedDayRow, rememberedInvitedDay } from "@/lib/invited";
import { REMINDER_SOUND, readPreference } from "@/lib/preferences";
import { forgetThisPhone, saveReminderSound } from "@/lib/push";
import { isBiggerText, setBiggerText } from "@/lib/text-size";
import { joinNames } from "@/utils/day-period";
import { formatTimeRange } from "@/utils/format-time-short";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors, Shadows } from "@/constants/theme";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** [0..6] → "Every day", [0..4] → "Weekdays", [0, 2] → "Mon, Wed" */
function daysLabel(days: number[]) {
  const sorted = [...days].sort((a, b) => a - b);
  const key = sorted.join(",");
  if (key === "0,1,2,3,4,5,6") return "Every day";
  if (key === "0,1,2,3,4") return "Weekdays";
  if (key === "5,6") return "Weekends";
  return sorted.map((d) => DAY_NAMES[d]).join(", ");
}

const HOW: Record<InvitedDayRow["method"], string> = {
  text: "Asks you by text",
  call: "Calls you",
  app: "Asks you in this app",
};

/** How the Reminders row reads */
const REMINDERS_VALUE: Record<AlertsStatus, string> = {
  checking: "…",
  on: "On",
  off: "Off",
  denied: "Blocked",
  needsBuild: "Off",
  unsupported: "Off",
};

/**
 * Settings for someone who was invited (Lin). Her check-ins belong to the
 * caregivers who set her up, so here she only sees them; what she can change
 * is about this phone (reminders, sound, text size) and her own account.
 */
export default function InvitedSetting() {
  const { reset, invitedBackupFor } = useCaregiverSetup();
  const [rows, setRows] = useState<InvitedDayRow[] | null>(rememberedInvitedDay);
  const [sheet, setSheet] = useState<null | "reminders">(null);
  const reminders = useAlerts();
  const [bigger, setBigger] = useState(isBiggerText);

  useFocusEffect(
    useCallback(() => {
      fetchMyInvitedDay()
        .then(setRows)
        .catch(() => {}); // the remembered day stays; Home says when Mira can't be reached
    }, []),
  );

  // ---- what to show
  const backupFor = joinNames(invitedBackupFor);
  const checksIn = (rows?.length ?? 0) > 0;
  const caregiverNames = [...new Set((rows ?? []).map((r) => r.caregiverName.trim()).filter(Boolean))];
  const told = joinNames(caregiverNames) || "your family";
  const usesApp = (rows ?? []).some((r) => r.method === "app" && !r.paused);
  const appNames = joinNames([
    ...new Set(
      (rows ?? [])
        .filter((r) => r.method === "app")
        .map((r) => r.caregiverName.trim())
        .filter(Boolean),
    ),
  ]);

  // ---- Reminder sound: shown at once; saved to this phone and the server
  // (it works while Mira is closed). If the server can't be told, it flips back.
  const [reminderSound, setReminderSound] = useState(() => readPreference(REMINDER_SOUND) !== "0");
  const [soundProblem, setSoundProblem] = useState<string | null>(null);
  const changeReminderSound = async (on: boolean) => {
    setReminderSound(on);
    setSoundProblem(null);
    const result = await saveReminderSound(on);
    if (result.ok) return;
    setReminderSound(!on);
    setSoundProblem(
      result.problem === "offline"
        ? "We couldn't reach Mira, so the reminder sound wasn't changed. Check that you're online, then try again."
        : "Something went wrong, so the reminder sound wasn't changed. Please try again.",
    );
  };

  // ---- account
  const signOut = async () => {
    // Stop reminders for this account arriving on this phone (needs to be signed in)
    await forgetThisPhone();
    await signOutOfMira();
    reset();
  };

  const [deleteSheet, setDeleteSheet] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteProblem, setDeleteProblem] = useState<string | null>(null);
  const confirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setDeleteProblem(null);
    const result = await deleteAccount();
    if (!result.ok) {
      setDeleting(false);
      setDeleteProblem(
        result.problem === "offline"
          ? "We couldn't reach Mira. Nothing was deleted. Check that you're online, then try again."
          : "Something went wrong and nothing was deleted. Please try again.",
      );
      return;
    }
    // Protected screens disappear, but old setup screens can remain in history.
    reset();
    router.dismissAll();
    router.replace("/");
  };

  // Only her own sign-in goes; say plainly what stays
  const consequences = [
    "You're signed out, and this phone stops reminding you.",
    ...(checksIn
      ? [`Your check-ins stay set up by ${told}, so they're still told if you don't check in.`]
      : []),
    ...(appNames ? [`We'll let ${appNames} know Mira can't ask you in this app any more.`] : []),
    ...(backupFor ? [`You stay ${backupFor}'s backup. Mira can still text you about them.`] : []),
    "You can come back any time: tap “Someone invited me” and sign in again.",
  ];

  const goBack = () => (router.canGoBack() ? router.back() : router.replace("/invitedHome"));
  const several = (rows?.length ?? 0) > 1;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <BackButton onPress={goBack} />
          <AppText style={styles.headerTitle} accessibilityRole="header">
            Settings
          </AppText>
        </View>

        {checksIn && (
          <SettingsSection title="Your check-ins">
            {(rows ?? []).map((row) => {
              const who = row.caregiverName.trim() || "Your family";
              const days = daysLabel(row.days);
              return (
                <View key={row.takerId} style={styles.group}>
                  <SettingsRow
                    icon={<PhoneSquareIcon size={22} color={Colors.indigo} />}
                    label={`${who} asks you`}
                    value={row.paused ? "On a break" : HOW[row.method]}
                  />
                  {!row.paused && (
                    <SettingsRow
                      icon={<ClockIcon size={22} color={Colors.indigo} />}
                      label={several ? `Your time with ${who}` : "Your time"}
                      value={
                        days === "Every day"
                          ? formatTimeRange(row.windowStart, row.windowEnd)
                          : `${formatTimeRange(row.windowStart, row.windowEnd)}, ${days}`
                      }
                    />
                  )}
                </View>
              );
            })}
            <AppText style={styles.note}>
              {told} set these up. Ask {told} if you&apos;d like them changed.
            </AppText>
          </SettingsSection>
        )}

        {!checksIn && backupFor ? (
          <SettingsSection title="You're a backup">
            <View style={styles.noteCard}>
              <AppText style={styles.noteCardText}>
                You&apos;re {backupFor}&apos;s backup. Mira only texts you if {backupFor} misses a check-in.
              </AppText>
            </View>
          </SettingsSection>
        ) : null}

        {/* Reminders only matter if someone asks her in the app */}
        {usesApp && (
          <SettingsSection title="Reminders">
            <SettingsRow
              icon={<BellIcon size={22} color={Colors.indigo} />}
              label="Reminders"
              value={REMINDERS_VALUE[reminders.status]}
              onPress={() => setSheet("reminders")}
            />
            <SettingsSwitch
              label="Reminder sound"
              hint="Play a sound with it."
              value={reminderSound}
              onValueChange={changeReminderSound}
            />
            {soundProblem && (
              <AppText style={styles.problem} accessibilityRole="alert">
                {soundProblem}
              </AppText>
            )}
          </SettingsSection>
        )}

        <SettingsSection title="Easier to use">
          <SettingsSwitch
            label="Bigger text"
            hint="Makes words easier to read."
            value={bigger}
            onValueChange={(value) => {
              setBigger(value);
              setBiggerText(value);
            }}
          />
        </SettingsSection>

        {/* The privacy promise, in her words */}
        <View style={styles.privacy}>
          <LockIcon size={20} color={Colors.teal} strokeWidth={1.9} />
          <AppText style={styles.privacyText}>
            {checksIn
              ? `${told} only see${caregiverNames.length > 1 ? "" : "s"} whether you checked in, and when. Never your messages or where you are.`
              : `Mira only tells you whether ${backupFor || "they"} checked in. Never their messages or where they are.`}
          </AppText>
        </View>

        <View style={styles.links}>
          <Pressable
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
            onPress={signOut}
            accessibilityRole="button"
          >
            <AppText style={styles.signOutText}>Sign out</AppText>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.link, pressed && styles.pressed]}
            onPress={() => {
              setDeleteProblem(null);
              setDeleteSheet(true);
            }}
            accessibilityRole="button"
            accessibilityHint="Asks you to confirm twice"
          >
            <AppText style={styles.deleteText}>Delete my account</AppText>
          </Pressable>
        </View>
      </ScrollView>

      <ConfirmSheet
        visible={deleteSheet}
        title="Delete your account?"
        consequences={consequences}
        confirmLabel="Delete my account"
        secondStep={{
          question: "This can't be undone. Are you sure?",
          confirmLabel: "Yes, delete my account",
        }}
        busy={deleting}
        problem={deleteProblem}
        onConfirm={confirmDelete}
        onClose={() => setDeleteSheet(false)}
      />

      <AlertsSheet
        self
        visible={sheet === "reminders"}
        onClose={() => setSheet(null)}
        status={reminders.status}
        busy={reminders.busy}
        problem={reminders.problem}
        onTurnOn={reminders.turnOn}
        name=""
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
    gap: 20,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  headerTitle: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 19,
  },
  group: {
    gap: 10,
  },
  note: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  noteCard: {
    padding: 16,
    borderRadius: 22,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  noteCardText: {
    color: Colors.ink,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  privacy: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 20,
    backgroundColor: Colors.mint,
  },
  privacyText: {
    flex: 1,
    color: Colors.ink,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  problem: {
    color: Colors.alertText,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 21,
  },
  links: {
    marginTop: "auto",
    paddingTop: 12,
    gap: 4,
  },
  link: {
    alignSelf: "center",
    minHeight: 48,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  signOutText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
  deleteText: {
    color: Colors.alertText,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.7,
  },
});
