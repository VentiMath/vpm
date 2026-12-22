"use strict";
const path = require("node:path");
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const { buildSync } = require("esbuild");

function directory(name) {
  return process.env.VPM_LEAF_INSTALL
    ? path.join(process.env.VPM_LEAF_INSTALL, "node_modules", name)
    : path.resolve(__dirname, "../../packages", name);
}
function bundle(name, useVpm, request = "@testing-library/dom") {
  const upstream = name === "vcss-escape" ? "css.escape" : name.slice(1);
  const build = buildSync({
    stdin: {
      contents: "module.exports = require(" + JSON.stringify(request) + ")",
      resolveDir: __dirname,
    },
    alias: useVpm
      ? { [upstream]: path.join(directory(name), "index.cjs") }
      : {},
    format: "cjs",
    platform: "browser",
    bundle: true,
    write: false,
    metafile: true,
    mainFields: ["main"],
    define: {
      "process.env.NODE_ENV": '"test"',
      "process.env.COLORS": '"true"',
    },
  });
  const files = Object.keys(build.metafile.inputs).map(
    (file) => "/" + file.replaceAll("\\", "/"),
  );
  assert.equal(
    files.some((file) => file.endsWith("/" + name + "/index.cjs")),
    useVpm,
  );
  assert.equal(
    files.some((file) => file.includes("/node_modules/" + upstream + "/")),
    !useVpm,
  );
  const m = { exports: {} };
  new Function("module", "exports", "require", build.outputFiles[0].text)(
    m,
    m.exports,
    createRequire(__filename),
  );
  return m.exports;
}
module.exports = { directory, bundle };
