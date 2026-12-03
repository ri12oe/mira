import { AlertsSheet } from "@/components/alerts-prompt";
import { AppText } from "@/components/app-test";
import BellIcon from "@/components/icons/BellIcon";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { deleteAccount } from "@/lib/account";
import { AlertsStatus, useAlerts } from "@/hooks/use-alerts";
import { BottomSheet } from "@/components/bottom-sheet";
import HeartIcon from "@/components/icons/HeartIcon";
import ClockIcon from "@/components/icons/ClockIcon";
import PhoneSquareIcon from "@/components/icons/PhoneSquareIcon";
import { PrimaryButton } from "@/components/primary-button";
import { SettingsRow, SettingsSection, SettingsSwitch } from "@/components/settings-rows";
import { SyncBanner } from "@/components/sync-banner";
import { SingleTimePicker } from "@/components/time-window-picker";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { signOut as signOutOfMira } from "@/lib/auth";
import { REMINDER_SOUND, readPreference } from "@/lib/preferences";
import { forgetThisPhone, saveReminderSound } from "@/lib/push";
import { isBiggerText, setBiggerText } from "@/lib/text-size";
import { windowEndFor } from "@/utils/day-period";
import { formatTime } from "@/utils/format-time";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Colors } from "@/constants/theme";

/** How the Reminders row reads */
const REMINDERS_VALUE: Record<AlertsStatus, string> = {
  checking: "…",
  on: "On",
  off: "Off",
  denied: "Blocked",
  needsBuild: "Off",
  unsupported: "Off",
};

export default function SelfSetting() {
  const { windowStart, paused, update, reset } = useCaregiverSetup();
  const [sheet, setSheet] = useState<null | "time" | "reminders">(null);
  const reminders = useAlerts();
  const [bigger, setBigger] = useState(isBiggerText);
  const [reminderSound, setReminderSound] = useState(
    () => readPreference(REMINDER_SOUND) !== "0",
  );
  const [soundProblem, setSoundProblem] = useState<string | null>(null);
  // Shown at once; saved to this phone and the server (works while Mira is
  // closed). If the server can't be told, it flips back and says so.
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

  const setTime = (value: number) =>
    update({ windowStart: value, windowEnd: windowEndFor(value) });

  // "Delete my account": a sheet that lists what's deleted, then a second tap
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

  // Signed-in screens are protected in _layout.tsx, so once the session is
  // gone the router goes back to Welcome by itself
  const signOut = async () => {
    // Stop reminders for this account arriving on this phone (needs to be signed in)
    await forgetThisPhone();
    await signOutOfMira();
    reset();
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <AppText style={styles.title} accessibilityRole="header">
          Settings
        </AppText>
        <SyncBanner />

        <SettingsSection title="My check-in">
          <SettingsRow
            icon={<ClockIcon size={22} color={Colors.indigo} />}
            label="Time"
            value={`Around ${formatTime(windowStart)}`}
            onPress={() => setSheet("time")}
          />
          {/* Self users check in with the app (see selfSetup1), so nothing to pick */}
          <SettingsRow
            icon={<PhoneSquareIcon size={22} color={Colors.indigo} />}
            label="How I check in"
            value="This app"
          />
          <SettingsSwitch
            label="Take a break"
            hint="No check-ins, and nobody is alerted, until you turn it off."
            value={paused}
            onValueChange={(value) => update({ paused: value })}
          />
        </SettingsSection>

        <SettingsSection title="Reminders">
          {/* The daily "Time to check in" push to this phone */}
          <SettingsRow
            icon={<BellIcon size={22} color={Colors.indigo} />}
            label="Reminders"
            value={REMINDERS_VALUE[reminders.status]}
            onPress={() => setSheet("reminders")}
          />
          <SettingsSwitch
            label="Reminder sound"
            hint="Play a sound with the reminder."
            value={reminderSound}
            onValueChange={changeReminderSound}
          />
          {soundProblem && (
            <AppText style={styles.problem} accessibilityRole="alert">
              {soundProblem}
            </AppText>
          )}
        </SettingsSection>

        <SettingsSection title="Easier to use">
          <SettingsSwitch
            label="Bigger text"
            hint="Makes words in Mira easier to read."
            value={bigger}
            onValueChange={(value) => {
              setBigger(value);
              setBiggerText(value);
            }}
          />
        </SettingsSection>

        <SettingsSection title="Account">
          <SettingsRow
            icon={<HeartIcon size={22} color={Colors.indigo} />}
            label="Help"
            onPress={() => router.push("/selfHelp")}
          />
        </SettingsSection>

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
      </ScrollView>

      <BottomSheet
        visible={sheet === "time"}
        title="What time?"
        subtitle="We'll ask you to check in around this time each day."
        onClose={() => setSheet(null)}
      >
        <SingleTimePicker value={windowStart} onChange={setTime} />
        <PrimaryButton label="Save" arrow={false} onPress={() => setSheet(null)} />
      </BottomSheet>

      <ConfirmSheet
        visible={deleteSheet}
        title="Delete your account?"
        consequences={[
          "Mira stops asking you to check in.",
          "Your backups won't be told anything anymore, and invites waiting for them stop working.",
          "All your check-in history is deleted.",
          "Reminders stop on this phone.",
        ]}
        confirmLabel="Delete my account"
        secondStep={{
          question: "This can't be undone. Are you sure?",
          confirmLabel: "Yes, delete everything",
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
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8,
  },
  problem: {
    color: Colors.alertText,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 21,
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
