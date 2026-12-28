"use strict";
const { commonjs, candidate } = require("./commonjs.cjs");
require("./module-checks.cjs")(
  commonjs(candidate("vbabel-helper-module-transforms")),
  [
    commonjs(require("transforms-app")),
    commonjs(require("@babel/helper-module-transforms")),
  ],
).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
