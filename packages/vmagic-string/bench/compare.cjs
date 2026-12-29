"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const fixture = "../../scripts/build-edits-conformance/tailwind/";
const {
  reference,
  optimizer,
} = require("../../../scripts/build-edits-conformance/tailwind/optimizer.cjs");
const assert = require("node:assert/strict");
const upstream = "magic-string",
  vpm = "vmagic-string";
const media = "@media not (",
  substitute = "@media not all and (";
const css = (n, period) =>
  Array.from({ length: n }, (_, i) => {
    const rule = ".utility-" + i + " { margin-inline: " + i + "px; }";
    return period && i % period === 0
      ? "@media not (hover) { " + rule + " }"
      : rule;
  }).join("\n");
function workload(name, source, run) {
  const expected = run(reference, source)();
  return {
    name,
    make(line) {
      return run(
        line === upstream ? reference : require("../index.cjs"),
        source,
      );
    },
    validate(value) {
      assert.deepEqual(value, expected);
    },
  };
}
function rewrite({ default: M }, source) {
  return () => {
    const sheet = new M(source).replaceAll(media, substitute);
    return [sheet.hasChanged(), sheet.toString()];
  };
}
const cases = [
  workload("Unchanged utility CSS", css(4000, 0), rewrite),
  workload("Sparse media rewrites", css(4000, 100), rewrite),
  workload("Boundary source map", css(100, 10), ({ default: M }, source) => {
    const opts = { source: "original", hires: "boundary" };
    return () =>
      new M(source).replaceAll(media, substitute).generateMap(opts).toString();
  }),
  workload("Tailwind optimize with map", css(12, 3), (api, source) => {
    const optimize = optimizer(api);
    const map = new reference.default(source)
      .generateMap({
        source: "entry.css",
        file: "input.css",
        hires: true,
        includeContent: true,
      })
      .toString();
    const opts = { file: "input.css", map, minify: true };
    return () => {
      const result = optimize(source, opts);
      return [result.code, result.map];
    };
  }),
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "index.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vsourcemap-codec/index.cjs",
      fixture + "package-lock.json",
      fixture + "optimizer.cjs",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
