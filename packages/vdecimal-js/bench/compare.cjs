"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "decimal.js",
  vpm = "vdecimal-js";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");
const cases = [
  {
    name: "WARML duration validity",
    make(line) {
      const D = load(line);
      let i = 0;
      return () => new D(60 + (i++ & 255)).minus(125).modulo(1).isZero();
    },
    validate(result) {
      assert.equal(result, true);
    },
  },
  {
    name: "Fractional step mismatch",
    make(line) {
      const D = load(line),
        inputs = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];
      let i = 0;
      return () => new D(inputs[i++ & 7]).minus(0.05).modulo(0.1).isZero();
    },
    validate(value) {
      assert.equal(value, false);
    },
  },
  {
    name: "Adjust relative to a fractional base",
    make(line) {
      const D = load(line);
      let i = 0;
      return () =>
        new D(0.2)
          .minus(0.05)
          .toNearest(0.1, i++ & 1 ? D.ROUND_DOWN : D.ROUND_UP)
          .add(0.05)
          .toNumber();
    },
    validate(value) {
      assert.ok(value === 0.15 || value === 0.25);
    },
  },
  {
    name: "Date input step",
    make(line) {
      const D = load(line),
        epoch = 1709078400000;
      let i = 0;
      return () => new D(epoch).add(D.mul(1 + (i++ & 3), 86400000)).toNumber();
    },
    validate(value) {
      assert.ok(
        value > 1709078400000 &&
          value <= 1709078400000 + 4 * 86400000 &&
          value % 86400000 === 0,
      );
    },
  },
  {
    name: "jsdom slider up and down",
    make(line) {
      control(upstream);
      const path = control.resolve(upstream);
      if (line === vpm) require.cache[path].exports = load(line);
      const { JSDOM } = control("jsdom");
      const input = new JSDOM(
        '<input type="range" min="60" max="700" step="10" value="200">',
      ).window.document.querySelector("input");
      input.stepUp();
      assert.equal(input.value, "210");
      input.stepDown();
      return () => {
        input.stepUp();
        input.stepDown();
        return input.value;
      };
    },
    validate(value) {
      assert.equal(value, "200");
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
