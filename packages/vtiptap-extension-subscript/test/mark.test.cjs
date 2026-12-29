"use strict";
const checks = require("../../../scripts/tiptap-marks-conformance/unit.cjs");
checks(
  "subscript",
  require("vtiptap-extension-subscript"),
  () => import("vtiptap-extension-subscript"),
);
