"use strict";
const { rebind } = require("../native-run-conformance/fixture.cjs");
function printer(lib) {
  const bind = (name) =>
    rebind(
      require.resolve("./recast/node_modules/recast/lib/" + name + ".js"),
      { "source-map": lib },
    );
  const { fromString } = bind("lines");
  const { composeSourceMaps } = bind("util");
  function print(code, file, output, indent = 2) {
    const lines = fromString(code, {
      sourceFileName: file,
      tabWidth: 4,
    }).indent(indent);
    return { code: lines.toString(), map: lines.getSourceMap(output) };
  }
  return { print, compose: composeSourceMaps };
}
module.exports = printer;
