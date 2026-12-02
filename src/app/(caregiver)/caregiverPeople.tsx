import { randomUUID } from "expo-crypto";
import { AddPersonSheets } from "@/components/add-person-sheets";
import { AlertOrder } from "@/components/alert-order";
import { AppText } from "@/components/app-test";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { SyncBanner } from "@/components/sync-banner";
import { BackupSheet } from "@/components/backup-sheet";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import {
  Backup,
  CheckInMethod,
  PRIMARY_PERSON_ID as PRIMARY_ID,
  useCaregiverSetup,
} from "@/context/caregiver-setup";
import { usePeopleToday } from "@/hooks/use-people-today";
import type { TodaySummary } from "@/lib/check-ins";
import { defaultInviteMessage } from "@/lib/invites";
import { formatTimeShort, formatTimeRange } from "@/utils/format-time-short";
import { dayIndex, localDateKey, localMinutes } from "@/utils/local-date";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
// Gesture Handler's ScrollView coordinates with the drag/swipe gestures inside it
import { ScrollView } from "react-native-gesture-handler";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { Colors, Shadows } from "@/constants/theme";
const INK = Colors.ink;
const SUBTITLE = Colors.slate;
const PRIMARY = Colors.indigo;
const BACKGROUND = Colors.canvas;
const SUN = Colors.sun;
const RED = Colors.rust;
const MINT = Colors.mint;
const GREEN = Colors.mintInk;
const LILAC = Colors.lilac;
const MISSED = Colors.alertText;
const MISSED_BG = Colors.alertBg;
const PAUSED_BG = Colors.divider;

const METHOD_LABELS: Record<CheckInMethod, string> = {
  text: "Text",
  call: "Call",
  app: "App",
};

// Avatar colors, cycled by position in the list
const AVATAR_COLORS = [
  { background: SUN, text: RED },
  { background: MINT, text: GREEN },
  { background: LILAC, text: PRIMARY },
];

/** Where today's check-in stands, from the database (each in their own time zone) */
function todayStatus(
  entry: { windowStart: number; windowEnd: number; days: number[]; paused: boolean; timeZone: string },
  summary: TodaySummary | undefined,
  now: Date,
) {
  if (!summary) return { label: "…", background: BACKGROUND, color: SUBTITLE };
  if (!summary.joined) return { label: "Invite sent", background: SUN, color: RED };
  switch (summary.today) {
    case "on_time":
    case "late":
      return { label: "Okay today", background: MINT, color: GREEN };
    case "pending":
      return { label: "Waiting", background: LILAC, color: PRIMARY };
    case "missed":
      return { label: "Missed", background: MISSED_BG, color: MISSED };
    case "skipped":
      return { label: "Paused", background: PAUSED_BG, color: SUBTITLE };
  }
  if (entry.paused) return { label: "Paused", background: PAUSED_BG, color: SUBTITLE };
  const key = localDateKey(now, entry.timeZone);
  if (!entry.days.includes(dayIndex(key))) {
    return { label: "Day off", background: LILAC, color: PRIMARY };
  }
  if (localMinutes(now, entry.timeZone) < entry.windowEnd) {
    return { label: `Due ${formatTimeShort(entry.windowStart)}`, background: BACKGROUND, color: SUBTITLE };
  }
  return { label: "Done for today", background: BACKGROUND, color: SUBTITLE };
}

