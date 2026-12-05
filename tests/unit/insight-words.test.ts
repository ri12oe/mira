import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { describeShift, insightWords, type Insights } from "@/utils/insight-words";

// What taker_insights() might return; each test changes only what it needs
function insights(over: Partial<Insights>): Insights {
  return {
    kind: null,
    usual_minute: null,
    recent_minute: null,
    shift_minutes: null,
    missed_this_week: 0,
    streak: 0,
    on_time_days: 0,
    counted_days: 0,
    days: [],
    ...over,
  };
}

describe("describeShift", () => {
  test("rounds to 5 minutes and ignores the sign", () => {
    assert.equal(describeShift(37), "35 minutes");
    assert.equal(describeShift(-42), "40 minutes");
  });

  test("an hour or more reads in hours", () => {
    assert.equal(describeShift(62), "1 hour");
    assert.equal(describeShift(95), "1.5 hours");
    assert.equal(describeShift(120), "2 hours");
  });
});

describe("insightWords", () => {
  test("later than usual, with the usual and recent times", () => {
    const w = insightWords(
      insights({ kind: "later", usual_minute: 557, recent_minute: 597, shift_minutes: 40 }),
      "Lin",
    );
    assert.equal(w?.headline, "Lin has been checking in about 40 minutes later than usual.");
    assert.equal(w?.detail, "Usually around 9:15 AM · lately around 9:55 AM");
    assert.equal(w?.tone, "watch");
  });

  test("earlier than usual", () => {
    const w = insightWords(
      insights({ kind: "earlier", usual_minute: 590, recent_minute: 550, shift_minutes: -40 }),
      "Mo",
    );
    assert.equal(w?.headline, "Mo has been checking in about 40 minutes earlier than usual.");
    assert.equal(w?.label, "Earlier than usual");
  });

  test("one missed check-in vs several", () => {
    const one = insightWords(insights({ kind: "missed", missed_this_week: 1 }), "Lin");
    const two = insightWords(insights({ kind: "missed", missed_this_week: 2 }), "Lin");
    assert.equal(one?.headline, "Lin missed a check-in this week.");
    assert.equal(two?.headline, "Lin missed 2 check-ins this week.");
    assert.equal(two?.tone, "alert");
  });

  test("a streak, with the on-time count underneath", () => {
    const w = insightWords(
      insights({ kind: "streak", streak: 12, on_time_days: 23, counted_days: 24 }),
      "Mo",
    );
    assert.equal(w?.headline, "Mo has checked in 12 days in a row.");
    assert.equal(w?.detail, "On time 23 of the last 24 days.");
  });

  test('"they" reads as "They have", not "they has"', () => {
    const w = insightWords(insights({ kind: "streak", streak: 5 }), "they");
    assert.equal(w?.headline, "They have checked in 5 days in a row.");
  });

  test("nothing to say: null", () => {
    assert.equal(insightWords(insights({ kind: null }), "Lin"), null);
  });

  test("a drift without its numbers is not shown", () => {
    assert.equal(insightWords(insights({ kind: "later", shift_minutes: null }), "Lin"), null);
  });
});
