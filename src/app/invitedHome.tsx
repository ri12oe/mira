import { AlertsCard } from "@/components/alerts-prompt";
import { AppText } from "@/components/app-test";
import { BottomSheet } from "@/components/bottom-sheet";
import { Dot } from "@/components/dot";
import MessageIcon from "@/components/icons/MessageIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import { Rise } from "@/components/rise";
import { SecondaryButton } from "@/components/secondary-button";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { useAlerts } from "@/hooks/use-alerts";
import { useLoop } from "@/hooks/use-entrance";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import {
  checkInAsInvited,
  fetchMyInvitedDay,
  InvitedDayRow,
  rememberedInvitedDay,
} from "@/lib/invited";
import { openMessages } from "@/lib/invites";
import {
  readPreference,
  REMINDERS_CARD_DISMISSED,
  writePreference,
} from "@/lib/preferences";
import { joinNames } from "@/utils/day-period";
import { formatTime } from "@/utils/format-time";
import { formatTimeRange } from "@/utils/format-time-short";
import { feelProblem, feelSuccess, feelTap } from "@/utils/haptics";
import { dayIndex, localDateKey, localMinutes } from "@/utils/local-date";
import { nextCheckInLabel } from "@/utils/today-state";
import * as Linking from "expo-linking";
import { router, useFocusEffect } from "expo-router";
import { ReactNode, useCallback, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

const REFRESH_MS = 60 * 1000;

// The design's sizes (Figma redesign 10): a 250px peach circle, a 210px ring, a 164px button
const OUTER = 250;
const INNER = 210;
const BUTTON = 164;

/** The big "I'm okay": Dot's peach, in circles that gently breathe */
function OkayButton({ onPress, busy }: { onPress: () => void; busy: boolean }) {
  const breathe = useLoop({ duration: 2800 });
  const scale = breathe.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.05, 1],
  });
  return (
    <View style={styles.rings}>
      <Animated.View style={[styles.outer, { transform: [{ scale }] }]} />
      <View style={styles.inner} />
      <Pressable
        onPress={onPress}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel="I'm okay. Check in for today."
        accessibilityState={{ busy }}
        style={({ pressed }) => [styles.button, (pressed || busy) && styles.buttonPressed]}
      >
        {busy ? (
          <ActivityIndicator size="large" color={Colors.ink} />
        ) : (
          <AppText style={styles.buttonText}>I&apos;m okay</AppText>
        )}
      </Pressable>
    </View>
  );
}

/** A calm circle for "taking a break", "no check-in today" and "loading" */
function QuietCircle({ children, color = Colors.lilac }: { children: ReactNode; color?: string }) {
  return (
    <View style={styles.rings}>
      <View style={[styles.inner, styles.quiet, { backgroundColor: color }]}>{children}</View>
    </View>
  );
}

/** Round white gear, top right: reminders, sign out, delete */
function SettingsButton() {
  return (
    <Pressable
      style={({ pressed }) => [styles.gear, pressed && styles.pressed]}
      onPress={() => router.push("/invitedSetting")}
      accessibilityRole="button"
      accessibilityLabel="Settings"
    >
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={3.2} stroke={Colors.ink} strokeWidth={2} />
        <Path
          d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"
          stroke={Colors.ink}
          strokeWidth={2}
          strokeLinecap="round"
        />
      </Svg>
    </Pressable>
  );
}

function DashedStep({ text }: { text: string }) {
  return (
    <View style={styles.step}>
      <Svg width={26} height={26} viewBox="0 0 26 26" fill="none">
        <Circle cx={13} cy={13} r={11.5} stroke={Colors.lilacLine} strokeWidth={2} strokeDasharray="3 3" />
      </Svg>
      <AppText style={styles.stepText}>{text}</AppText>
    </View>
  );
}

/**
 * Home for someone who was invited (Lin): the CheckIn design. One "I'm okay"
 * tells every caregiver who set her up. Also the screen for a self user's
 * backup who joined from "Someone invited me" (nothing to check in).
 */
