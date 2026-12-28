"use strict";
const { rebind, candidate } = require("../native-run-conformance/fixture.cjs");
const path = require("node:path");
const babel = require("@babel/core");
const property = require("@babel/plugin-transform-class-properties").default;
const method = require("@babel/plugin-transform-private-methods").default;
// Substitute the selected helper in both the field visitor and the super
// visitor. The actual class plugins share a single class-features instance.
function plugins(members, supers) {
  if (!members && !supers) return [property, method];
  const feature = require.resolve("@babel/helper-create-class-features-plugin");
  const replace = members
    ? { "@babel/helper-member-expression-to-functions": members }
    : {};
  replace["@babel/helper-replace-supers"] =
    supers ?? rebind(require.resolve("@babel/helper-replace-supers"), replace);
  const fields = rebind(path.join(path.dirname(feature), "fields.js"), replace);
  const cls = rebind(feature, { "./fields.js": fields });
  return ["class-properties", "private-methods"].map(
    (plugin) =>
      rebind(require.resolve("@babel/plugin-transform-" + plugin), {
        "@babel/helper-create-class-features-plugin": cls,
      }).default,
  );
}
function compile(impl, source, loose = false, extra = {}) {
  return babel.transformSync(source, {
    babelrc: false,
    configFile: false,
    filename: "example.js",
    sourceMaps: true,
    plugins: impl.map((p) => [p, { loose }]),
    ...extra,
  });
}
function evaluate(code) {
  const out = {};
  Function("out", code)(out);
  return out.value;
}
module.exports = { candidate, plugins, babel, compile, evaluate };
