import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { Activity, CheckInRow } from "@/lib/check-ins";
import { nextCheckInLabel, todayState } from "@/utils/today-state";

// What the caregiver's "Today" card shows. Thursday Dec 3 2026, Chicago (UTC-6).
const TODAY = "2026-12-03";
const WEEKDAYS = [0, 1, 2, 3, 4];
const schedule = { paused: false, days: WEEKDAYS, windowEnd: 11 * 60, timeZone: "America/Chicago" };

const at = (time: string) => new Date(`${TODAY}T${time}-06:00`);

function row(status: CheckInRow["status"], extra: Partial<CheckInRow> = {}): CheckInRow {
  return {
    id: "c1",
    kind: "daily",
    local_date: TODAY,
    status,
    responded_at: null,
    responded_via: null,
    confirmed_by_caregiver: false,
    window_starts_at: at("09:00").toISOString(),
    window_ends_at: at("11:00").toISOString(),
    alert_at: at("11:30").toISOString(),
    ...extra,
  } as CheckInRow;
}

function activity(checkIns: CheckInRow[], takerStatus: Activity["takerStatus"] = "active"): Activity {
  return { checkIns, takerStatus, todaySends: [] };
}

describe("todayState", () => {
  test("shows loading until the data arrives", () => {
    assert.deepEqual(todayState(null, schedule, TODAY, at("10:00")), { kind: "loading" });
  });

  test("someone who hasn't said YES isn't checked on yet", () => {
    const s = todayState(activity([], "invited"), schedule, TODAY, at("10:00"));
    assert.equal(s.kind, "notJoined");
  });

  test("waiting inside the window, then 'after the window' once it closes", () => {
    const open = todayState(activity([row("pending")]), schedule, TODAY, at("10:00"));
    assert.deepEqual(open, { kind: "waiting", row: row("pending"), afterWindow: false });

    const closed = todayState(activity([row("pending")]), schedule, TODAY, at("11:05"));
    assert.equal(closed.kind === "waiting" && closed.afterWindow, true);
  });

  test("on time and late both count as checked in", () => {
    assert.equal(todayState(activity([row("on_time")]), schedule, TODAY, at("10:00")).kind, "checkedIn");
    assert.equal(todayState(activity([row("late")]), schedule, TODAY, at("11:20")).kind, "checkedIn");
  });

  test("missed and skipped (paused partway) are shown as such", () => {
    assert.equal(todayState(activity([row("missed")]), schedule, TODAY, at("12:00")).kind, "missed");
    assert.equal(todayState(activity([row("skipped")]), schedule, TODAY, at("12:00")).kind, "skipped");
  });

  test("only today's check-in matters, not yesterday's", () => {
    const yesterday = row("missed", { local_date: "2026-12-02" });
    const s = todayState(activity([yesterday]), schedule, TODAY, at("08:00"));
    assert.deepEqual(s, { kind: "upcoming", dayLabel: "Today" });
  });

  test("paused with nothing today: paused", () => {
    const s = todayState(activity([]), { ...schedule, paused: true }, TODAY, at("10:00"));
    assert.equal(s.kind, "paused");
  });
});

describe("nextCheckInLabel", () => {
  test("Today before the window ends, Tomorrow after", () => {
    assert.equal(nextCheckInLabel(schedule, TODAY, at("08:00")), "Today");
    assert.equal(nextCheckInLabel(schedule, TODAY, at("15:00")), "Tomorrow");
  });

  test("skips days they aren't checked on (weekdays only → Monday)", () => {
    const friday = "2026-12-04";
    const fridayAfternoon = new Date(`${friday}T15:00:00-06:00`);
    assert.equal(nextCheckInLabel(schedule, friday, fridayAfternoon), "Monday");
  });

  test("no days chosen: no next check-in", () => {
    assert.equal(nextCheckInLabel({ ...schedule, days: [] }, TODAY, at("08:00")), null);
  });
});
