import { AlertOrder } from "@/components/alert-order";
import { AlertsCard, AlertsSheet } from "@/components/alerts-prompt";
import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { BackupSheet } from "@/components/backup-sheet";
import { BottomSheet } from "@/components/bottom-sheet";
import { DemoSheet } from "@/components/demo-sheet";
import { Chip } from "@/components/chip";
import {
  ExtraTimePicker,
  formatMinutes,
  RECOMMENDED_EXTRA_MINUTES,
} from "@/components/extra-time-picker";
import ArrowRightIcon from "@/components/icons/ArrowRightIcon";
import BellIcon from "@/components/icons/BellIcon";
import ClockIcon from "@/components/icons/ClockIcon";
import DashedCircleIcon from "@/components/icons/DashedCircleIcon";
import MessageIcon from "@/components/icons/MessageIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import PhoneSquareIcon from "@/components/icons/PhoneSquareIcon";
import PlusIcon from "@/components/icons/PlusIcon";
import PointerIcon from "@/components/icons/PointerIcon";
import SoftCircleIcon from "@/components/icons/SoftCircleIcon";
import {
  INVITE_SUFFIX,
  InviteEditorSheet,
} from "@/components/invite-editor-sheet";
import { InviteMessage } from "@/components/invite-message";
import { SegmentedSlider } from "@/components/segmented-slider";
import { StepProgress } from "@/components/step-progress";
import { SyncBanner } from "@/components/sync-banner";
import { ThisWeek } from "@/components/this-week";
import { TimeWindowPicker } from "@/components/time-window-picker";
import { TodayCard } from "@/components/today-card";
import { WhichDays } from "@/components/which-days";
import { WINDOWS } from "@/constants/check-in-windows";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import {
  Backup,
  CheckInMethod,
  PRIMARY_PERSON_ID as PRIMARY_ID,
  useCaregiverSetup,
} from "@/context/caregiver-setup";
import { useAlerts } from "@/hooks/use-alerts";
import { useDemoAccount } from "@/hooks/use-demo-account";
import { usePullToRefresh } from "@/hooks/use-pull-to-refresh";
import { useTakerActivity } from "@/hooks/use-taker-activity";
import { markCheckedIn } from "@/lib/check-ins";
import { confirmJoined, defaultInviteMessage } from "@/lib/invites";
import {
  ALERTS_CARD_DISMISSED,
  readPreference,
  writePreference,
} from "@/lib/preferences";
import { formatTime } from "@/utils/format-time";
import { weekKeys } from "@/utils/local-date";
import { nextCheckInLabel, todayState } from "@/utils/today-state";
import { randomUUID } from "expo-crypto";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
// Gesture Handler's ScrollView coordinates with the drag/swipe gestures inside it
import { RefreshControl, ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Colors } from "@/constants/theme";
const INK = Colors.ink;
const SUBTITLE = Colors.slate;
const PRIMARY = Colors.indigo;
const BACKGROUND = Colors.canvas;
const BORDERCOLOR = Colors.border;
const MINT = Colors.mint;
const SUN = Colors.sun;
const LILAC = Colors.lilac;
const RISE = Colors.rust;
const GREEN = Colors.mintInk;
const ORANGE = Colors.orange;
const PLACEHOLDER = Colors.muted;
const ALERT = Colors.alert;

const METHOD_OPTIONS = [
  {
    label: "Text",
    value: "text" as CheckInMethod,
    icon: (color: string) => <MessageIcon size={20} color={color} />,
  },
  {
    label: "Call",
    value: "call" as CheckInMethod,
    icon: (color: string) => <PhoneIcon size={20} color={color} />,
  },
  {
    label: "App",
    value: "app" as CheckInMethod,
    icon: (color: string) => <PhoneSquareIcon size={20} color={color} />,
  },
];

const MARK_MESSAGES = {
  nothing_open:
    "There's no check-in open right now, so there's nothing to mark.",
  offline: "We couldn't reach Mira. Check that you're online, then try again.",
  failed: "Something went wrong. Please try again.",
};
const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

