import { router } from "expo-router";
import { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/app-test";
import { Dot } from "@/components/dot";
import AlarmIcon from "@/components/icons/AlarmIcon";
import CalendarIcon from "@/components/icons/CalendarIcon";
import MessageIcon from "@/components/icons/MessageIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import PhoneSquareIcon from "@/components/icons/PhoneSquareIcon";
import { InviteWaiting } from "@/components/invite-waiting";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { CheckInMethod, useCaregiverSetup } from "@/context/caregiver-setup";
import { useInvite } from "@/hooks/use-invite";
import { inviteText, manualInviteText, openMessages } from "@/lib/invites";
import { formatTimeRange } from "@/utils/format-time-short";
import { addDays, dayIndex, localDateKey, weekdayName } from "@/utils/local-date";
import { formatPhone, toE164 } from "@/utils/phone";

// Matches the options on the "how do they check in" step.
const METHOD_SUMMARY: Record<CheckInMethod, { label: string; bg: string; icon: ReactNode }> = {
  text: { label: "Text reply", bg: Colors.mint, icon: <MessageIcon size={20} color={Colors.mintInk} /> },
  call: { label: "Phone call", bg: Colors.mint, icon: <PhoneIcon size={20} color={Colors.mintInk} /> },
  app: { label: "Mira app", bg: Colors.mint, icon: <PhoneSquareIcon size={20} color={Colors.mintInk} /> },
};

/** "Tomorrow", or the weekday of the next selected day after today (in their time zone). */
function firstCheckInDay(days: number[], timeZone: string) {
  const today = localDateKey(new Date(), timeZone);
  for (let i = 1; i <= 7; i++) {
    const key = addDays(today, i);
    if (days.includes(dayIndex(key))) return i === 1 ? "Tomorrow" : weekdayName(key);
  }
  return "Tomorrow";
}

export type ConnectedPerson = {
  /** The taker's id, used for the invite status */
  id: string;
  firstName: string;
  phone: string;
  method: CheckInMethod;
  backupNames: string[];
  windowStart: number;
  windowEnd: number;
  days: number[];
  timeZone: string;
};

/**
 * After setup (or after adding someone): "Invite sent, waiting for YES",
 * then "You and Lin are connected" once they say yes.
 * Shared by `connected` (first person) and `connected2` (someone added later).
 */
export function ConnectedView({ person }: { person: ConnectedPerson | undefined }) {
  const { yourFirstName, invites } = useCaregiverSetup();
  const invite = useInvite(person?.id);
  const firstName = person?.firstName.trim() ?? "";
  const initialOf = (name: string) => name.trim().charAt(0).toUpperCase() || undefined; // undefined keeps the hero's placeholder
  // Leave setup behind: Back from the dashboard shouldn't return here
  const toDashboard = () => router.replace("/caregiverHome");

  // Until they reply YES: "Invite sent, waiting for YES"
  if (person && invite.status !== "joined") {
    const queued = invites[person.id];
    const e164 = toE164(person.phone) ?? person.phone;
    return (
      <InviteWaiting
        status={invite.status}
        name={firstName}
        phone={formatPhone(e164)}
        preview={
          queued ? (invite.freeMode ? manualInviteText(queued.message) : inviteText(queued.message)) : null
        }
        sentAt={invite.sentAt}
        offline={invite.offline}
        leftInitial={initialOf(yourFirstName)}
        rightInitial={initialOf(firstName)}
        onRetry={invite.retry}
        freeMode={invite.freeMode}
        onOpenMessages={() => queued && openMessages(e164, manualInviteText(queued.message))}
        onConfirm={invite.confirm}
        confirming={invite.confirming}
        confirmFailed={invite.confirmFailed}
        onDashboard={toDashboard}
      />
    );
  }

  // "They" when the person couldn't be found: "You and they are connected" reads wrong
  const name = firstName || "Your person";
  const checkIn = METHOD_SUMMARY[person?.method ?? "text"];
  const firstBackup = person?.backupNames[0];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Rise style={styles.hero}>
          <Dot size={168} pose="cheer" ringColor={Colors.teal} fillColor={Colors.white} />
        </Rise>
        <Rise delay={150}>
          <View style={styles.header}>
            <AppText style={styles.headerText} accessibilityRole="header">
              {firstName ? `${firstName} is connected!` : "You're connected!"}
            </AppText>
            <AppText style={styles.subHeaderText}>
              {name} replied YES. Here&apos;s what happens next.
            </AppText>
          </View>
        </Rise>
        {person && (
          <Rise delay={250}>
            <View style={styles.summary}>
              <View style={styles.row}>
                <View style={[styles.icon, { backgroundColor: Colors.mint }]}>
                  <CalendarIcon size={20} color={Colors.mintInk} />
                </View>
                <AppText style={styles.rowText}>First check-in</AppText>
                <AppText style={[styles.rowValue, styles.rowValueStacked]}>
                  {firstCheckInDay(person.days, person.timeZone)}
                  {"\n"}
                  {formatTimeRange(person.windowStart, person.windowEnd)}
                </AppText>
              </View>
              <View style={styles.row}>
                <View style={[styles.icon, { backgroundColor: checkIn.bg }]}>{checkIn.icon}</View>
                <AppText style={styles.rowText}>Checks in by</AppText>
                <AppText style={styles.rowValue}>{checkIn.label}</AppText>
              </View>
              <View style={[styles.row, styles.rowLast]}>
                <View style={[styles.icon, { backgroundColor: Colors.mint }]}>
                  <AlarmIcon size={20} color={Colors.mintInk} />
                </View>
                <AppText style={styles.rowText}>If one is missed</AppText>
                <AppText style={styles.rowValue}>
                  {firstBackup ? `You, then ${firstBackup}` : "You"}
                </AppText>
              </View>
            </View>
          </Rise>
        )}
        <Rise delay={350}>
          <View style={styles.buttons}>
            <PrimaryButton label="Go to my dashboard" onPress={toDashboard} />
          </View>
        </Rise>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    backgroundColor: Colors.mint,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 32,
    paddingBottom: 24,
  },
  hero: {
    alignItems: "center",
    marginBottom: 24,
  },
  header: {
    gap: 10,
    alignSelf: "stretch",
  },
  headerText: {
    color: Colors.mintDeep,
    textAlign: "center",
    fontFamily: FontFamily.bold,
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -1,
  },
  subHeaderText: {
    textAlign: "center",
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24.65,
    color: Colors.mintInk,
  },
  summary: {
    alignSelf: "stretch",
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
    marginTop: 28,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    gap: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  icon: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 13,
  },
  rowText: {
    flex: 1,
    fontFamily: FigtreeFont.semiBold,
    color: Colors.slate,
    fontSize: 16,
    lineHeight: 22,
  },
  rowValue: {
    flexShrink: 1,
    color: Colors.ink,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: FigtreeFont.bold,
    textAlign: "right",
  },
  rowValueStacked: {
    lineHeight: 22,
  },
  buttons: {
    marginTop: 32,
  },
});
