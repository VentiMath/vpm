"use strict";
const { rebind } = require("../native-run-conformance/fixture.cjs");

// Compile both the control and the candidate callers the same way. Preserve
// the two copies of the classifier used by the deep and shallow dispatchers.
function bind(kind = require("kind-of"), plain = require("is-plain-object")) {
  const shallow = rebind(require.resolve("shallow-clone"), { "kind-of": kind });
  const deep = rebind(require.resolve("clone-deep"), {
    "kind-of": kind,
    "shallow-clone": shallow,
    "is-plain-object": plain,
  });
  return { shallow, deep };
}

function options() {
  return {
    configFile: false,
    babelrc: false,
    caller: { name: "@babel/register" },
    presets: [
      [function env() {}, { targets: { node: true } }],
      function typescript() {},
    ],
    plugins: [
      function fields() {},
      function nullish() {},
      function optional() {},
      function modules() {},
      function privateMethods() {},
    ],
    ignore: [/parser/, /flow/, /recast/, /ast-types/],
  };
}
module.exports = { bind, options };
