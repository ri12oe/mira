import { AlertsCard } from "@/components/alerts-prompt";
import { AppText } from "@/components/app-test";
import { BottomSheet } from "@/components/bottom-sheet";
import { DemoSheet } from "@/components/demo-sheet";
import { Dot } from "@/components/dot";
import MessageIcon from "@/components/icons/MessageIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import { SelfCheckInCard } from "@/components/self-check-in-card";
import { SyncBanner } from "@/components/sync-banner";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Backup, useCaregiverSetup } from "@/context/caregiver-setup";
import { useAlerts } from "@/hooks/use-alerts";
import { useDemoAccount } from "@/hooks/use-demo-account";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { useTakerActivity } from "@/hooks/use-taker-activity";
import { checkInMyself } from "@/lib/check-ins";
import { backupConfirmations, openMessages } from "@/lib/invites";
import {
  REMINDERS_CARD_DISMISSED,
  readPreference,
  writePreference,
} from "@/lib/preferences";
import { avatarColors } from "@/utils/avatar-colors";
import { feelProblem, feelSuccess, feelTap } from "@/utils/haptics";
import { joinNames } from "@/utils/day-period";
import { localDateKey, localMinutes } from "@/utils/local-date";
import { nextCheckInLabel } from "@/utils/today-state";
import * as Linking from "expo-linking";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { Colors } from "@/constants/theme";
const INK = Colors.ink;
const SUBTITLE = Colors.slate;
const PRIMARY = Colors.indigo;
const BACKGROUND = Colors.canvas;
const BORDERCOLOR = Colors.border;
const MINT = Colors.mint;
const GREEN = Colors.mintInk;
const LILAC = Colors.lilac;
const SUN = Colors.sun;
const RISE = Colors.rust;
const HELP = Colors.danger;
const HELP_BG = Colors.alertBg3;
const HELP_BORDER = Colors.alertBorder;
const AMBER_BG = Colors.amberPale;
const AMBER_TEXT = Colors.amberInk2;

function HelpIcon() {
  return (
    <Svg width={22} height={22} viewBox="0 0 22 22" fill="none">
      <Circle cx={11} cy={11} r={8.5} stroke={HELP} strokeWidth={2} />
      <Path
        d="M11 6.5V11.5"
        stroke={HELP}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Circle cx={11} cy={15} r={1.2} fill={HELP} />
    </Svg>
  );
}

/**
 * The last "I'm okay" saved from this phone. Kept outside the screen, so
 * leaving Home before the server's copy has loaded doesn't bring the button
 * back for a moment. (Only ever set once the server has said it counted.)
 */
let lastTap: { takerId: string; day: string; minutes: number } | null = null;

