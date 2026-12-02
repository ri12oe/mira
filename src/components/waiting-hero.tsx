import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

import { AppText } from "@/components/app-test";
import BellIcon from "@/components/icons/BellIcon";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { CheckInMethod } from "@/context/caregiver-setup";
import { Colors } from "@/constants/theme";

const SIZE = 208; // the ring, edge to edge
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** How the check-in is going: still waiting, or how it ended */
export type WaitingOutcome = "waiting" | "checkedIn" | "alerted" | "cancelled";

type Props = {
  name: string; // "Lin"
  sentAt: string; // "12:11 PM"
  method: CheckInMethod;
  outcome?: WaitingOutcome;
  /** When it ended: when they checked in, or when you were alerted */
  endedAt?: string;
  /** "13:42", shown inside the ring while waiting */
  countdown: string;
  /** 1 = all the time is left, 0 = time's up */
  remainingFraction: number;
};

const ENDED_LOOK: Record<Exclude<WaitingOutcome, "waiting">, { bg: string; ring: string }> = {
  checkedIn: { bg: Colors.mint, ring: Colors.teal },
  alerted: { bg: Colors.sun, ring: Colors.orange },
  cancelled: { bg: Colors.lilacMist, ring: Colors.borderStrong },
};

/**
 * The top of "Waiting for Lin" (Figma redesign: 21 Waiting): an indigo ring
 * that empties as the time to answer runs out, with the countdown inside.
 * Once it ends, the ring turns mint (checked in), peach (you were alerted)
 * or grey (cancelled).
 */
export function WaitingHero({ name, sentAt, method, outcome = "waiting", endedAt, countdown, remainingFraction }: Props) {
  const sentDescription =
    method === "text" ? `Mira texted ${name}` : method === "call" ? `Mira called ${name}` : `Mira asked ${name} in the app`;
  const answer = method === "text" ? "replies" : method === "call" ? "presses 1" : "taps I'm okay";
  const timeUp = outcome === "waiting" && remainingFraction <= 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.ring} accessibilityElementsHidden={outcome !== "waiting"} importantForAccessibility={outcome === "waiting" ? "auto" : "no-hide-descendants"}>
        {outcome === "waiting" ? (
          <>
            <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
              <Circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} stroke={Colors.lilac} strokeWidth={STROKE} fill={Colors.white} />
              <Circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={RADIUS}
                stroke={Colors.indigo}
                strokeWidth={STROKE}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                strokeDashoffset={CIRCUMFERENCE * (1 - remainingFraction)}
                // start at 12 o'clock
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
              />
            </Svg>
            <AppText style={styles.countdown} accessibilityLabel={timeUp ? "Time's up" : `${countdown} left`}>
              {timeUp ? "0:00" : countdown}
            </AppText>
            <AppText style={styles.countdownLabel}>{timeUp ? "Alerting you now" : "until you're alerted"}</AppText>
          </>
        ) : (
          <View
            style={[
              styles.ended,
              { backgroundColor: ENDED_LOOK[outcome].bg, borderColor: ENDED_LOOK[outcome].ring },
            ]}
          >
            {outcome === "checkedIn" && (
              <Svg width={88} height={88} viewBox="0 0 24 24" fill="none">
                <Path d="M20 6 9 17l-5-5" stroke={Colors.teal} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
              </Svg>
            )}
            {outcome === "alerted" && <BellIcon size={80} color={Colors.orange} />}
            {outcome === "cancelled" && (
              <Svg width={72} height={72} viewBox="0 0 24 24" fill="none">
                <Path d="M6 6l12 12M18 6 6 18" stroke={Colors.slate} strokeWidth={2.4} strokeLinecap="round" />
              </Svg>
            )}
          </View>
        )}
      </View>

      <View style={styles.text}>
        <AppText style={styles.title} accessibilityRole="header">
          {outcome === "checkedIn"
            ? `${name} is okay`
            : outcome === "alerted"
              ? `${name} hasn't answered`
              : outcome === "cancelled"
                ? "Check-in cancelled"
                : `Waiting for ${name}`}
        </AppText>
        <AppText style={styles.subtitle}>
          {outcome === "checkedIn"
            ? `${name} checked in${endedAt ? ` at ${endedAt}` : ""}. Nobody was alerted.`
            : outcome === "alerted"
              ? `${sentDescription} at ${sentAt} and didn't hear back, so Mira alerted you${endedAt ? ` at ${endedAt}` : ""}.`
              : outcome === "cancelled"
                ? "You cancelled this check-in, so nobody will be alerted."
                : `${sentDescription} at ${sentAt}. You'll see it here the moment ${name} ${answer}.`}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    gap: 24,
  },
  ring: {
    width: SIZE,
    height: SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
  countdown: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 48,
    lineHeight: 54,
    letterSpacing: -1,
    fontVariant: ["tabular-nums"],
  },
  countdownLabel: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  ended: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: STROKE,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    alignItems: "center",
    gap: 8,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.8,
    textAlign: "center",
  },
  subtitle: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24,
    textAlign: "center",
  },
});
