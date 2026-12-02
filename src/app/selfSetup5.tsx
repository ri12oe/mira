import { AllSetHero } from "@/components/all-set-hero";
import { AlertsCard } from "@/components/alerts-prompt";
import { AppText } from "@/components/app-test";
import { useAlerts } from "@/hooks/use-alerts";
import { Rise } from "@/components/rise";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { CheckInMethod, useCaregiverSetup } from "@/context/caregiver-setup";
import { backupInviteMessage, sendBackupInvite } from "@/lib/invites";
import { joinNames, periodOf } from "@/utils/day-period";
import { formatTime } from "@/utils/format-time";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { PrimaryButton } from "@/components/primary-button";
import { SafeAreaView } from "react-native-safe-area-context";
import AfternoonIcon from "@/components/icons/AfternoonIcon";
import EveningIcon from "@/components/icons/EveningIcon";
import MorningIcon from "@/components/icons/MorningIcon";

import { Colors, Shadows } from "@/constants/theme";

const PERIOD_ICON = {
  morning: { bg: Colors.sun, Icon: MorningIcon },
  afternoon: { bg: Colors.amberPale, Icon: AfternoonIcon },
  evening: { bg: Colors.lilac, Icon: EveningIcon },
};

const METHOD_PHRASE: Record<CheckInMethod, string> = {
  text: "by text",
  call: "by phone call",
  app: "in the app",
};

/**
 * - sending: recording the invites
 * - sent: Mira texted them (live mode)
 * - freeMode: recorded, but Mira can't text yet, so they invite them from My people
 * - failed: at least one couldn't be recorded (they can send it from My people)
 */
type InviteState = "sending" | "sent" | "freeMode" | "failed";

const PILL: Record<InviteState, string> = {
  sending: "Sending…",
  sent: "Invite sent",
  freeMode: "Invite ready",
  failed: "Not sent yet",
};

export default function SelfSetup5() {
  const { yourFirstName, windowStart, method, backups } = useCaregiverSetup();
  const name = yourFirstName.trim();
  const { bg, Icon } = PERIOD_ICON[periodOf(windowStart)];
  const names = backups.map((b) => b.name);
  const told = joinNames(names) || "Your backup";
  const [inviteState, setInviteState] = useState<InviteState>("sending");
  // The daily "Time to check in" is a push to this phone: ask here, now
  // that they're signed in (the phone's own prompt only shows on the tap)
  const reminders = useAlerts();

  // Setup is saved by now (the code screen waited for it), so the backups
  // exist on the server. Invite each one once; the ref stops React's
  // dev-mode double run from inviting twice.
  const invited = useRef(false);
  useEffect(() => {
    if (invited.current) return;
    invited.current = true;
    (async () => {
      const results = await Promise.all(
        backups
          .filter((b) => !b.confirmed)
          .map((b) =>
            sendBackupInvite(b.id, randomUUID(), backupInviteMessage(b.name, yourFirstName)),
          ),
      );
      if (results.some((r) => r.outcome !== "sent" && r.outcome !== "joined")) {
        setInviteState("failed");
      } else {
        setInviteState(results.some((r) => r.freeMode) ? "freeMode" : "sent");
      }
    })();
  }, [backups, yourFirstName]);

  const many = names.length > 1;
  const note =
    inviteState === "freeMode"
      ? `Mira can't send texts yet, so invite ${many ? "them" : told} yourself: in My people, tap Send invite. Once they say yes, tap "said yes".`
      : inviteState === "failed"
        ? "We couldn't send the invite yet. You can send it from My people."
        : `${told} ${many ? "get" : "gets"} a text asking them to say yes. We'll let you know when they do.`;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <AllSetHero />
        </View>
        {/* The hero animates itself; these rise in after it */}
        <Rise delay={1000}>
          <View style={styles.header}>
            <AppText style={styles.headerText}>
              You&apos;re all set{name ? `, ${name}` : ""}
            </AppText>
            <AppText style={styles.subHeaderText}>
              Your daily check-in starts tomorrow.
            </AppText>
          </View>
        </Rise>
        <Rise delay={1150}>
          <View style={styles.summary}>
            <View style={[styles.row, styles.rowDivider]}>
              <View style={[styles.icon, { backgroundColor: bg }]}>
                <Icon size={22} />
              </View>
              <View style={styles.rowText}>
                <AppText style={styles.rowLabel}>Each day</AppText>
                <AppText style={styles.rowValue}>
                  Around {formatTime(windowStart)}, {METHOD_PHRASE[method]}
                </AppText>
              </View>
            </View>
            <View style={styles.row}>
              <View style={[styles.icon, { backgroundColor: Colors.mint }]}>
                <AppText style={styles.initial}>
                  {(names[0] ?? "").charAt(0).toUpperCase()}
                </AppText>
              </View>
              <View style={styles.rowText}>
                <AppText style={styles.rowLabel}>We&apos;ll tell</AppText>
                <AppText style={styles.rowValue}>{told}</AppText>
              </View>
              <View style={styles.pill}>
                <AppText style={styles.pillText}>{PILL[inviteState]}</AppText>
              </View>
            </View>
          </View>
        </Rise>
        <Rise delay={1300}>
          <AppText style={styles.note} accessibilityLiveRegion="polite">
            {note}
          </AppText>
          {reminders.status !== "checking" && (
            <View style={styles.reminders}>
              <AlertsCard
                self
                status={reminders.status}
                busy={reminders.busy}
                problem={reminders.problem}
                onTurnOn={reminders.turnOn}
                name={yourFirstName}
              />
            </View>
          )}
          <View style={styles.buttons}>
            {/* Setup is over (and saved): Back shouldn't return to it */}
            <PrimaryButton label="Go to my home" onPress={() => router.replace("/selfHome")} />
          </View>
        </Rise>
      </ScrollView>
    </SafeAreaView>
  );
}

// "You're all set" (no screen of its own in the redesign): styled like
// "Lin is connected", mint with Dot cheering
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.mint,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 32,
  },
  hero: {
    alignItems: "center",
  },
  header: {
    gap: 8,
    marginTop: 8,
  },
  headerText: {
    color: Colors.mintDeep,
    textAlign: "center",
    fontFamily: FontFamily.bold,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.9,
  },
  subHeaderText: {
    textAlign: "center",
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24,
    color: Colors.mintDeep,
  },
  summary: {
    marginTop: 24,
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    gap: 14,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  icon: {
    width: 44,
    height: 44,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 14,
  },
  initial: {
    color: Colors.mintInk,
    fontSize: 18,
    fontFamily: FigtreeFont.extraBold,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
  },
  rowValue: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
    lineHeight: 23,
  },
  pill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: Colors.amberPale,
  },
  pillText: {
    color: Colors.amberInk2,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 14,
  },
  note: {
    marginTop: 16,
    color: Colors.mintDeep,
    fontFamily: FigtreeFont.medium,
    fontSize: 16,
    lineHeight: 23,
  },
  reminders: {
    marginTop: 20,
  },
  buttons: {
    marginTop: 28,
  },
});
