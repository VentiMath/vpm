"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "redent",
  vpm = "vredent";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const load = (line) =>
  line === upstream ? control(upstream) : require("../index.cjs");

const cases = ["Unindented link", "Matcher detail", "96 indented lines"].map(
  (label, index) => {
    const inputs = [],
      expected = [];
    for (const [year, team] of [
      [1997, "Red"],
      [2010, "Blue"],
      [2016, "Gold"],
      [2026, "Green"],
    ]) {
      const href = 'href="/apps/contests/usamo/winners/' + year + '"';
      const detail = "Expected attribute\n  " + href + "\n\nReceived\n  null";
      const rows = ("Team " + team + "\n  Grade 8\n").repeat(48);
      const clear = [href, detail, rows][index];
      const add = (s, n) =>
        s
          .split("\n")
          .map((line) => (line ? " ".repeat(n) + line : ""))
          .join("\n");
      const width = index === 0 ? 0 : 4;
      inputs.push(add(clear, width));
      expected.push(add(clear, 2));
    }
    return {
      name: label,
      make(line) {
        const fn = load(line);
        let turn = 0;
        for (let i = 0; i < inputs.length; i++)
          assert.equal(fn(inputs[i], 2), expected[i]);
        return () => fn(inputs[turn++ & 3], 2);
      },
      validate(value) {
        assert(expected.includes(value));
      },
    };
  },
);

cases.push({
  name: "Jest DOM attribute mismatch",
  make(line) {
    const { toHaveAttribute } = control("./caller.cjs").bundle(
      vpm,
      line === vpm,
      "@testing-library/jest-dom/matchers",
    );
    const { JSDOM } = control("jsdom");
    const a = new JSDOM(
      '<a href="/apps/contests/usamo/winners/1997">Result</a>',
    ).window.document.querySelector("a");
    const echo = (s) => s;
    const ctx = {
      equals: Object.is,
      utils: {
        matcherHint: echo,
        printExpected: JSON.stringify,
        stringify: JSON.stringify,
        EXPECTED_COLOR: echo,
        RECEIVED_COLOR: echo,
      },
    };
    return () =>
      toHaveAttribute
        .call(ctx, a, "href", "/apps/contests/usamo/winners/1998")
        .message();
  },
  validate(s) {
    assert.match(s, /1997/);
    assert.match(s, /1998/);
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
      "../vmin-indent/index.cjs",
      "../vstrip-indent/index.cjs",
      "../vindent-string/index.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
