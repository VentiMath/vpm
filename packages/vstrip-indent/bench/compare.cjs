"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/testing-library-conformance/";
const upstream = "strip-indent",
  vpm = "vstrip-indent";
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
      expected.push(clear);
    }
    return {
      name: label,
      make(line) {
        const fn = load(line);
        let turn = 0;
        for (let i = 0; i < inputs.length; i++)
          assert.equal(fn(inputs[i]), expected[i]);
        return () => fn(inputs[turn++ & 3]);
      },
      validate(value) {
        assert(expected.includes(value));
      },
    };
  },
);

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
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
