"use strict";
const { join, dirname } = require("node:path");
const { compile, candidate, rebind, babel } = require("./host.cjs");
const entry = require.resolve("@babel/plugin-transform-modules-commonjs");
function commonjs(helper) {
  const replace = { "@babel/helper-module-transforms": helper };
  for (const file of ["lazy", "dynamic-import"]) {
    replace["./" + file + ".js"] = rebind(
      join(dirname(entry), file + ".js"),
      replace,
    );
  }
  return rebind(entry, replace).default;
}
module.exports = { commonjs, compile, candidate, babel };
