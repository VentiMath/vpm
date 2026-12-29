"use strict";
const j = require("./index.cjs");
exports.applyTransform = function applyTransform(
  transform,
  options = {},
  file,
  settings = {},
) {
  const run = transform.default ?? transform;
  const parser =
    settings.parser ?? transform.parser ?? options.parser ?? "babel";
  const query = j.withParser(parser);
  const result = run(
    file,
    { j: query, jscodeshift: query, report() {}, stats() {} },
    options,
  );
  const output = (text) => (text ?? "").trim();
  return result && typeof result.then === "function"
    ? result.then(output)
    : output(result);
};
