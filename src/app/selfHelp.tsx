import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { FaqRow } from "@/components/faq-row";
import PhoneIcon from "@/components/icons/PhoneIcon";
import { FigtreeFont } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { avatarColors } from "@/utils/avatar-colors";
import * as Linking from "expo-linking";
import { ReactNode, useState } from "react";
import { LayoutAnimation, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Help for someone checking in for themselves (Figma redesign: 34 Help · Ana) */
export default function SelfHelp() {
  const { backups } = useCaregiverSetup();
  const firstBackup = backups[0];
  const backupName = firstBackup?.name ?? "your backup";
  const [openIndex, setOpenIndex] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  // Self users check in with the app only, so Mira reminds them there (no call)
  const faqs = [
    {
      q: "What if I forget to check in?",
      a: `Mira sends you a reminder in the app. If you still don't check in, Mira lets ${backupName} know so they can check on you.`,
    },
    {
      q: "Can I take a break?",
      a: "Yes. Go to Settings and turn on Take a break. Nobody is alerted until you turn it back off.",
    },
    {
      q: `What does ${firstBackup?.name ?? "my backup"} see?`,
      a: "Only whether you checked in, and when. Never your messages or where you are.",
    },
    {
      q: "I tapped I'm okay, but I'm not. What now?",
      a: `Tap "I need help" on Home to call or text ${backupName} right away.`,
    },
  ];

  const toggle = (i: number) => {
    // smooth open/close instead of a jump
    LayoutAnimation.configureNext(LayoutAnimation.create(200, "easeInEaseOut", "opacity"));
    setOpenIndex((current) => (current === i ? -1 : i));
  };

  const callBackup = () => {
    if (!firstBackup) return;
    const dial = firstBackup.phone.trim().replace(/[^\d+]/g, "");
    if (!/\d/.test(dial)) {
      setNotice(`We don't have a phone number for ${firstBackup.name}.`);
      return;
    }
    setNotice(null);
    Linking.openURL(`tel:${dial}`).catch(() =>
      setNotice(`We couldn't open the phone. You can call ${firstBackup.name} at ${firstBackup.phone}.`),
    );
  };

  const colors = avatarColors(0);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <BackButton />
          <AppText style={styles.headerTitle} accessibilityRole="header">
            Help
          </AppText>
        </View>

        <ContactCard
          primary
          icon={<PhoneIcon size={24} color={Colors.white} />}
          title="Call Mira support"
          line="Talk to a real person"
          onPress={() => setNotice("Calling Mira support isn't available yet. Please check back soon.")}
        />
        {firstBackup && (
          <ContactCard
            icon={
              <View style={[styles.avatar, { backgroundColor: colors.background }]}>
                <AppText style={[styles.avatarText, { color: colors.text }]}>
                  {firstBackup.name.charAt(0).toUpperCase()}
                </AppText>
              </View>
            }
            title={`Call ${firstBackup.name}`}
            line={firstBackup.relationship}
            onPress={callBackup}
          />
        )}
        {notice && (
          <AppText style={styles.notice} accessibilityRole="alert">
            {notice}
          </AppText>
        )}

        <View style={styles.questions}>
          <AppText style={styles.sectionTitle} accessibilityRole="header">
            COMMON QUESTIONS
          </AppText>
          {faqs.map((item, index) => (
            <FaqRow
              key={item.q}
              question={item.q}
              answer={item.a}
              open={openIndex === index}
              onToggle={() => toggle(index)}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ContactCard({
  icon,
  title,
  line,
  primary = false,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  line: string;
  primary?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${line}`}
      style={({ pressed }) => [styles.contact, primary ? styles.contactPrimary : Shadows.card, pressed && styles.pressed]}
    >
      <View style={[styles.tile, primary && styles.tilePrimary]}>{icon}</View>
      <View style={styles.contactText}>
        <AppText style={[styles.contactTitle, primary && styles.onPrimary]}>{title}</AppText>
        <AppText style={[styles.contactLine, primary && styles.onPrimarySoft]}>{line}</AppText>
      </View>
    </Pressable>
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
    gap: 16,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginBottom: 4,
  },
  headerTitle: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 19,
  },
  contact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 18,
    borderRadius: 24,
    backgroundColor: Colors.white,
  },
  contactPrimary: {
    backgroundColor: Colors.indigo,
    ...Shadows.glow,
  },
  tile: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.lilac,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  tilePrimary: {
    backgroundColor: "rgba(255, 255, 255, 0.18)",
  },
  avatar: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: FigtreeFont.extraBold,
    fontSize: 20,
  },
  contactText: {
    flex: 1,
    gap: 2,
  },
  contactTitle: {
    color: Colors.ink,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 19,
  },
  contactLine: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
  },
  onPrimary: {
    color: Colors.white,
  },
  onPrimarySoft: {
    color: Colors.lilac,
  },
  notice: {
    color: Colors.alertDeep,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 16,
    lineHeight: 22,
  },
  questions: {
    gap: 10,
    marginTop: 8,
  },
  sectionTitle: {
    color: Colors.slate,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 14,
    letterSpacing: 0.8,
  },
  pressed: {
    opacity: 0.85,
  },
});
