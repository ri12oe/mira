import { WebTabs } from "@/components/web-tab-bar";

/**
 * The caregiver's tabs on the web. Replaces `_layout.tsx` there only: on the
 * web NativeTabs draws its bar at the top, so this puts the redesign's
 * floating bar at the bottom. iOS and Android still use the native tabs.
 */
export default function CaregiverTabsWeb() {
  return (
    <WebTabs
      tabs={[
        { name: "caregiverHome", href: "/caregiverHome", label: "Home", icon: "home" },
        { name: "caregiverHistory", href: "/caregiverHistory", label: "History", icon: "history" },
        { name: "caregiverPeople", href: "/caregiverPeople", label: "People", icon: "people" },
        { name: "caregiverSetting", href: "/caregiverSetting", label: "Settings", icon: "settings" },
      ]}
    />
  );
}
