import { AppText } from "@/components/app-test";
import { SyncBanner } from "@/components/sync-banner";
import { BottomSheet } from "@/components/bottom-sheet";
import {
  CheckInMethodSheet,
  METHOD_LABELS,
} from "@/components/check-in-method-sheet";
import { Chip } from "@/components/chip";
import { ExtraTimePicker, formatMinutes } from "@/components/extra-time-picker";
import BellIcon from "@/components/icons/BellIcon";
import ClockIcon from "@/components/icons/ClockIcon";
import HeartIcon from "@/components/icons/HeartIcon";
import MessageIcon from "@/components/icons/MessageIcon";
import UserIcon from "@/components/icons/UserIcon";
import { PrimaryButton } from "@/components/primary-button";
import { TimeWindowPicker } from "@/components/time-window-picker";
import { WINDOWS } from "@/constants/check-in-windows";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import {
  CaregiverSetupData,
  PRIMARY_PERSON_ID,
  useCaregiverSetup,
} from "@/context/caregiver-setup";
import { signOut as signOutOfMira } from "@/lib/auth";
import { forgetThisPhone } from "@/lib/push";
import { formatTimeRange } from "@/utils/format-time-short";
import { router } from "expo-router";
import { Image } from "expo-image";
import { ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { ToggleSwitch } from "@/components/toggle-switch";

import { Colors, Shadows } from "@/constants/theme";

export default function CaregiverSetting() {
  const {
    firstName: primaryName,
    windowStart: primaryStart,
    windowEnd: primaryEnd,
    method: primaryMethod,
    extraMinutes: primaryExtraMinutes,
    paused: primaryPaused,
    yourFirstName,
    yourPhotoUri,
    people,
    selectedId,
    setSelectedId,
    update,
    updatePerson,
    reset,
  } = useCaregiverSetup();

  // Person chips at the top, as on People (only when there's more than one)
  const chips = [
    ...(primaryName.trim() ? [{ id: PRIMARY_PERSON_ID, name: primaryName.trim() }] : []),
    ...people.map((person) => ({ id: person.id, name: person.firstName.trim() })),
  ];
  const selectedPerson = people.find((person) => person.id === selectedId);
  const name = (selectedPerson?.firstName ?? primaryName).trim();
  const start = selectedPerson?.windowStart ?? primaryStart;
  const end = selectedPerson?.windowEnd ?? primaryEnd;
  const method = selectedPerson?.method ?? primaryMethod;
  const extraMinutes = selectedPerson?.extraMinutes ?? primaryExtraMinutes;
  const paused = selectedPerson ? selectedPerson.paused ?? false : primaryPaused;
  const [sheet, setSheet] = useState<null | "window" | "method" | "extraTime">(
    null,
  );
  const [alsoText, setAlsoText] = useState(true);

  const updateCheckIn = (
    changes: Partial<
      Pick<
        CaregiverSetupData,
        "windowStart" | "windowEnd" | "method" | "extraMinutes" | "paused"
      >
    >,
  ) => {
    if (selectedPerson) updatePerson(selectedPerson.id, changes);
    else update(changes);
  };
  const setStart = (value: number) => updateCheckIn({ windowStart: value });
  const setEnd = (value: number) => updateCheckIn({ windowEnd: value });
  const matchingWindowId = WINDOWS.find(
    (w) => w.start === start && w.end === end,
  )?.id;

  // Signed-in screens are protected in _layout.tsx, so once the session is
  // gone the router takes the caregiver back to Welcome by itself
  const signOut = async () => {
    // Stop this caregiver's alerts arriving on this phone (needs to be signed in)
    await forgetThisPhone();
    await signOutOfMira();
    reset();
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <AppText style={styles.title} accessibilityRole="header">
          Settings
        </AppText>
        <SyncBanner />
        {chips.length > 1 && (
          <View style={styles.chips} accessibilityRole="tablist">
            {chips.map((chip) => (
              <Chip
                key={chip.id}
                label={chip.name}
                variant="person"
                selected={(selectedPerson?.id ?? PRIMARY_PERSON_ID) === chip.id}
                onPress={() => setSelectedId(chip.id)}
                accessibilityLabel={`Show ${chip.name}'s settings`}
              />
            ))}
          </View>
        )}
        <Section title={name ? `${name}'s check-in` : "Their check-in"}>
          <Row
            icon={<ClockIcon size={22} color={Colors.indigo} />}
            label="Check-in window"
            value={formatTimeRange(start, end)}
            onPress={() => setSheet("window")}
          />
          <Row
            icon={<MessageIcon size={22} color={Colors.indigo} />}
            label={name ? `How ${name} checks in` : "How they check in"}
            value={METHOD_LABELS[method]}
            onPress={() => setSheet("method")}
          />
          <Row
            icon={<BellIcon size={22} color={Colors.indigo} />}
            label="Extra time before alerts"
            value={formatMinutes(extraMinutes).replace("minutes", "min")}
            onPress={() => setSheet("extraTime")}
          />
          <SwitchRow
            label="Pause check-ins"
            hint="For trips or hospital stays. Nobody is alerted."
            value={paused}
            onValueChange={(value) => updateCheckIn({ paused: value })}
          />
        </Section>
        <Section title="Your alerts">
          <SwitchRow
            label="Also text me"
            hint="In case an app alert doesn't come through."
            value={alsoText}
            onValueChange={setAlsoText}
          />
        </Section>
        <Section title="Account">
          <Row
            icon={
              yourPhotoUri ? (
                <Image source={{ uri: yourPhotoUri }} style={styles.profilePhoto} contentFit="cover" />
              ) : (
                <UserIcon size={22} color={Colors.indigo} />
              )
            }
            label="Your profile"
            accessibilityLabel={`Your profile, ${yourFirstName.trim() || "you"}`}
            onPress={() => router.push("/caregiverProfile")}
          />
          <Row
            icon={<HeartIcon size={22} color={Colors.indigo} />}
            label="Help and support"
            onPress={() => router.push("/helpAndSupport")}
          />
        </Section>
        <Pressable
          style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
          onPress={signOut}
          accessibilityRole="button"
        >
          <AppText style={styles.signOutText}>Sign out</AppText>
        </Pressable>
      </ScrollView>

      <BottomSheet
        visible={sheet === "window"}
        title="Check-in window"
        onClose={() => setSheet(null)}
      >
        <View style={styles.windowChips}>
          {WINDOWS.map((w) => (
            <Chip
              key={w.id}
              label={w.label}
              selected={matchingWindowId === w.id}
              onPress={() => {
                updateCheckIn({ windowStart: w.start, windowEnd: w.end });
              }}
            />
          ))}
        </View>
        <TimeWindowPicker
          start={start}
          end={end}
          onChangeStart={setStart}
          onChangeEnd={setEnd}
        />
        <PrimaryButton label="Save" arrow={false} onPress={() => setSheet(null)} />
      </BottomSheet>

      <CheckInMethodSheet
        key={selectedId}
        visible={sheet === "method"}
        name={name}
        method={method}
        onChange={(value) => updateCheckIn({ method: value })}
        onClose={() => setSheet(null)}
      />

      <BottomSheet
        visible={sheet === "extraTime"}
        title="Extra time before alerts"
        subtitle="After the window ends, how long should we wait before alerting you?"
        onClose={() => setSheet(null)}
      >
        <ExtraTimePicker
          extraMinutes={extraMinutes}
          onChange={(value) => updateCheckIn({ extraMinutes: value })}
          windowEnd={end}
        />
        <PrimaryButton label="Save" arrow={false} onPress={() => setSheet(null)} />
      </BottomSheet>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText style={styles.sectionTitle} accessibilityRole="header">
        {title.toUpperCase()}
      </AppText>
      {children}
    </View>
  );
}

/** One white card that opens something (Figma redesign: Settings row) */
function Row({
  icon,
  label,
  value,
  accessibilityLabel,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  value?: string;
  accessibilityLabel?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (value ? `${label}, ${value}` : label)}
    >
      <View style={styles.iconTile}>{icon}</View>
      <AppText style={styles.rowText}>{label}</AppText>
      {value ? <AppText style={styles.rowValue}>{value}</AppText> : null}
      <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
        <Path d="m9 6 6 6-6 6" stroke={Colors.slate} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
}

function SwitchRow({
  label,
  hint,
  value,
  onValueChange,
}: {
  label: string;
  hint: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowFrame}>
        <AppText style={[styles.rowText, styles.switchLabel]}>{label}</AppText>
        <AppText style={styles.rowHint}>{hint}</AppText>
      </View>
      <ToggleSwitch value={value} onValueChange={onValueChange} label={label} />
    </View>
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.8,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    color: Colors.slate,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 14,
    letterSpacing: 0.8,
  },
  row: {
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 22,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  iconTile: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Colors.lilac,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  profilePhoto: {
    width: "100%",
    height: "100%",
  },
  rowFrame: {
    flex: 1,
    gap: 2,
  },
  rowText: {
    flex: 1,
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
    lineHeight: 22,
  },
  switchLabel: {
    flex: 0,
  },
  rowValue: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
  },
  rowHint: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 20,
  },
  signOut: {
    alignSelf: "center",
    minHeight: 48,
    paddingHorizontal: 24,
    justifyContent: "center",
  },
  signOutText: {
    color: Colors.alertText,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  windowChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
});
