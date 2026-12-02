import { randomUUID } from "expo-crypto";
import { AppText } from "@/components/app-test";
import { AlertOrder } from "@/components/alert-order";
import { BackupSheet } from "@/components/backup-sheet";
import { BottomSheet } from "@/components/bottom-sheet";
import { CloseButton } from "@/components/close-button";
import { DotSays } from "@/components/dot-says";
import { formatMinutes } from "@/components/extra-time-picker";
import BellIcon from "@/components/icons/BellIcon";
import CheckBadgeLargeIcon from "@/components/icons/CheckBadgeLargeIcon";
import ClockIcon from "@/components/icons/ClockIcon";
import MessageIcon from "@/components/icons/MessageIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import PhoneSquareIcon from "@/components/icons/PhoneSquareIcon";
import { OptionCard } from "@/components/option-card";
import { PrimaryButton } from "@/components/primary-button";
import { RadioCircle } from "@/components/radio-circle";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Backup, CheckInMethod, useCaregiverSetup } from "@/context/caregiver-setup";
import { useTakerActivity } from "@/hooks/use-taker-activity";
import { startCheckInNow, StartProblem } from "@/lib/check-ins";
import { formatClock } from "@/utils/local-date";
import { toE164 } from "@/utils/phone";
import { router, useLocalSearchParams } from "expo-router";
import { ReactNode, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
// Gesture Handler's ScrollView coordinates with the drag/swipe gestures inside it
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { Colors, Shadows } from "@/constants/theme";

// Figma redesign: 09 Check in now
const METHODS: { value: CheckInMethod; title: string; description: (name: string) => string; icon: ReactNode }[] = [
  { value: "text", title: "Send a text", description: (name) => `${name} replies OK.`, icon: <MessageIcon size={24} color={Colors.indigo} /> },
  { value: "call", title: "Make a short call", description: (name) => `${name} presses 1.`, icon: <PhoneIcon size={24} color={Colors.indigo} /> },
  { value: "app", title: "Ask in the Mira app", description: (name) => `${name} taps "I'm okay".`, icon: <PhoneSquareIcon size={24} color={Colors.indigo} /> },
];
const WAIT_OPTIONS = [15, 30, 60, 120];
const DEFAULT_WAIT_MINUTES = 15;
const VIA: Record<CheckInMethod, string> = {
  text: "by text",
  call: "by phone call",
  app: "in the Mira app",
};
const START_PROBLEMS: Record<StartProblem, (name: string) => string> = {
  not_joined: (name) => `${name} hasn't said yes to your invite yet, so Mira can't check in with them.`,
  paused: (name) => `Check-ins for ${name} are paused. Resume them in Settings first.`,
  too_many: (name) => `You've checked on ${name} many times today. Please try calling instead.`,
  bad_contacts: () => "One of the people to alert has a phone number that's too short. Check it under \"Who gets alerted\".",
  offline: () => "We couldn't reach Mira. Check that you're online, then try again.",
  failed: () => "Something went wrong. Please try again.",
};

export default function CheckInNow() {
  const {
    displayName,
    yourFirstName,
    method: primaryMethod,
    people,
    takerId: primaryTakerId,
    timeZone: primaryTimeZone,
  } = useCaregiverSetup();
  const { personId } = useLocalSearchParams<{ personId?: string }>();
  const person = people.find((person) => person.id === personId);
  const primaryName = person?.firstName ?? displayName;
  const takerId = person?.id ?? primaryTakerId;
  const timeZone = person?.timeZone ?? primaryTimeZone;

  // "Lin already checked in today at 9:14 AM by text" (only if she has)
  const { activity, todayKey } = useTakerActivity(takerId, timeZone, { kind: "week" });
  const todayRow = activity?.checkIns.find((c) => c.local_date === todayKey);
  const checkedInToday =
    todayRow && (todayRow.status === "on_time" || todayRow.status === "late") && todayRow.responded_at
      ? {
          at: formatClock(todayRow.responded_at, timeZone),
          how: todayRow.confirmed_by_caregiver ? "you confirmed it" : VIA[todayRow.responded_via ?? "text"],
        }
      : null;
  const [method, setMethod] = useState<CheckInMethod>(person?.method ?? primaryMethod);
  const defaultMessage = `Hi ${primaryName}, ${yourFirstName.trim() || "your caregiver"} is checking you're okay. Reply YES if you're fine.`;
  const defaultCallMessage = `Hi ${primaryName}, ${yourFirstName.trim() || "your caregiver"} is checking you're okay. Please confirm you're fine.`;
  const defaultAppMessage = `Hi ${primaryName}, ${yourFirstName.trim() || "your caregiver"} is checking you're okay. Please check in using the Mira app.`;
  const [textMessage, setTextMessage] = useState(defaultMessage);
  const [callMessage, setCallMessage] = useState(defaultCallMessage);
  const [appMessage, setAppMessage] = useState(defaultAppMessage);
  const message = method === "text" ? textMessage : method === "call" ? callMessage : appMessage;
  // Defaults (design + Mira's rules): wait 15 minutes, then alert only you
  const [waitMinutes, setWaitMinutes] = useState(DEFAULT_WAIT_MINUTES);
  const [backups, setBackups] = useState<Backup[]>([]);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<StartProblem | null>(null);

  const defaultForMethod = method === "text" ? defaultMessage : method === "call" ? defaultCallMessage : defaultAppMessage;

  const send = async () => {
    if (sending) return;
    const contacts = backups.map((b) => ({ name: b.name.trim(), phone: toE164(b.phone), alertAfter: b.alertAfter }));
    if (contacts.some((c) => !c.phone || !c.name)) {
      setProblem("bad_contacts");
      return;
    }
    setSending(true);
    setProblem(null);
    const result = await startCheckInNow({
      takerId,
      method,
      waitMinutes,
      // Only send the words if they were changed; otherwise Mira's usual words
      message: message.trim() === defaultForMethod ? null : message.trim(),
      contacts: contacts.map((c) => ({ name: c.name, phone: c.phone!, alertAfter: c.alertAfter })),
    });
    setSending(false);
    if (!result.ok) {
      setProblem(result.problem);
      return;
    }
    router.push({
      pathname: "/waiting",
      params: { checkInId: result.checkInId, personId: personId ?? "primary" },
    });
  };
  const [sheet, setSheet] = useState<"message" | "wait" | "alerts" | "backup" | null>(null);
  const [draftMessage, setDraftMessage] = useState("");
  const [draftWait, setDraftWait] = useState(waitMinutes);
  const [customWait, setCustomWait] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("");
  const customWaitMinutes = Number(customMinutes);
  const validCustomWait =
    /^\d+$/.test(customMinutes) &&
    Number.isSafeInteger(customWaitMinutes) &&
    customWaitMinutes > 0;
  const canSaveWait = !customWait || validCustomWait;
  const [draftBackups, setDraftBackups] = useState<Backup[]>([]);
  const [editingBackup, setEditingBackup] = useState<Backup | null>(null);
  const closeSheet = () => setSheet(null);
  const openBackup = (backup: Backup | null) => {
    setEditingBackup(backup);
    setSheet("backup");
  };
  const saveBackup = (data: Omit<Backup, "id">) => {
    setDraftBackups((current) =>
      editingBackup
        ? current.map((backup) => backup.id === editingBackup.id ? { ...backup, ...data } : backup)
        : [...current, { ...data, id: randomUUID() }],
    );
    setSheet("alerts");
  };

  const alertLine = backups.length ? `You, then ${backups.map((backup) => backup.name).join(", ")}` : "Only you";

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <CloseButton />
          <AppText style={styles.topBarText}>Check in now</AppText>
        </View>
        <DotSays text={`I'll ask ${primaryName} right away.`} />
        <AppText style={styles.title} accessibilityRole="header">
          How should I ask {primaryName}?
        </AppText>
        {checkedInToday && (
          <View style={styles.alreadyCheckedIn}>
            <CheckBadgeLargeIcon />
            <AppText style={styles.alreadyCheckedInText}>
              {primaryName} already checked in today at{" "}
              <AppText style={styles.alreadyCheckedInTextBold}>{checkedInToday.at}</AppText>{" "}
              {checkedInToday.how}.
            </AppText>
          </View>
        )}
        <View style={styles.options} accessibilityRole="radiogroup">
          {METHODS.map((option) => (
            <OptionCard
              key={option.value}
              title={option.title}
              description={option.description(primaryName)}
              icon={option.icon}
              selected={method === option.value}
              onPress={() => setMethod(option.value)}
            />
          ))}
        </View>
        <View style={styles.card}>
          <View style={styles.labelrow}>
            <AppText style={styles.cardLabel}>
              {method === "call" ? `${primaryName} will hear` : `${primaryName} will get`}
            </AppText>
            <Pressable
              onPress={() => {
                setDraftMessage(message);
                setSheet("message");
              }}
              style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Edit check-in message"
              accessibilityHint="Opens the message editor"
            >
              <AppText style={styles.editButtonText}>Edit</AppText>
            </Pressable>
          </View>
          <View style={styles.bubble}>
            <AppText style={styles.bubbleText}>{message}</AppText>
          </View>
        </View>
        <View style={styles.rows}>
          <SettingRow
            icon={<BellIcon size={22} color={Colors.orange} />}
            tint={Colors.sun}
            label="Alert me after"
            value={formatMinutes(waitMinutes)}
            accessibilityLabel={`Alert me after ${formatMinutes(waitMinutes)}. Change wait time`}
            onPress={() => {
              setDraftWait(waitMinutes);
              setCustomWait(!WAIT_OPTIONS.includes(waitMinutes));
              setCustomMinutes(String(waitMinutes));
              setSheet("wait");
            }}
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon={<ClockIcon size={22} color={Colors.indigo} />}
            tint={Colors.lilac}
            label="Who gets alerted"
            value={alertLine}
            accessibilityLabel={`Who gets alerted: ${alertLine}. Change who gets alerted`}
            onPress={() => {
              setDraftBackups(backups);
              setSheet("alerts");
            }}
          />
        </View>
        <AppText style={styles.note}>
          {backups.length
            ? "Only for this check-in. Your usual backups aren't alerted."
            : "Only you are alerted this time, not backups."}
        </AppText>
        <View style={styles.footer}>
          {problem && (
            <AppText style={styles.problemText} accessibilityRole="alert">
              {START_PROBLEMS[problem](primaryName)}
            </AppText>
          )}
          <PrimaryButton
            label={`Ask ${primaryName} now`}
            onPress={send}
            busy={sending}
            icon={<PlaneIcon />}
          />
        </View>
      </ScrollView>
      <BottomSheet
        visible={sheet === "message"}
        title={method === "call" ? "Edit call message" : "Edit check-in message"}
        onClose={closeSheet}
      >
        <TextInput
          value={draftMessage}
          onChangeText={setDraftMessage}
          multiline
          textAlignVertical="top"
          style={styles.messageInput}
          accessibilityLabel="Check-in message"
          placeholder="Write your check-in message"
        />
        <Pressable
          onPress={() => setDraftMessage(defaultForMethod)}
          accessibilityRole="button"
          accessibilityLabel="Reset check-in message"
          style={({ pressed }) => [styles.sheetAction, pressed && styles.pressed]}
        >
          <AppText style={styles.editButtonText}>Reset message</AppText>
        </Pressable>
        <PrimaryButton
          label="Save message"
          arrow={false}
          disabled={!draftMessage.trim()}
          onPress={() => {
            if (method === "text") setTextMessage(draftMessage.trim());
            else if (method === "call") setCallMessage(draftMessage.trim());
            else setAppMessage(draftMessage.trim());
            closeSheet();
          }}
        />
      </BottomSheet>
      <BottomSheet
        visible={sheet === "wait"}
        title="Alert me after"
        subtitle={`How long should Mira wait for ${primaryName}?`}
        onClose={closeSheet}
      >
        <View accessibilityRole="radiogroup" style={styles.waitList}>
          {WAIT_OPTIONS.map((minutes) => (
            <Pressable
              key={minutes}
              onPress={() => {
                setDraftWait(minutes);
                setCustomWait(false);
              }}
              accessibilityRole="radio"
              accessibilityLabel={formatMinutes(minutes)}
              accessibilityState={{ checked: !customWait && draftWait === minutes }}
              style={({ pressed }) => [
                styles.waitOption,
                !customWait && draftWait === minutes && styles.waitOptionSelected,
                pressed && styles.pressed,
              ]}
            >
              <AppText style={styles.waitText}>{formatMinutes(minutes)}</AppText>
              <RadioCircle selected={!customWait && draftWait === minutes} />
            </Pressable>
          ))}
          <Pressable
            onPress={() => setCustomWait(true)}
            accessibilityRole="radio"
            accessibilityLabel="Custom wait time"
            accessibilityState={{ checked: customWait }}
            style={({ pressed }) => [
              styles.waitOption,
              customWait && styles.waitOptionSelected,
              pressed && styles.pressed,
            ]}
          >
            <AppText style={styles.waitText}>Other</AppText>
            <RadioCircle selected={customWait} />
          </Pressable>
        </View>
        {customWait && (
          <View style={styles.customWaitField}>
            <AppText style={styles.cardLabel}>Minutes before alerts</AppText>
            <TextInput
              value={customMinutes}
              onChangeText={setCustomMinutes}
              keyboardType="number-pad"
              style={styles.customWaitInput}
              accessibilityLabel="Custom wait time in minutes"
              accessibilityHint="Enter a positive whole number of minutes"
              placeholder="e.g. 45"
            />
            {!validCustomWait && (
              <AppText style={styles.validationError} accessibilityLiveRegion="polite">
                Enter a whole number of minutes, like 45.
              </AppText>
            )}
          </View>
        )}
        <PrimaryButton
          label="Save"
          arrow={false}
          disabled={!canSaveWait}
          onPress={() => {
            setWaitMinutes(customWait ? customWaitMinutes : draftWait);
            closeSheet();
          }}
        />
      </BottomSheet>
      <BottomSheet
        visible={sheet === "alerts"}
        title="Who should we alert?"
        subtitle="These changes apply to this check-in only."
        onClose={closeSheet}
      >
        <AlertOrder
          recipientName={primaryName}
          youName={yourFirstName}
          backups={draftBackups}
          onChangeBackups={setDraftBackups}
          onEditBackup={openBackup}
          onAddBackup={() => openBackup(null)}
        />
        <PrimaryButton
          label="Save"
          arrow={false}
          onPress={() => {
            setBackups(draftBackups);
            closeSheet();
          }}
        />
      </BottomSheet>
      <BackupSheet
        visible={sheet === "backup"}
        onClose={() => setSheet("alerts")}
        recipientName={primaryName}
        backup={editingBackup}
        onSave={saveBackup}
      />
    </SafeAreaView>
  );
}