export default function CaregiverPeople() {
  const {
    displayName: primaryName,
    method: primaryMethod,
    windowStart: primaryWindowStart,
    windowEnd: primaryWindowEnd,
    backups: primaryBackups,
    days: primaryDays,
    takerId: primaryTakerId,
    timeZone: primaryTimeZone,
    paused: primaryPaused,
    people,
    update,
    updatePerson,
    removePerson,
    queueInvite,
    yourFirstName,
    firstName: primaryFirstName,
    selectedId,
    setSelectedId,
  } = useCaregiverSetup();
  const [sheet, setSheet] = useState<null | "person" | "backup" | "remove">(null);
  const [removing, setRemoving] = useState(false);
  const [removeProblem, setRemoveProblem] = useState<string | null>(null);
  const [editingBackup, setEditingBackup] = useState<Backup | null>(null);

  const entries = [
    ...(primaryFirstName.trim() ? [{
      id: PRIMARY_ID,
      name: primaryName,
      method: primaryMethod,
      windowStart: primaryWindowStart,
      windowEnd: primaryWindowEnd,
      days: primaryDays,
      backups: primaryBackups,
      takerId: primaryTakerId,
      timeZone: primaryTimeZone,
      paused: primaryPaused,
    }] : []),
    ...people.map((p) => ({
      id: p.id,
      name: p.firstName,
      method: p.method,
      windowStart: p.windowStart,
      windowEnd: p.windowEnd,
      days: p.days,
      backups: p.backups,
      takerId: p.id,
      timeZone: p.timeZone ?? primaryTimeZone,
      paused: !!p.paused,
    })),
  ];
  const { summaries, now } = usePeopleToday(entries);
  // Nobody left (the last person was removed): no selected person
  const selected: (typeof entries)[number] | undefined =
    entries.find((e) => e.id === selectedId) ?? entries[0];

  // Someone who hasn't said YES yet can be sent the invite again
  const notJoined = !!selected && summaries[selected.takerId]?.joined === false;
  const resendInvite = () => {
    if (!selected) return;
    queueInvite(selected.takerId, defaultInviteMessage(selected.name, yourFirstName));
    if (selected.id === PRIMARY_ID) router.push("/connected");
    else router.push({ pathname: "/connected2", params: { personId: selected.takerId } });
  };

  const confirmRemove = async () => {
    if (!selected || removing) return;
    setRemoving(true);
    setRemoveProblem(null);
    const result = await removePerson(selected.id);
    setRemoving(false);
    if (!result.ok) {
      setRemoveProblem(
        result.problem === "offline"
          ? "We couldn't reach Mira. Check that you're online, then try again."
          : "Something went wrong. Please try again.",
      );
      return;
    }
    setSheet(null);
  };

  const setBackups = (backups: Backup[]) => {
    if (!selected) return;
    if (selected.id === PRIMARY_ID) update({ backups });
    else updatePerson(selected.id, { backups });
  };

  const openBackupSheet = (backup: Backup | null) => {
    setEditingBackup(backup);
    setSheet("backup");
  };

  const saveBackup = (data: Omit<Backup, "id">) => {
    if (!selected) return;
    const addBackup = () => ({ id: randomUUID(), ...data });
    setBackups(
      editingBackup
        ? selected.backups.map((b) =>
            b.id === editingBackup.id ? { ...b, ...data } : b,
          )
        : [...selected.backups, addBackup()],
    );
    setSheet(null);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heading}>
          <AppText style={styles.title} accessibilityRole="header">
            People
          </AppText>
          <AppText style={styles.lead}>Everyone Mira checks on for you.</AppText>
        </View>
        <SyncBanner />
        <View style={styles.wholookFor}>
          {entries.map((entry, index) => {
            const colors = AVATAR_COLORS[index % AVATAR_COLORS.length];
            const status = todayStatus(entry, summaries[entry.takerId], now);
            const isSelected = entry.id === selected.id;
            return (
              <Pressable
                key={entry.id}
                style={[styles.person, isSelected && styles.personSelected]}
                onPress={() => setSelectedId(entry.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${entry.name}, ${METHOD_LABELS[entry.method]}, ${formatTimeRange(entry.windowStart, entry.windowEnd)}, ${status.label}`}
                accessibilityHint="Shows who we alert if they miss a check-in"
              >
                <View
                  style={[styles.Avater, { backgroundColor: colors.background }]}
                >
                  <AppText style={[styles.avatarText, { color: colors.text }]}>
                    {entry.name.charAt(0).toUpperCase()}
                  </AppText>
                </View>
                <View style={styles.frame}>
                  <AppText style={styles.frameText}>{entry.name}</AppText>
                  <AppText style={styles.frameSubtitle}>
                    {METHOD_LABELS[entry.method]} ·{" "}
                    {formatTimeRange(entry.windowStart, entry.windowEnd)}
                  </AppText>
                </View>
                <View
                  style={[styles.pill, { backgroundColor: status.background }]}
                >
                  <View style={[styles.pillDot, { backgroundColor: status.color }]} />
                  <AppText style={[styles.pillText, { color: status.color }]}>
                    {status.label}
                  </AppText>
                </View>
              </Pressable>
            );
          })}
          <Pressable
            style={({ pressed }) => [
              styles.addButton,
              pressed && styles.pressed,
            ]}
            onPress={() => setSheet("person")}
            accessibilityRole="button"
            accessibilityLabel="Add someone"
          >
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
              <Path
                d="M10.0001 4.16663V15.8333M4.16675 9.99996H15.8334"
                stroke={Colors.indigo}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <AppText style={styles.addButtonText}>Add someone</AppText>
          </Pressable>
        </View>
        {selected && (
        <View style={styles.alertOrder}>
          <View style={styles.frame2}>
            <AppText style={styles.frame2Text} accessibilityRole="header">
              {`If ${selected.name} misses a check-in`.toUpperCase()}
            </AppText>
            <AppText style={styles.frame2Subtitle}>
              We alert people in this order. Drag to change it.
            </AppText>
          </View>
          <AlertOrder
            recipientName={selected.name}
            youName={yourFirstName}
            backups={selected.backups}
            onChangeBackups={setBackups}
            onEditBackup={openBackupSheet}
            onAddBackup={() => openBackupSheet(null)}
          />
          {notJoined && (
            <Pressable
              style={({ pressed }) => [styles.resendButton, pressed && styles.pressed]}
              onPress={resendInvite}
              accessibilityRole="button"
              accessibilityLabel={`Send the invite to ${selected.name} again`}
            >
              <AppText style={styles.resendButtonText}>Send the invite again</AppText>
            </Pressable>
          )}
          <Pressable
            style={({ pressed }) => [styles.removeButton, pressed && styles.pressed]}
            onPress={() => {
              setRemoveProblem(null);
              setSheet("remove");
            }}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${selected.name}`}
            accessibilityHint="Asks you to confirm first"
          >
            <AppText style={styles.removeButtonText}>Remove {selected.name}</AppText>
          </Pressable>
        </View>
        )}
      </ScrollView>
      {selected && (
        <ConfirmSheet
          visible={sheet === "remove"}
          title={`Remove ${selected.name}?`}
          consequences={[
            `Mira stops checking in on ${selected.name}.`,
            `Nobody gets alerted about ${selected.name} anymore.`,
            `${selected.name}'s backups and check-in history are deleted.`,
          ]}
          confirmLabel={`Remove ${selected.name}`}
          busy={removing}
          problem={removeProblem}
          onConfirm={confirmRemove}
          onClose={() => setSheet(null)}
        />
      )}
      <BackupSheet
        visible={sheet === "backup"}
        onClose={() => setSheet(null)}
        recipientName={selected?.name ?? ""}
        backup={editingBackup}
        onSave={saveBackup}
      />
      <AddPersonSheets
        visible={sheet === "person"}
        onClose={() => setSheet(null)}
        onAdded={(person) => {
          setSelectedId(person.id);
          router.push("/connected2");
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  resendButton: {
    marginTop: 8,
    minHeight: 56,
    borderRadius: 999,
    backgroundColor: SUN,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "stretch",
  },
  resendButtonText: {
    color: RED,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
  },
  removeButton: {
    marginTop: 8,
    minHeight: 56,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Colors.alertLine,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "stretch",
  },
  removeButtonText: {
    color: Colors.danger,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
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
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
  },
  heading: {
    gap: 6,
  },
  title: {
    fontSize: 34,
    fontFamily: FontFamily.bold,
    color: INK,
    lineHeight: 40,
    letterSpacing: -0.7,
  },
  lead: {
    color: SUBTITLE,
    fontSize: 17,
    lineHeight: 24,
    fontFamily: FigtreeFont.medium,
  },
  wholookFor: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 10,
    alignSelf: "stretch",
  },
  person: {
    padding: 16,
    alignItems: "center",
    gap: 14,
    alignSelf: "stretch",
    borderRadius: 24,
    // Always 2px so the card doesn't jump when it's selected
    borderWidth: 2,
    borderColor: Colors.white,
    backgroundColor: Colors.white,
    ...Shadows.card,
    flexDirection: "row",
  },
  personSelected: {
    borderColor: PRIMARY,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
  Avater: {
    width: 52,
    height: 52,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 26,
  },
  avatarText: {
    fontSize: 22,
    lineHeight: 28.6,
    fontFamily: FigtreeFont.extraBold,
  },
  frame: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 3,
    flex: 1,
  },
  frameText: {
    color: INK,
    fontSize: 19,
    lineHeight: 24.7,
    fontFamily: FigtreeFont.bold,
  },
  frameSubtitle: {
    color: SUBTITLE,
    fontSize: 15,
    fontFamily: FigtreeFont.medium,
    lineHeight: 21,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  pillDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pillText: {
    fontSize: 14,
    fontFamily: FigtreeFont.extraBold,
    lineHeight: 18.2,
  },
  addButton: {
    minHeight: 58,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
    alignSelf: "stretch",
    borderRadius: 999,
    backgroundColor: LILAC,
    flexDirection: "row",
  },
  addButtonText: {
    color: PRIMARY,
    fontSize: 18,
    fontFamily: FigtreeFont.bold,
    lineHeight: 23,
  },
  alertOrder: {
    marginTop: 8,
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 10,
    alignSelf: "stretch",
  },
  frame2: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 4,
    alignSelf: "stretch",
  },
  frame2Text: {
    color: SUBTITLE,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.8,
    fontFamily: FigtreeFont.extraBold,
  },
  frame2Subtitle: {
    alignSelf: "stretch",
    color: SUBTITLE,
    fontSize: 15,
    fontFamily: FigtreeFont.medium,
    lineHeight: 21,
  },
});
