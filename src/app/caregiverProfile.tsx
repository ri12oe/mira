import { AppText } from "@/components/app-test";
import { BackButton } from "@/components/back-button";
import { BottomSheet } from "@/components/bottom-sheet";
import { Chip } from "@/components/chip";
import { FontFamily, FigtreeFont } from "@/constants/fonts";
import { useAuth } from "@/context/auth";
import { ConfirmSheet } from "@/components/confirm-sheet";
import { useCaregiverSetup } from "@/context/caregiver-setup";
import { deleteAccount } from "@/lib/account";
import { PhotoProblem, removeProfilePhoto, saveProfilePhoto } from "@/lib/photos";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Path, Svg } from "react-native-svg";
import { PrimaryButton } from "@/components/primary-button";
import { TextField } from "@/components/text-field";
import { Colors, Shadows } from "@/constants/theme";

const AVATAR_SIZE = 84;

const FIELD_LABELS = {
  name: "Name",
  phone: "Phone Number",
  email: "Email",
  relationship: "Relationship",
};
type ProfileField = keyof typeof FIELD_LABELS;
const RELATIONSHIPS = ["Family", "Friend", "Neighbor"];

function fieldError(field: ProfileField, value: string) {
  const trimmed = value.trim();
  if (field === "name" && !trimmed) return "Enter your first name.";
  if (field === "phone" && !/^\+?[\d\s().-]+$/.test(trimmed)) {
    return "Enter a valid phone number.";
  }
  if (field === "phone" && trimmed.replace(/\D/g, "").length < 7) {
    return "Enter a phone number with at least 7 digits.";
  }
  if (field === "email" && trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Enter a valid email address, or leave it blank.";
  }
  if (field === "relationship" && !trimmed) return "Enter how this person knows you.";
  return "";
}

