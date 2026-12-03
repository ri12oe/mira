import { AppText } from "@/components/app-test";
import { Dot } from "@/components/dot";
import { Hero } from "@/components/hero-card";
import { Rise } from "@/components/rise";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/use-entrance";
import { formatTime } from "@/utils/format-time";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";

type Props = {
  /** Minutes after midnight */
  windowEnd: number;
  /** Minutes after midnight when they tapped "I'm okay" today, or null if they haven't yet */
  checkedInMinutes: number | null;
  /** The window has closed and they haven't checked in */
  late: boolean;
  /** Who gets told, e.g. "Maya" (null if nobody is set up) */
  told: string | null;
  /** "Tomorrow", "Today", "Monday"… or null */
  nextLabel: string | null;
  /** Minutes after midnight of the usual check-in time */
  windowStart: number;
  onCheckIn: () => void;
  /** Taking a break (Settings): no check-ins, nobody is told */
  paused?: boolean;
  /** Turns the break off, or opens where they can */
  onOpenSettings?: () => void;
  /** Today hasn't loaded yet: don't show a button that may be wrong */
  loading?: boolean;
};

/**
 * "Today" on the self user's Home (Figma redesign 12): a hero card that says
 * where the day stands, with the big "I'm okay" button under it until they've
 * tapped. Lilac while it's time, peach when running late, mint once done.
 */
export function SelfCheckInCard({
  windowEnd,
  checkedInMinutes,
  late,
  told,
  nextLabel,
  windowStart,
  onCheckIn,
  paused = false,
  onOpenSettings,
  loading = false,
}: Props) {
  const done = checkedInMinutes !== null;
  // Checked in counts even on a break day; otherwise the break is what matters
  const onBreak = paused && !done;

  if (done) {
    return (
      <Rise duration={450}>
        <Hero
          tone="okay"
          label="Done for today"
          title="You're checked in"
          line={`${told ? `${told} knows` : "Everyone knows"} you're okay. You checked in at ${formatTime(checkedInMinutes)}.`}
          art={<Dot size={84} pose="cheer" ringColor={Colors.teal} fillColor={Colors.white} label={null} />}
        >
          <View style={styles.nextRow}>
            <AppText style={styles.nextLabel}>{paused ? "You're taking a break" : "Next check-in"}</AppText>
            <AppText style={styles.nextValue}>
              {paused
                ? "No check-ins until you turn it off"
                : nextLabel
                  ? `${nextLabel}, around ${formatTime(windowStart)}`
                  : `Around ${formatTime(windowStart)}`}
            </AppText>
          </View>
        </Hero>
      </Rise>
    );
  }

  if (onBreak) {
    return (
      <Hero
        tone="paused"
        label="On a break"
        title="You're taking a break"
        line="Mira won't ask you to check in, and nobody will be told."
      >
        {onOpenSettings && (
          <Pressable
            onPress={onOpenSettings}
            accessibilityRole="button"
            accessibilityLabel="Turn off the break in Settings"
            style={({ pressed }) => [styles.whiteButton, pressed && styles.pressed]}
          >
            <AppText style={styles.whiteButtonText}>Turn off in Settings</AppText>
          </Pressable>
        )}
      </Hero>
    );
  }

  if (loading) {
    return (
      <View style={styles.loading} accessibilityLabel="Checking today's check-in">
        <ActivityIndicator color={Colors.indigo} />
        <AppText style={styles.loadingText}>Checking today…</AppText>
      </View>
    );
  }

  return (
    <View style={styles.stack}>
      <Hero
        tone={late ? "missed" : "waiting"}
        label={late ? "Running late" : "Today"}
        title="Time to check in"
        line={
          late
            ? `Your window closed at ${formatTime(windowEnd)}. Tap now so nobody worries.`
            : `Your window is open until ${formatTime(windowEnd)}.`
        }
      />
      <OkayButton onPress={onCheckIn} />
    </View>
  );
}

/** The one thing to do each day: a big indigo pill */
function OkayButton({ onPress }: { onPress: () => void }) {
  const reduceMotion = useReduceMotion();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="I'm okay"
      accessibilityHint="Lets the people on your list know you're okay"
      style={({ pressed }) => [styles.okay, pressed && (reduceMotion ? styles.pressed : styles.okayPressed)]}
    >
      <Svg width={28} height={28} viewBox="0 0 30 30" fill="none">
        <Path d="M7 15.5L12.5 21L23 9.5" stroke={Colors.white} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      <AppText style={styles.okayText}>I&apos;m okay</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 12,
  },
  okay: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 999,
    backgroundColor: Colors.indigo,
    ...Shadows.glow,
  },
  okayPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
  okayText: {
    color: Colors.white,
    fontFamily: FontFamily.bold,
    fontSize: 26,
    lineHeight: 32,
  },
  nextRow: {
    padding: 14,
    gap: 2,
    borderRadius: 18,
    backgroundColor: Colors.white,
  },
  nextLabel: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
  },
  nextValue: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
  whiteButton: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: Colors.white,
  },
  whiteButtonText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
  loading: {
    padding: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 28,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  loadingText: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
  },
  pressed: {
    opacity: 0.85,
  },
});
