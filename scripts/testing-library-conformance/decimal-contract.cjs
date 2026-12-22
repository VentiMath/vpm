"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const reference = require("decimal.js");
const candidate = require(directory("vdecimal-js"));

function inputs() {
  const w = new (require("jsdom").JSDOM)("<form></form>").window;
  const form = w.document.querySelector("form"),
    rows = [];
  try {
    // Numeric controls, a contest year range, handwriting sliders,
    // local reminders, and boundary cases around dates and step offsets.
    for (const [type, min, max, step, values] of [
      ["number", null, null, null, ["125", "120.5", "0", "-1", ""]],
      ["number", "-1", "1", "0.1", ["-1", "-0.55", "-0.1", "0.3", "0.85", "1"]],
      ["number", "0.05", "0.95", "0.1", ["0.15", "0.2", "0.95"]],
      ["number", null, null, "any", ["1.25", "-3"]],
      ["number", null, null, "1e-7", ["0.0000003", "2.4e-6", "1.4e-7"]],
      ["range", "1959", "2026", null, ["1959", "2000", "2026"]],
      ["range", "60", "700", "10", ["60", "65", "200", "700"]],
      ["range", "60", "180", "5", ["99", "100", "180"]],
      [
        "datetime-local",
        "2026-01-01T07:00",
        null,
        "900",
        ["2026-01-01T07:05", "2026-12-31T23:45"],
      ],
      ["date", "2024-02-28", null, "2", ["2024-02-29", "2024-03-01"]],
      ["time", null, null, "0.25", ["12:34:00.125", "12:34:00.500"]],
      ["week", null, null, "2", ["1970-W01", "2024-W52"]],
      ["month", null, null, "3", ["2025-03", "2025-04"]],
    ]) {
      for (const initial of values) {
        const el = w.document.createElement("input");
        el.type = type;
        if (min !== null) el.min = min;
        if (max !== null) el.max = max;
        if (step !== null) el.step = step;
        form.append(el);
        el.value = initial;
        for (const action of [
          "initial",
          "stepUp",
          "stepDown",
          "stepDown",
          "stepUp",
        ]) {
          let error = null;
          try {
            if (action !== "initial") el[action](action === "stepUp" ? 1 : 2);
          } catch (e) {
            if (e.name !== "InvalidStateError" || step !== "any") throw e;
            error = e.name;
          }
          rows.push([
            type,
            initial,
            action,
            el.value,
            String(el.valueAsNumber),
            el.validity.stepMismatch,
            el.checkValidity(),
            error,
          ]);
        }
        el.remove();
      }
    }
  } finally {
    w.close();
  }
  return rows;
}

if (process.argv[2] === "--original") {
  process.stdout.write(JSON.stringify(inputs()));
} else {
  const cases = [
    "0",
    "-0",
    "1",
    "2.5",
    "-1.5",
    "0.1",
    "0.05",
    "-0.05",
    "1e-7",
    "1e21",
    "-999999999999999999995",
    "9.8765432101234567890334",
    Number.MIN_VALUE,
    Number.MAX_VALUE,
    86400000,
    604800000,
    NaN,
    Infinity,
    -Infinity,
  ];
  let count = 0;
  function pair(a, b) {
    const x = new candidate(a),
      y = new reference(a);
    function same(got, want, operation) {
      assert.equal(got, want, operation + " for " + a + " and " + b);
      count++;
    }
    same(x.valueOf(), y.valueOf(), "valueOf");
    same(x.toNumber(), y.toNumber(), "toNumber");
    same(x.neg().valueOf(), y.neg().valueOf(), "neg");
    same(x.lt(b), y.lt(b), "lt");
    same(x.gt(b), y.gt(b), "gt");
    for (const op of ["add", "minus", "mul", "modulo"])
      same(x[op](b).valueOf(), y[op](b).valueOf(), op);
    for (let mode = 0; mode <= 8; mode++)
      same(
        x.toNearest(b, mode).valueOf(),
        y.toNearest(b, mode).valueOf(),
        "round " + mode,
      );
  }
  for (const a of cases) for (const b of cases) pair(a, b);
  let seed = 42;
  function roll(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed * n) / 4294967296);
  }
  for (let i = 0; i < 5000; i++) {
    const value = roll(2000001) - 1000000 + "e" + (roll(25) - 12);
    const step = 1 + roll(1000) + "e" + (roll(21) - 10);
    pair(value, step);
  }
  // Separate processes prevent jsdom's module cache sharing a constructor.
  const baseline = JSON.parse(
    require("node:child_process").execFileSync(
      process.execPath,
      [__filename, "--original"],
      { encoding: "utf8" },
    ),
  );
  const file = require.resolve("decimal.js");
  assert.equal(
    require("node:module")
      .createRequire(require.resolve("jsdom"))
      .resolve("decimal.js"),
    file,
  );
  require.cache[file].exports = candidate;
  let calls = 0;
  const modulo = candidate.prototype.modulo;
  candidate.prototype.modulo = function (step) {
    calls++;
    return modulo.call(this, step);
  };
  const actual = inputs();
  assert.ok(calls > 0);
  assert.deepEqual(actual, baseline);
  console.log(
    count,
    "decimal checks and",
    actual.length,
    "jsdom input states matched decimal.js 10.6.0",
  );
}
