import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { addDays, dayIndex, localDateKey, localMinutes, weekKeys, weekdayName } from "@/utils/local-date";

// Rule 2: check-ins happen in the person's OWN time zone, not the phone's
const CHICAGO = "America/Chicago";
const TOKYO = "Asia/Tokyo";

describe("localDateKey and localMinutes", () => {
  test("the same moment is a different day in different places", () => {
    const moment = new Date("2026-12-04T03:30:00Z"); // 9:30 PM Dec 3 in Chicago
    assert.equal(localDateKey(moment, CHICAGO), "2026-12-03");
    assert.equal(localDateKey(moment, TOKYO), "2026-12-04");
    assert.equal(localMinutes(moment, CHICAGO), 21 * 60 + 30);
    assert.equal(localMinutes(moment, TOKYO), 12 * 60 + 30);
  });

  test("follows daylight saving time (9 AM stays 9 AM)", () => {
    // Chicago is UTC-5 in summer and UTC-6 in winter
    assert.equal(localMinutes(new Date("2026-07-01T14:00:00Z"), CHICAGO), 540);
    assert.equal(localMinutes(new Date("2026-12-01T15:00:00Z"), CHICAGO), 540);
  });

  test("midnight is 0 minutes, not 1440", () => {
    assert.equal(localMinutes(new Date("2026-12-03T06:00:00Z"), CHICAGO), 0);
  });
});

describe("addDays", () => {
  test("crosses months, years and leap days", () => {
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(addDays("2026-03-01", -1), "2026-02-28");
    assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  });

  test("isn't thrown off by a daylight saving change", () => {
    assert.equal(addDays("2026-11-01", 1), "2026-11-02");
    assert.equal(addDays("2026-03-08", 1), "2026-03-09");
  });
});

describe("dayIndex and weekKeys (0 = Monday, like takers.days)", () => {
  test("Monday is 0 and Sunday is 6", () => {
    assert.equal(dayIndex("2026-11-30"), 0);
    assert.equal(weekdayName("2026-11-30"), "Monday");
    assert.equal(dayIndex("2026-12-03"), 3);
    assert.equal(weekdayName("2026-12-03"), "Thursday");
    assert.equal(dayIndex("2026-12-06"), 6);
  });

  test("a week runs Monday to Sunday, even across a month", () => {
    assert.deepEqual(weekKeys("2026-12-03"), [
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
  });
});
