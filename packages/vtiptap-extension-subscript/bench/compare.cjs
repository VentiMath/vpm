"use strict";
require("../../../scripts/tiptap-marks-conformance/bench.cjs")(
  "subscript",
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
