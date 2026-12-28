"use strict";
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const { babel, compile, evaluate } = require("./host.cjs");
const upstream = require("@babel/helper-create-class-features-plugin");
const typePath =
  require.resolve("../babel-plugin-utils-conformance/node_modules/@babel/plugin-transform-typescript");
function stack(feature, property) {
  const mapping = { "@babel/helper-create-class-features-plugin": feature };
  const use = (file) => rebind(file, mapping).default;
  return {
    plugins: [
      property ??
        use(require.resolve("@babel/plugin-transform-class-properties")),
      use(require.resolve("@babel/plugin-transform-private-methods")),
    ],
    typescript: use(typePath),
  };
}
function typed(
  stack,
  source,
  loose = false,
  filename = "fixture.ts",
  extra = {},
) {
  return babel.transformSync(source, {
    filename,
    babelrc: false,
    configFile: false,
    sourceMaps: true,
    plugins: [
      [
        stack.typescript,
        { allowDeclareFields: true, isTSX: filename.endsWith("x") },
      ],
      ...stack.plugins.map((p) => [p, { loose }]),
    ],
    ...extra,
  });
}
module.exports = {
  stack,
  typed,
  upstream,
  compile,
  evaluate,
  babel,
  candidate,
};
