import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { DotSays } from "@/components/dot-says";
import MessageIcon from "@/components/icons/MessageIcon";
import PhoneIcon from "@/components/icons/PhoneIcon";
import { SecondaryButton } from "@/components/secondary-button";
import { FigtreeFont } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { ReactNode, useState } from "react";
import { Alert, LayoutAnimation, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Path, Svg } from "react-native-svg";

/** The questions, with the name of the person you look after ("Lin") */
const faqs = (name: string) => [
  {
    q: `What happens if ${name} misses a check-in?`,
    a: `Mira sends ${name} a gentle reminder, then alerts you, then your backups in order. If ${name} checks in at any point, the alerts stop.`,
  },
  {
    q: `Does Mira read ${name}'s messages?`,
    a: `No. Mira only shares whether ${name} checked in and when. Never what a message says or where ${name} is.`,
  },
  {
    q: "How do I pause check-ins for a trip?",
    a: "Go to Settings and turn on Pause check-ins. Nobody is alerted until you turn it back off.",
  },
  {
    q: `Can two people look after ${name}?`,
    a: `Yes. Add someone as a backup in People and they're alerted after you. Another caregiver can also set ${name} up in their own Mira; one check-in counts for both.`,
  },
  {
    q: `Does ${name} need a smartphone?`,
    a: "No. Text replies and phone calls work on any phone, including landlines for calls.",
  },
];

/** Figma redesign: 24 Help and support */
export default function HelpAndSupport() {
  const { firstName } = useCaregiverSetup();
  const name = firstName.trim() || "your person";
  const questions = faqs(name);
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (i: number) => {
    // smooth open/close instead of a jump
    LayoutAnimation.configureNext(LayoutAnimation.create(200, "easeInEaseOut", "opacity"));
    setOpenIndex((current) => (current === i ? -1 : i));
  };

  const comingSoon = (what: string) =>
    Alert.alert("Coming soon", `${what} isn't available yet. Please check back soon.`);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <BackButton />
          <AppText style={styles.headerTitle} accessibilityRole="header">
            Help and support
          </AppText>
        </View>
        <DotSays text="Stuck? A real person can help." />
        <View style={styles.contact}>
          <ContactCard
            primary
            icon={<PhoneIcon size={24} color={Colors.white} />}
            title="Call us"
            line="Talk to a person"
            onPress={() => comingSoon("Calling support")}
          />
          <ContactCard
            icon={<MessageIcon size={24} color={Colors.indigo} />}
            title="Message us"
            line="We reply by email within a day"
            onPress={() => comingSoon("Messaging support")}
          />
        </View>
        <View style={styles.questions}>
          <AppText style={styles.sectionTitle} accessibilityRole="header">
            COMMON QUESTIONS
          </AppText>
          {questions.map((item, index) => (
            <FaqRow
              key={item.q}
              question={item.q}
              answer={item.a}
              open={openIndex === index}
              onToggle={() => toggle(index)}
            />
          ))}
        </View>
        <SecondaryButton label="Send us feedback" onPress={() => comingSoon("Sending feedback")} style={styles.feedback} />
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
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${line}`}
      onPress={onPress}
      style={({ pressed }) => [styles.contactCard, primary ? styles.contactPrimary : Shadows.card, pressed && styles.pressed]}
    >
      <View style={[styles.contactTile, primary && styles.contactTilePrimary]}>{icon}</View>
      <AppText style={[styles.contactTitle, primary && styles.onPrimary]}>{title}</AppText>
      <AppText style={[styles.contactLine, primary && styles.onPrimarySoft]}>{line}</AppText>
    </Pressable>
  );
}

function FaqRow({
  question,
  answer,
  open,
  onToggle,
}: {
  question: string;
  answer: string;
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <View style={styles.faq}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={question}
        style={({ pressed }) => [styles.faqQuestion, pressed && styles.pressed]}
      >
        <AppText style={styles.faqQuestionText}>{question}</AppText>
        {/* + turns into × when open */}
        <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
          <Path
            d={open ? "M6 6l12 12M18 6 6 18" : "M12 5v14M5 12h14"}
            stroke={Colors.indigo}
            strokeWidth={2.4}
            strokeLinecap="round"
          />
        </Svg>
      </Pressable>
      {open && <AppText style={styles.faqAnswer}>{answer}</AppText>}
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
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  headerTitle: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 19,
  },
  contact: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  contactCard: {
    flexGrow: 1,
    flexBasis: 150,
    minHeight: 160,
    padding: 16,
    gap: 6,
    borderRadius: 24,
    backgroundColor: Colors.white,
  },
  contactPrimary: {
    backgroundColor: Colors.indigo,
    ...Shadows.glow,
  },
  contactTile: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.lilac,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  contactTilePrimary: {
    backgroundColor: "rgba(255, 255, 255, 0.18)",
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
    lineHeight: 21,
  },
  onPrimary: {
    color: Colors.white,
  },
  onPrimarySoft: {
    color: Colors.lilac,
  },
  questions: {
    gap: 10,
  },
  sectionTitle: {
    color: Colors.slate,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 14,
    letterSpacing: 0.8,
  },
  faq: {
    borderRadius: 22,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  faqQuestion: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  faqQuestionText: {
    flex: 1,
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
    lineHeight: 23,
  },
  faqAnswer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    marginTop: -4,
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 16,
    lineHeight: 23,
  },
  feedback: {
    marginTop: 4,
  },
  pressed: {
    opacity: 0.85,
  },
});
