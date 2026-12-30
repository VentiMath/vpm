"use strict";
const assert = require("node:assert/strict");
const { run } = require("../../../scripts/bench-process.cjs");
const {
  stage,
  pkg,
  source,
  original,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
const name = "typography";
const ctx = stage("current", [name]);
function bindings(line) {
  const ext = ctx.load(line).default;
  return () =>
    ext.config.addInputRules.call({
      editor: { options: { textDirection: "ltr" } },
      options: ext.options,
    });
}
function scan(name, texts, expected) {
  return {
    name,
    make(line) {
      const rules = bindings(line)();
      return () => {
        let hits = 0;
        for (const text of texts)
          for (const rule of rules)
            if (rule.find.test(text)) {
              hits++;
              break;
            }
        return hits;
      };
    },
    validate(count) {
      assert.equal(count, expected);
    },
  };
}
const typing = "Find the area of a 12 x 6 rectangle.";
const cases = [
  {
    name: "Initialize typing rules",
    make: bindings,
    validate(rules) {
      assert.equal(rules.length, 22);
    },
  },
  scan(
    "Scan 36 successive keystrokes",
    Array.from(typing, (_, i) => typing.slice(0, i + 1)),
    1,
  ),
  scan(
    "Recognize six shorthand endings",
    ["x^3", "john's...", " a 1/2 ", "notation ->", "3 x 8", "answer !="],
    6,
  ),
  scan("Reject a 480-digit number", ["1".repeat(480)], 0),
];
run({
  root: source(name),
  upstream: original(name),
  vpm: pkg(name),
  cleanup: ctx.close,
  cases,
  files: [
    "index.cjs",
    "index.mjs",
    name + ".cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    "../../scripts/tiptap-marks-conformance/host.cjs",
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
