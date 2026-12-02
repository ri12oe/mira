import { Href } from "expo-router";
import { TabList, TabSlot, TabTrigger, Tabs, TabTriggerSlotProps } from "expo-router/ui";
import { ComponentRef, Ref } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Path } from "react-native-svg";

import { AppText } from "@/components/app-test";
import { FigtreeFont } from "@/constants/fonts";
import { Colors, Shadows } from "@/constants/theme";

export type WebTab = {
  /** The route's file name, e.g. "caregiverHome" */
  name: string;
  href: Href;
  label: string;
  icon: "home" | "history" | "people" | "settings";
};

/**
 * Tabs for the web only (used by the `_layout.web.tsx` files).
 * On iOS and Android the system draws the tab bar (NativeTabs), but on the
 * web NativeTabs puts a small bar at the top. This draws the redesign's
 * floating pill bar at the bottom instead (Figma redesign: Tab bar).
 */
export function WebTabs({ tabs }: { tabs: WebTab[] }) {
  const insets = useSafeAreaInsets();
  return (
    <Tabs style={styles.root}>
      {/* expo-router's slot never shrinks, so a tall page (History) would push the
          bar off screen and never scroll. Letting it shrink keeps each page's
          ScrollView the height of the space above the bar. */}
      <TabSlot style={styles.slot} />
      {/* TabList must be a direct child of Tabs: that's how Tabs finds the triggers */}
      <TabList style={[styles.bar, { marginBottom: Math.max(16, insets.bottom) }]}>
        {tabs.map((tab) => (
          <TabTrigger key={tab.name} name={tab.name} href={tab.href} asChild>
            <TabButton label={tab.label} icon={tab.icon} />
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}

type TabButtonProps = TabTriggerSlotProps & { label: string; icon: WebTab["icon"] };

// TabTrigger passes onPress, isFocused and ref (React 19: ref is a normal prop)
function TabButton({ label, icon, isFocused, ref, ...props }: TabButtonProps) {
  // expo-router types this ref as the View component itself, not a view instance
  const viewRef = ref as unknown as Ref<ComponentRef<typeof View>>;
  const color = isFocused ? Colors.indigo : Colors.slate;
  return (
    <Pressable
      ref={viewRef}
      {...props}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: !!isFocused }}
      style={({ pressed }) => [styles.tab, isFocused && styles.tabFocused, pressed && styles.pressed]}
    >
      <TabIcon icon={icon} color={color} />
      <AppText style={[styles.label, { color }]} numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

function TabIcon({ icon, color }: { icon: WebTab["icon"]; color: string }) {
  const stroke = { stroke: color, strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
      {icon === "home" && <Path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" {...stroke} />}
      {icon === "history" && (
        <>
          <Circle cx={12} cy={12} r={8.5} {...stroke} />
          <Path d="M12 7.5V12l3 2" {...stroke} />
        </>
      )}
      {icon === "people" && (
        <>
          <Circle cx={9} cy={8.5} r={3.5} {...stroke} />
          <Path d="M2.5 19.5c.6-3.3 3.2-5 6.5-5s5.9 1.7 6.5 5" {...stroke} />
          <Path d="M15.5 5.2a3.5 3.5 0 0 1 0 6.6M18 14.8c1.9.7 3.1 2.3 3.5 4.7" {...stroke} />
        </>
      )}
      {icon === "settings" && (
        <>
          <Circle cx={12} cy={12} r={3} {...stroke} />
          <Path
            d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"
            {...stroke}
          />
        </>
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  slot: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
  },
  bar: {
    marginHorizontal: 16,
    marginTop: 8,
    flexDirection: "row",
    padding: 6,
    gap: 4,
    borderRadius: 999,
    backgroundColor: Colors.white,
    ...Shadows.float,
  },
  tab: {
    flex: 1,
    minHeight: 60,
    borderRadius: 999,
    justifyContent: "center",
    alignItems: "center",
    gap: 2,
  },
  tabFocused: {
    backgroundColor: Colors.lilac,
  },
  pressed: {
    opacity: 0.7,
  },
  label: {
    fontFamily: FigtreeFont.bold,
    fontSize: 14,
    lineHeight: 18,
  },
});
