"use strict";
const path = require("node:path");
const { rebind, candidate } = require("../native-run-conformance/fixture.cjs");
const babel = require("@babel/core");
// Load the pinned field visitor and super rewriter with one helper changed.
// A callback lets tests verify the real callers exercised each route.
function caller(helper, hit) {
  const via = (label) => ({
    "@babel/helper-optimise-call-expression": hit
      ? {
          __esModule: true,
          default(...args) {
            hit(label, args);
            return helper.default(...args);
          },
        }
      : helper,
  });
  const supers = rebind(
    require.resolve("@babel/helper-replace-supers"),
    via("super"),
  );
  const features =
    require.resolve("@babel/helper-create-class-features-plugin");
  const fields = rebind(path.join(path.dirname(features), "fields.js"), {
    ...via("field"),
    "@babel/helper-replace-supers": supers,
  });
  const transforms = rebind(features, { "./fields.js": fields });
  return rebind(require.resolve("@babel/plugin-transform-class-properties"), {
    "@babel/helper-create-class-features-plugin": transforms,
  }).default;
}
function compile(plugin, source, opts = {}) {
  return babel.transformSync(source, {
    filename: "fixture.js",
    configFile: false,
    babelrc: false,
    plugins: [[plugin, opts]],
    sourceMaps: true,
  });
}
module.exports = { candidate, caller, compile, babel };
