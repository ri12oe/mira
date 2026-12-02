import { AppText } from "@/components/app-test";
import { CloseButton } from "@/components/close-button";
import BellIcon from "@/components/icons/BellIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import { PrimaryButton } from "@/components/primary-button";
import { SecondaryButton } from "@/components/secondary-button";
import { WaitingHero, WaitingOutcome } from "@/components/waiting-hero";
import { FigtreeFont } from "@/constants/fonts";
import { CheckInMethod, useCaregiverSetup } from "@/context/caregiver-setup";
import { useCheckInNow } from "@/hooks/use-check-in-now";
import { cancelCheckInNow } from "@/lib/check-ins";
import { router, useLocalSearchParams } from "expo-router";
import { ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, Alert, AppState, Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { Colors, Shadows } from "@/constants/theme";

const CHANNEL_TO_METHOD: Record<string, CheckInMethod> = { sms: "text", call: "call", push: "app" };

/** A time from the database, on this phone's clock: "12:11 PM" */
const clock = (iso: string | number) =>
  new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

/**
 * "Waiting for Lin": follows one Check in now, live. Counts down to the alert,
 * then shows how it ended: Lin checked in, you were alerted, or you cancelled.
 */
export default function Waiting() {
  const { displayName, phone: primaryPhone, people } = useCaregiverSetup();
  const params = useLocalSearchParams<{ checkInId?: string; personId?: string }>();
  const person = people.find((p) => p.id === params.personId);
  const name = person?.firstName.trim() || displayName;
  const phone = person?.phone ?? primaryPhone;
  const { checkIn, loaded } = useCheckInNow(params.checkInId);
  const [now, setNow] = useState(Date.now);
  const [cancelling, setCancelling] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // The countdown ticks every second (and catches up when the app comes back)
  useEffect(() => {
    const updateTime = () => setNow(Date.now());
    const interval = setInterval(updateTime, 1000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") updateTime();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  const goHome = () => router.dismissTo("/caregiverHome");

  const callPerson = () => {
    const dial = phone.replace(/[^\d+]/g, "");
    Linking.openURL(`tel:${dial}`).catch(() =>
      Alert.alert("Unable to make a call", `Could not open the phone app. You can call ${name} at ${phone}.`),
    );
  };

  const cancel = async () => {
    if (!params.checkInId || cancelling) return;
    setCancelling(true);
    setProblem(null);
    try {
      await cancelCheckInNow(params.checkInId);
      goHome();
    } catch {
      setCancelling(false);
      setProblem("We couldn't cancel it. Check that you're online, then try again.");
    }
  };


  if (!params.checkInId || (loaded && !checkIn)) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <AppText style={styles.title} accessibilityRole="alert">
            We couldn&apos;t find this check-in.
          </AppText>
          <PrimaryButton label="Back to home" onPress={goHome} />
        </View>
      </SafeAreaView>
    );
  }

  if (!checkIn) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={[styles.centered, styles.loading]}>
          <ActivityIndicator color={Colors.indigo} />
          <AppText style={styles.stepText}>Loading the check-in…</AppText>
        </View>
      </SafeAreaView>
    );
  }


  const { row, sends } = checkIn;
  const prompt = sends.find((s) => s.purpose === "check_in_prompt");
  const method = CHANNEL_TO_METHOD[prompt?.channel ?? "sms"];
  const sentAt = new Date(row.window_starts_at).getTime();
  const deadline = new Date(row.alert_at).getTime();
  const duration = Math.max(1, deadline - sentAt);
  const yourAlert = sends.find((s) => s.purpose === "caregiver_alert");

  const outcome: WaitingOutcome =
    row.status === "on_time" || row.status === "late"
      ? "checkedIn"
      : row.status === "missed"
        ? "alerted"
        : row.status === "skipped"
          ? "cancelled"
          : "waiting";
  const endedAt =
    outcome === "checkedIn" && row.responded_at
      ? clock(row.responded_at)
      : outcome === "alerted"
        ? clock(yourAlert?.created_at ?? row.alert_at)
        : undefined;

  const remainingSeconds = Math.ceil(Math.max(0, deadline - now) / 1000);
  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = String(remainingSeconds % 60).padStart(2, "0");
  const countdown = hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
  const remainingFraction = Math.min(1, Math.max(0, (deadline - now) / duration));
  const sentLabel = clock(sentAt);
  const deadlineLabel = clock(deadline);
  const pillText =
    outcome === "checkedIn"
      ? `${name} checked in`
      : outcome === "alerted"
        ? "You were alerted"
        : outcome === "cancelled"
          ? "Cancelled"
          : remainingSeconds === 0
            ? "Alerting you now…"
            : method === "text"
              ? "Waiting for a reply"
              : "Waiting for confirmation";
  const sentStep = method === "text" ? `Text sent to ${name}` : method === "call" ? `Call to ${name}` : `Asked ${name} in the app`;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <CloseButton onPress={goHome} label="Close and go home" />
          <AppText style={styles.topBarText} accessibilityLiveRegion="polite">
            {pillText}
          </AppText>
        </View>
        <WaitingHero
          name={name}
          sentAt={sentLabel}
          method={method}
          outcome={outcome}
          endedAt={endedAt}
          countdown={countdown}
          remainingFraction={remainingFraction}
        />
        <View style={styles.card}>
          <Step icon={<DoneIcon />} time={sentLabel} text={sentStep} />
          <View style={styles.stepLine} />
          {outcome === "checkedIn" && <Step icon={<DoneIcon />} time={endedAt} text={`${name} checked in`} />}
          {outcome === "alerted" && (
            <Step
              icon={
                <View style={styles.alertIcon}>
                  <BellIcon size={16} color={Colors.white} />
                </View>
              }
              time={endedAt}
              text="Mira alerted you"
            />
          )}
          {outcome === "cancelled" && <Step icon={<LaterIcon />} text="Cancelled. Nobody was alerted" />}
          {outcome === "waiting" && (
            <Step icon={<LaterIcon />} time={deadlineLabel} text={`You'll be alerted if ${name} hasn't answered`} muted />
          )}
        </View>
        <Pressable
          style={({ pressed }) => [styles.callRow, pressed && styles.pressed]}
          onPress={callPerson}
          accessibilityRole="button"
          accessibilityLabel={`Call ${name} yourself`}
        >
          <PhoneIcon size={20} color={Colors.indigo} />
          <AppText style={styles.callText}>Call {name} yourself</AppText>
        </Pressable>
        <View style={styles.actions}>
          {problem && (
            <AppText style={styles.problemText} accessibilityRole="alert">
              {problem}
            </AppText>
          )}
          {outcome === "waiting" ? (
            <View style={styles.actionRow}>
              <SecondaryButton
                label={cancelling ? "Cancelling…" : "Cancel"}
                onPress={cancel}
                disabled={cancelling}
                accessibilityHint="Stops this check-in. Nobody will be alerted."
                style={styles.half}
              />
              <Pressable
                onPress={goHome}
                accessibilityRole="button"
                accessibilityLabel="Back to home"
                accessibilityHint="The check-in keeps going"
                style={({ pressed }) => [styles.half, styles.lilacButton, pressed && styles.pressed]}
              >
                <AppText style={styles.lilacButtonText}>Back to home</AppText>
              </Pressable>
            </View>
          ) : (
            <PrimaryButton label="Back to home" onPress={goHome} />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Step({ icon, time, text, muted = false }: { icon: ReactNode; time?: string; text: string; muted?: boolean }) {
  return (
    <View style={styles.step}>
      {icon}
      <AppText style={[styles.stepText, muted && styles.stepMuted]}>
        {time ? <AppText style={styles.stepTime}>{time} · </AppText> : null}
        {text}
      </AppText>
    </View>
  );
}

function DoneIcon() {
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
      <Circle cx={14} cy={14} r={14} fill={Colors.teal} />
      <Path d="m8.5 14.5 3.5 3.5 7.5-8" stroke={Colors.white} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

function LaterIcon() {
  return (
    <Svg width={28} height={28} viewBox="0 0 28 28" fill="none">
      <Circle cx={14} cy={14} r={12.5} fill={Colors.white} stroke={Colors.lilacLine} strokeWidth={2} strokeDasharray="3 3" />
    </Svg>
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
    gap: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    gap: 24,
    padding: 24,
  },
  loading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  title: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 22,
    lineHeight: 28,
    textAlign: "center",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  topBarText: {
    flex: 1,
    color: Colors.slate,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
  },
  card: {
    padding: 18,
    gap: 4,
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  step: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    minHeight: 36,
  },
  stepLine: {
    width: 2,
    height: 14,
    marginLeft: 13,
    borderRadius: 1,
    backgroundColor: Colors.lilacLine2,
  },
  stepText: {
    flex: 1,
    color: Colors.ink,
    fontSize: 17,
    lineHeight: 23,
    fontFamily: FigtreeFont.bold,
  },
  stepMuted: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
  },
  stepTime: {
    color: Colors.slate,
    fontSize: 17,
    lineHeight: 23,
    fontFamily: FigtreeFont.semiBold,
  },
  alertIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.orange,
    alignItems: "center",
    justifyContent: "center",
  },
  callRow: {
    flexDirection: "row",
    alignSelf: "center",
    alignItems: "center",
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 16,
  },
  callText: {
    color: Colors.indigo,
    fontSize: 17,
    fontFamily: FigtreeFont.extraBold,
  },
  actions: {
    marginTop: "auto",
    gap: 12,
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  half: {
    flexGrow: 1,
    flexBasis: 140,
  },
  lilacButton: {
    minHeight: 60,
    paddingHorizontal: 20,
    borderRadius: 999,
    backgroundColor: Colors.lilac,
    alignItems: "center",
    justifyContent: "center",
  },
  lilacButtonText: {
    color: Colors.indigo,
    fontSize: 18,
    fontFamily: FigtreeFont.bold,
  },
  problemText: {
    color: Colors.alertDeep,
    fontSize: 16,
    lineHeight: 23,
    fontFamily: FigtreeFont.semiBold,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
