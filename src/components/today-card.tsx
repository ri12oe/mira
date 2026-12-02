import { AppText } from "@/components/app-test";
import { Dot } from "@/components/dot";
import BellIcon from "@/components/icons/BellIcon";
import ClockIcon from "@/components/icons/ClockIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import { SecondaryButton } from "@/components/secondary-button";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import type { Backup, CheckInMethod } from "@/context/caregiver-setup";
import type { SendRow } from "@/lib/check-ins";
import { formatTimeRange } from "@/utils/format-time-short";
import { formatClock } from "@/utils/local-date";
import type { TodayState } from "@/utils/today-state";
import { ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";

// "Checked in at 9:12 AM by text."
const VIA: Record<CheckInMethod, string> = {
  text: "by text",
  call: "by phone call",
  app: "in the Mira app",
};
const ASKED_BY: Record<CheckInMethod, string> = {
  text: "Mira texts",
  call: "Mira calls",
  app: "Mira reminds",
};
const REMINDER_BY: Record<CheckInMethod, string> = {
  text: "Reminder text sent",
  call: "Reminder call made",
  app: "Reminder sent in the app",
};

type Props = {
  state: TodayState;
  name: string;
  method: CheckInMethod;
  windowStart: number;
  windowEnd: number;
  timeZone: string;
  backups: Backup[];
  /** Everything sent for today's check-in, for the missed timeline */
  sends: SendRow[];
  /** "Tomorrow", "Friday"…: the next check-in after today */
  nextLabel: string | null;
  /** The current time (ticks), for how far through the window we are */
  now?: Date;
  onMarkCheckedIn: () => void;
  marking: boolean;
  /** A short message after tapping "checked in" (e.g. nothing was open) */
  markMessage: string | null;
  onCall: () => void;
  onConfirmJoined: () => void;
  /** Opens the invite screen again for this person */
  onResendInvite: () => void;
  confirming: boolean;
  confirmMessage: string | null;
  onOpenSettings: () => void;
};

type Tone = "okay" | "waiting" | "missed" | "invite" | "plain" | "paused";

const TONES: Record<Tone, { bg: string; label: string; title: string; line: string }> = {
  okay: { bg: Colors.mint, label: Colors.mintText, title: Colors.mintDeep, line: Colors.mintInk },
  waiting: { bg: Colors.lilac, label: Colors.indigo, title: Colors.ink, line: Colors.slate },
  missed: { bg: Colors.sun, label: Colors.rust, title: Colors.rust, line: Colors.rust },
  invite: { bg: Colors.sun, label: Colors.rust, title: Colors.ink, line: Colors.slate },
  plain: { bg: Colors.white, label: Colors.indigo, title: Colors.ink, line: Colors.slate },
  paused: { bg: Colors.border, label: Colors.slate, title: Colors.ink, line: Colors.slate },
};

/** The big coloured card at the top of Home (Figma redesign: Hero card) */
function Hero({
  tone,
  label,
  title,
  line,
  art,
  children,
}: {
  tone: Tone;
  label: string;
  title: string;
  line?: string;
  art?: ReactNode;
  children?: ReactNode;
}) {
  const t = TONES[tone];
  return (
    <View
      style={[styles.hero, { backgroundColor: t.bg }, tone === "plain" && Shadows.card]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.heroTop}>
        <View style={styles.heroTexts}>
          <AppText style={[styles.heroLabel, { color: t.label }]}>{label.toUpperCase()}</AppText>
          <AppText style={[styles.heroTitle, { color: t.title }]} accessibilityRole="header">
            {title}
          </AppText>
          {line ? <AppText style={[styles.heroLine, { color: t.line }]}>{line}</AppText> : null}
        </View>
        {art}
      </View>
      {children}
    </View>
  );
}

/**
 * Home's "Today" section (Figma redesign 04–06): a hero card for how today is
 * going for one person, plus the extra card or buttons that state needs.
 */
export function TodayCard(props: Props) {
  const { state, name, windowStart, windowEnd } = props;
  const range = formatTimeRange(windowStart, windowEnd);

  switch (state.kind) {
    case "loading":
      return (
        <View style={[styles.hero, styles.loading]} accessibilityLabel="Loading today's check-in">
          <ActivityIndicator color={Colors.indigo} />
          <AppText style={styles.cardLine}>Loading today…</AppText>
        </View>
      );

    case "checkedIn": {
      const { row } = state;
      const late = row.status === "late";
      const at = row.responded_at ? formatClock(row.responded_at, props.timeZone) : "";
      return (
        <Hero
          tone="okay"
          label={late ? "Today · Checked in late" : "Today"}
          title={`${name} is okay`}
          line={
            row.confirmed_by_caregiver
              ? `You confirmed it at ${at}.`
              : `Checked in at ${at} ${VIA[row.responded_via ?? "text"]}.`
          }
          art={<Dot size={84} pose="cheer" ringColor={Colors.teal} fillColor={Colors.white} />}
        >
          <View style={styles.nextRow}>
            <AppText style={styles.nextLabel}>Next check-in</AppText>
            <AppText style={styles.nextValue}>
              {props.nextLabel ? `${props.nextLabel}, ${range}` : "Not scheduled"}
            </AppText>
          </View>
        </Hero>
      );
    }

    case "waiting": {
      const { row, afterWindow } = state;
      const start = new Date(row.window_starts_at).getTime();
      const end = new Date(row.window_ends_at).getTime();
      const now = (props.now ?? new Date()).getTime();
      const done = end > start ? Math.min(1, Math.max(0, (now - start) / (end - start))) : 1;
      const minutesLeft = Math.max(0, Math.ceil((end - now) / 60000));
      return (
        <>
          <Hero
            tone="waiting"
            label={afterWindow ? "Today · Reminder sent" : "Today"}
            title={`Waiting for ${name}`}
            line={
              afterWindow
                ? `If ${name} doesn't check in, we'll alert you at ${formatClock(row.alert_at, props.timeZone)}.`
                : `The window is open until ${formatClock(row.window_ends_at, props.timeZone)}.`
            }
          />
          {!afterWindow && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <AppText style={styles.cardTitle}>Check-in window</AppText>
                <AppText style={styles.cardMeta}>{range}</AppText>
              </View>
              <View
                style={styles.track}
                accessibilityRole="progressbar"
                accessibilityLabel="How much of the window has passed"
                accessibilityValue={{ min: 0, max: 100, now: Math.round(done * 100) }}
              >
                <View style={[styles.trackFill, { width: `${done * 100}%` }]} />
              </View>
              <AppText style={styles.cardLine}>
                {minutesLeft >= 60
                  ? `About ${Math.round(minutesLeft / 60)} ${Math.round(minutesLeft / 60) === 1 ? "hour" : "hours"} left.`
                  : `About ${minutesLeft} ${minutesLeft === 1 ? "minute" : "minutes"} left.`}{" "}
                Mira reminds {name} at {formatClock(row.window_ends_at, props.timeZone)}.
              </AppText>
            </View>
          )}
          <MarkButton {...props} label={`I reached ${name}. All okay`} />
        </>
      );
    }

    case "missed":
      return <MissedCard {...props} row={state.row} />;

    case "upcoming":
      return (
        <Hero
          tone="plain"
          label="Next check-in"
          title={state.dayLabel === "Not scheduled" ? "No days selected" : `${state.dayLabel}, ${range}`}
          line={`${ASKED_BY[props.method]} ${name} when the window opens.`}
          art={
            <View style={styles.artCircle}>
              <ClockIcon size={30} color={Colors.indigo} />
            </View>
          }
        />
      );

    case "notJoined":
      return (
        <Hero
          tone="invite"
          label="Invite sent"
          title={`Waiting for ${name} to reply YES`}
          line={`Daily check-ins start once ${name} says yes to your invite.`}
        >
          {props.confirmMessage && (
            <AppText style={styles.message} accessibilityRole="alert">
              {props.confirmMessage}
            </AppText>
          )}
          <BusyButton
            label={`${name} replied YES`}
            busy={props.confirming}
            onPress={props.onConfirmJoined}
          />
          <Pressable
            style={({ pressed }) => [styles.linkButton, pressed && styles.pressed]}
            onPress={props.onResendInvite}
            accessibilityRole="button"
            accessibilityHint="Opens the invite so you can send it again"
          >
            <AppText style={styles.linkButtonText}>Send the invite again</AppText>
          </Pressable>
        </Hero>
      );

    case "paused":
    case "skipped":
      return (
        <Hero
          tone="paused"
          label="Paused"
          title={state.kind === "skipped" ? `No check-in for ${name} today` : `Check-ins for ${name} are paused`}
          line="Nobody gets alerted while check-ins are paused."
        >
          <SecondaryButton label="Resume in Settings" onPress={props.onOpenSettings} />
        </Hero>
      );
  }
}

