import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { Dot } from "@/components/dot";
import { DotSays } from "@/components/dot-says";
import AlertCircleIcon from "@/components/icons/AlertCircleIcon";
import { PrimaryButton } from "@/components/primary-button";
import { Rise } from "@/components/rise";
import { SecondaryButton } from "@/components/secondary-button";
import { SpeechBubble } from "@/components/speech-bubble";
import { TextField } from "@/components/text-field";
import { FigtreeFont, FontFamily } from "@/constants/fonts";
import { Colors } from "@/constants/theme";
import { AuthProblem, sendCode } from "@/lib/auth";
import { toE164 } from "@/utils/phone";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Problem = AuthProblem | "badNumber";

/** One plain line under the phone field */
const LINES: Record<Problem, string> = {
  noAccount: "We don't have an account for this number.",
  badNumber: "That number looks too short. Enter all 10 digits.",
  offline: "We couldn't reach Mira. Check that you're online, then try again.",
  tooSoon: "We just sent a code. Wait a minute, then try again.",
  notSent: "We couldn't send a text right now. Please try again in a few minutes.",
  wrongCode: "Something went wrong. Please try again.",
  expired: "Something went wrong. Please try again.",
  unknown: "Something went wrong. Please try again.",
};

/** The words that differ between "Sign in" and "Someone invited me" */
const WORDS = {
  signIn: {
    title: "Sign in",
    body: "Enter the phone number you use with Mira. We'll text you a 6-digit code.",
    hint: "Only used to sign you in and send alerts.",
  },
  invited: {
    title: "Join with your number",
    body: "Use the number your invite came to. Signing in is your yes.",
    hint: "We'll text you a code.",
  },
};

/**
 * Enter your phone number, then get a code (Figma redesign 13 and 15).
 * - signIn: "I already have an account" (never creates an account)
 * - invited: "Someone invited me" (creates Lin's account the first time;
 *   signing in with the invited number is her YES). Mint, with Dot cheering.
 */
export function PhoneSignIn({ mode }: { mode: "signIn" | "invited" }) {
  const words = WORDS[mode];
  const invited = mode === "invited";
  const [phone, setPhone] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  const textMeACode = async () => {
    if (sending) return;
    const e164 = toE164(phone);
    if (!e164) {
      setProblem("badNumber");
      return;
    }
    setProblem(null);
    setSending(true);
    const result = await sendCode(e164, { createAccount: invited });
    setSending(false);
    if (result) {
      setProblem(result);
      return;
    }
    router.push({
      pathname: "/verifyCode",
      params: { phone: e164, context: mode, sentAt: String(Date.now()) },
    });
  };

  return (
    <SafeAreaView style={[styles.container, invited && styles.containerInvited]}>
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
        {invited ? (
          <Rise style={styles.invitedHero}>
            <SpeechBubble text="Someone is looking out for you!" />
            <Dot size={128} pose="cheer" ringColor={Colors.teal} fillColor={Colors.mint} label={null} />
          </Rise>
        ) : (
          <Rise>
            <DotSays text="Welcome back!" />
          </Rise>
        )}

        <Rise delay={80} style={styles.heading}>
          <AppText style={styles.title} accessibilityRole="header">
            {words.title}
          </AppText>
          <AppText style={styles.body}>{words.body}</AppText>
        </Rise>

        <Rise delay={140} style={styles.field}>
          <TextField
            label="Your phone number"
            value={phone}
            onChangeText={(text) => {
              setPhone(text);
              setProblem(null);
            }}
            error={problem ? LINES[problem] : null}
            onSubmitEditing={textMeACode}
            placeholder="(555) 123-4567"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            returnKeyType="send"
            autoFocus
          />
          {!problem && <AppText style={styles.hint}>{words.hint}</AppText>}
        </Rise>

        {/* A sign-in for a number with no account: offer the two ways in */}
        {problem === "noAccount" && (
          <View style={styles.noAccount} accessibilityLiveRegion="polite">
            <View style={styles.noAccountRow}>
              <AlertCircleIcon size={20} color={Colors.amberInk2} />
              <AppText style={styles.noAccountText}>
                Check the number, or start Mira as someone new. If a family member set it up for
                you, choose “Someone invited me”.
              </AppText>
            </View>
          </View>
        )}

        <View style={styles.spacer} />
        <View style={styles.footer}>
          {problem === "noAccount" ? (
            <>
              <PrimaryButton label="Get started instead" onPress={() => router.replace("/whoUsesMira")} />
              <SecondaryButton label="Someone invited me" onPress={() => router.replace("/invited")} />
            </>
          ) : (
            <PrimaryButton
              label={sending ? "Sending your code…" : "Text me a code"}
              busy={sending}
              onPress={textMeACode}
            />
          )}
          {!invited && problem !== "noAccount" && (
            <Pressable
              style={styles.link}
              accessibilityRole="link"
              accessibilityLabel="New to Mira? Get started"
              onPress={() => router.replace("/whoUsesMira")}
            >
              <AppText style={styles.linkText}>
                New to Mira? <AppText style={styles.linkStrong}>Get started</AppText>
              </AppText>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  containerInvited: {
    backgroundColor: Colors.mint,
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
    gap: 24,
  },
  invitedHero: {
    alignItems: "center",
    gap: 4,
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
  field: {
    gap: 8,
  },
  hint: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 20,
  },
  noAccount: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: Colors.amberPale,
  },
  noAccountRow: {
    flexDirection: "row",
    gap: 10,
  },
  noAccountText: {
    flex: 1,
    color: Colors.amberInk2,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 21,
  },
  spacer: {
    flexGrow: 1,
    minHeight: 4,
  },
  footer: {
    gap: 12,
  },
  link: {
    alignSelf: "center",
    minHeight: 44,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  linkText: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 16,
  },
  linkStrong: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
  },
});
