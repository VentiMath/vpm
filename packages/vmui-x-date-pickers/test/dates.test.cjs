"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  bounds,
  error,
  selectDay,
  parseField,
  valid,
  wall,
  shift,
  midnight,
  clamp,
  plusDays,
  sameDay,
} = require("../dates.cjs");
const today = new Date(2028, 1, 14, 13, 12, 45, 345);
test("event bounds are inclusive local dates, independent of each endpoint's time of day", () => {
  const range = bounds(
    { minDate: new Date(2028, 1, 1, 15), maxDate: new Date(2028, 1, 29, 8) },
    today,
  );
  assert.equal(error(new Date(2028, 1, 1, 7), range), null);
  assert.equal(error(new Date(2028, 1, 29, 23, 59), range), null);
  assert.equal(error(new Date(2028, 0, 31, 23, 59), range), "minDate");
  assert.equal(error(new Date(2028, 2, 1), range), "maxDate");
  assert.equal(error(new Date(NaN), range), "invalidDate");
  assert.equal(error(null, range), null);
  assert.equal(+clamp(new Date(2029, 0, 1), range), +range.last);
});
test("disablePast never saves a time earlier today for a one-click reminder", () => {
  const range = bounds({ disablePast: true }, today);
  for (const old of [null, new Date(2028, 1, 24, 10)]) {
    const value = selectDay(midnight(today), old, range);
    assert.equal(+value, +today);
    assert.notEqual(value, today);
  }
  assert.equal(error(new Date(+today - 1), range), "disablePast");
  assert.equal(
    +selectDay(plusDays(today, 1), null, range),
    +new Date(2028, 1, 15),
  );
  assert.equal(
    +selectDay(midnight(today), new Date(2028, 1, 20, 18), range),
    +new Date(2028, 1, 14, 18),
  );
});
test("strict keyboard input rejects invalid calendar dates, invalid hours and trailing text", () => {
  for (const input of [
    "",
    "02/29/2027 09:05 PM",
    "04/31/2028 01:00 PM",
    "01/01/2028 00:00 AM",
    "01/01/2028 01:60 PM",
    "01/01/2028 13:00 PM",
    "02/01/2028 01:00 PMx",
  ]) {
    assert.equal(valid(parseField(input, today)), false, input);
  }
  assert.equal(+parseField("2/29/2028 12:00 am", null), +new Date(2028, 1, 29));
  assert.equal(
    +parseField("02/29/2028 12:00 PM", today),
    +new Date(2028, 1, 29, 12, 0, 45, 345),
  );
});
test("month paging clamps leap days and keeps local dates intact", () => {
  assert.equal(+shift(new Date(2028, 0, 31), 1), +new Date(2028, 1, 29));
  assert.equal(+shift(new Date(2028, 1, 29), -12), +new Date(2027, 1, 28));
  for (let i = 0; i < 2000; i++) {
    const day = plusDays(today, i),
      ref = +today;
    const result = wall(day, today);
    assert.ok(sameDay(result, day));
    assert.equal(result.getHours(), 13);
    assert.equal(result.getMinutes(), 12);
    assert.equal(result.getSeconds(), 45);
    assert.equal(result.getMilliseconds(), 345);
    assert.equal(+today, ref);
  }
});
test("changing minutes preserves the chosen fall-back occurrence and spring gaps are rejected", () => {
  const first = new Date("2026-11-01T08:30:00.036Z");
  const second = new Date("2026-11-01T09:30:00.036Z");
  for (const instant of [first, second]) {
    assert.equal(+wall(instant, instant), +instant);
    if (process.env.TZ === "America/Los_Angeles") {
      assert.equal(instant.getHours(), 1);
      assert.equal(
        +parseField("11/01/2026 01:45 AM", instant),
        +instant + 900000,
      );
    }
  }
  if (process.env.TZ === "America/Los_Angeles") {
    assert.equal(valid(parseField("03/08/2026 02:30 AM", today)), false);
    assert.equal(
      valid(wall(new Date(2026, 2, 8), new Date(2026, 2, 7, 2, 15))),
      false,
    );
  }
});
