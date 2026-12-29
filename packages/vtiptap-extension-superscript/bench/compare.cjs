"use strict";
require("../../../scripts/tiptap-marks-conformance/bench.cjs")(
  "superscript",
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
