"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const { compileFunction } = require("node:vm");
const { createRequire } = require("node:module");

function candidate(name) {
  return process.env.VPM_LEAF_INSTALL
    ? createRequire(path.join(process.env.VPM_LEAF_INSTALL, "package.json"))(
        name,
      )
    : require("../../packages/" + name);
}
// Substitute only the requested dependency at the public caller's module
// boundary. Preserve nested resolution for the untouched dependencies.
function run(file, source, replace) {
  const mod = { exports: {} },
    local = createRequire(file);
  compileFunction(source, ["module", "exports", "require"], { filename: file })(
    mod,
    mod.exports,
    (id) => (Object.hasOwn(replace, id) ? replace[id] : local(id)),
  );
  return mod.exports;
}
function classic(part, replace = {}) {
  const file = path.join(
    path.dirname(require.resolve("plist")),
    "lib",
    part + ".js",
  );
  return run(file, fs.readFileSync(file, "utf8"), replace)[part];
}
const currentEntry = require.resolve("plist-current");
let currentSource;
function current(replace = {}) {
  // Bundle the consumer's ESM modules only. Both XML packages remain external.
  const tools = createRequire(
    path.resolve(__dirname, "../testing-library-conformance/package.json"),
  );
  currentSource ??= tools("esbuild").buildSync({
    entryPoints: [currentEntry],
    platform: "node",
    format: "cjs",
    bundle: true,
    write: false,
    packages: "external",
  }).outputFiles[0].text;
  return run(currentEntry, currentSource, replace);
}
function consumer(label, replace = {}) {
  return label === "plist"
    ? { parse: classic("parse", replace), build: classic("build", replace) }
    : current(replace);
}
module.exports = { candidate, classic, consumer, run };
