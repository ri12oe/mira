import { AlertsCard } from "@/components/alerts-prompt";
import { AppText } from "@/components/app-test";
import { BottomSheet } from "@/components/bottom-sheet";
import { Dot } from "@/components/dot";
import MessageIcon from "@/components/icons/MessageIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import { Rise } from "@/components/rise";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { useAlerts } from "@/hooks/use-alerts";
import { EASE_OUT, EASE_POP, useEntrance, useLoop } from "@/hooks/use-entrance";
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
import { joinNames, periodOf } from "@/utils/day-period";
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
import Svg, { Path } from "react-native-svg";

import { Colors } from "@/constants/theme";
const INK = Colors.ink;
const SUBTITLE = Colors.slate;
const PRIMARY = Colors.indigo;
const BACKGROUND = Colors.canvas;
const BORDER = Colors.border;
const LILAC = Colors.lilac;
const MINT = Colors.mint;
const SUN = Colors.sun;
const TEAL = Colors.teal;
const GREEN_TEXT = Colors.mintInk;
const AMBER_BG = Colors.amberPale;
const AMBER_TEXT = Colors.amberInk;
const HELP_BG = Colors.alertBg;
const HELP_BORDER = Colors.alert;
const HELP_TEXT = Colors.alertText;
const RISE_TEXT = Colors.rust;

const REFRESH_MS = 60 * 1000;

// The design's sizes: a 310px peach circle, a 264px lilac ring, a 216px button
const OUTER = 310;
const INNER = 264;
const BUTTON = 216;

function CheckMark({ size, color = Colors.white }: { size: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function PauseMark() {
  return (
    <Svg width={64} height={64} viewBox="0 0 20 20" fill="none">
      <Path
        d="M7.5 5.5V14.5M12.5 5.5V14.5"
        stroke={PRIMARY}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** The big "I'm okay": a peach circle that gently breathes, around the button */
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
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
      >
        <CheckMark size={56} />
        <AppText style={styles.buttonText}>I&apos;m okay</AppText>
      </Pressable>
    </View>
  );
}

/** After the tap: the button turns green with a check, and a ring ripples out */
function DoneCircle() {
  const pop = useEntrance({ duration: 550, easing: EASE_POP });
  const ripple = useEntrance({ duration: 1100, easing: EASE_OUT });
  return (
    <View style={styles.rings}>
      <View style={[styles.inner, { backgroundColor: MINT }]} />
      <Animated.View
        style={[
          styles.ripple,
          {
            opacity: ripple.interpolate({
              inputRange: [0, 1],
              outputRange: [0.6, 0],
            }),
            transform: [
              {
                scale: ripple.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, 1.5],
                }),
              },
            ],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.button,
          styles.buttonDone,
          {
            transform: [
              {
                scale: pop.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.9, 1],
                }),
              },
            ],
          },
        ]}
      >
        <CheckMark size={92} />
      </Animated.View>
    </View>
  );
}

