import { AppText } from "@/components/app-test";
import { ConnectedHero } from "@/components/connected-hero";
import { InviteWaiting } from "@/components/invite-waiting";
import { useInvite } from "@/hooks/use-invite";
import { inviteText, manualInviteText, openMessages } from "@/lib/invites";
import { formatPhone, toE164 } from "@/utils/phone";
import { Rise } from "@/components/rise";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { CheckInMethod, useCaregiverSetup } from "@/context/caregiver-setup";
import { formatTimeRange } from "@/utils/format-time-short";
import { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AlarmIcon from "../components/icons/AlarmIcon";
import CalendarIcon from "../components/icons/CalendarIcon";
import MessageIcon from "../components/icons/MessageIcon";
import PhoneIcon from "../components/icons/PhoneIcon";
import PhoneSquareIcon from "../components/icons/PhoneSquareIcon";
import { router, useLocalSearchParams } from "expo-router";

import { Colors } from "@/constants/theme";
const INK = Colors.ink;
const SUBTITLE = Colors.slate;
const PRIMARY = Colors.indigo;
const BACKGROUND = Colors.canvas;
const BORDERCOLOR = Colors.border;
const MINT = Colors.mint;
const SUN = Colors.sun;
const LILAC = Colors.lilac;
const ORANGE = Colors.orange;
// Row icons that never overlap with the check-in method palette above.
const SKY = Colors.sky;
const SKY_ICON = Colors.skyIcon;
const ROSE = Colors.rose;
const ROSE_ICON = Colors.roseIcon;

// Matches the options on the "how do they check in" step.
const METHOD_SUMMARY: Record<
  CheckInMethod,
  { label: string; bg: string; icon: ReactNode }
> = {
  text: {
    label: "Text reply",
    bg: LILAC,
    icon: <MessageIcon size={20} color={PRIMARY} />,
  },
  call: {
    label: "Phone call",
    bg: SUN,
    icon: <PhoneIcon size={20} color={ORANGE} />,
  },
  app: {
    label: "Mira app",
    bg: MINT,
    icon: <PhoneSquareIcon size={20} color={Colors.teal} />,
  },
};

export default function ConnectedScreen2() {
  const { yourFirstName, people, invites } = useCaregiverSetup();
  // The person who was just added from the home screen is the newest one
  // The person asked for ("Send the invite again"), or else the newest one
  const { personId } = useLocalSearchParams<{ personId?: string }>();
  const person = people.find((p) => p.id === personId) ?? people[people.length - 1];
  const firstName = person?.firstName ?? "they";
  const { method = "text", backups = [], windowStart = 0, windowEnd = 0 } =
    person ?? {};
  const invite = useInvite(person?.id);
  const checkIn = METHOD_SUMMARY[method];
  const firstBackup = backups[0]?.name;
  const initialOf = (name: string) =>
    name.trim().charAt(0).toUpperCase() || undefined; // undefined keeps the hero's placeholder

  // Until they reply YES: "Invite sent, waiting for YES"
  if (person && invite.status !== "joined") {
    const queued = invites[person.id];
    return (
      <InviteWaiting
        status={invite.status}
        name={person.firstName.trim()}
        phone={formatPhone(toE164(person.phone) ?? person.phone)}
        preview={
          queued
            ? invite.freeMode
              ? manualInviteText(queued.message)
              : inviteText(queued.message)
            : null
        }
        sentAt={invite.sentAt}
        offline={invite.offline}
        leftInitial={initialOf(yourFirstName)}
        rightInitial={initialOf(person.firstName)}
        onRetry={invite.retry}
        freeMode={invite.freeMode}
        onOpenMessages={() =>
          queued &&
          openMessages(toE164(person.phone) ?? person.phone, manualInviteText(queued.message))
        }
        onConfirm={invite.confirm}
        confirming={invite.confirming}
        confirmFailed={invite.confirmFailed}
        onDashboard={() => router.push("/caregiverHome")}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <ConnectedHero
            leftInitial={initialOf(yourFirstName)}
            rightInitial={initialOf(firstName)}
          />
        </View>
        {/* The hero animates itself; these rise in after it, like the canvas */}
        <Rise delay={800}>
          <View style={styles.header}>
            <AppText style={styles.headerText}>
              You and {firstName} are connected
            </AppText>
            <AppText style={styles.subHeaderText}>
              {firstName} replied YES. Mira checks in with {firstName} every day
              from now on.
            </AppText>
          </View>
        </Rise>
        <Rise delay={950}>
          <View style={styles.summary}>
            <View style={styles.row}>
              <View style={[styles.icon, { backgroundColor: SKY }]}>
                <CalendarIcon size={20} color={SKY_ICON} />
              </View>
              <AppText style={styles.rowText}>First check-in</AppText>
              <AppText style={[styles.rowValue, styles.rowValueStacked]}>
                Tomorrow{"\n"}
                {formatTimeRange(windowStart, windowEnd)}
              </AppText>
            </View>
            <View style={styles.row}>
              <View style={[styles.icon, { backgroundColor: checkIn.bg }]}>
                {checkIn.icon}
              </View>
              <AppText style={styles.rowText}>Checks in by</AppText>
              <AppText style={styles.rowValue}>{checkIn.label}</AppText>
            </View>
            <View style={styles.row}>
              <View style={[styles.icon, { backgroundColor: ROSE }]}>
                <AlarmIcon size={20} color={ROSE_ICON} />
              </View>
              <AppText style={styles.rowText}>If one is missed</AppText>
              <AppText style={styles.rowValue}>
                {firstBackup ? `You, then ${firstBackup}` : "You"}
              </AppText>
            </View>
          </View>
        </Rise>
        <Rise delay={1100}>
          <View style={styles.buttons}>
            <Pressable
              style={({ pressed }) => [
                styles.nextButton,
                pressed && styles.pressed,
              ]}
              accessibilityLabel="Next"
              accessibilityRole="button"
              onPress={() => router.push("/caregiverHome")}
            >
              <AppText style={styles.nextButtonText}>
                Go to my dashboard
              </AppText>
            </Pressable>
          </View>
        </Rise>
      </ScrollView>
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
    flexGrow: 1,
  },
  hero: {
    marginTop: 72,
  },
  header: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 10,
    alignSelf: "stretch",
  },
  headerText: {
    color: INK,
    textAlign: "center",
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 35.2,
    letterSpacing: -0.7,
    alignSelf: "stretch",
  },
  subHeaderText: {
    textAlign: "center",
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24.65,
    alignSelf: "stretch",
    color: SUBTITLE,
  },
  summary: {
    flexDirection: "column",
    alignItems: "flex-start",
    alignSelf: "stretch",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: BORDERCOLOR,
    backgroundColor: Colors.white,
    marginTop: 32,
  },
  row: {
    flexDirection: "row",
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    gap: 14,
    alignSelf: "stretch",
    borderBottomWidth: 1,
    borderBottomColor: BORDERCOLOR,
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
    color: SUBTITLE,
    fontSize: 16,
    lineHeight: 23.2,
  },
  rowValue: {
    color: INK,
    fontSize: 16,
    lineHeight: 28.8,
    fontFamily: FigtreeFont.bold,
  },
  rowValueStacked: {
    textAlign: "right",
    lineHeight: 22,
  },
  buttons: {
    marginTop: 89,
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
