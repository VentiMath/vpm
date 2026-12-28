"use strict";
// Load the exact CLI plugin files with their own Babel dependencies. Substitute
// the plugin factory, including the syntax plugin inherited by the TS transform.
const { rebind } = require("../native-run-conformance/fixture.cjs");
function plugins(helper) {
  const load = (name, replacements = {}) =>
    rebind(require.resolve("@babel/" + name), {
      "@babel/helper-plugin-utils": helper,
      ...replacements,
    });
  const syntax = load("plugin-syntax-typescript");
  const ts = load("plugin-transform-typescript", {
    "@babel/plugin-syntax-typescript": syntax,
  });
  return {
    syntax: syntax.default,
    ts: ts.default,
    preset: load("preset-typescript", {
      "@babel/plugin-transform-typescript": ts,
    }).default,
    self: load("plugin-transform-react-jsx-self").default,
    source: load("plugin-transform-react-jsx-source").default,
  };
}
module.exports = { plugins };