/** A white pill button that shows a spinner while it works */
function BusyButton({
  label,
  busy,
  onPress,
  hint,
  style,
}: {
  label: string;
  busy: boolean;
  onPress: () => void;
  hint?: string;
  style?: object;
}) {
  return (
    <Pressable
      style={({ pressed }) => [styles.whiteButton, pressed && styles.pressed, style]}
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ busy }}
    >
      {busy && <ActivityIndicator color={Colors.ink} />}
      <AppText style={styles.whiteButtonText}>{label}</AppText>
    </Pressable>
  );
}

function MarkButton(props: Props & { label: string; style?: object }) {
  return (
    <View style={[styles.markArea, props.style]}>
      {props.markMessage && (
        <AppText style={styles.message} accessibilityRole="alert">
          {props.markMessage}
        </AppText>
      )}
      <BusyButton
        label={props.label}
        busy={props.marking}
        onPress={props.onMarkCheckedIn}
        hint="Stops any alerts still to come"
      />
    </View>
  );
}

type TimelineItem = { key: string; kind: "done" | "now" | "later" | "failed"; text: string };

/** The missed timeline, from what was actually sent (and who's still to be told) */
function buildTimeline(props: Props, alertAt: string): TimelineItem[] {
  const { sends, backups, timeZone, method } = props;
  const ok = (s: SendRow) => s.status === "sent" || s.status === "delivered";
  // Really went out: not a test-mode stand-in (texting is off in free mode)
  const real = (s: SendRow) => ok(s) && !s.provider_id?.startsWith("test-");
  const at = (iso: string) => formatClock(iso, timeZone);
  const items: TimelineItem[] = [];

  const reminders = sends.filter((s) => s.purpose === "reminder");
  if (reminders.length > 0) {
    const sent = reminders.find(real);
    const recorded = reminders.find(ok);
    items.push(
      sent
        ? { key: "reminder", kind: "done", text: `${at(sent.created_at)} · ${REMINDER_BY[method]}` }
        : recorded
          ? { key: "reminder", kind: "failed", text: `${at(recorded.created_at)} · Texting is off, so no reminder went out` }
          : { key: "reminder", kind: "failed", text: `${at(reminders[0].created_at)} · The reminder couldn't be sent` },
    );
  }

  const alerts = sends.filter((s) => s.purpose === "caregiver_alert");
  if (alerts.length > 0) {
    const sent = alerts.find(real);
    const push = alerts.find((s) => s.channel === "push");
    const stillTrying = alerts.some((s) => s.status === "queued");
    items.push(
      sent
        ? { key: "you", kind: "now", text: `${at(sent.created_at)} · You were alerted` }
        : stillTrying
          ? { key: "you", kind: "now", text: "Now · You're being alerted" }
          : push?.status === "failed"
            ? { key: "you", kind: "failed", text: `${at(push.created_at)} · We couldn't reach your phone. Turn on alerts with the bell` }
            : { key: "you", kind: "failed", text: `${at(alerts[0].created_at)} · Texting is off, so no text or call went out` },
    );
  }

  // Each backup: told, couldn't be reached, or when they will be told
  let afterMinutes = 0;
  for (const b of backups) {
    afterMinutes += b.alertAfter;
    const theirs = sends.filter((s) => s.purpose === "backup_alert" && s.backup_id === b.id);
    const sent = theirs.find(real);
    const recorded = theirs.find(ok);
    if (sent) {
      items.push({ key: b.id, kind: "done", text: `${at(sent.created_at)} · ${b.name} was told` });
    } else if (recorded) {
      items.push({ key: b.id, kind: "failed", text: `${at(recorded.created_at)} · Texting is off, so ${b.name} wasn't told` });
    } else if (theirs.length > 0 && theirs.every((s) => s.status === "failed")) {
      items.push({ key: b.id, kind: "failed", text: `${at(theirs[0].created_at)} · We couldn't reach ${b.name}` });
    } else {
      const when = new Date(new Date(alertAt).getTime() + afterMinutes * 60000).toISOString();
      items.push({ key: b.id, kind: "later", text: `${at(when)} · ${b.name} will be told` });
    }
  }
  return items;
}

