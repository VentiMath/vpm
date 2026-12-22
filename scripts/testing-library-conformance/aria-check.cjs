"use strict";
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const { directory } = require("./caller.cjs");
function build(vpm) {
  const result = buildSync({
    entryPoints: [__dirname + "/aria-scenes.cjs"],
    bundle: true,
    write: false,
    alias: vpm ? { "aria-query": directory("varia-query") + "/index.cjs" } : {},
    platform: "browser",
    format: "iife",
    globalName: "observe",
    mainFields: ["main"],
    metafile: true,
    define: { "process.env.NODE_ENV": '"test"' },
  });
  const paths = Object.keys(result.metafile.inputs).map((s) =>
    s.replaceAll("\\", "/"),
  );
  assert.equal(
    paths.some((p) => p.includes("node_modules/aria-query/")),
    !vpm,
  );
  assert.equal(
    paths.some((p) => p.endsWith("varia-query/index.cjs")),
    vpm,
  );
  return result.outputFiles[0].text;
}
function verify(a, b) {
  assert.deepEqual(a, b);
  assert.deepEqual(b.names, [
    "form",
    "h2",
    "button",
    "button",
    "a",
    "button",
    "output",
    "div",
    "td",
    "th",
    "section",
    "img",
    "img",
    "input",
  ]);
  assert.equal(b.invalid.filter(Boolean).length, 3);
  for (const values of [b.start, b.end, b.matches])
    assert(values.every(Boolean));
}
module.exports = { build, verify };
