"use strict";
const assert = require("node:assert/strict");
const measure = require("../../../scripts/tiptap-marks-conformance/inline-bench.cjs");
measure("strike", "s", (load) => [
  {
    name: "Read four decoration styles",
    make(line) {
      const mark = load(line).default;
      const rule = mark.config.parseHTML
        .call(mark)
        .find((r) => r.style === "text-decoration");
      const values = [
        "line-through",
        "underline",
        "underline line-through",
        "none",
      ];
      return () => {
        let n = 0;
        for (const css of values) if (rule.getAttrs(css) !== false) n++;
        return n;
      };
    },
    validate(n) {
      assert.equal(n, 2);
    },
  },
  {
    name: "Scan four typed endings",
    make(line) {
      const { inputRegex } = load(line);
      const inputs = ["the solution", "try ~~again~~", "x~~i~~", "~~ proof ~~"];
      return () => {
        let n = 0;
        for (const s of inputs) if (inputRegex.test(s)) n++;
        return n;
      };
    },
    validate(n) {
      assert.equal(n, 2);
    },
  },
  {
    name: "Find two pasted corrections",
    make(line) {
      const { pasteRegex } = load(line);
      const text = "remove ~~one~~ and ~~two~~";
      return () => {
        let chars = 0;
        let m;
        while ((m = pasteRegex.exec(text))) chars += m[2].length;
        return chars;
      };
    },
    validate(n) {
      assert.equal(n, 6);
    },
  },
]).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
