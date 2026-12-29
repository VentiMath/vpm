"use strict";
const { declare } = require("vbabel-helper-plugin-utils");
function syntax(api, { all, enums }) {
  api.assertVersion("^7.0.0-0 || ^8.0.0-0");
  if (all !== undefined && typeof all !== "boolean")
    throw new TypeError(".all must be a boolean, or undefined");
  function configure(_, parser) {
    const flags = parser.plugins;
    let first = -1,
      ts = false;
    for (let i = 0; i < flags.length; i++) {
      const entry = flags[i];
      const name = typeof entry === "string" ? entry : entry[0];
      if (name === "typescript") ts = true;
      if (name === "flow") {
        if (first < 0) first = i;
        else flags.splice(i--, 1);
      }
    }
    if (ts) {
      if (first >= 0) flags.splice(first, 1);
      return;
    }
    if (first < 0) {
      flags.push(["flow", { all, enums }]);
      return;
    }
    // Babel gives the first tuple precedence. Retain extra flags without
    // modifying options shared with another file.
    const old = flags[first],
      prior = Array.isArray(old) ? old[1] : undefined;
    flags[first] = [
      "flow",
      { ...prior, all: all ?? prior?.all, enums: enums ?? prior?.enums },
    ];
  }
  return { name: "syntax-flow", manipulateOptions: configure };
}
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = declare(syntax);
