import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { formatTime } from "@/utils/format-time";
import { formatTimeRange, formatTimeShort } from "@/utils/format-time-short";

// Times in Mira are minutes after midnight: 540 = 9:00 AM
describe("formatTime", () => {
  test("morning, noon and evening", () => {
    assert.equal(formatTime(540), "9:00 AM");
    assert.equal(formatTime(720), "12:00 PM");
    assert.equal(formatTime(1110), "6:30 PM");
  });

  test("midnight is 12 AM, not 0", () => {
    assert.equal(formatTime(0), "12:00 AM");
    assert.equal(formatTime(1439), "11:59 PM");
  });

  test("wraps around the day instead of showing 25:00", () => {
    assert.equal(formatTime(1440 + 60), "1:00 AM");
    assert.equal(formatTime(-30), "11:30 PM");
  });
});

describe("formatTimeShort and formatTimeRange", () => {
  test("drops :00 on the hour, keeps other minutes", () => {
    assert.equal(formatTimeShort(540), "9 AM");
    assert.equal(formatTimeShort(570), "9:30 AM");
  });

  test("a check-in window reads like the design", () => {
    assert.equal(formatTimeRange(480, 600), "8 AM – 10 AM");
    assert.equal(formatTimeRange(690, 780), "11:30 AM – 1 PM");
  });
});
