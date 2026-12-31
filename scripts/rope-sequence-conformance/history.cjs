"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  { createRequire } = require("node:module");
module.exports = function (version, Rope) {
  const file = version === "vprosemirror-history"
      ? path.resolve(__dirname, "../../packages/vprosemirror-history/index.cjs")
      : require.resolve(version),
    original = createRequire(file),
    module = { exports: {} };
  const factory = new Function(
    "require",
    "module",
    "exports",
    "__filename",
    "__dirname",
    fs.readFileSync(file, "utf8"),
  );
  factory(
    (name) => {
      if (name === "rope-sequence" || name === "vrope-sequence") return Rope;
      if (name === "vprosemirror-state" || name === "vprosemirror-transform")
        return require(name.slice(1));
      return original(name);
    },
    module,
    module.exports,
    file,
    path.dirname(file),
  );
  return module.exports;
};
