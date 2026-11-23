import { useLocalSearchParams } from "expo-router";

import { ConnectedView } from "@/components/connected-view";
import { useCaregiverSetup } from "@/context/caregiver-setup";

/** Someone added later from the home screen: waits for their YES, then "connected". */
export default function ConnectedScreen2() {
  const { people, timeZone } = useCaregiverSetup();
  // The person asked for ("Send the invite again"), or else the newest one
  const { personId } = useLocalSearchParams<{ personId?: string }>();
  const person = people.find((p) => p.id === personId) ?? people[people.length - 1];

  return (
    <ConnectedView
      person={
        person && {
          id: person.id,
          firstName: person.firstName,
          phone: person.phone,
          method: person.method,
          backupNames: person.backups.map((b) => b.name),
          windowStart: person.windowStart,
          windowEnd: person.windowEnd,
          days: person.days,
          timeZone: person.timeZone ?? timeZone,
        }
      }
    />
  );
}
