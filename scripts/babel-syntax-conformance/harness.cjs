"use strict";
const { createRequire } = require("node:module");
const path = require("node:path");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const fromCore = createRequire(
  path.resolve(__dirname, "../babel-plugin-utils-conformance/package.json"),
);
const babel = fromCore("@babel/core");
const parser = require("@babel/parser");

function configure(plugin, seed = [], options = {}) {
  const parserOptions = { plugins: seed.slice() };
  plugin(
    { version: babel.version, assertVersion() {} },
    options,
    ".",
  ).manipulateOptions({}, parserOptions);
  return parserOptions.plugins;
}
function parse(code, plugins) {
  try {
    return parser.parse(code, { sourceType: "module", plugins });
  } catch (error) {
    if (!error.reasonCode) throw error;
    return { rejected: error.reasonCode, position: error.pos };
  }
}
function transform(code, filename, plugins, presets = []) {
  try {
    const result = babel.transformSync(code, {
      babelrc: false,
      configFile: false,
      plugins,
      presets,
      filename,
      sourceMaps: true,
    });
    return { code: result.code, mappings: result.map.mappings };
  } catch (error) {
    if (!error.reasonCode) throw error;
    return { rejected: error.reasonCode, position: error.pos };
  }
}
module.exports = { candidate, rebind, fromCore, configure, parse, transform };