export default function CaregiverHome() {
  const {
    displayName: primaryName,
    phone: primaryPhone,
    yourFirstName,
    method: primaryMethod,
    windowStart: primaryWindowStart,
    windowEnd: primaryWindowEnd,
    people,
    backups: primaryBackups,
    addPerson,
    queueInvite,
    selectedId,
    setSelectedId,
    hasPeople,
    firstName: primaryFirstName,
    takerId: primaryTakerId,
    timeZone: primaryTimeZone,
    days: primaryDays,
    paused: primaryPaused,
  } = useCaregiverSetup();
  // Push alerts for this phone (the bell, and a one-time card until they're on)
  const alerts = useAlerts();
  const [alertsSheet, setAlertsSheet] = useState(false);
  const [alertsCardDismissed, setAlertsCardDismissed] = useState(
    () => readPreference(ALERTS_CARD_DISMISSED) === "1",
  );
  const dismissAlertsCard = () => {
    writePreference(ALERTS_CARD_DISMISSED, "1");
    setAlertsCardDismissed(true);
  };
  const alertsOn = alerts.status === "on";
  // Demo accounts only: fast-forward today's check-in
  const isDemo = useDemoAccount();
  const [demoOpen, setDemoOpen] = useState(false);
  const [sheet, setSheet] = useState<
    | "person"
    | "time"
    | "window"
    | "extraTime"
    | "alert"
    | "backup"
    | "editInvite"
    | null
  >(null);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newMethod, setNewMethod] = useState<CheckInMethod>("text");
  const [newStart, setNewStart] = useState(primaryWindowStart);
  const [newEnd, setNewEnd] = useState(primaryWindowEnd);
  const [customWindow, setCustomWindow] = useState(false);
  const [newDays, setNewDays] = useState<number[]>(ALL_DAYS);
  const [newExtraMinutes, setNewExtraMinutes] = useState(
    RECOMMENDED_EXTRA_MINUTES,
  );
  const [newBackups, setNewBackups] = useState<Backup[]>([]);
  const [editingBackup, setEditingBackup] = useState<Backup | null>(null);
  const [newInvite, setNewInvite] = useState<string | null>(null); // null = use the default

  // The first person's first backup can be reused without entering them again
  const existingBackup = primaryBackups[0];
  const canReuseBackup =
    !!existingBackup &&
    !newBackups.some(
      (b) => b.name === existingBackup.name && b.phone === existingBackup.phone,
    );
  const newRecipientName = newName.trim() || "They";
  const defaultInvite = defaultInviteMessage(newName, yourFirstName);
  const matchingWindowId = customWindow
    ? undefined
    : WINDOWS.find((w) => w.start === newStart && w.end === newEnd)?.id;

  const selectedPerson = people.find((p) => p.id === selectedId);
  const displayName = selectedPerson?.firstName ?? primaryName;
  const phone = selectedPerson?.phone ?? primaryPhone;
  const method = selectedPerson?.method ?? primaryMethod;
  const windowStart = selectedPerson?.windowStart ?? primaryWindowStart;
  const windowEnd = selectedPerson?.windowEnd ?? primaryWindowEnd;
  const takerId = selectedPerson?.id ?? primaryTakerId;
  const timeZone = selectedPerson?.timeZone ?? primaryTimeZone;
  const days = selectedPerson?.days ?? primaryDays;
  const paused = selectedPerson?.paused ?? primaryPaused;
  const backups = selectedPerson?.backups ?? primaryBackups;

  // Today and this week, from the database (live)
    const { activity, now, todayKey, reload, refresh } = useTakerActivity(
    takerId,
    timeZone,
    { kind: "week" },
  );
  const pull = usePullToRefresh(refresh);

  const schedule = { paused, days, windowEnd, timeZone };
  const today = todayState(activity, schedule, todayKey, now);
  // After today's check-in, the next one is on a later day
  const nextAfterToday = nextCheckInLabel(
    { ...schedule, windowEnd: -1 },
    todayKey,
    now,
  );

  // "Lin checked in" / "I reached Lin, Lin is okay"
  const [marking, setMarking] = useState(false);
  const [markMessage, setMarkMessage] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const markIn = async () => {
    if (marking) return;
    setMarking(true);
    setMarkMessage(null);
    const result = await markCheckedIn(takerId);
    setMarking(false);
    if (result === "recorded") reload();
    else setMarkMessage({ id: takerId, text: MARK_MESSAGES[result] });
  };

  // "Send the invite again": a fresh invite, on the same invite screen as setup
  const resendInvite = () => {
    queueInvite(takerId, defaultInviteMessage(displayName, yourFirstName));
    if (selectedPerson)
      router.push({ pathname: "/connected2", params: { personId: takerId } });
    else router.push("/connected");
  };

  // Free mode: "Lin replied YES" (the invite went from your phone)
  const [confirming, setConfirming] = useState(false);
  const [confirmMessage, setConfirmMessage] = useState<{
    id: string;
    text: string;
  } | null>(null);
  const confirmYes = async () => {
    if (confirming) return;
    setConfirming(true);
    setConfirmMessage(null);
    const result = await confirmJoined(takerId);
    setConfirming(false);
    if (result === "joined") reload();
    else
      setConfirmMessage({
        id: takerId,
        text:
          result === "offline"
            ? "We couldn't reach Mira. Check that you're online, then try again."
            : `We couldn't confirm that. If ${displayName}'s invite hasn't gone out yet, open it from the People screen.`,
      });
  };

  const canSavePerson =
    newName.trim().length > 0 && newPhone.replace(/\D/g, "").length >= 10;

  const callPerson = () => {
    const dialNumber = phone.trim().replace(/[^\d+]/g, "");
    if (!/\d/.test(dialNumber)) {
      Alert.alert(
        "Phone number missing",
        `Add a phone number for ${displayName} before calling.`,
      );
      return;
    }

    Linking.openURL(`tel:${dialNumber}`).catch((error: unknown) => {
      console.error("Unable to open the phone app", error);
      Alert.alert(
        "Unable to make a call",
        `Could not open the phone app. You can call ${displayName} at ${phone}.`,
      );
    });
  };

  const closeAddSheet = () => {
    setSheet(null);
    setNewName("");
    setNewPhone("");
    setNewMethod("text");
    setNewStart(primaryWindowStart);
    setNewEnd(primaryWindowEnd);
    setCustomWindow(false);
    setNewDays(ALL_DAYS);
    setNewExtraMinutes(RECOMMENDED_EXTRA_MINUTES);
    setNewBackups([]);
    setEditingBackup(null);
    setNewInvite(null);
  };

  const openBackupSheet = (backup: Backup | null) => {
    setEditingBackup(backup);
    setSheet("backup");
  };

  const saveBackup = (data: Omit<Backup, "id">) => {
    setNewBackups((current) =>
      editingBackup
        ? current.map((b) =>
            b.id === editingBackup.id ? { ...b, ...data } : b,
          )
        : [...current, { id: randomUUID(), ...data }],
    );
    setSheet("alert");
  };

  const savePerson = () => {
    if (!canSavePerson) return;
    const added = addPerson({
      firstName: newName.trim(),
      phone: newPhone.trim(),
      method: newMethod,
      windowStart: newStart,
      windowEnd: newEnd,
      days: newDays,
      extraMinutes: newExtraMinutes,
      backups: newBackups,
    });
    queueInvite(added.id, newInvite ?? defaultInvite);
    setSelectedId(added.id);
    closeAddSheet();
    router.push("/connected2");
  };

  const hour = now.getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const caregiverName = yourFirstName.trim();
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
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
        <View style={styles.header}>
          <View style={styles.frame}>
            <AppText style={styles.date}>{dateLabel}</AppText>
            <AppText style={styles.greeting}>
              {greeting}
              {caregiverName ? `, ${caregiverName}` : ""}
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
          <Pressable
            style={[
              styles.notifications,
              alertsOn && styles.notificationsActive,
            ]}
            onPress={() => setAlertsSheet(true)}
            accessibilityRole="button"
            accessibilityLabel={alertsOn ? "Alerts are on" : "Turn on alerts"}
            accessibilityHint="Shows whether this phone gets alerts"
          >
            <BellIcon size={22} color={alertsOn ? ORANGE : INK} />
          </Pressable>
        </View>
        <SyncBanner />
        {alerts.status === "off" && !alertsCardDismissed && (
          <AlertsCard
            status={alerts.status}
            busy={alerts.busy}
            problem={alerts.problem}
            onTurnOn={alerts.turnOn}
            onDismiss={dismissAlertsCard}
            name={displayName}
          />
        )}
        <View style={styles.peopleChips}>
          {[
            ...(primaryFirstName.trim()
              ? [{ id: PRIMARY_ID, name: primaryName }]
              : []),
            ...people.map((p) => ({ id: p.id, name: p.firstName })),
          ].map((person) => {
            const selected = person.id === selectedId;
            return (
              <Chip
                key={person.id}
                variant="person"
                label={person.name}
                avatar={person.name.charAt(0).toUpperCase()}
                selected={selected}
                onPress={() => setSelectedId(person.id)}
              />
            );
          })}
          <Chip
            variant="person"
            label="+ Add"
            accessibilityLabel="Add a person"
            onPress={() => setSheet("person")}
          />
        </View>
        {hasPeople ? (
          <>
            <TodayCard
              state={today}
              name={displayName}
              method={method}
              windowStart={windowStart}
              windowEnd={windowEnd}
              timeZone={timeZone}
              backups={backups}
              sends={activity?.todaySends ?? []}
              nextLabel={nextAfterToday}
              onMarkCheckedIn={markIn}
              marking={marking}
              markMessage={
                markMessage?.id === takerId ? markMessage.text : null
              }
              onCall={callPerson}
              onConfirmJoined={confirmYes}
              onResendInvite={resendInvite}
              confirming={confirming}
              confirmMessage={
                confirmMessage?.id === takerId ? confirmMessage.text : null
              }
              onOpenSettings={() => router.push("/caregiverSetting")}
            />
            {today.kind !== "notJoined" && (
              <ThisWeek
                week={weekKeys(todayKey)}
                todayKey={todayKey}
                checkIns={activity?.checkIns ?? []}
                days={days}
              />
            )}
            <View style={styles.quickActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.quickActionItem,
                  pressed && styles.pressed,
                ]}
                onPress={callPerson}
                accessibilityRole="button"
                accessibilityLabel={`Call ${displayName}`}
                accessibilityHint="Opens the phone app to make a call"
                hitSlop={6}
              >
                <View style={[styles.iconTile, { backgroundColor: LILAC }]}>
                  <PhoneIcon size={20} color={PRIMARY} />
                </View>
                <AppText style={styles.iconTileLabel}>
                  Call {displayName}
                </AppText>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.quickActionItem,
                  pressed && styles.pressed,
                ]}
                onPress={() =>
                  router.push({
                    pathname: "/checkInNow",
                    params: { personId: selectedId },
                  })
                }
                accessibilityRole="button"
                accessibilityLabel="Check in now"
                accessibilityHint="Opens the check-in screen"
                hitSlop={6}
              >
                <View style={[styles.iconTile, { backgroundColor: SUN }]}>
                  <PointerIcon size={20} />
                </View>
                <AppText style={styles.iconTileLabel}>Check in now</AppText>
              </Pressable>
            </View>
          </>
        ) : (
          <EmptyHome onAdd={() => setSheet("person")} />
        )}
      </ScrollView>

      <AlertsSheet
        visible={alertsSheet}
        onClose={() => setAlertsSheet(false)}
        status={alerts.status}
        busy={alerts.busy}
        problem={alerts.problem}
        onTurnOn={alerts.turnOn}
        name={displayName}
      />
      <BottomSheet
        visible={sheet === "person"}
        title="Who else are you caring for?"
        onClose={closeAddSheet}
      >
        <StepProgress step={1} total={3} />
        <View style={styles.notes}>
          <View style={styles.avatars}>
            <View style={styles.avatar}>
              <View style={styles.avatarCircle}>
                <SoftCircleIcon size={32} />
              </View>
              <AppText style={styles.avatarLabel}>L</AppText>
            </View>
            <View style={[styles.avatar, styles.avatarOverlap]}>
              <View style={styles.avatarCircle}>
                <DashedCircleIcon size={32} />
              </View>
              <View style={styles.avatarContent}>
                <PlusIcon size={14} />
              </View>
            </View>
          </View>
          <AppText style={styles.notesText}>
            {primaryName} stays on your home screen. You&apos;ll switch between
            people with the chips at the top.
          </AppText>
        </View>
        <View style={styles.fieldName}>
          <AppText style={styles.fieldLabel}>First Name</AppText>
          <TextInput
            style={styles.fieldInput}
            value={newName}
            onChangeText={setNewName}
            placeholder="Their First Name"
            placeholderTextColor={PLACEHOLDER}
            accessibilityLabel="First Name"
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
          />
        </View>
        <View style={styles.fieldName}>
          <AppText style={styles.fieldLabel}>Phone Number</AppText>
          <TextInput
            style={styles.fieldInput}
            value={newPhone}
            onChangeText={setNewPhone}
            placeholder="(555) 123-4567"
            placeholderTextColor={PLACEHOLDER}
            accessibilityLabel="Phone Number"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
          />
        </View>
        <View style={styles.methods}>
          <AppText style={styles.fieldLabel}>How will they check in?</AppText>
          <SegmentedSlider
            options={METHOD_OPTIONS}
            value={newMethod}
            onChange={setNewMethod}
            height={64}
          />
        </View>
        <Pressable
          style={[styles.nextButton, !canSavePerson && styles.disabled]}
          onPress={() => setSheet("time")}
          disabled={!canSavePerson}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSavePerson }}
        >
          <AppText style={styles.nextButtonText}>Next: check-in time</AppText>
          <ArrowRightIcon size={20} color={Colors.white} strokeWidth={2} />
        </Pressable>
      </BottomSheet>
      <BottomSheet
        visible={sheet === "time"}
        title={`When should ${newName} check in?`}
        onClose={closeAddSheet}
      >
        <View style={styles.sheetHeader}>
          <BackButton onPress={() => setSheet("person")} />
          <StepProgress step={2} total={3} />
        </View>
        <View style={styles.checkInWindow}>
          <AppText style={styles.fieldLabel}>Check-in window</AppText>
          <View style={styles.windowChips}>
            {WINDOWS.map((w) => (
              <Chip
                key={w.id}
                label={w.label}
                selected={matchingWindowId === w.id}
                onPress={() => {
                  setCustomWindow(false);
                  setNewStart(w.start);
                  setNewEnd(w.end);
                }}
              />
            ))}
          </View>
          <View style={styles.windowChips}>
            <Chip
              label={customWindow ? `Custom` : "Custom"}
              selected={customWindow}
              onPress={() => {
                setCustomWindow(true);
                setSheet("window");
              }}
            />
          </View>
        </View>
        <WhichDays days={newDays} onChange={setNewDays} />

        <View style={styles.stepsCard}>
          <View style={styles.divider}></View>
          <View style={styles.row}>
            <View style={styles.IconTile}>
              <ClockIcon size={24} color={PRIMARY} strokeWidth={2} />
            </View>
            <View style={styles.textLabel}>
              <AppText style={styles.textLabelHeader}>
                Extra time before alerts
              </AppText>
              <View style={styles.value}>
                <AppText style={styles.minutues} numberOfLines={1}>
                  {formatMinutes(newExtraMinutes)}
                </AppText>
                {newExtraMinutes === RECOMMENDED_EXTRA_MINUTES && (
                  <View style={styles.pill}>
                    <AppText style={styles.pillText}>Recommended</AppText>
                  </View>
                )}
              </View>
            </View>
            <Pressable
              onPress={() => setSheet("extraTime")}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Change extra time before alerts"
            >
              <AppText style={styles.changeButtonText}>Change</AppText>
            </Pressable>
          </View>
          <View style={styles.preview}>
            <View style={styles.frame2}>
              <AppText style={styles.frame2Text}>Window ends</AppText>
              <AppText style={styles.frame2Value}>{formatTime(newEnd)}</AppText>
            </View>
            <Svg width={48} height={12} viewBox="0 0 48 12" fill="none">
              <Path
                d="M2 6H42M36 11L42 6L36 1"
                stroke={Colors.muted}
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <View style={[styles.frame2, styles.frame2End]}>
              <AppText style={styles.frame2Text}>You&apos;re alerted</AppText>
              <AppText style={[styles.frame2Value, { color: ALERT }]}>
                {formatTime(newEnd + newExtraMinutes)}
              </AppText>
            </View>
          </View>
        </View>

        <Pressable
          style={[styles.nextButton, newDays.length === 0 && styles.disabled]}
          onPress={() => setSheet("alert")}
          disabled={newDays.length === 0}
          accessibilityRole="button"
          accessibilityState={{ disabled: newDays.length === 0 }}
        >
          <AppText style={styles.nextButtonText}>Next: who we alert</AppText>
          <ArrowRightIcon size={20} color={Colors.white} strokeWidth={2} />
        </Pressable>
      </BottomSheet>
      <BottomSheet
        visible={sheet === "window"}
        title="Custom check-in window"
        onClose={() => setSheet("time")}
      >
        <TimeWindowPicker
          start={newStart}
          end={newEnd}
          onChangeStart={setNewStart}
          onChangeEnd={setNewEnd}
        />
        <Pressable
          style={[styles.nextButton, newEnd <= newStart && styles.disabled]}
          onPress={() => setSheet("time")}
          disabled={newEnd <= newStart}
          accessibilityRole="button"
          accessibilityState={{ disabled: newEnd <= newStart }}
        >
          <AppText style={styles.nextButtonText}>Save</AppText>
        </Pressable>
      </BottomSheet>
      <BottomSheet
        visible={sheet === "extraTime"}
        title="Extra time before alerts"
        subtitle="After the window ends, how long should we wait before alerting you?"
        onClose={() => setSheet("time")}
      >
        <ExtraTimePicker
          extraMinutes={newExtraMinutes}
          onChange={setNewExtraMinutes}
          windowEnd={newEnd}
        />
        <Pressable
          style={styles.nextButton}
          onPress={() => setSheet("time")}
          accessibilityRole="button"
        >
          <AppText style={styles.nextButtonText}>Save</AppText>
        </Pressable>
      </BottomSheet>
      <BottomSheet
        visible={sheet === "alert"}
        title={`Who should we alert if ${newName.trim() || "this person"} misses one?`}
        onClose={closeAddSheet}
      >
        <View style={styles.sheetHeader}>
          <BackButton onPress={() => setSheet("time")} />
          <StepProgress step={3} total={3} />
        </View>
        <AlertOrder
          recipientName={newRecipientName}
          youName={yourFirstName}
          backups={newBackups}
          onChangeBackups={setNewBackups}
          onEditBackup={openBackupSheet}
          onAddBackup={() => openBackupSheet(null)}
          suggestion={
            canReuseBackup
              ? {
                  label: `Add ${existingBackup.name}`,
                  avatarInitial: existingBackup.name
                    .trim()
                    .charAt(0)
                    .toUpperCase(),
                  note: `${existingBackup.name} is already a backup for ${primaryName}.`,
                  onPress: () =>
                    setNewBackups((current) => [
                      ...current,
                      { ...existingBackup, id: randomUUID() },
                    ]),
                }
              : undefined
          }
        />
        <InviteMessage
          recipientName={newName.trim() || "them"}
          phone={newPhone}
          message={`${newInvite ?? defaultInvite} ${INVITE_SUFFIX}`}
          onEdit={() => setSheet("editInvite")}
        />

        <Pressable
          style={styles.nextButton}
          onPress={savePerson}
          accessibilityRole="button"
        >
          <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
            <Path
              d="M3.33337 10L16.6667 3.33337L11.6667 16.6667L9.16671 10.8334L3.33337 10Z"
              stroke="white"
              strokeWidth={1.83333}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
          <AppText style={styles.nextButtonText}>
            Send invite to {newName.trim() || "them"}
          </AppText>
        </Pressable>
      </BottomSheet>
      <BackupSheet
        visible={sheet === "backup"}
        onClose={() => setSheet("alert")}
        recipientName={newName.trim() || "this person"}
        backup={editingBackup}
        onSave={saveBackup}
      />
      <InviteEditorSheet
        visible={sheet === "editInvite"}
        onClose={() => setSheet("alert")}
        recipientName={newName.trim() || "they"}
        defaultInvite={defaultInvite}
        invite={newInvite ?? defaultInvite}
        windowStart={newStart}
        windowEnd={newEnd}
        onSave={(text) => {
          setNewInvite(text);
          setSheet("alert");
        }}
      />
      {isDemo && (
        <DemoSheet
          visible={demoOpen}
          onClose={() => setDemoOpen(false)}
          takerId={takerId}
          name={displayName}
          method={method}
          onChanged={reload}
        />
      )}
    </SafeAreaView>
  );
}

