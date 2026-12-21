"use strict";
const { createRequire } = require("node:module");
const path = require("node:path");
const local = process.env.VPM_ACCESSIBILITY_INSTALL;
const file = local
  ? createRequire(path.resolve(local, "package.json")).resolve(
      "vdom-accessibility-api",
    )
  : require.resolve("../../packages/vdom-accessibility-api");
const resolve = (line) => (line === "vpm" ? file : require.resolve(line));
module.exports = { resolve, load: (line) => require(resolve(line)) };