export default function InvitedHome() {
  const { invitedBackupFor } = useCaregiverSetup();
  const [rows, setRows] = useState<InvitedDayRow[] | null>(
    rememberedInvitedDay,
  );
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  /** "pressed": the tap shows at once, before the server answers */
  const [phase, setPhase] = useState<"idle" | "pressed" | "done">("idle");
  /** The day of the last tap here ("Thanks" is only for that day) */
  const [tappedDay, setTappedDay] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  // The daily ask is a push to this phone (if a caregiver chose "Mira app"):
  // a card until reminders are on, or "Not now"
  const reminders = useAlerts();
  const [remindersCardDismissed, setRemindersCardDismissed] = useState(
    () => readPreference(REMINDERS_CARD_DISMISSED) === "1",
  );
  const dismissRemindersCard = () => {
    writePreference(REMINDERS_CARD_DISMISSED, "1");
    setRemindersCardDismissed(true);
  };

  const load = useCallback(async () => {
    try {
      setRows(await fetchMyInvitedDay());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  // Fresh each time Home shows, and once a minute while it's open
  // Pull down to reload (load already resolves once the new day is in)
  const pull = usePullToRefresh(load);
  useFocusEffect(
    useCallback(() => {
      load();
      const timer = setInterval(() => {
        setNow(new Date());
        load();
      }, REFRESH_MS);
      return () => clearInterval(timer);
    }, [load]),
  );

  // ---- what to show
  const backupFor = joinNames(invitedBackupFor);
  const checksIn = (rows?.length ?? 0) > 0;
  const timeZone =
    rows?.[0]?.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const name = rows?.[0]?.firstName.trim() ?? "";
  const caregiverNames = [
    ...new Set((rows ?? []).map((r) => r.caregiverName.trim()).filter(Boolean)),
  ];
  const told = joinNames(caregiverNames) || "your family";
  const active = (rows ?? []).filter((r) => !r.paused);
  // Texts and calls reach her anyway; only "Mira app" needs this phone
  const showRemindersCard =
    active.some((r) => r.method === "app") &&
    (reminders.status === "off" || reminders.status === "denied") &&
    !remindersCardDismissed;
  const todayKey = localDateKey(now, timeZone);
  const isToday = (r: InvitedDayRow) => r.days.includes(dayIndex(todayKey));
  const done =
    (phase === "done" && tappedDay === todayKey) ||
    (rows ?? []).some((r) => !!r.respondedAt);
  const onBreak = checksIn && active.length === 0;
  const dayOff = checksIn && !onBreak && !done && !active.some(isToday);
  const hour = Math.floor(localMinutes(now, timeZone) / 60);
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone,
  });

  // The next check-in among the caregivers still checking in
  const next = active
    .map((r) => ({
      label: nextCheckInLabel(
        { paused: false, days: r.days, windowEnd: -1, timeZone: r.timeZone },
        todayKey,
        now,
      ),
      range: formatTimeRange(r.windowStart, r.windowEnd),
    }))
    .find((n) => n.label);
  const nextText = next ? `${next.label}, ${next.range}` : null;
  // Today's window, for "Open until 10:00 AM"
  const todayRow = active.find(isToday);

  const firstCaregiver = (rows ?? []).find((r) => r.caregiverPhone);

  // ---- actions
  const checkIn = async () => {
    if (phase !== "idle") return;
    setProblem(null);
    setPhase("pressed");
    feelTap();
    const started = Date.now();
    const result = await checkInAsInvited();
    if (result === "recorded" || result === "already") {
      // Let the press be seen for a moment, then say thanks
      setTappedDay(todayKey);
      setTimeout(
        () => {
          setPhase("done");
          feelSuccess();
        },
        Math.max(0, 900 - (Date.now() - started)),
      );
      load();
      return;
    }
    feelProblem();
    setPhase("idle");
    setProblem(
      result === "notToday"
        ? "Today isn't a check-in day, so there's nothing to do. See you next time!"
        : result === "paused"
          ? "Check-ins are turned off for now, so there's nothing to do."
          : result === "nothingOpen"
            ? "There's no check-in waiting right now."
            : result === "offline"
              ? "We couldn't let them know. Check that you're online, then tap I'm okay again."
              : "Something went wrong. Please tap I'm okay again.",
    );
  };

  const call = (phone: string | null) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() =>
      setProblem(`We couldn't start the call. You can call ${phone}.`),
    );
  };
  const text = (row: InvitedDayRow) => {
    if (!row.caregiverPhone) return;
    openMessages(
      row.caregiverPhone,
      `Hi ${row.caregiverName.trim() || "there"}, it's ${name || "me"}. I need help. Please call me back.`,
    ).catch(() =>
      setProblem(
        `We couldn't open Messages. You can text ${row.caregiverPhone}.`,
      ),
    );
  };

  const helpRows = (rows ?? [])
    .filter((r) => r.caregiverPhone)
    .filter((r, i, all) => all.findIndex((o) => o.caregiverPhone === r.caregiverPhone) === i);

  // "Call Jordan" and "I need help": always there, also after checking in
  const reachButtons = checksIn && (
    <View style={styles.actions}>
      {firstCaregiver && (
        <Pressable
          style={({ pressed }) => [styles.callButton, pressed && styles.pressed]}
          onPress={() => call(firstCaregiver.caregiverPhone)}
          accessibilityRole="button"
          accessibilityLabel={`Call ${firstCaregiver.caregiverName}`}
        >
          <AppText style={styles.callText} numberOfLines={1}>
            Call {firstCaregiver.caregiverName.trim() || "family"}
          </AppText>
        </Pressable>
      )}
      <Pressable
        style={({ pressed }) => [styles.helpButton, pressed && styles.pressed]}
        onPress={() => setHelpOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="I need help"
      >
        <AppText style={styles.helpText}>I need help</AppText>
      </Pressable>
    </View>
  );

  const helpSheet = (
    <BottomSheet
      visible={helpOpen}
      title="Who should we contact?"
      subtitle="Pick someone to call or text."
      onClose={() => setHelpOpen(false)}
    >
      <View style={styles.helpList}>
        {helpRows.map((row) => (
          <View key={row.takerId} style={styles.helpRow}>
            <View style={styles.avatar}>
              <AppText style={styles.avatarText}>
                {(row.caregiverName.trim() || "?").charAt(0).toUpperCase()}
              </AppText>
            </View>
            <AppText style={styles.helpName} numberOfLines={1}>
              {row.caregiverName.trim() || "Family"}
            </AppText>
            <Pressable
              style={({ pressed }) => [styles.helpCall, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Call ${row.caregiverName}`}
              onPress={() => {
                setHelpOpen(false);
                call(row.caregiverPhone);
              }}
            >
              <PhoneIcon size={18} color={Colors.white} />
              <AppText style={styles.helpCallText}>Call</AppText>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.helpMessage, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`Text ${row.caregiverName}`}
              onPress={() => {
                setHelpOpen(false);
                text(row);
              }}
            >
              <MessageIcon size={18} color={Colors.indigo} />
              <AppText style={styles.helpMessageText}>Text</AppText>
            </Pressable>
          </View>
        ))}
      </View>
      <SecondaryButton label="Not now" onPress={() => setHelpOpen(false)} />
    </BottomSheet>
  );

  const refresh = (
    <RefreshControl
      refreshing={pull.refreshing}
      onRefresh={pull.refresh}
      tintColor={Colors.indigo}
      colors={[Colors.indigo]}
    />
  );

  // ---- a self user's backup (nothing to check in): Figma redesign 36
  if (rows && !checksIn && backupFor) {
    return (
      <SafeAreaView style={[styles.container, styles.mint]}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={refresh}>
          <View style={styles.gearRow}>
            <SettingsButton />
          </View>
          <Rise style={styles.celebrate}>
            <Dot size={148} pose="cheer" ringColor={Colors.teal} fillColor={Colors.white} label={null} />
            <AppText style={styles.mintTitle} accessibilityRole="header">
              You&apos;re {backupFor}&apos;s backup
            </AppText>
            <AppText style={styles.mintLine}>Thank you. There&apos;s nothing to do day to day.</AppText>
          </Rise>
          <Rise delay={200}>
            <View style={styles.card}>
              <AppText style={styles.cardTitle}>If {backupFor} misses a check-in</AppText>
              <DashedStep text="Mira lets you know" />
              <DashedStep text={`You check on ${backupFor}`} />
              <DashedStep text={`When ${backupFor} checks in, Mira tells you "all clear"`} />
            </View>
          </Rise>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // ---- checked in: "Thanks, Mo!" (Figma redesign 11)
  if (done) {
    return (
      <SafeAreaView style={[styles.container, styles.mint]}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={refresh}>
          <View style={styles.gearRow}>
            <SettingsButton />
          </View>
          <Rise style={styles.celebrate}>
            <Dot size={168} pose="cheer" ringColor={Colors.teal} fillColor={Colors.white} label={null} />
            <AppText style={styles.mintTitle} accessibilityRole="alert">
              Thanks{name ? `, ${name}` : ""}!
            </AppText>
            <AppText style={styles.mintLine}>{told} knows you&apos;re okay today.</AppText>
            {backupFor ? (
              <AppText style={styles.mintSmall}>You&apos;re also {backupFor}&apos;s backup.</AppText>
            ) : null}
          </Rise>
          <View style={styles.spacer} />
          <Rise delay={250} style={styles.bottom}>
            {nextText && (
              <View style={styles.nextCard}>
                <AppText style={styles.nextLabel}>NEXT CHECK-IN</AppText>
                <AppText style={styles.nextValue}>{nextText}</AppText>
              </View>
            )}
            {reachButtons}
          </Rise>
        </ScrollView>
        {helpSheet}
      </SafeAreaView>
    );
  }

  // ---- "I'm okay" (Figma redesign 10), or a quiet day
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={refresh}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <AppText style={styles.date}>{dateLabel}</AppText>
            <AppText style={styles.greeting} accessibilityRole="header">
              {greeting}
              {name ? `, ${name}` : ""}
            </AppText>
          </View>
          <SettingsButton />
        </View>
        {showRemindersCard && (
          <AlertsCard
            self
            status={reminders.status}
            busy={reminders.busy}
            problem={reminders.problem}
            onTurnOn={reminders.turnOn}
            onDismiss={dismissRemindersCard}
            name={name}
          />
        )}

        <Rise delay={100} style={styles.middle}>
          {rows === null ? (
            <QuietCircle>
              {failed ? (
                <AppText style={styles.quietText}>Can&apos;t reach Mira</AppText>
              ) : (
                <ActivityIndicator size="large" color={Colors.indigo} />
              )}
            </QuietCircle>
          ) : onBreak ? (
            <QuietCircle>
              <Svg width={64} height={64} viewBox="0 0 20 20" fill="none">
                <Path d="M7.5 5.5V14.5M12.5 5.5V14.5" stroke={Colors.indigo} strokeWidth={2.2} strokeLinecap="round" />
              </Svg>
            </QuietCircle>
          ) : dayOff ? (
            <QuietCircle color={Colors.amberPale}>
              <AppText style={[styles.quietText, { color: Colors.amberInk2 }]}>No check-in{"\n"}today</AppText>
            </QuietCircle>
          ) : (
            <OkayButton onPress={checkIn} busy={phase === "pressed"} />
          )}

          <AppText style={styles.caption} accessibilityLiveRegion="polite">
            {rows === null
              ? failed
                ? "Check that you're online. We'll try again in a minute."
                : "Checking today…"
              : onBreak
                ? `You're taking a break. ${told} turned off check-ins for now.`
                : dayOff
                  ? nextText
                    ? `Your next check-in is ${nextText}.`
                    : "There's no check-in today."
                  : phase === "pressed"
                    ? `Letting ${told} know…`
                    : `Tap once to let ${told} know.`}
          </AppText>
          {todayRow && !onBreak && !dayOff && rows !== null && (
            <View style={styles.openPill}>
              <View style={styles.openDot} />
              <AppText style={styles.openText}>Open until {formatTime(todayRow.windowEnd)}</AppText>
            </View>
          )}
          {problem && (
            <AppText style={styles.problem} accessibilityRole="alert">
              {problem}
            </AppText>
          )}
          {backupFor ? (
            <AppText style={styles.captionSmall}>You&apos;re also {backupFor}&apos;s backup.</AppText>
          ) : null}
        </Rise>
        <View style={styles.spacer} />
        {reachButtons}
      </ScrollView>
      {helpSheet}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  mint: {
    backgroundColor: Colors.mint,
  },
  content: {
    flexGrow: 1,
    gap: 20,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  date: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
  },
  greeting: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 33,
    letterSpacing: -0.6,
  },
  gearRow: {
    alignItems: "flex-end",
  },
  gear: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.white,
    alignItems: "center",
    justifyContent: "center",
    ...Shadows.card,
  },
  middle: {
    alignItems: "center",
    gap: 16,
    marginTop: 24,
  },
  rings: {
    width: OUTER,
    height: OUTER,
    alignItems: "center",
    justifyContent: "center",
  },
  outer: {
    position: "absolute",
    width: OUTER,
    height: OUTER,
    borderRadius: OUTER / 2,
    backgroundColor: Colors.sun,
  },
  inner: {
    position: "absolute",
    width: INNER,
    height: INNER,
    borderRadius: INNER / 2,
    backgroundColor: "rgba(255, 159, 107, 0.35)",
  },
  quiet: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    backgroundColor: Colors.dotOrange,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: Colors.orange,
    shadowOpacity: 0.3,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  buttonPressed: {
    transform: [{ scale: 0.94 }],
  },
  buttonText: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  quietText: {
    color: Colors.indigo,
    fontFamily: FontFamily.bold,
    fontSize: 22,
    lineHeight: 28,
    textAlign: "center",
  },
  caption: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 18,
    lineHeight: 25,
    textAlign: "center",
  },
  captionSmall: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
  },
  openPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: Colors.lilac,
  },
  openDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.indigo,
  },
  openText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 15,
  },
  problem: {
    color: Colors.alertDeep,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
  },
  spacer: {
    flexGrow: 1,
    minHeight: 8,
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  callButton: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 60,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
  },
  callText: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 18,
  },
  helpButton: {
    flexGrow: 1,
    flexBasis: 140,
    minHeight: 60,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: Colors.alert,
  },
  helpText: {
    color: Colors.white,
    fontFamily: FigtreeFont.bold,
    fontSize: 18,
  },
  celebrate: {
    alignItems: "center",
    gap: 10,
    marginTop: 16,
  },
  mintTitle: {
    marginTop: 12,
    color: Colors.mintDeep,
    fontFamily: FontFamily.bold,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.9,
    textAlign: "center",
  },
  mintLine: {
    color: Colors.mintInk,
    fontFamily: FigtreeFont.medium,
    fontSize: 18,
    lineHeight: 25,
    textAlign: "center",
  },
  mintSmall: {
    color: Colors.mintInk,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
    textAlign: "center",
  },
  bottom: {
    gap: 12,
  },
  nextCard: {
    gap: 4,
    padding: 18,
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  nextLabel: {
    color: Colors.slate,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 14,
    letterSpacing: 0.8,
  },
  nextValue: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 19,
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
  helpList: {
    gap: 12,
  },
  helpRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.lilac,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 19,
  },
  helpName: {
    flex: 1,
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 18,
  },
  helpCall: {
    minHeight: 48,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    backgroundColor: Colors.indigo,
  },
  helpCallText: {
    color: Colors.white,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 16,
  },
  helpMessage: {
    minHeight: 48,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    backgroundColor: Colors.lilac,
  },
  helpMessageText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 16,
  },
  pressed: {
    opacity: 0.85,
  },
});