export default function CaregiverProfile() {
  const {
    firstName, yourFirstName, yourPhone, yourEmail, yourPhotoUri, yourPhotoPath,
    caregiverRelationship, people, selectedId, update, updatePerson, reset,
  } = useCaregiverSetup();
  const selectedPerson = people.find((person) => person.id === selectedId);
  const personName = (selectedPerson?.firstName ?? firstName).trim();
  const [draft, setDraft] = useState({
    name: yourFirstName,
    phone: yourPhone,
    email: yourEmail,
    relationship: selectedPerson
      ? selectedPerson.caregiverRelationship ?? ""
      : caregiverRelationship,
  });
  const [field, setField] = useState<ProfileField | null>(null);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  // Name and email are typed right on the page (Figma redesign: 23 Your profile)
  const [fieldErrors, setFieldErrors] = useState({ name: "", email: "" });
  const type = (key: "name" | "email", text: string) => {
    setDraft((previous) => ({ ...previous, [key]: text }));
    setFieldErrors((previous) => ({ ...previous, [key]: "" }));
    setMessage("");
  };

  // "Delete my account": a sheet that lists what's deleted, then a second tap
  const [deleteSheet, setDeleteSheet] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteProblem, setDeleteProblem] = useState<string | null>(null);
  const confirmDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setDeleteProblem(null);
    const result = await deleteAccount();
    if (!result.ok) {
      setDeleting(false);
      setDeleteProblem(
        result.problem === "offline"
          ? "We couldn't reach Mira. Nothing was deleted. Check that you're online, then try again."
          : "Something went wrong and nothing was deleted. Please try again.",
      );
      return;
    }
    // Protected screens disappear, but old setup screens can remain in history.
    reset();
    router.dismissAll();
    router.replace("/");
  };

  const edit = (nextField: ProfileField) => {
    setValue(draft[nextField]);
    setError("");
    setMessage("");
    setField(nextField);
  };
  const finishEditing = () => {
    if (!field) return;
    const validationError = fieldError(field, value);
    if (validationError) {
      setError(validationError);
      return;
    }
    setDraft((previous) => ({ ...previous, [field]: value.trim() }));
    setField(null);
  };
  const save = () => {
    const errors = { name: fieldError("name", draft.name), email: fieldError("email", draft.email) };
    setFieldErrors(errors);
    if (errors.name || errors.email) {
      setMessage("");
      return;
    }
    update({
      yourFirstName: draft.name.trim(),
      yourEmail: draft.email.trim(),
      ...(!selectedPerson && { caregiverRelationship: draft.relationship.trim() }),
    });
    if (selectedPerson) {
      updatePerson(selectedPerson.id, { caregiverRelationship: draft.relationship.trim() });
    }
    setMessage("Your profile changes are saved.");
  };
  // The photo is saved in Supabase Storage (private), so it survives restarts
  const { session } = useAuth();
  const userId = session?.user.id;
  const [photoBusy, setPhotoBusy] = useState<null | "saving" | "removing">(null);
  const [photoMessage, setPhotoMessage] = useState("");

  const changePhoto = async () => {
    if (photoBusy || !userId) return;
    setPhotoMessage("");
    let photo: ImagePicker.ImagePickerAsset | undefined;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: false,
        // Square crop (it's shown as a circle) and compressed, so it uploads quickly
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });
      if (result.canceled) return;
      photo = result.assets[0];
    } catch (cause) {
      console.error("Unable to select a profile photo", cause);
      setPhotoMessage("We couldn't open your photos. Please try again.");
      return;
    }
    if (!photo?.base64) {
      setPhotoMessage("We couldn't use that photo. Please choose another one.");
      return;
    }

    setPhotoBusy("saving");
    const saved = await saveProfilePhoto(
      userId,
      { base64: photo.base64, mimeType: photo.mimeType ?? "image/jpeg" },
      yourPhotoPath,
    );
    setPhotoBusy(null);
    if (!saved.ok) {
      setPhotoMessage(PHOTO_PROBLEMS[saved.problem]);
      return;
    }
    // Show the new photo right away (the picked file, until the link is used next time)
    update({ yourPhotoPath: saved.path, yourPhotoUri: saved.link ?? photo.uri });
    setPhotoMessage("Your new photo is saved.");
  };

  const removePhoto = async () => {
    if (photoBusy || !userId) return;
    setPhotoMessage("");
    setPhotoBusy("removing");
    const removed = await removeProfilePhoto(userId, yourPhotoPath);
    setPhotoBusy(null);
    if (!removed.ok) {
      setPhotoMessage(PHOTO_PROBLEMS[removed.problem]);
      return;
    }
    update({ yourPhotoPath: null, yourPhotoUri: "" });
    setPhotoMessage("Your photo is removed.");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <BackButton />
          <AppText style={styles.headerTitle} accessibilityRole="header">
            Your profile
          </AppText>
        </View>

        <View style={styles.avatarBlock}>
          <View style={styles.avatar}>
            {yourPhotoUri ? (
              <Image
                source={{ uri: yourPhotoUri }}
                style={styles.avatarImage}
                contentFit="cover"
                accessibilityLabel="Your profile photo"
                onError={(event) => {
                  console.error("Unable to display profile photo", event.error);
                  setPhotoMessage("Your photo couldn't be shown right now. It's still saved.");
                }}
              />
            ) : (
              <AppText style={styles.avatarText}>
                {draft.name.trim().charAt(0).toUpperCase() || "?"}
              </AppText>
            )}
            {photoBusy && (
              <View style={styles.avatarBusy} accessibilityLabel={photoBusy === "saving" ? "Saving your photo" : "Removing your photo"}>
                <ActivityIndicator color={Colors.white} />
              </View>
            )}
          </View>
          <View style={styles.avatarText2}>
            <AppText style={styles.name} numberOfLines={1}>
              {draft.name.trim() || "You"}
            </AppText>
            <View style={styles.photoLinks}>
              <Pressable
                style={({ pressed }) => [styles.link, pressed && styles.pressed]}
                onPress={changePhoto}
                disabled={!!photoBusy}
                accessibilityRole="button"
                accessibilityState={{ busy: !!photoBusy }}
              >
                <AppText style={styles.linkText}>Change photo</AppText>
              </Pressable>
              {yourPhotoPath && !photoBusy && (
                <Pressable
                  style={({ pressed }) => [styles.link, pressed && styles.pressed]}
                  onPress={removePhoto}
                  accessibilityRole="button"
                >
                  <AppText style={[styles.linkText, styles.removeText]}>Remove</AppText>
                </Pressable>
              )}
            </View>
          </View>
        </View>
        {(photoBusy || photoMessage) && (
          <AppText style={styles.photoMessage} accessibilityLiveRegion="polite">
            {photoBusy === "saving" ? "Saving your photo…" : photoBusy === "removing" ? "Removing your photo…" : photoMessage}
          </AppText>
        )}

        <View style={styles.fieldBlock}>
          <TextField
            label="Your first name"
            value={draft.name}
            onChangeText={(text) => type("name", text)}
            error={fieldErrors.name}
            autoCapitalize="words"
            autoComplete="given-name"
            returnKeyType="done"
          />
          <AppText style={styles.hint}>
            {personName ? `${personName} sees this name in Mira's texts.` : "The people you look after see this name."}
          </AppText>
        </View>
        <View style={styles.fieldBlock}>
          {/* The sign-in number: changing it would need a new texted code */}
          <TextField label="Phone number" value={draft.phone} editable={false} />
          <AppText style={styles.hint}>
            You sign in with this number. To change it, sign in with the new one.
          </AppText>
        </View>
        <View style={styles.fieldBlock}>
          <TextField
            label="Email (optional)"
            value={draft.email}
            onChangeText={(text) => type("email", text)}
            error={fieldErrors.email}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="done"
          />
          <AppText style={styles.hint}>Only for replies from support.</AppText>
        </View>
        <Pressable
          style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          onPress={() => edit("relationship")}
          accessibilityRole="button"
          accessibilityLabel={`${personName ? `How ${personName} knows you` : "How they know you"}: ${draft.relationship || "not set"}. Change`}
        >
          <View style={styles.rowFrame}>
            <AppText style={styles.rowLabel}>
              {personName ? `How ${personName} knows you` : "How they know you"}
            </AppText>
            <AppText style={styles.rowValue}>{draft.relationship || "Add a relationship"}</AppText>
          </View>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none">
            <Path d="m9 6 6 6-6 6" stroke={Colors.slate} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </Pressable>

        <View style={styles.action}>
          {message ? (
            <AppText style={styles.feedback} accessibilityLiveRegion="polite">
              {message}
            </AppText>
          ) : null}
          <PrimaryButton label="Save changes" arrow={false} onPress={save} />
          <Pressable
            style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
            accessibilityRole="button"
            onPress={() => {
              setDeleteProblem(null);
              setDeleteSheet(true);
            }}
            accessibilityHint="Asks you to confirm twice"
          >
            <AppText style={styles.deleteButtonText}>Delete my account</AppText>
          </Pressable>
        </View>
      </ScrollView>
      <BottomSheet
        visible={field !== null}
        title={field ? `Change ${FIELD_LABELS[field]}` : ""}
        onClose={() => setField(null)}
        keyboardAware
      >
        {field !== null && (
          <>
            {field === "relationship" && (
              <View style={styles.chips}>
                {RELATIONSHIPS.map((relationship) => (
                  <Chip
                    key={relationship}
                    label={relationship}
                    variant="pill"
                    selected={value === relationship}
                    onPress={() => { setValue(relationship); setError(""); }}
                  />
                ))}
              </View>
            )}
            <TextInput
              key={field}
              value={value}
              onChangeText={(text) => { setValue(text); setError(""); }}
              style={styles.input}
              placeholder={field === "relationship" ? "e.g. Family or Coworker" : FIELD_LABELS[field]}
              placeholderTextColor={Colors.slate}
              accessibilityLabel={FIELD_LABELS[field]}
              autoFocus
              autoCapitalize={field === "email" ? "none" : "words"}
              autoCorrect={field === "name" || field === "relationship"}
              keyboardType={field === "phone" ? "phone-pad" : field === "email" ? "email-address" : "default"}
              autoComplete={field === "name" ? "given-name" : field === "phone" ? "tel" : field === "email" ? "email" : "off"}
              onSubmitEditing={finishEditing}
              returnKeyType="done"
            />
            {error ? <AppText style={styles.error} accessibilityLiveRegion="polite">{error}</AppText> : null}
            <PrimaryButton label="Done" arrow={false} onPress={finishEditing} />
            <AppText style={styles.hint}>Tap Save changes on your profile to save it.</AppText>
          </>
        )}
      </BottomSheet>
      <ConfirmSheet
        visible={deleteSheet}
        title="Delete your account?"
        consequences={[
          "Your profile and photo are deleted.",
          `Everyone you look after${personName ? `, including ${personName},` : ""} is removed, and Mira stops checking in on them.`,
          "All check-in history and alerts are deleted.",
          "Nobody gets alerted by Mira anymore.",
        ]}
        confirmLabel="Delete my account"
        secondStep={{
          question: "This can't be undone. Are you sure?",
          confirmLabel: "Yes, delete everything",
        }}
        busy={deleting}
        problem={deleteProblem}
        onConfirm={confirmDelete}
        onClose={() => setDeleteSheet(false)}
      />
    </SafeAreaView>
  );
}