/** A calm circle for "taking a break", "no check-in today" and "loading" */
function QuietCircle({
  children,
  color = LILAC,
}: {
  children: ReactNode;
  color?: string;
}) {
  return (
    <View style={styles.rings}>
      <View style={[styles.inner, { backgroundColor: color }]}>{children}</View>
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
      period: periodOf(r.windowStart),
    }))
    .find((n) => n.label);
  const nextText = next
    ? `${next.label === "Tomorrow" ? "tomorrow" : next.label} ${next.period}`
    : null;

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

  // ---- a self user's backup (nothing to check in)
  if (rows && !checksIn && backupFor) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={pull.refreshing}
              onRefresh={pull.refresh}
              tintColor={PRIMARY}
              colors={[PRIMARY]}
            />
          }
        >
          <View style={styles.top}>
            <Dot size={76} pose="cheer" label={null} />
            <AppText style={styles.date}>{dateLabel}</AppText>
            <AppText style={styles.heading} accessibilityRole="header">
              Thank you!
            </AppText>
          </View>
          <View style={styles.middle}>
            <QuietCircle color={MINT}>
              <CheckMark size={92} color={TEAL} />
            </QuietCircle>
            <AppText style={styles.caption}>
              You&apos;re {backupFor}&apos;s backup.
            </AppText>
            <AppText style={styles.captionSmall}>
              There&apos;s nothing else to do here. Mira only texts you if{" "}
              {backupFor} misses a check-in, and tells you when they&apos;re
              okay again.
            </AppText>
          </View>
          <SettingsLink />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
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
        {/* Dot, the date and the greeting */}
        <Rise style={styles.top}>
          <Dot size={76} pose={done ? "cheer" : "wave"} label={null} />
          <AppText style={styles.date}>{dateLabel}</AppText>
          <AppText style={styles.heading} accessibilityRole="header">
            {done
              ? `Thanks${name ? `, ${name}` : ""}!`
              : `${greeting}${name ? `, ${name}` : ""}`}
          </AppText>
        </Rise>

        {/* The big circle and the line under it */}
        <Rise delay={150} style={styles.middle}>
          {rows === null ? (
            failed ? (
              <QuietCircle>
                <AppText style={styles.quietText}>
                  Can&apos;t reach Mira
                </AppText>
              </QuietCircle>
            ) : (
              <QuietCircle>
                <ActivityIndicator size="large" color={PRIMARY} />
              </QuietCircle>
            )
          ) : done ? (
            <Rise>
              <DoneCircle />
            </Rise>
          ) : onBreak ? (
            <QuietCircle>
              <PauseMark />
            </QuietCircle>
          ) : dayOff ? (
            <QuietCircle color={AMBER_BG}>
              <AppText style={[styles.quietText, { color: AMBER_TEXT }]}>
                No check-in{"\n"}today
              </AppText>
            </QuietCircle>
          ) : (
            <OkayButton onPress={checkIn} busy={phase === "pressed"} />
          )}

          <AppText
            style={[styles.caption, phase === "pressed" && styles.captionBusy]}
            accessibilityLiveRegion="polite"
          >
            {rows === null
              ? failed
                ? "Check that you're online. We'll try again in a minute."
                : "Checking today…"
              : done
                ? `${told} can see you're okay today.`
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

          {done && nextText && (
            <Rise delay={150}>
              <View style={styles.nextPill}>
                <View style={styles.nextIcon}>
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
                    <Path
                      d="M12 7v5l3 2"
                      stroke={AMBER_TEXT}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                    />
                    <Path
                      d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"
                      stroke={AMBER_TEXT}
                      strokeWidth={2.2}
                    />
                  </Svg>
                </View>
                <AppText style={styles.nextText}>
                  Next check-in {nextText}
                </AppText>
              </View>
            </Rise>
          )}

          {problem && (
            <AppText style={styles.problem} accessibilityRole="alert">
              {problem}
            </AppText>
          )}
          {backupFor ? (
            <AppText style={styles.captionSmall}>
              You&apos;re also {backupFor}&apos;s backup.
            </AppText>
          ) : null}
        </Rise>

        {/* Reach someone: always here, also after checking in */}
        {checksIn && (
          <Rise delay={300} style={styles.bottom}>
            {firstCaregiver && (
              <Pressable
                style={({ pressed }) => [
                  styles.callButton,
                  pressed && styles.pressed,
                ]}
                onPress={() => call(firstCaregiver.caregiverPhone)}
                accessibilityRole="button"
                accessibilityLabel={`Call ${firstCaregiver.caregiverName}`}
              >
                <View style={styles.callIcon}>
                  <PhoneIcon size={18} color={PRIMARY} />
                </View>
                <AppText style={styles.callText} numberOfLines={1}>
                  Call {firstCaregiver.caregiverName.trim() || "family"}
                </AppText>
              </Pressable>
            )}
            <Pressable
              style={({ pressed }) => [
                styles.helpButton,
                pressed && styles.pressed,
              ]}
              onPress={() => setHelpOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="I need help"
            >
              <AppText style={styles.helpText}>I need help</AppText>
            </Pressable>
          </Rise>
        )}
        <Rise delay={450}>
          <SettingsLink />
        </Rise>
      </ScrollView>

      <BottomSheet
        visible={helpOpen}
        title="Who should we contact?"
        subtitle="Pick someone to call or text."
        onClose={() => setHelpOpen(false)}
      >
        <View style={styles.helpList}>
          {(rows ?? [])
            .filter((r) => r.caregiverPhone)
            .filter(
              (r, i, all) =>
                all.findIndex((o) => o.caregiverPhone === r.caregiverPhone) ===
                i,
            )
            .map((row) => (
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
                  style={({ pressed }) => [
                    styles.helpCall,
                    pressed && styles.pressed,
                  ]}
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
                  style={({ pressed }) => [
                    styles.helpMessage,
                    pressed && styles.pressed,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Text ${row.caregiverName}`}
                  onPress={() => {
                    setHelpOpen(false);
                    text(row);
                  }}
                >
                  <MessageIcon size={18} color={RISE_TEXT} />
                  <AppText style={styles.helpMessageText}>Text</AppText>
                </Pressable>
              </View>
            ))}
        </View>
        <Pressable
          style={styles.sheetCancel}
          accessibilityRole="button"
          onPress={() => setHelpOpen(false)}
        >
          <AppText style={styles.sheetCancelText}>Not now</AppText>
        </Pressable>
      </BottomSheet>
    </SafeAreaView>
  );
}

/** Quiet, at the very bottom: reminders, sign out, delete */
function SettingsLink() {
  return (
    <Pressable
      style={({ pressed }) => [styles.settings, pressed && styles.pressed]}
      onPress={() => router.push("/invitedSetting")}
      accessibilityRole="button"
      accessibilityLabel="Settings"
    >
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path
          d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
          stroke={SUBTITLE}
          strokeWidth={2}
        />
        <Path
          d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.32 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
          stroke={SUBTITLE}
          strokeWidth={2}
          strokeLinejoin="round"
        />
      </Svg>
      <AppText style={styles.settingsText}>Settings</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
    gap: 28,
  },
  top: {
    alignItems: "center",
    gap: 6,
  },
  date: {
    marginTop: 4,
    color: SUBTITLE,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 18,
  },
  heading: {
    color: INK,
    fontFamily: FontFamily.bold,
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -1,
    textAlign: "center",
  },
  middle: {
    alignItems: "center",
    gap: 20,
  },
  rings: {
    width: OUTER,
    height: OUTER,
    maxWidth: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  outer: {
    position: "absolute",
    width: OUTER,
    height: OUTER,
    borderRadius: OUTER / 2,
    backgroundColor: SUN,
  },
  inner: {
    position: "absolute",
    width: INNER,
    height: INNER,
    borderRadius: INNER / 2,
    backgroundColor: LILAC,
    justifyContent: "center",
    alignItems: "center",
  },
  button: {
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    backgroundColor: PRIMARY,
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    shadowColor: PRIMARY,
    shadowOpacity: 0.38,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 16 },
    elevation: 8,
  },
  buttonPressed: {
    transform: [{ scale: 0.93 }],
  },
  buttonDone: {
    backgroundColor: TEAL,
    shadowColor: TEAL,
  },
  buttonText: {
    color: Colors.white,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 36,
  },
  ripple: {
    position: "absolute",
    width: BUTTON,
    height: BUTTON,
    borderRadius: BUTTON / 2,
    borderWidth: 3,
    borderColor: TEAL,
  },
  quietText: {
    color: PRIMARY,
    fontFamily: FontFamily.bold,
    fontSize: 26,
    lineHeight: 30,
    textAlign: "center",
  },
  caption: {
    color: SUBTITLE,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 19,
    lineHeight: 27.5,
    textAlign: "center",
  },
  captionBusy: {
    color: GREEN_TEXT,
    fontFamily: FigtreeFont.bold,
  },
  captionSmall: {
    color: SUBTITLE,
    fontFamily: FigtreeFont.medium,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
  },
  nextPill: {
    paddingVertical: 12,
    paddingLeft: 12,
    paddingRight: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: Colors.white,
  },
  nextIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: AMBER_BG,
    justifyContent: "center",
    alignItems: "center",
  },
  nextText: {
    color: INK,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 17,
  },
  problem: {
    color: HELP_TEXT,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 23,
    textAlign: "center",
  },
  bottom: {
    marginTop: "auto",
    flexDirection: "row",
    gap: 12,
  },
  callButton: {
    flex: 1,
    height: 64,
    paddingHorizontal: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: Colors.white,
  },
  callIcon: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: LILAC,
    justifyContent: "center",
    alignItems: "center",
  },
  callText: {
    flexShrink: 1,
    color: INK,
    fontFamily: FigtreeFont.bold,
    fontSize: 18,
  },
  helpButton: {
    flex: 1,
    height: 64,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 20,
    borderWidth: 2,
    borderColor: HELP_BORDER,
    backgroundColor: HELP_BG,
  },
  helpText: {
    color: HELP_TEXT,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 18,
  },
  settings: {
    alignSelf: "center",
    minHeight: 48,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: Colors.white,
  },
  settingsText: {
    color: INK,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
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
    borderColor: BORDER,
    backgroundColor: Colors.white,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: LILAC,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: PRIMARY,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 18,
  },
  helpName: {
    flex: 1,
    color: INK,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
  helpCall: {
    minHeight: 48,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 14,
    backgroundColor: HELP_BORDER,
  },
  helpCallText: {
    color: Colors.white,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 16,
  },
  helpMessage: {
    minHeight: 48,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 14,
    backgroundColor: SUN,
  },
  helpMessageText: {
    color: RISE_TEXT,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 16,
  },
  sheetCancel: {
    height: 52,
    justifyContent: "center",
    alignItems: "center",
  },
  sheetCancelText: {
    color: SUBTITLE,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
});
