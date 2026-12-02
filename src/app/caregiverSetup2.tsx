import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { BottomSheet } from "@/components/bottom-sheet";
import { DotSays } from "@/components/dot-says";
import AfternoonIcon from "@/components/icons/AfternoonIcon";
import AlertCircleIcon from "@/components/icons/AlertCircleIcon";
import ClockIcon from "@/components/icons/ClockIcon";
import MorningIcon from "@/components/icons/MorningIcon";
import SunRiseIcon from "@/components/icons/SunRiseIcon";
import { OptionCard } from "@/components/option-card";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { StepProgress } from "@/components/step-progress";
import { TimeWindowPicker } from "@/components/time-window-picker";
import { WhichDays } from "@/components/which-days";
import { WINDOWS } from "@/constants/check-in-windows";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { formatTimeRange } from "@/utils/format-time-short";
import { router } from "expo-router";
import { ReactNode, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// A friendly name and icon for each preset window (the times come from WINDOWS)
const WINDOW_LOOK: Record<string, { title: string; icon: ReactNode }> = {
  early: { title: "Early morning", icon: <SunRiseIcon size={24} color={Colors.indigo} /> },
  mid: { title: "Mid-morning", icon: <MorningIcon size={24} color={Colors.indigo} /> },
  late: { title: "Around midday", icon: <AfternoonIcon size={24} color={Colors.indigo} /> },
};

/**
 * Setup step 2 (Figma redesign 18): the check-in window and which days.
 * The wait before alerts moved to step 3, next to who gets alerted.
 */
export default function CaregiverSetup2() {
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/caregiverSetup1");
  };
  const { displayName, windowStart: start, windowEnd: end, days, update } = useCaregiverSetup();
  const setDays = (value: number[]) => update({ days: value });
  const setStart = (value: number) => update({ windowStart: value });
  const setEnd = (value: number) => update({ windowEnd: value });

  // Which preset matches the current times? (undefined if they picked their own)
  const matchingWindowId = WINDOWS.find((w) => w.start === start && w.end === end)?.id;
  const isValid = end > start;
  // Say why Continue is greyed out, right above it
  const blocked =
    days.length === 0
      ? "Pick at least one day to continue"
      : !isValid
        ? "The window has to end after it starts"
        : null;

  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <BackButton onPress={goBack} />
        <StepProgress step={2} total={3} />
      </View>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Rise style={styles.intro}>
          <DotSays text="I'll ask at the same time each day." />
          <AppText style={styles.title} accessibilityRole="header">
            When should {displayName} check in?
          </AppText>
        </Rise>

        <Rise delay={80}>
          <View style={styles.section} accessibilityRole="radiogroup">
            <AppText style={styles.sectionLabel} accessibilityRole="header">
              Check-in window
            </AppText>
            {WINDOWS.map((w) => (
              <OptionCard
                key={w.id}
                title={WINDOW_LOOK[w.id]?.title ?? w.label}
                description={w.range}
                icon={WINDOW_LOOK[w.id]?.icon}
                selected={matchingWindowId === w.id}
                onPress={() => {
                  setStart(w.start);
                  setEnd(w.end);
                }}
              />
            ))}
            <OptionCard
              title="Choose my own times"
              description={matchingWindowId ? "Pick any start and end." : formatTimeRange(start, end)}
              icon={<ClockIcon size={24} color={Colors.indigo} />}
              selected={!matchingWindowId}
              onPress={() => setSheetOpen(true)}
            />
          </View>
        </Rise>

        <Rise delay={160}>
          <WhichDays days={days} onChange={setDays} />
        </Rise>

        <View style={styles.spacer} />
        <View style={styles.footer}>
          {blocked && (
            <View style={styles.blocked} accessibilityLiveRegion="polite">
              <AlertCircleIcon size={20} color={Colors.alertText} />
              <AppText style={styles.blockedText}>{blocked}</AppText>
            </View>
          )}
          <PrimaryButton
            label="Continue"
            disabled={!!blocked}
            accessibilityHint={blocked ?? undefined}
            onPress={() => router.push("/caregiverSetup3")}
          />
        </View>
      </ScrollView>

      <BottomSheet
        visible={sheetOpen}
        title="Choose my own times"
        subtitle={`${displayName === "they" ? "They" : displayName} can check in any time in this window.`}
        onClose={() => setSheetOpen(false)}
      >
        <TimeWindowPicker start={start} end={end} onChangeStart={setStart} onChangeEnd={setEnd} />
        <PrimaryButton label="Save" arrow={false} disabled={!isValid} onPress={() => setSheetOpen(false)} />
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
    gap: 28,
  },
  intro: {
    gap: 20,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.7,
  },
  section: {
    gap: 12,
  },
  sectionLabel: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 19,
    lineHeight: 24,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 4,
  },
  footer: {
    gap: 12,
  },
  blocked: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  blockedText: {
    flex: 1,
    color: Colors.alertText,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
});
