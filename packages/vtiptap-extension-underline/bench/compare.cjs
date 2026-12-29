"use strict";
const assert = require("node:assert/strict");
require("../../../scripts/tiptap-marks-conformance/format-bench.cjs")(
  "underline",
  {
    options: { HTMLAttributes: { class: "inline" } },
    attributes: {},
    expected: ["u", { class: "inline" }],
    read: {
      make(mark) {
        const rule = mark.config.parseHTML
          .call(mark)
          .find((r) => r.style === "text-decoration");
        return () => rule.getAttrs("line-through underline solid");
      },
      validate(value) {
        assert.deepEqual(value, {});
      },
    },
  },
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
