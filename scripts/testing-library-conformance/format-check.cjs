"use strict";
const { buildSync } = require("esbuild");
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
function build(candidate) {
  const output = buildSync({
    entryPoints: [__dirname + "/format-scenes.cjs"],
    bundle: true,
    write: false,
    metafile: true,
    platform: "browser",
    format: "iife",
    globalName: "observe",
    mainFields: ["main"],
    alias: candidate
      ? { "pretty-format": directory("vpretty-format") + "/index.cjs" }
      : {},
    define: {
      "process.env.NODE_ENV": '"test"',
      "process.env.COLORS": '"true"',
    },
  });
  const paths = Object.keys(output.metafile.inputs).map(
    (s) => "/" + s.replaceAll("\\", "/"),
  );
  for (const pkg of ["pretty-format", "ansi-styles"]) {
    assert.equal(
      paths.some((s) => s.includes("/node_modules/" + pkg + "/")),
      !candidate,
    );
    assert.equal(
      paths.some((s) => s.endsWith("/v" + pkg + "/index.cjs")),
      candidate,
    );
  }
  return output.outputFiles[0].text;
}
function verify(control, actual) {
  assert.deepEqual(actual, control);
  assert.equal(actual.results.length, 49);
  assert.match(actual.results[1], /Grade & team/);
  assert.doesNotMatch(actual.results[1], /skipped|internal|hidden/);
  assert.match(actual.results.at(-1), /Other document/);
  assert.equal(actual.failures.length, 2);
  for (const message of actual.failures) {
    assert.match(message, /Previous/);
    assert.match(message, /Contest signup/);
  }
  assert.equal(actual.lists.length, 5);
}
module.exports = { build, verify };