const PHOTO_PROBLEMS: Record<PhotoProblem, string> = {
  unsupported: "That kind of photo isn't supported. Please choose a JPEG or PNG photo.",
  offline: "We couldn't save your photo. Check that you're online, then try again.",
  failed: "We couldn't save your photo. Please try again.",
};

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
  avatarBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    backgroundColor: Colors.amberPale,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  avatarText: {
    color: Colors.amberInk2,
    fontFamily: FontFamily.bold,
    fontSize: 32,
  },
  avatarBusy: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(21, 22, 58, 0.45)",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText2: {
    flex: 1,
    gap: 2,
  },
  name: {
    color: Colors.ink,
    fontFamily: FontFamily.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  photoLinks: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 16,
  },
  link: {
    minHeight: 44,
    justifyContent: "center",
  },
  linkText: {
    color: Colors.indigo,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
  removeText: {
    color: Colors.alertText,
  },
  photoMessage: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 21,
  },
  fieldBlock: {
    gap: 8,
  },
  hint: {
    color: Colors.slate,
    fontFamily: FigtreeFont.medium,
    fontSize: 15,
    lineHeight: 21,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 22,
    backgroundColor: Colors.white,
    ...Shadows.card,
  },
  rowFrame: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    color: Colors.slate,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
  },
  rowValue: {
    color: Colors.ink,
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
  },
  action: {
    marginTop: "auto",
    gap: 8,
    paddingTop: 12,
  },
  feedback: {
    color: Colors.mintInk,
    fontFamily: FigtreeFont.bold,
    fontSize: 16,
    textAlign: "center",
  },
  deleteButton: {
    minHeight: 48,
    alignSelf: "center",
    paddingHorizontal: 20,
    justifyContent: "center",
  },
  deleteButtonText: {
    color: Colors.alertText,
    fontFamily: FigtreeFont.extraBold,
    fontSize: 17,
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  input: {
    minHeight: 58,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
    color: Colors.ink,
    fontFamily: FigtreeFont.medium,
    fontSize: 17,
  },
  error: {
    color: Colors.alert,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.8,
  },
});
