"use strict";
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const babel = require("@babel/core");
function compile(source, plugins, opts = {}) {
  return babel.transformSync(source, {
    filename: "sample.js",
    babelrc: false,
    configFile: false,
    sourceMaps: true,
    plugins,
    ...opts,
  });
}
function inject(api, mode, body, run) {
  const visitor = () => ({
    visitor: {
      Program(path) {
        const expr = run(api, path);
        if (expr)
          path.pushContainer("body", babel.types.expressionStatement(expr));
      },
    },
  });
  return compile(body, [visitor], {
    sourceType: mode,
    parserOpts: { plugins: ["typescript"] },
  }).code;
}
module.exports = { candidate, rebind, babel, compile, inject };