function SettingRow({
  icon,
  tint,
  label,
  value,
  accessibilityLabel,
  onPress,
}: {
  icon: ReactNode;
  tint: string;
  label: string;
  value: string;
  accessibilityLabel: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={[styles.iconTile, { backgroundColor: tint }]}>{icon}</View>
      <AppText style={styles.rowLabel}>{label}</AppText>
      <AppText style={styles.rowValue} numberOfLines={2}>
        {value}
      </AppText>
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="m9 6 6 6-6 6" stroke={Colors.slate} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
}

function PlaneIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
      <Path
        d="M3.33337 10L16.6667 3.33337L11.6667 16.6667L9.16671 10.8334L3.33337 10Z"
        stroke={Colors.indigo}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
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
    gap: 20,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 40,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  topBarText: {
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
    color: Colors.slate,
  },
  title: {
    color: Colors.ink,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.8,
    fontFamily: FontFamily.bold,
  },
  alreadyCheckedIn: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    borderRadius: 20,
    backgroundColor: Colors.mint,
    flexDirection: "row",
    alignItems: "center",
  },
  alreadyCheckedInText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: FigtreeFont.semiBold,
    color: Colors.mintDeep,
  },
  alreadyCheckedInTextBold: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: FigtreeFont.extraBold,
    color: Colors.mintDeep,
  },
  options: {
    gap: 12,
  },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  labelrow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardLabel: {
    color: Colors.ink,
    fontSize: 17,
    fontFamily: FigtreeFont.bold,
  },
  editButton: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: Colors.lilac,
    justifyContent: "center",
  },
  editButtonText: {
    color: Colors.indigo,
    fontSize: 16,
    fontFamily: FigtreeFont.extraBold,
  },
  bubble: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    backgroundColor: Colors.indigo,
  },
  bubbleText: {
    color: Colors.white,
    fontSize: 17,
    lineHeight: 24,
    fontFamily: FigtreeFont.semiBold,
  },
  rows: {
    borderRadius: 24,
    backgroundColor: Colors.white,
    overflow: "hidden",
    ...Shadows.card,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 72,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  rowPressed: {
    backgroundColor: Colors.lilacPale,
  },
  rowDivider: {
    height: 1,
    marginLeft: 72,
    backgroundColor: Colors.divider,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  rowLabel: {
    flex: 1,
    color: Colors.ink,
    fontSize: 17,
    fontFamily: FigtreeFont.bold,
  },
  rowValue: {
    flexShrink: 1,
    maxWidth: "45%",
    textAlign: "right",
    color: Colors.indigo,
    fontSize: 16,
    fontFamily: FigtreeFont.extraBold,
  },
  note: {
    color: Colors.slate,
    fontSize: 16,
    lineHeight: 23,
    fontFamily: FigtreeFont.medium,
    textAlign: "center",
  },
  footer: {
    marginTop: "auto",
    gap: 12,
  },
  problemText: {
    color: Colors.alertDeep,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 23,
  },
  messageInput: {
    minHeight: 140,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    color: Colors.ink,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24,
  },
  sheetAction: {
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
  },
  waitList: {
    gap: 10,
  },
  waitOption: {
    minHeight: 58,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  waitOptionSelected: {
    backgroundColor: Colors.lilacPale,
    borderColor: Colors.indigo,
    borderWidth: 2,
  },
  waitText: {
    color: Colors.ink,
    fontSize: 17,
    fontFamily: FigtreeFont.bold,
  },
  customWaitField: {
    gap: 8,
  },
  customWaitInput: {
    minHeight: 58,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    color: Colors.ink,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
  },
  validationError: {
    color: Colors.alert,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
});
