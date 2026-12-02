import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { BottomSheet } from "@/components/bottom-sheet";
import AfternoonIcon from "@/components/icons/AfternoonIcon";
import ClockIcon from "@/components/icons/ClockIcon";
import EveningIcon from "@/components/icons/EveningIcon";
import MorningIcon from "@/components/icons/MorningIcon";
import { OptionCard } from "@/components/option-card";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { StepProgress } from "@/components/step-progress";
import { SingleTimePicker } from "@/components/time-window-picker";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { CHECK_IN_MINUTES, PeriodId, periodOf, windowEndFor } from "@/utils/day-period";
import { formatTime } from "@/utils/format-time";
import { router } from "expo-router";
import { ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

const PERIODS: { id: PeriodId; label: string; start: number; icon: ReactNode }[] = [
  { id: "morning", label: "Morning", start: 9 * 60, icon: <MorningIcon size={24} color={Colors.indigo} /> },
  { id: "afternoon", label: "Afternoon", start: 13 * 60, icon: <AfternoonIcon size={24} color={Colors.indigo} /> },
  { id: "evening", label: "Evening", start: 19 * 60, icon: <EveningIcon size={24} color={Colors.indigo} /> },
];

/**
 * Self setup step 2 (Figma redesign 27): a part of the day, then the exact
 * time in a sheet. The window runs from that time, kept inside the same day.
 */
export default function SelfSetup2() {
  const { windowStart: start, update } = useCaregiverSetup();
  const period = periodOf(start);
  const setTime = (value: number) => update({ windowStart: value, windowEnd: windowEndFor(value) });
  const windowMinutes = Math.min(CHECK_IN_MINUTES, 24 * 60 - 1 - start);
  const windowText = windowMinutes === CHECK_IN_MINUTES ? "2 hours" : `${windowMinutes} minutes`;
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <BackButton />
        <StepProgress step={2} total={3} />
      </View>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Rise style={styles.intro}>
          <AppText style={styles.title} accessibilityRole="header">
            When is a good time each day?
          </AppText>
          <AppText style={styles.subtitle}>
            Mira asks once at that time. You have {windowText} to tap.
          </AppText>
        </Rise>
        <Rise delay={80}>
          <View style={styles.section} accessibilityRole="radiogroup">
            {PERIODS.map((p) => (
              <OptionCard
                key={p.id}
                title={p.label}
                description={`Around ${formatTime(period === p.id ? start : p.start)}`}
                icon={p.icon}
                selected={period === p.id}
                onPress={() => {
                  if (period !== p.id) setTime(p.start);
                }}
              />
            ))}
          </View>
        </Rise>
        <Rise delay={140}>
          <Pressable
            onPress={() => setSheetOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Ask me around ${formatTime(start)}. Change the time`}
            style={({ pressed }) => [styles.timeRow, pressed && styles.pressed]}
          >
            <View style={styles.timeTile}>
              <ClockIcon size={20} color={Colors.indigo} />
            </View>
            <AppText style={styles.timeLabel}>Ask me around</AppText>
            <AppText style={styles.timeValue}>{formatTime(start)}</AppText>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
              <Path d="m9 6 6 6-6 6" stroke={Colors.slate} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </Pressable>
        </Rise>
        <AppText style={styles.note}>We&apos;ll send a gentle reminder if you forget.</AppText>
        <View style={styles.spacer} />
        <PrimaryButton label="Continue" onPress={() => router.push("/selfSetup3")} />
      </ScrollView>
      <BottomSheet visible={sheetOpen} title="What time?" onClose={() => setSheetOpen(false)}>
        <SingleTimePicker value={start} onChange={setTime} />
        <PrimaryButton label="Save" arrow={false} onPress={() => setSheetOpen(false)} />
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 8,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 24,
    gap: 24,
  },
  intro: {
    gap: 10,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.7,
  },
  subtitle: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24,
  },
  section: {
    gap: 12,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  timeTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.lilac,
    alignItems: "center",
    justifyContent: "center",
  },
  timeLabel: {
    flex: 1,
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
  },
  timeValue: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
  },
  note: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 16,
    lineHeight: 23,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 4,
  },
  pressed: {
    opacity: 0.85,
  },
});
