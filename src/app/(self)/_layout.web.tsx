import { WebTabs } from "@/components/web-tab-bar";

/**
 * The self user's tabs on the web (see `(caregiver)/_layout.web.tsx`).
 * iOS and Android still use the native tabs in `_layout.tsx`.
 */
export default function SelfTabsWeb() {
  return (
    <WebTabs
      tabs={[
        { name: "selfHome", href: "/selfHome", label: "Home", icon: "home" },
        { name: "selfHistory", href: "/selfHistory", label: "History", icon: "history" },
        { name: "selfPeople", href: "/selfPeople", label: "My people", icon: "people" },
        { name: "selfSetting", href: "/selfSetting", label: "Settings", icon: "settings" },
      ]}
    />
  );
}
