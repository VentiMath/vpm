"use strict";
const assert = require("node:assert/strict");
const color = "var(--tt-highlight-yellow)";
const palette = ["yellow", "red", "green", "purple", "blue"].map(
  (key) => "var(--tt-highlight-" + key + ")",
);
const pasted = ["rgb(42, 172, 201)", "red", "#ff0"];
require("../../../scripts/tiptap-marks-conformance/format-bench.cjs")(
  "highlight",
  {
    options: { multicolor: true },
    attributes: { color },
    expected: [
      "mark",
      {
        "data-color": color,
        style: "background-color: " + color + "; color: inherit",
      },
    ],
    read: {
      make(mark) {
        const attr = mark.config.addAttributes.call(mark).color;
        // Rotate both forms of pasted color so a constant getAttribute()
        // result cannot be folded out of the upstream measurement.
        const element = (value, backgroundColor) => ({
          value,
          style: { backgroundColor },
          getAttribute(name) {
            return name === "data-color" ? this.value : null;
          },
        });
        const inputs = [
          ...palette.map((value) => element(value, "red")),
          ...pasted.map((css) => element(null, css)),
        ];
        const read = (index) => attr.parseHTML(inputs[index]);
        assert.deepEqual(
          inputs.map((_, index) => read(index)),
          [...palette, ...pasted],
        );
        let index = 0;
        return () => read((index = (index + 1) % inputs.length));
      },
      validate(value) {
        assert.ok(palette.includes(value) || pasted.includes(value));
      },
    },
  },
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
