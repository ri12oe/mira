import { ComponentProps, useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

import { AppText, useTextScale } from "@/components/app-test";
import AlertCircleIcon from "@/components/icons/AlertCircleIcon";
import { FigtreeFont } from "@/constants/fonts";
import { Colors } from "@/constants/theme";

type Props = Omit<ComponentProps<typeof TextInput>, "style" | "placeholderTextColor"> & {
  label: string;
  /** Shown under the field with an icon; the border turns red too. */
  error?: string | null;
};

/**
 * A labelled text input (Figma redesign: Input): white, 18px corners, at
 * least 58px tall, indigo border while typing, and errors in words under the
 * field. The typed text grows with "Bigger text" like the rest of the app.
 */
export function TextField({ label, error, onFocus, onBlur, ...input }: Props) {
  const scale = useTextScale();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrap}>
      <AppText style={styles.label}>{label}</AppText>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={error ?? undefined}
        placeholderTextColor={Colors.slate}
        {...input}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          { fontSize: 17 * scale, minHeight: Math.max(58, 58 * scale) },
          focused && styles.inputFocused,
          !!error && styles.inputError,
        ]}
      />
      {!!error && (
        <View style={styles.errorRow} accessibilityLiveRegion="polite">
          <AlertCircleIcon size={20} color={Colors.alertText} />
          <AppText style={styles.errorText}>{error}</AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 8,
    alignSelf: "stretch",
  },
  label: {
    fontFamily: FigtreeFont.bold,
    fontSize: 17,
    color: Colors.ink,
    lineHeight: 22.1,
  },
  input: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignSelf: "stretch",
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.white,
    color: Colors.ink,
    fontFamily: FigtreeFont.medium,
  },
  // Thicker border without the field changing size: the extra width comes out of the padding
  inputFocused: {
    borderWidth: 2,
    borderColor: Colors.indigo,
    paddingHorizontal: 15.5,
    paddingVertical: 11.5,
  },
  inputError: {
    borderWidth: 2,
    borderColor: Colors.alert,
    paddingHorizontal: 15.5,
    paddingVertical: 11.5,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  errorText: {
    flex: 1,
    color: Colors.alertText,
    fontFamily: FigtreeFont.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
});
