"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "css.escape",
  vpm = "vcss-escape";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);

const cases = [
  [
    "Unescaped form names",
    ["grade", "score", "registration_date", "team-2026"],
  ],
  [
    "Punctuation and digit prefixes",
    ["team[name]", "entry.1", "2026-score", "-4"],
  ],
  ["Unicode and controls", ["α + β", "x\ny", "𝔭:2", "id\u0007f"]],
].map(([name, inputs]) => {
  const reference = control(upstream);
  const expected = inputs.map((s) => reference(s));
  return {
    name,
    make(line) {
      const fn = line === upstream ? reference : require("../index.cjs");
      inputs.forEach((s, i) => assert.equal(fn(s), expected[i]));
      let turn = 0;
      return () => fn(inputs[turn++ & 3]);
    },
    validate(s) {
      assert(expected.includes(s));
    },
  };
});
cases.push({
  name: "Jest DOM form value lookup",
  make(line) {
    const { toHaveFormValues } = control("./caller.cjs").bundle(
      vpm,
      line === vpm,
      "@testing-library/jest-dom/matchers",
    );
    const { JSDOM } = control("jsdom");
    const form = new JSDOM(
      '<form><input name="grade[0]" value="8"><input name="other" value="A"></form>',
    ).window.document.querySelector("form");
    const expected = { "grade[0]": "8" },
      ctx = { equals: require("node:util").isDeepStrictEqual };
    return () => toHaveFormValues.call(ctx, form, expected).pass;
  },
  validate(pass) {
    assert.equal(pass, true);
  },
});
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
      fixture + "caller.cjs",
      fixture + "package-lock.json",
      "escape.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
