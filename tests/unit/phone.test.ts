import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { formatPhone, toE164 } from "@/utils/phone";

// Mira stores US numbers as E.164 ("+13125550101"), the format Supabase Auth and Twilio use
describe("toE164", () => {
  test("accepts the ways people type a US number", () => {
    assert.equal(toE164("(312) 555-0101"), "+13125550101");
    assert.equal(toE164("312.555.0101"), "+13125550101");
    assert.equal(toE164("1 312 555 0101"), "+13125550101");
    assert.equal(toE164("+1 (312) 555-0101"), "+13125550101");
  });

  test("refuses numbers that are too short, too long or not US", () => {
    assert.equal(toE164("555-0101"), null);
    assert.equal(toE164(""), null);
    assert.equal(toE164("2 312 555 0101"), null);
    assert.equal(toE164("1312555010199"), null);
  });
});

describe("formatPhone", () => {
  test("shows a stored number the way people read it", () => {
    assert.equal(formatPhone("+13125550101"), "(312) 555-0101");
  });

  test("leaves anything it doesn't understand as it was", () => {
    assert.equal(formatPhone("+44 20"), "+44 20");
  });

  test("round trip: typed → stored → shown", () => {
    assert.equal(formatPhone(toE164("312 555 0105")!), "(312) 555-0105");
  });
});
