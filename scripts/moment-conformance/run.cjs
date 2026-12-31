"use strict";
const assert = require("node:assert/strict"),
  vpm = require(process.env.VMOMENT_ENTRY || "../../packages/vmoment");
let count = 0;
for (const name of ["moment", "moment-app"]) {
  const control = require("./node_modules/" + name);
  control.suppressDeprecationWarnings = true;
  for (const value of [
    "2071-07-28",
    "2071-10-29",
    "2026-11-01",
    "2026-03-08T01:30:00",
    "2026-03-08T02:30:00",
    "2026-11-01T01:30:00",
    "2024-02-29T12:30:14.123Z",
    "2026-11-01T01:30:00-07:00",
    "2026-11-01T01:30:00-08:00",
    "0001-01-01",
    null,
    NaN,
    0,
    1793521800000,
    new Date(2026, 3, 1),
  ]) {
    for (const days of [-15, -1.5, 0, 1, 1.5, 15, 365]) {
      const a = vpm(value).add(days, "days"),
        b = control(value).add(days, "days");
      assert.equal(a.valueOf(), b.valueOf(), String(value));
      assert.equal(a.isValid(), b.isValid());
      count++;
    }
  }
  for (let seconds = -100000; seconds <= 100000; seconds += 137) {
    const a = vpm.duration(seconds, "seconds"),
      b = control.duration(seconds, "seconds");
    for (const method of [
      "asDays",
      "asHours",
      "asMinutes",
      "asSeconds",
      "hours",
      "minutes",
      "seconds",
    ])
      assert.equal(a[method](), b[method](), method + " " + seconds);
    count++;
  }
  for (const unit of ["millisecond", "second", "minute", "hour", "day", "week"])
    for (const amount of [
      -1e20,
      -100000.25,
      -2.25,
      -1.5,
      -0.1,
      -0,
      0,
      0.1,
      1.5,
      2.25,
      100000.25,
      1e20,
      NaN,
    ]) {
      const a = vpm.duration(amount, unit),
        b = control.duration(amount, unit);
      for (const method of [
        "isValid",
        "asMilliseconds",
        "asSeconds",
        "asMinutes",
        "asHours",
        "asDays",
        "asWeeks",
        "milliseconds",
        "seconds",
        "minutes",
        "hours",
      ])
        assert.equal(
          a[method](),
          b[method](),
          `${name} ${unit} ${amount} ${method}`,
        );
      count++;
    }
  for (const a of [
    "2026-03-08T00:00:00",
    "2026-03-09T00:00:00",
    "2026-11-01T00:00:00",
    "2026-11-02T00:00:00",
  ])
    for (const b of ["2026-03-08T00:00:00", "2026-11-01T00:00:00"])
      for (const unit of ["seconds", "days", "hours"])
        for (const floating of [true, false]) {
          assert.equal(
            vpm(a).diff(vpm(b), unit, floating),
            control(a).diff(control(b), unit, floating),
          );
          count++;
        }
  // The component retains its initial end and creates a new current instant
  // on each tick. Its display rounds days but takes the other fields modulo.
  for (const input of [
    "2071-07-28",
    "2071-10-29",
    new Date(2026, 2, 9),
    new Date(2026, 10, 2),
    "2026-11-01T01:30:00-08:00",
    1793521800000,
  ]) {
    const target = +control(input);
    const ends = [control(input), vpm(input)];
    function frame(m, end) {
      const diff = end.diff(m(), "seconds");
      if (diff < 0) return "complete";
      const d = m.duration(diff, "seconds");
      return [
        Number(d.asDays().toFixed(0)),
        d.hours(),
        d.minutes(),
        d.seconds(),
      ];
    }
    for (const remaining of [
      86400000 * 16 - 1,
      129601000,
      129599999,
      90061000,
      86400000,
      86399999,
      43200000,
      43199999,
      1000,
      999,
      0,
      -1,
      -999,
      -1000,
      -1001,
    ]) {
      vpm.now = control.now = () => target - remaining;
      assert.deepEqual(
        frame(vpm, ends[1]),
        frame(control, ends[0]),
        String(input) + " " + remaining,
      );
      assert.equal(+ends[1], target);
      count++;
    }
  }
  for (const now of [+new Date(2026, 1, 28, 12), +new Date(2026, 9, 22, 12)]) {
    vpm.now = control.now = () => now;
    const deadline = (m) => m().add(15, "days");
    assert.equal(+deadline(vpm), +deadline(control));
    assert.equal(
      deadline(vpm).diff(vpm(), "seconds"),
      deadline(control).diff(control(), "seconds"),
    );
    count++;
  }
  vpm.now = control.now = () => 1793521800123;
  assert.equal(vpm().valueOf(), control().valueOf());
  assert.equal(vpm.isMoment(control()), true);
  assert.equal(control.isMoment(vpm()), true);
}
vpm.now = () => Date.now();
console.log(
  count +
    " current/app date, duration and DST comparisons pass in " +
    (process.env.TZ || "local timezone") +
    ".",
);
