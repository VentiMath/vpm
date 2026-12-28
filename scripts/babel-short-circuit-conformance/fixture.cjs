"use strict";
const {
  candidate,
  rebind,
  fromCore,
} = require("../babel-syntax-conformance/harness.cjs");
const babel = fromCore("@babel/core");
function control(kind) {
  return rebind(require.resolve("@babel/plugin-transform-" + kind), {
    "@babel/core": babel,
  });
}
function compile(code, plugins, options = {}) {
  return babel.transformSync(code, {
    configFile: false,
    babelrc: false,
    plugins,
    ...options,
  }).code;
}
module.exports = { candidate, control, compile, babel, fromCore };