function MissedCard(props: Props & { row: { window_ends_at: string; alert_at: string } }) {
  const { name, row } = props;
  const items = buildTimeline(props, row.alert_at);
  return (
    <>
      <Hero
        tone="missed"
        label="Needs you"
        title={`${name} hasn't checked in`}
        line={`The window ended at ${formatClock(row.window_ends_at, props.timeZone)}.`}
      />
      {items.length > 0 && (
        <View style={styles.card}>
          <AppText style={styles.cardTitle}>What Mira did</AppText>
          {items.map((item) => (
            <View key={item.key} style={styles.timelineRow}>
              <TimelineIcon kind={item.kind} />
              <AppText
                style={[
                  styles.timelineText,
                  item.kind === "later" && styles.timelineLater,
                  item.kind === "failed" && styles.timelineFailed,
                ]}
              >
                {item.text}
              </AppText>
            </View>
          ))}
        </View>
      )}
      {props.markMessage && (
        <AppText style={styles.message} accessibilityRole="alert">
          {props.markMessage}
        </AppText>
      )}
      <View style={styles.actions}>
        <Pressable
          style={({ pressed }) => [styles.alertButton, pressed && styles.pressed]}
          onPress={props.onCall}
          accessibilityRole="button"
          accessibilityLabel={`Call ${name} now`}
        >
          <PhoneIcon size={20} color={Colors.white} />
          <AppText style={styles.alertButtonText}>Call {name} now</AppText>
        </Pressable>
        <BusyButton
          label={`${name} is okay`}
          busy={props.marking}
          onPress={props.onMarkCheckedIn}
          hint="Stops any alerts still to come"
          style={styles.actionHalf}
        />
      </View>
    </>
  );
}

