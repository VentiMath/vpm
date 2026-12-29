"use strict";
const { declarePreset } = require("vbabel-helper-plugin-utils");
const strip = require("vbabel-plugin-transform-flow-strip-types").default;

// Babel also invokes this predicate for in-memory transforms without a filename.
function applies(file) {
  return !file || !(file.endsWith(".ts") || file.endsWith(".tsx"));
}
function flow(api, options) {
  api.assertVersion(7);
  const {
    all,
    allowDeclareFields,
    ignoreExtensions = true,
    experimental_useHermesParser,
  } = options;
  const transform = [strip, { all, allowDeclareFields }];
  const plugins = experimental_useHermesParser
    ? ["babel-plugin-syntax-hermes-parser", transform]
    : [transform];
  if (ignoreExtensions) return { plugins };
  return { overrides: [{ test: applies, plugins }] };
}
Object.defineProperty(exports, "__esModule", { value: true });
// Babel 7 supplies assertVersion to presets but omits the plugin-only
// assumption hook. Avoid adapting the entire compiler API just for that hook.
const legacy = declarePreset(flow);
exports.default = function preset(api, options, directory) {
  if (typeof api.assertVersion !== "function")
    return legacy(api, options, directory);
  return flow(api, options ?? {});
};
