"use strict";
const measure = require("../../../scripts/tiptap-marks-conformance/block-bench.cjs");
const assert = require("node:assert/strict");
measure(
  "blockquote",
  "blockquote",
  {
    create: (s) =>
      s.node(
        "blockquote",
        null,
        s.node(
          "paragraph",
          null,
          s.text("Check the result", [s.mark("italic")]),
        ),
      ),
    validate: (spec) => assert.deepEqual(spec, ["blockquote", {}, 0]),
    command: ({ wrapIn }, type) => wrapIn(type),
  },
  (load) => [
    {
      name: "Check quote openers while typing",
      make(line) {
        const { inputRegex } = load(line);
        const entries = [
          "proof",
          "a > ",
          ">",
          " > ",
          "\t> ",
          ">> ",
          "> ",
          "🙂> ",
        ];
        return () => {
          let count = 0;
          for (const entry of entries) if (inputRegex.test(entry)) count++;
          return count;
        };
      },
      validate: (count) => assert.equal(count, 3),
    },
  ],
).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
