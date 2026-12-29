"use strict";
const checks = require("../../../scripts/tiptap-marks-conformance/unit.cjs");
checks(
  "superscript",
  require("vtiptap-extension-superscript"),
  () => import("vtiptap-extension-superscript"),
);
