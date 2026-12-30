"use strict";
const assert = require("node:assert/strict");
const measure = require("../../../scripts/tiptap-marks-conformance/inline-bench.cjs");
measure("code", "code", (load) => [
  {
    name: "Check successive keystrokes after a paragraph",
    make(line) {
      const { inputRegexMatch } = load(line);
      // One invariant string returning null could be optimized away on Bun.
      // Replay a series of input events, including a completed span.
      const paragraph = "Given a triangle, find its area. ".repeat(12);
      const typed = "Use the formula `b*h/2` here.";
      const prefixes = Array.from(
        typed,
        (_, i) => paragraph + typed.slice(0, i + 1),
      );
      return () => {
        let matched = 0;
        for (const text of prefixes) {
          const m = inputRegexMatch(text);
          if (m) matched += m.replaceWith.length;
        }
        return matched;
      };
    },
    validate(value) {
      assert.equal(value, 5);
    },
  },
  {
    name: "Match four code endings with prefixes",
    make(line) {
      const { inputRegexMatch } = load(line);
      const samples = ["(`x`", "x`**`", "π`->`", "🙃`⌘+B`"];
      return () => {
        let total = 0;
        for (const value of samples) {
          const m = inputRegexMatch(value);
          total += m.index + m.replaceWith.length;
        }
        return total;
      };
    },
    validate(total) {
      assert.equal(total, 13);
    },
  },
  {
    name: "Find three inline snippets in a paste",
    make(line) {
      const { pasteRegexMatch } = load(line);
      const value = "Try `**` then `⌘+B` and `->`.";
      return () => pasteRegexMatch(value);
    },
    validate(matches) {
      assert.deepEqual(
        matches.map((m) => m.replaceWith),
        ["**", "⌘+B", "->"],
      );
      assert.deepEqual(
        matches.map((m) => m.index),
        [4, 14, 24],
      );
    },
  },
]).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