function TimelineIcon({ kind }: { kind: TimelineItem["kind"] }) {
  if (kind === "done") {
    return (
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={12} fill={Colors.teal} />
        <Path d="M7.5 12.5l3 3 6-6" stroke="white" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  if (kind === "now") {
    return (
      <View style={styles.nowIcon}>
        <BellIcon size={14} color={Colors.white} />
      </View>
    );
  }
  if (kind === "failed") {
    return (
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Circle cx={12} cy={12} r={10} stroke={Colors.orange} strokeWidth={2} />
        <Path d="M12 7.5v5M12 15.5v.5" stroke={Colors.orange} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    );
  }
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={10} stroke={Colors.muted} strokeWidth={1.8} strokeDasharray="3 3" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  hero: {
    padding: 22,
    gap: 16,
    alignSelf: "stretch",
    borderRadius: 28,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  heroTexts: {
    flex: 1,
    gap: 6,
  },
  heroLabel: {
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.8,
    fontFamily: FigtreeFont.extraBold,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.6,
    fontFamily: FontFamily.bold,
  },
  heroLine: {
    fontSize: 16,
    lineHeight: 23,
    fontFamily: FigtreeFont.medium,
  },
  artCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.lilac,
    justifyContent: "center",
    alignItems: "center",
  },
  loading: {
    backgroundColor: Colors.white,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    ...Shadows.card,
  },
  card: {
    padding: 18,
    gap: 12,
    alignSelf: "stretch",
    borderRadius: 24,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  cardTitle: {
    color: Colors.ink,
    fontSize: 18,
    lineHeight: 23,
    fontFamily: FigtreeFont.extraBold,
  },
  cardMeta: {
    color: Colors.slate,
    fontSize: 15,
    fontFamily: FigtreeFont.semiBold,
  },
  cardLine: {
    color: Colors.slate,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FigtreeFont.medium,
  },
  track: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.border,
    overflow: "hidden",
  },
  trackFill: {
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.indigo,
  },
  message: {
    color: Colors.ink,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FigtreeFont.semiBold,
  },
  nextRow: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: Colors.white,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
  },
  nextLabel: {
    color: Colors.mintInk,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: FigtreeFont.semiBold,
  },
  nextValue: {
    flexShrink: 1,
    color: Colors.ink,
    fontSize: 16,
    lineHeight: 21,
    fontFamily: FigtreeFont.bold,
    textAlign: "right",
  },
  markArea: {
    gap: 10,
    alignSelf: "stretch",
  },
  whiteButton: {
    minHeight: 58,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "stretch",
  },
  whiteButtonText: {
    flexShrink: 1,
    color: Colors.ink,
    fontSize: 18,
    lineHeight: 23,
    fontFamily: FigtreeFont.bold,
    textAlign: "center",
  },
  linkButton: {
    minHeight: 48,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "stretch",
  },
  linkButtonText: {
    color: Colors.rust,
    fontSize: 17,
    fontFamily: FigtreeFont.bold,
    textDecorationLine: "underline",
  },
  timelineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  nowIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.orange,
    justifyContent: "center",
    alignItems: "center",
  },
  timelineText: {
    flex: 1,
    color: Colors.ink,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: FigtreeFont.semiBold,
  },
  timelineLater: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
  },
  timelineFailed: {
    color: Colors.rust,
    fontFamily: FigtreeFont.bold,
  },
  // Side by side when there's room; stacked with big text or long names
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    alignSelf: "stretch",
  },
  alertButton: {
    flexGrow: 1,
    flexBasis: 150,
    minHeight: 58,
    paddingHorizontal: 18,
    borderRadius: 999,
    backgroundColor: Colors.alert,
    flexDirection: "row",
    gap: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  alertButtonText: {
    flexShrink: 1,
    color: Colors.white,
    fontSize: 18,
    lineHeight: 23,
    fontFamily: FigtreeFont.bold,
    textAlign: "center",
  },
  actionHalf: {
    flexGrow: 1,
    flexBasis: 150,
    alignSelf: "auto",
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
});