export default function SelfHome() {
  const {
    yourFirstName,
    windowStart,
    windowEnd,
    days,
    paused,
    backups,
    timeZone,
    takerId,
    applyBackupConfirmations,
  } = useCaregiverSetup();

  // Who has said yes can change while the app is closed (a YES text, in
  // live mode), so check each time Home shows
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

  // The daily reminder is a push to this phone: a card until it's on (or "Not now")
  const reminders = useAlerts();
  const [remindersCardDismissed, setRemindersCardDismissed] = useState(
    () => readPreference(REMINDERS_CARD_DISMISSED) === "1",
  );
  const dismissRemindersCard = () => {
    writePreference(REMINDERS_CARD_DISMISSED, "1");
    setRemindersCardDismissed(true);
  };

  // Re-check the clock every 30 seconds so "late" and a new day show up on their own
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const todayKey = localDateKey(now, timeZone);

  // Today's check-in from the server (this week; refreshes live)
    const { activity, failed, reload, refresh } = useTakerActivity(takerId, timeZone, {
    kind: "week",
  });
  const pull = usePullToRefresh(refresh);
  // Demo accounts only: fast-forward today's check-in
  const isDemo = useDemoAccount();
  const [demoOpen, setDemoOpen] = useState(false);
  // Only the very first load (nothing remembered yet); if it fails, show the
  // button anyway: a tap still goes to the server, which knows best
  const loading = !activity && !failed;
  const today = activity?.checkIns.find((c) => c.local_date === todayKey);
  const savedMinutes = today?.responded_at
    ? localMinutes(new Date(today.responded_at), timeZone)
    : null;

  // The tap shows straight away; it's undone if the server couldn't save it
  const [tapped, setTapped] = useState<{ day: string; minutes: number } | null>(
    () => (lastTap?.takerId === takerId ? lastTap : null),
  );
  const [saving, setSaving] = useState(false);
  const [checkInProblem, setCheckInProblem] = useState<string | null>(null);
  // A check-in only counts for the day it was made
  const checkedInMinutes =
    savedMinutes ?? (tapped?.day === todayKey ? tapped.minutes : null);
  const late =
    checkedInMinutes === null &&
    !paused &&
    (today?.status === "missed" || localMinutes(now, timeZone) >= windowEnd);

  const checkInNow = async () => {
    if (saving) return;
    const at = new Date();
    const tap = {
      day: localDateKey(at, timeZone),
      minutes: localMinutes(at, timeZone),
    };
    setTapped(tap);
    setSaving(true);
    setCheckInProblem(null);
    feelTap();
    const result = await checkInMyself();
    setSaving(false);
    if (result === "recorded" || result === "already") {
      feelSuccess();
      lastTap = { takerId, ...tap };
      reload();
      return;
    }
    // Not counted: put the button back and say why, in plain words
    feelProblem();
    setTapped(null);
    setCheckInProblem(
      result === "notToday"
        ? "Today isn't one of your check-in days, so there's nothing to do. See you next time!"
        : result === "paused"
          ? "You're taking a break, so there's nothing to check in for. You can turn the break off in Settings."
          : result === "nothingOpen"
            ? "There's no check-in waiting right now."
            : result === "offline"
              ? "We couldn't save your check-in. Check that you're online, then tap I'm okay again."
              : "Something went wrong saving your check-in. Please tap I'm okay again.",
    );
  };

  const nextLabel = nextCheckInLabel(
    { paused, days, windowEnd: -1, timeZone },
    todayKey,
    now,
  );

  const [helpOpen, setHelpOpen] = useState(false);
  const [callProblem, setCallProblem] = useState<string | null>(null);
  // Only backups who said yes are told about a missed check-in
  const names = backups.filter((b) => b.confirmed).map((b) => b.name);

  const reach = (backup: Backup, how: "call" | "text") => {
    const dial = backup.phone.trim().replace(/[^\d+]/g, "");
    if (!/\d/.test(dial)) {
      setCallProblem(`We don't have a phone number for ${backup.name}.`);
      return;
    }
    setCallProblem(null);
    const opening =
      how === "call"
        ? Linking.openURL(`tel:${dial}`)
        : openMessages(
            dial,
            `Hi ${backup.name}, it's ${yourFirstName.trim() || "me"}. I need help. Please call me back.`,
          );
    opening.catch(() =>
      setCallProblem(
        `We couldn't open that. You can reach ${backup.name} at ${backup.phone}.`,
      ),
    );
  };
  const call = (backup: Backup) => reach(backup, "call");

  const hour = now.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const name = yourFirstName.trim();
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={pull.refreshing} onRefresh={pull.refresh} />
        }
      >
        <SyncBanner />
        {(reminders.status === "off" || reminders.status === "denied") &&
          !remindersCardDismissed && (
            <View style={styles.remindersCard}>
              <AlertsCard
                self
                status={reminders.status}
                busy={reminders.busy}
                problem={reminders.problem}
                onTurnOn={reminders.turnOn}
                onDismiss={dismissRemindersCard}
                name={yourFirstName}
              />
            </View>
          )}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <AppText style={styles.date}>{dateLabel}</AppText>
            <AppText style={styles.greeting}>
              {greeting}
              {name ? `, ${name}` : ""}
            </AppText>
          </View>
          {isDemo && (
            <Pressable
              style={styles.demoButton}
              onPress={() => setDemoOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Demo controls"
              accessibilityHint="Fast-forwards today's check-in for the demo"
            >
              <AppText style={styles.demoButtonText}>Demo</AppText>
            </Pressable>
          )}
          <Dot
            size={64}
            pose={checkedInMinutes !== null ? "cheer" : "wave"}
            label={null}
          />
        </View>

        <SelfCheckInCard
          windowStart={windowStart}
          windowEnd={windowEnd}
          checkedInMinutes={checkedInMinutes}
          late={late}
          told={names.length ? joinNames(names) : null}
          nextLabel={nextLabel}
          onCheckIn={checkInNow}
          paused={paused}
          onOpenSettings={() => router.replace("/selfSetting")}
          loading={loading && tapped === null}
        />
        {checkInProblem && (
          <AppText
            style={[styles.problem, styles.checkInProblem]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            {checkInProblem}
          </AppText>
        )}

        {/* Check-ins still run, but a miss would reach nobody yet */}
        {!paused && names.length === 0 && (
          <Pressable
            style={({ pressed }) => [styles.warning, pressed && styles.pressed]}
            onPress={() => router.navigate("/selfPeople")}
            accessibilityRole="button"
            accessibilityLabel="Nobody will be alerted until a backup says yes. Open My people."
          >
            <AppText style={styles.warningTitle}>
              Nobody will be alerted until a backup says yes
            </AppText>
            <AppText style={styles.warningBody}>
              {backups.length === 0
                ? "Add someone in My people, so they're told if you miss a check-in."
                : "Send your invite from My people, then tap “said yes” once they agree."}
            </AppText>
            <AppText style={styles.warningLink}>Open My people</AppText>
          </Pressable>
        )}

        {backups.length > 0 && (
          <View style={styles.people}>
            <AppText style={styles.sectionTitle}>My people</AppText>
            <View style={styles.peopleList}>
              {backups.map((backup, index) => (
                <View
                  key={backup.id}
                  style={[styles.person, index > 0 && styles.personDivider]}
                >
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: avatarColors(index).background },
                    ]}
                  >
                    <AppText
                      style={[
                        styles.avatarText,
                        { color: avatarColors(index).text },
                      ]}
                    >
                      {backup.name.charAt(0).toUpperCase()}
                    </AppText>
                  </View>
                  <View style={styles.personText}>
                    <AppText style={styles.personName}>{backup.name}</AppText>
                    <AppText style={styles.personRelationship}>
                      My {backup.relationship.toLowerCase()}
                    </AppText>
                  </View>
                  <Pressable
                    onPress={() => call(backup)}
                    accessibilityRole="button"
                    accessibilityLabel={`Call ${backup.name}`}
                    style={({ pressed }) => [
                      styles.callButton,
                      pressed && styles.pressed,
                    ]}
                  >
                    <PhoneIcon size={18} color={PRIMARY} />
                    <AppText style={styles.callText}>Call</AppText>
                  </Pressable>
                </View>
              ))}
            </View>
            {callProblem && (
              <AppText style={styles.problem} accessibilityRole="alert">
                {callProblem}
              </AppText>
            )}
          </View>
        )}

        <Pressable
          onPress={() => setHelpOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="I need help"
          style={({ pressed }) => [
            styles.helpButton,
            pressed && styles.pressed,
          ]}
        >
          <HelpIcon />
          <AppText style={styles.helpText}>I need help</AppText>
        </Pressable>
      </ScrollView>

      <BottomSheet
        visible={helpOpen}
        title="Who should we contact?"
        subtitle={
          backups.length > 0
            ? "Pick someone to call or text."
            : "Add someone you trust first, then you can reach them from here."
        }
        onClose={() => setHelpOpen(false)}
      >
        {backups.length > 0 ? (
          <View style={styles.helpList}>
            {backups.map((backup, index) => (
              <View key={backup.id} style={styles.helpRow}>
                <View
                  style={[
                    styles.avatar,
                    { backgroundColor: avatarColors(index).background },
                  ]}
                >
                  <AppText
                    style={[
                      styles.avatarText,
                      { color: avatarColors(index).text },
                    ]}
                  >
                    {backup.name.charAt(0).toUpperCase()}
                  </AppText>
                </View>
                <View style={styles.personText}>
                  <AppText style={styles.personName}>{backup.name}</AppText>
                  <AppText style={styles.personRelationship}>
                    My {backup.relationship.toLowerCase()}
                  </AppText>
                </View>
                <Pressable
                  style={({ pressed }) => [
                    styles.helpCall,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${backup.name}`}
                  onPress={() => {
                    setHelpOpen(false);
                    reach(backup, "call");
                  }}
                >
                  <PhoneIcon size={18} color={Colors.white} />
                  <AppText style={styles.helpCallText}>Call</AppText>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.helpText2,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Text ${backup.name}`}
                  onPress={() => {
                    setHelpOpen(false);
                    reach(backup, "text");
                  }}
                >
                  <MessageIcon size={18} color={RISE} />
                  <AppText style={styles.helpTextLabel}>Text</AppText>
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <Pressable
            style={({ pressed }) => [
              styles.sheetPrimary,
              pressed && styles.pressed,
            ]}
            accessibilityRole="button"
            onPress={() => {
              setHelpOpen(false);
              router.push("/selfSetup3");
            }}
          >
            <AppText style={styles.sheetPrimaryText}>Add someone</AppText>
          </Pressable>
        )}
        <Pressable
          style={styles.sheetCancel}
          accessibilityRole="button"
          onPress={() => setHelpOpen(false)}
        >
          <AppText style={styles.sheetCancelText}>Not now</AppText>
        </Pressable>
      </BottomSheet>
      {isDemo && (
        <DemoSheet
          visible={demoOpen}
          onClose={() => setDemoOpen(false)}
          takerId={takerId}
          name={yourFirstName}
          method="app"
          forSelf
          onChanged={reload}
        />
      )}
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
  scrollContent: {
    paddingBottom: 32,
  },
  header: {
    marginTop: 12,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  date: {
    color: SUBTITLE,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
  },
  greeting: {
    color: INK,
    fontFamily: FontFamily.bold,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  remindersCard: {
    marginTop: 8,
  },
  checkInProblem: {
    marginTop: 12,
  },
  warning: {
    marginTop: 16,
    padding: 16,
    gap: 6,
    borderRadius: 18,
    backgroundColor: AMBER_BG,
  },
  warningTitle: {
    color: AMBER_TEXT,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
    lineHeight: 23,
  },
  warningBody: {
    color: AMBER_TEXT,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  warningLink: {
    marginTop: 4,
    color: PRIMARY,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 15,
  },
  people: {
    marginTop: 24,
    gap: 10,
  },
  sectionTitle: {
    color: INK,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
  },
  peopleList: {
    borderRadius: 22,
    borderWidth: 1,
    borderColor: BORDERCOLOR,
    backgroundColor: Colors.white,
  },
  person: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  personDivider: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: MINT,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: GREEN,
    fontSize: 20,
    fontFamily: FigtreeFont.extraBold,
  },
  personText: {
    flex: 1,
    gap: 2,
  },
  personName: {
    color: INK,
    fontSize: 18,
    fontFamily: FigtreeFont.extraBold,
  },
  personRelationship: {
    color: SUBTITLE,
    fontSize: 15,
    fontFamily: FigtreeFont.medium,
  },
  callButton: {
    minHeight: 48,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 16,
    backgroundColor: LILAC,
  },
  callText: {
    color: PRIMARY,
    fontSize: 17,
    fontFamily: FigtreeFont.extraBold,
  },
  problem: {
    color: HELP,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 21,
  },
  helpButton: {
    marginTop: 24,
    height: 64,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: HELP_BORDER,
    backgroundColor: HELP_BG,
  },
  helpText: {
    color: HELP,
    fontSize: 18,
    fontFamily: FigtreeFont.extraBold,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  helpList: {
    gap: 10,
  },
  helpRow: {
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDERCOLOR,
    backgroundColor: Colors.white,
  },
  helpCall: {
    minHeight: 48,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 14,
    backgroundColor: HELP,
  },
  helpCallText: {
    color: Colors.white,
    fontSize: 16,
    fontFamily: FigtreeFont.extraBold,
  },
  helpText2: {
    minHeight: 48,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 14,
    backgroundColor: SUN,
  },
  helpTextLabel: {
    color: RISE,
    fontSize: 16,
    fontFamily: FigtreeFont.extraBold,
  },
  sheetPrimary: {
    height: 60,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 18,
    backgroundColor: PRIMARY,
  },
  sheetPrimaryText: {
    color: Colors.white,
    fontSize: 19,
    fontFamily: FigtreeFont.bold,
  },
  sheetCancel: {
    height: 52,
    justifyContent: "center",
    alignItems: "center",
  },
  sheetCancelText: {
    color: SUBTITLE,
    fontSize: 17,
    fontFamily: FigtreeFont.bold,
  },
  demoButton: {
    height: 48,
    paddingHorizontal: 16,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 16,
    backgroundColor: LILAC,
  },
  demoButtonText: {
    color: PRIMARY,
    fontFamily: FigtreeFont.bold,
    fontSize: 16,
  },
});
