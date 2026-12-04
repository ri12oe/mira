import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { CheckInRow } from "@/lib/check-ins";
import {
  describeEntry,
  entriesByDay,
  formatEntryDate,
  getMonthGrid,
  getMonthTotals,
  getRecentEntries,
  type HistoryEntry,
} from "@/utils/check-in-history";

// The History tab: a month calendar, totals and the recent list
function row(local_date: string, status: CheckInRow["status"], extra: Partial<CheckInRow> = {}): CheckInRow {
  return {
    id: local_date,
    kind: "daily",
    local_date,
    status,
    responded_at: null,
    responded_via: null,
    confirmed_by_caregiver: false,
    window_starts_at: `${local_date}T15:00:00Z`,
    window_ends_at: `${local_date}T17:00:00Z`,
    alert_at: `${local_date}T17:30:00Z`,
    ...extra,
  } as CheckInRow;
}

const rows = [
  row("2026-11-02", "on_time", { responded_at: "2026-11-02T15:12:00Z", responded_via: "text" }),
  row("2026-11-03", "late", { responded_at: "2026-11-03T17:20:00Z", responded_via: "call" }),
  row("2026-11-04", "missed"),
  row("2026-11-05", "skipped"),
  row("2026-11-06", "on_time", { responded_at: "2026-11-06T16:00:00Z", confirmed_by_caregiver: true }),
  row("2026-11-07", "pending"),
  row("2026-10-30", "on_time", { responded_at: "2026-10-30T14:05:00Z", responded_via: "app" }),
];
const entries = entriesByDay(rows, "America/Chicago");

describe("entriesByDay", () => {
  test("leaves out today's check-in while it's still open", () => {
    assert.equal(entries.has("2026-11-07"), false);
    assert.equal(entries.size, 6);
  });

  test("the time is in their time zone (Chicago is UTC-6 in November)", () => {
    assert.equal(entries.get("2026-11-02")!.minutes, 9 * 60 + 12);
    // Oct 30 is still daylight time there (UTC-5)
    assert.equal(entries.get("2026-10-30")!.minutes, 9 * 60 + 5);
  });
});

describe("describeEntry", () => {
  const get = (key: string) => describeEntry(entries.get(key)!);

  test("says how and when, in words", () => {
    assert.equal(get("2026-11-02"), "9:12 AM by text");
    assert.equal(get("2026-11-03"), "11:20 AM, late by phone call");
    assert.equal(get("2026-11-04"), "Missed, no check-in");
    assert.equal(get("2026-11-05"), "Paused, no check-in");
    assert.equal(get("2026-11-06"), "10:00 AM, you confirmed");
  });
});

describe("getMonthTotals", () => {
  test("counts only that month, and paused days don't count", () => {
    assert.deepEqual(getMonthTotals(entries, 2026, 10), { onTime: 2, late: 1, missed: 1 });
    assert.deepEqual(getMonthTotals(entries, 2026, 9), { onTime: 1, late: 0, missed: 0 });
  });
});

describe("getRecentEntries", () => {
  test("newest first, limited", () => {
    const keys = getRecentEntries(entries, 3).map((e: HistoryEntry) => e.key);
    assert.deepEqual(keys, ["2026-11-06", "2026-11-05", "2026-11-04"]);
  });
});

describe("getMonthGrid (weeks start on Monday)", () => {
  test("February 2026 starts on a Sunday, so the first row is mostly empty", () => {
    const weeks = getMonthGrid(2026, 1);
    assert.deepEqual(weeks[0], [null, null, null, null, null, null, 1]);
    assert.equal(weeks.length, 5);
    assert.ok(weeks.every((w) => w.length === 7));
    assert.equal(weeks.flat().filter((d) => d !== null).length, 28);
  });
});

describe("formatEntryDate", () => {
  const today = new Date(2026, 9, 23, 14, 0);
  test("Today, Yesterday, then a short date", () => {
    assert.equal(formatEntryDate(new Date(2026, 9, 23, 8, 0), today), "Today");
    assert.equal(formatEntryDate(new Date(2026, 9, 22), today), "Yesterday");
    assert.equal(formatEntryDate(new Date(2026, 9, 21), today), "Wed, Oct 21");
  });
});
