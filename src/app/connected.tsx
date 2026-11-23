import { ConnectedView } from "@/components/connected-view";
import { useCaregiverSetup } from "@/context/caregiver-setup";

/** End of caregiver setup: waits for the first person's YES, then "You and Lin are connected". */
export default function ConnectedScreen() {
  const { takerId, firstName, phone, method, backups, windowStart, windowEnd, days, timeZone } =
    useCaregiverSetup();

  return (
    <ConnectedView
      person={{
        id: takerId,
        firstName,
        phone,
        method,
        backupNames: backups.map((b) => b.name),
        windowStart,
        windowEnd,
        days,
        timeZone,
      }}
    />
  );
}