/** Home when nobody is set up yet (e.g. the last person was removed) */
function EmptyHome({ onAdd }: { onAdd: () => void }) {
  return (
    <View style={styles.emptyCard}>
      <AppText style={styles.emptyTitle}>Add someone to look after</AppText>
      <AppText style={styles.emptyBody}>
        Mira checks in with them every day and lets you know if they don&apos;t
        answer.
      </AppText>
      <Pressable
        style={({ pressed }) => [styles.emptyButton, pressed && styles.pressed]}
        onPress={onAdd}
        accessibilityRole="button"
      >
        <PlusIcon size={18} color={Colors.white} />
        <AppText style={styles.emptyButtonText}>Add someone</AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    padding: 22,
    gap: 12,
    alignSelf: "stretch",
    borderRadius: 28,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: BORDERCOLOR,
  },
  emptyTitle: {
    color: INK,
    fontSize: 25,
    lineHeight: 28.65,
    letterSpacing: -0.4,
    fontFamily: FontFamily.bold,
  },
  emptyBody: {
    color: SUBTITLE,
    fontSize: 16,
    lineHeight: 23.2,
    fontFamily: FigtreeFont.semiBold,
  },
  emptyButton: {
    marginTop: 6,
    height: 58,
    borderRadius: 18,
    backgroundColor: PRIMARY,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyButtonText: {
    color: Colors.white,
    fontSize: 18,
    fontFamily: FigtreeFont.bold,
  },
  container: {
    flex: 1,
    backgroundColor: BACKGROUND,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    gap: 18,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 32,
  },
  sheetHeader: {
    flexDirection: "row",
    gap: 16,
    alignSelf: "stretch",
    alignItems: "center",
  },
  header: {
    justifyContent: "space-between",
    alignItems: "center",
    flexDirection: "row",
    alignSelf: "stretch",
    gap: 12,
    marginTop: 56,
  },
  frame: {
    flex: 1,
    minWidth: 0,
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 2,
  },
  date: {
    color: SUBTITLE,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FigtreeFont.semiBold,
  },
  greeting: {
    color: INK,
    fontSize: 28,
    fontFamily: FontFamily.bold,
    lineHeight: 32.2,
    letterSpacing: -0.4,
    flexShrink: 1,
  },
  notifications: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDERCOLOR,
    backgroundColor: Colors.white,
  },
  notificationsActive: {
    borderColor: ORANGE,
    backgroundColor: SUN,
  },
  peopleChips: {
    alignItems: "flex-start",
    gap: 8,
    flexDirection: "row",
  },
  quickActions: {
    alignItems: "flex-start",
    gap: 12,
    alignSelf: "stretch",
    flexDirection: "row",
  },
  quickActionItem: {
    padding: 16,
    alignItems: "center",
    gap: 12,
    flex: 1,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BORDERCOLOR,
    backgroundColor: Colors.white,
    flexDirection: "row",
  },
  iconTile: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 13,
  },
  iconTileLabel: {
    color: INK,
    fontSize: 16,
    lineHeight: 20.8,
    fontFamily: FigtreeFont.bold,
    flex: 1,
  },
  notes: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: "center",
    gap: 12,
    alignSelf: "stretch",
    flexDirection: "row",
    borderRadius: 16,
    backgroundColor: BACKGROUND,
  },
  avatars: {
    width: 56, // two 32px avatars overlapping by 8px
    height: 32,
    flexDirection: "row",
  },
  avatar: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
  },
  // Pulls the second avatar 8px over the first
  avatarOverlap: {
    marginLeft: -8,
  },
  // Circle sits behind the avatar content so the label/icon is centered on top
  avatarCircle: {
    position: "absolute",
    top: 0,
    left: 0,
  },
  // Keeps the label/icon above the absolutely positioned circle (needed on web,
  // where positioned elements paint over unpositioned ones like a raw <svg>)
  avatarContent: {
    position: "relative",
    zIndex: 1,
  },
  avatarLabel: {
    textAlign: "center",
    fontSize: 14,
    fontFamily: FigtreeFont.bold,
    color: RISE,
  },
  notesText: {
    flex: 1,
    fontSize: 15,
    color: SUBTITLE,
    fontFamily: FigtreeFont.semiBold,
  },
  fieldName: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 8,
    alignSelf: "stretch",
  },
  fieldLabel: {
    color: INK,
    fontSize: 16,
    fontFamily: FigtreeFont.bold,
    lineHeight: 20.8,
  },
  fieldInput: {
    height: 56,
    paddingHorizontal: 16,
    alignItems: "center",
    alignSelf: "stretch",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
    color: INK,
    fontSize: 18,
    lineHeight: 23.4,
    fontFamily: FigtreeFont.semiBold,
  },
  checkInWindow: {
    gap: 10,
    alignSelf: "stretch",
  },
  windowChips: {
    alignItems: "flex-start",
    gap: 8,
    alignSelf: "stretch",
    flexDirection: "row",
  },
  methods: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 8,
    alignSelf: "stretch",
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
  stepsCard: {
    flexDirection: "column",
    alignItems: "flex-start",
    alignSelf: "stretch",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: BORDERCOLOR,
    backgroundColor: Colors.white,
  },
  divider: {
    height: 1,
    alignSelf: "stretch",
    backgroundColor: Colors.divider,
  },
  row: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 14,
    alignSelf: "stretch",
    flexDirection: "row",
  },
  IconTile: {
    width: 42,
    height: 42,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 13,
    backgroundColor: Colors.lilac,
  },
  textLabel: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 2,
    flex: 1,
  },
  textLabelHeader: {
    color: INK,
    alignSelf: "stretch",
    fontSize: 16,
    fontFamily: FigtreeFont.bold,
  },
  value: {
    alignItems: "center",
    columnGap: 8,
    rowGap: 4,
    flexDirection: "row",
    flexWrap: "wrap",
  },
  minutues: {
    flexShrink: 0,
    color: SUBTITLE,
    fontSize: 15,
    fontFamily: FigtreeFont.bold,
  },
  pill: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    alignItems: "flex-start",
    borderRadius: 999,
    backgroundColor: MINT,
  },
  pillText: {
    color: GREEN,
    fontSize: 14,
    fontFamily: FigtreeFont.extraBold,
  },
  changeButtonText: {
    color: PRIMARY,
    fontSize: 16,
    fontFamily: FigtreeFont.extraBold,
  },
  preview: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    justifyContent: "space-between",
    alignItems: "center",
    alignSelf: "stretch",
    flexDirection: "row",
  },
  frame2End: {
    alignItems: "flex-end",
  },
  frame2: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 2,
  },
  frame2Text: {
    color: SUBTITLE,
    fontSize: 14,
    lineHeight: 18,
    fontFamily: FigtreeFont.extraBold,
  },
  frame2Value: {
    color: INK,
    fontSize: 17,
    lineHeight: 22.1,
    fontFamily: FigtreeFont.extraBold,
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
