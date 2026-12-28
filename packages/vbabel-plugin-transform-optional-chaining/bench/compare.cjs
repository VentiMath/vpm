"use strict";
require("../../../scripts/babel-short-circuit-conformance/measure.cjs")(
  require("node:path").resolve(__dirname, ".."),
  "optional-chaining",
  [
    ["Nested access", "row?.team?.name", ["A", undefined]],
    ["Optional receiver and method", "row?.read?.()", [7, undefined]],
    [
      "Mixed view model",
      "[row?.team?.name,row?.items?.[1],row.read?.(),row?.active]",
      [
        ["A", 2, 7, false],
        [undefined, undefined, undefined, undefined],
      ],
    ],
  ],
  [
    "vbabel-helper-plugin-utils",
    "vbabel-helper-skip-transparent-expression-wrappers",
  ],
);
