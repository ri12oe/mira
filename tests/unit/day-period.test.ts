import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { CHECK_IN_MINUTES, joinNames, periodOf, windowEndFor } from "@/utils/day-period";

describe("windowEndFor (self users get a 2-hour window)", () => {
  test("ends two hours after the start", () => {
    assert.equal(CHECK_IN_MINUTES, 120);
    assert.equal(windowEndFor(600), 720);
  });

  test("never runs past midnight into the next day", () => {
    assert.equal(windowEndFor(23 * 60), 1439);
  });
});

describe("periodOf", () => {
  test("morning until noon, afternoon until 5 PM, then evening", () => {
    assert.equal(periodOf(0), "morning");
    assert.equal(periodOf(719), "morning");
    assert.equal(periodOf(720), "afternoon");
    assert.equal(periodOf(1019), "afternoon");
    assert.equal(periodOf(1020), "evening");
  });
});

describe("joinNames", () => {
  test("reads like a sentence", () => {
    assert.equal(joinNames([]), "");
    assert.equal(joinNames(["Jordan"]), "Jordan");
    assert.equal(joinNames(["Jordan", "Maya"]), "Jordan and Maya");
    assert.equal(joinNames(["Jordan", "Maya", "Sam"]), "Jordan, Maya and Sam");
  });
});
