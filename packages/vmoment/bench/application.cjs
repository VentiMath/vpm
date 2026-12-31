"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const fixtures = "../../scripts/moment-conformance/";
const upstream = fixtures + "node_modules/moment-app";
// Use a controlled clock and the date-only strings the component receives. The
// initial state argument runs again on renders although React keeps the first.
const cases = [];
for (const [name, input, month, day] of [
  ["Coming-soon date", "2071-07-28", 6, 28],
  ["Documentation date", "2071-10-29", 9, 29],
]) {
  cases.push({
    name,
    make(file) {
      const m = require(file);
      return () => (m.isMoment(input) ? input : m(input)).valueOf();
    },
    validate(value) {
      assert.equal(value, new Date(2071, month, day).getTime());
    },
  });
}
for (const [name, delta] of [
  ["Live countdown tick", 90119000],
  ["Zero before expiry", 999],
  ["Completion tick", -1000],
]) {
  let tick = 0;
  cases.push({
    name,
    make(file) {
      const m = require(file);
      const end = m("2071-07-28");
      const time = +new Date(2071, 6, 28) - delta;
      // Repeat a minute of ticks. At the boundary, vary subsecond values
      // without accidentally crossing into a different display state.
      const step = delta > 1000 ? 1000 : 1;
      m.now = () => time + step * (tick++ % 60);
      return () => {
        const seconds = end.diff(m(), "seconds");
        if (seconds < 0) return null;
        const t = m.duration(seconds, "seconds");
        return [
          Number(t.asDays().toFixed(0)),
          t.hours(),
          t.minutes(),
          t.seconds(),
        ];
      };
    },
    validate(value) {
      assert.deepEqual(
        value,
        delta < 0
          ? null
          : delta < 1000
            ? [0, 0, 0, 0]
            : [1, 1, 1, 59 - ((tick - 1) % 60)],
      );
    },
  });
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: require.resolve(path.resolve(root, upstream)),
    vpm: path.join(root, "index.cjs"),
    cases,
    files: [
      "index.cjs",
      "index.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/application.cjs",
      fixtures + "package-lock.json",
      upstream,
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
