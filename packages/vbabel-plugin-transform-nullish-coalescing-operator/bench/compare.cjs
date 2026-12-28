"use strict";
require("../../../scripts/babel-short-circuit-conformance/measure.cjs")(
  require("node:path").resolve(__dirname, ".."),
  "nullish-coalescing-operator",
  [
    ["Falsy property", "row.active ?? true", [false, true]],
    [
      "Fallback sequence",
      "row.missing ?? row.title ?? row.id ?? 'none'",
      ["", "none"],
    ],
    [
      "Mixed defaults",
      "[row.active ?? true,row.id ?? 0,row.title ?? 'default',row.items ?? []]",
      [
        [false, 7, "", [1, 2]],
        [true, 0, "default", []],
      ],
    ],
  ],
  ["vbabel-helper-plugin-utils"],
);
