import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import AlertCircleIcon from "@/components/icons/AlertCircleIcon";
import ClockIcon from "@/components/icons/ClockIcon";
import LockIcon from "@/components/icons/LockIcon";
import { PrimaryButton } from "@/components/primary-button";
import { SecondaryButton } from "@/components/secondary-button";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { useAuth } from "@/context/auth";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { useReduceMotion } from "@/hooks/use-entrance";
import {
  AuthProblem,
  checkCode,
  RESEND_AFTER_MS,
  sendCode,
  signOut as signOutOfMira,
} from "@/lib/auth";
import { formatPhone } from "@/utils/phone";
import { router, useLocalSearchParams } from "expo-router";
import { ReactNode, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  type TextInputInstance,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CODE_LENGTH = 6;

/** Problems shown as one plain line under the code boxes */
const LINES: Partial<Record<AuthProblem, string>> = {
  wrongCode: "That code didn't match. Check the text from Mira and try again.",
  offline: "We couldn't reach Mira. Check that you're online, then try again.",
  tooSoon: "We just sent a code. Wait a minute before asking for another.",
  notSent: "We couldn't send a text right now. Please try again in a few minutes.",
  noAccount: "We don't have an account for this number.",
  unknown: "Something went wrong. Please try again.",
};

type Params = {
  phone: string; // E.164
  context?: "signIn" | "setup" | "self" | "invited";
  sentAt?: string; // set when the previous screen already sent the code
};

/**
 * Enter the 6-digit code (Figma redesign 14, and 16 for a number nobody invited).
 * - signIn: after "Welcome back" (the code is already sent)
 * - setup: at the end of Setup step 3 (this screen sends the code)
 * - self: at the end of the "I'm checking in" setup (this screen sends the code)
 * - invited: after "Someone invited me" (the code is already sent); signing
 *   in with the invited number is her YES
 */
export default function VerifyCode() {
  const params = useLocalSearchParams<Params>();
  const phone = params.phone;
  const selfSetup = params.context === "self";
  /** Either setup: this creates the account and saves what was typed */
  const inSetup = params.context === "setup" || selfSetup;
  const invitedFlow = params.context === "invited";
  /** Setup and "Someone invited me" may create the account; sign-in never does */
  const createsAccount = inSetup || invitedFlow;
  const { session } = useAuth();
  const {
    syncStatus,
    retry,
    prepareSetupSave,
    cancelSetupSave,
    setupRefused,
    isSelf,
    isInvited,
    hasPeople,
    reset,
  } = useCaregiverSetup();
  const reduceMotion = useReduceMotion();

  const [code, setCode] = useState("");
  const [sentAt, setSentAt] = useState<number | null>(
    params.sentAt ? Number(params.sentAt) : null,
  );
  const [sending, setSending] = useState(!params.sentAt);
  const [checking, setChecking] = useState(false);
  const [verified, setVerified] = useState(false);
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  /** The setup was refused and they chose to open the account they already have */
  const [openedExisting, setOpenedExisting] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [shake] = useState(() => new Animated.Value(0));
  const inputRef = useRef<TextInputInstance>(null);
  const sentOnMount = useRef(false);

  const send = async () => {
    setSending(true);
    setProblem(null);
    setCode("");
    // Setup creates the caregiver's account; sign-in never does
    const result = await sendCode(phone, { createAccount: createsAccount });
    setSending(false);
    if (result) setProblem(result);
    else setSentAt(Date.now());
  };

  // Setup arrives without a code sent yet. The ref stops React's dev-mode
  // double run from texting twice.
  useEffect(() => {
    if (params.sentAt || sentOnMount.current) return;
    sentOnMount.current = true;
    (async () => {
      const result = await sendCode(phone, { createAccount: true });
      setSending(false);
      if (result) setProblem(result);
      else setSentAt(Date.now());
    })();
  }, [params.sentAt, phone]);

  // Ticks once a second for the "new code in 0:42" countdown
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Move on once signed in AND the setup is saved/loaded. (Sign-in still goes
  // to Home if loading failed: Home shows a "Try again" banner.)
  const savedSetup = inSetup && !openedExisting;
  // "Someone invited me" has to know for sure whether she's invited, so it
  // waits for a real load (no going on to Home after a failed one)
  const dataDone =
    syncStatus === "ready" ||
    (!savedSetup && !invitedFlow && syncStatus === "failed");
  const loaded = verified && !!session && syncStatus === "ready";
  /**
   * "Someone invited me", but the account isn't an invited one:
   * - notInvited: nobody has invited this number
   * - otherAccount: the number already has a caregiver's or a self account
   */
  const invitedProblem =
    invitedFlow && loaded && !isInvited
      ? isSelf || hasPeople
        ? ("otherAccount" as const)
        : ("notInvited" as const)
      : null;
  const invitedLoadFailed = verified && invitedFlow && syncStatus === "failed";
  useEffect(() => {
    if (!verified || !session || !dataDone) return;
    // Where to go depends on the account (self and invited ones have their own Home)
    if (isInvited) router.replace("/invitedHome");
    else if (invitedFlow) return; // not invited: the problem shows here instead
    else if (isSelf) router.replace(savedSetup ? "/selfSetup5" : "/selfHome");
    else router.replace(savedSetup ? "/connected" : "/caregiverHome");
  }, [verified, session, dataDone, savedSetup, isSelf, isInvited, invitedFlow]);
  const setupSaveFailed = verified && savedSetup && syncStatus === "failed";

  // Not invited: sign out of the account the code just made, and try again
  const tryAnotherNumber = async () => {
    await signOutOfMira();
    reset();
    router.replace("/invited");
  };
  const backToStart = async () => {
    await signOutOfMira();
    reset();
    router.replace("/");
  };
  const openExisting = () => {
    setOpenedExisting(true);
    retry(); // loads the account as it is, without the setup
  };

  const playShake = () => {
    if (reduceMotion) return;
    shake.setValue(0);
    Animated.sequence(
      [-8, 7, -5, 3, 0].map((toValue) =>
        Animated.timing(shake, { toValue, duration: 70, useNativeDriver: true }),
      ),
    ).start();
  };

  const submit = async (value: string) => {
    if (!sentAt || value.length !== CODE_LENGTH || checking) return;
    setChecking(true);
    setProblem(null);
    // Setup: once this code signs them in, save what they typed in steps 1–3
    if (inSetup) prepareSetupSave({ isSelf: selfSetup });
    setOpenedExisting(false);
    const result = await checkCode(phone, value, sentAt);
    if (result) {
      cancelSetupSave();
      setChecking(false);
      setProblem(result);
      if (result === "wrongCode") playShake();
      return;
    }
    setVerified(true); // the effect above navigates once the session arrives
  };

  const onChangeCode = (text: string) => {
    const digits = text.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(digits);
    if (problem === "wrongCode") setProblem(null);
    if (digits.length === CODE_LENGTH) submit(digits);
  };

  const secondsLeft = sentAt
    ? Math.max(0, Math.ceil((sentAt + RESEND_AFTER_MS - now) / 1000))
    : 0;
  const busy =
    (checking || verified) && !setupSaveFailed && !invitedProblem && !invitedLoadFailed;
  const canResend =
    !sending && !busy && (secondsLeft === 0 || problem === "expired");
  const wrong = problem === "wrongCode";
  const expired = problem === "expired";
  const canSubmit = code.length === CODE_LENGTH && !!sentAt && !busy;
  const line = problem ? LINES[problem] : undefined;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else
      router.replace(
        selfSetup ? "/selfSetup4" : inSetup ? "/caregiverSetup3" : invitedFlow ? "/invited" : "/signIn",
      );
  };
  const changeNumber = () => {
    if (selfSetup) router.navigate("/selfSetup1");
    else if (inSetup) router.navigate("/caregiverSetup1");
    else goBack();
  };

  const timeLeft = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;
  const invitedStuck = invitedProblem || invitedLoadFailed;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        <BackButton onPress={goBack} />
      </View>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <View style={styles.heading}>
          <AppText style={styles.title} accessibilityRole="header">
            {selfSetup
              ? "Confirm your number to start Mira"
              : inSetup
                ? "Confirm your number to send the invite"
                : "Enter the code"}
          </AppText>
          <AppText style={styles.body}>
            {inSetup ? "So we know this phone is yours, we texted a code to " : "We texted it to "}
            <AppText style={styles.bodyStrong}>{formatPhone(phone)}</AppText>. It fills in by itself
            when it arrives.
          </AppText>
        </View>

        <Pressable onPress={() => inputRef.current?.focus()} accessible={false}>
          <Animated.View style={[styles.boxes, { transform: [{ translateX: shake }] }]}>
            {Array.from({ length: CODE_LENGTH }, (_, i) => {
              const digit = code[i] ?? "";
              const active = i === code.length && !busy && !wrong;
              return (
                <View
                  key={i}
                  style={[
                    styles.box,
                    active && styles.boxActive,
                    wrong && styles.boxWrong,
                    expired && styles.boxExpired,
                  ]}
                >
                  <AppText
                    style={[
                      styles.digit,
                      wrong && { color: Colors.alertDeep },
                      expired && { color: Colors.mutedAlt },
                    ]}
                  >
                    {digit}
                  </AppText>
                  {active && <View style={styles.caret} />}
                </View>
              );
            })}
          </Animated.View>
          {/* One real (invisible) field on top of the boxes: lets the phone
              fill in the code from the text, and lets screen readers read it */}
          <TextInput
            ref={inputRef}
            style={styles.hiddenInput}
            value={code}
            onChangeText={onChangeCode}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            maxLength={CODE_LENGTH}
            accessibilityLabel="6-digit code"
            caretHidden
            autoFocus
            editable={!busy}
          />
        </Pressable>

        {sending && <Status text="Sending your code…" />}
        {busy && (
          <Status
            text={
              !verified
                ? "Checking your code…"
                : savedSetup
                  ? "Saving your setup…"
                  : invitedFlow
                    ? "Finding your invite…"
                    : "Loading your account…"
            }
          />
        )}

        {invitedProblem === "notInvited" && (
          <>
            <Problem text="We don't have an invite for this number." />
            <View style={styles.amberBox}>
              <AlertCircleIcon size={20} color={Colors.amberInk2} />
              <AppText style={styles.amberText}>
                Ask the person who set up Mira for you to check your number, or try the number their
                text came to.
              </AppText>
            </View>
          </>
        )}
        {invitedProblem === "otherAccount" && (
          <Problem text="This number already has a Mira account, so it can't be an invited one too. You can open that account." />
        )}
        {invitedLoadFailed && (
          <Problem text="Your number is confirmed, but we couldn't reach Mira to find your invite. Check that you're online, then try again." />
        )}
        {setupSaveFailed && (
          <Problem
            text={
              setupRefused
                ? selfSetup
                  ? "This number already has a Mira account for looking after someone, so we didn't change it. Open it, or go back and use a different number."
                  : "This number already has a Mira account for checking in yourself, so we didn't change it. Open it, or go back and use a different number."
                : "Your number is confirmed, but we couldn't save your setup. Check that you're online, then try again."
            }
          />
        )}
        {expired && (
          <View style={styles.amberBox} accessibilityRole="alert" accessibilityLiveRegion="polite">
            <ClockIcon size={20} color={Colors.amberInk2} />
            <AppText style={styles.amberText}>
              This code has expired. Send yourself a new one below.
            </AppText>
          </View>
        )}
        {line && <Problem text={line} />}

        {canResend ? (
          <Pressable
            style={({ pressed }) => [styles.resend, pressed && styles.pressed]}
            onPress={send}
            accessibilityRole="button"
            accessibilityLabel="Send a new code"
          >
            <AppText style={styles.resendText}>Send a new code</AppText>
          </Pressable>
        ) : (
          sentAt !== null &&
          !busy &&
          !invitedStuck && (
            <View style={styles.waitRow}>
              <ClockIcon size={18} color={Colors.slate} />
              <AppText style={styles.waitText}>
                You can ask for a new code in <AppText style={styles.waitTime}>{timeLeft}</AppText>
              </AppText>
            </View>
          )
        )}

        <View style={styles.spacer} />
        <View style={styles.footer}>
          {inSetup && !setupSaveFailed && (
            <View style={styles.note}>
              <LockIcon size={18} color={Colors.slate} />
              <AppText style={styles.noteText}>
                This keeps check-ins private to you. Next time, sign in with this same number.
              </AppText>
            </View>
          )}
          {invitedProblem === "notInvited" ? (
            <>
              <PrimaryButton label="Try another number" arrow={false} onPress={tryAnotherNumber} />
              <SecondaryButton label="Back to start" onPress={backToStart} />
            </>
          ) : invitedProblem === "otherAccount" ? (
            <PrimaryButton
              label="Open my account"
              onPress={() => router.replace(isSelf ? "/selfHome" : "/caregiverHome")}
            />
          ) : invitedLoadFailed ? (
            <PrimaryButton label="Try again" arrow={false} onPress={retry} />
          ) : setupSaveFailed ? (
            <PrimaryButton
              label={setupRefused ? "Open my account" : "Try again"}
              arrow={!!setupRefused}
              onPress={setupRefused ? openExisting : retry}
            />
          ) : (
            <>
              {/* The code signs in by itself at 6 digits; this is for when it didn't (offline, etc.) */}
              {(inSetup || canSubmit) && (
                <PrimaryButton
                  label={
                    busy
                      ? inSetup
                        ? "Confirming…"
                        : "Signing in…"
                      : selfSetup
                        ? "Confirm and start"
                        : inSetup
                          ? "Confirm and send invite"
                          : "Sign in"
                  }
                  busy={busy}
                  disabled={!canSubmit && !busy}
                  onPress={() => submit(code)}
                />
              )}
              <SecondaryButton label="Use a different number" disabled={busy} onPress={changeNumber} />
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Status({ text }: { text: string }) {
  return (
    <View style={styles.statusRow} accessibilityRole="text">
      <ActivityIndicator color={Colors.indigo} />
      <AppText style={styles.statusText}>{text}</AppText>
    </View>
  );
}

function Problem({ text, icon }: { text: string; icon?: ReactNode }) {
  return (
    <View style={styles.problemRow} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {icon ?? <AlertCircleIcon size={20} color={Colors.alertText} />}
      <AppText style={styles.problemText}>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  topBar: {
    flexDirection: "row",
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
    gap: 20,
  },
  heading: {
    gap: 8,
  },
  title: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.7,
  },
  body: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
    lineHeight: 24,
  },
  bodyStrong: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
  },
  boxes: {
    flexDirection: "row",
    gap: 8,
  },
  box: {
    flex: 1,
    height: 64,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
    justifyContent: "center",
    alignItems: "center",
  },
  boxActive: {
    borderWidth: 2,
    borderColor: Colors.indigo,
    backgroundColor: Colors.lilacPale,
  },
  boxWrong: {
    borderWidth: 2,
    borderColor: Colors.alert,
    backgroundColor: Colors.alertBg2,
  },
  boxExpired: {
    backgroundColor: Colors.canvasRaised2,
  },
  caret: {
    position: "absolute",
    width: 2,
    height: 26,
    borderRadius: 1,
    backgroundColor: Colors.indigo,
  },
  digit: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 28,
    fontVariant: ["tabular-nums"],
  },
  hiddenInput: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.01, // fully invisible fields can't receive the code on some phones
    color: "transparent",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  statusText: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
  },
  amberBox: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: Colors.amberPale,
    flexDirection: "row",
    gap: 10,
  },
  amberText: {
    flex: 1,
    color: Colors.amberInk2,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 21,
  },
  problemRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  problemText: {
    flex: 1,
    color: Colors.alertText,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 21,
  },
  resend: {
    alignSelf: "flex-start",
    minHeight: 46,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
    justifyContent: "center",
  },
  resendText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
  },
  waitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  waitText: {
    flex: 1,
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 20,
  },
  waitTime: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontVariant: ["tabular-nums"],
  },
  spacer: {
    flexGrow: 1,
    minHeight: 4,
  },
  footer: {
    gap: 12,
  },
  note: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  noteText: {
    flex: 1,
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
});
