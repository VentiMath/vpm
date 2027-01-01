"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const root = require("node:path").resolve(__dirname, "..");
const fixture = "../../scripts/tailwind-build-conformance/";
const {
  options,
  reference,
  input,
  candidates,
} = require("../../../scripts/tailwind-build-conformance/node.cjs");
const upstream = "@tailwindcss/node",
  vpm = "vtailwindcss-node";
const api = (line) => (line === upstream ? reference : require("../index.cjs"));
const css = Array.from(
  { length: 25 },
  (_, i) => "@media not (hover){.u" + i + " {padding:" + i + "px;}}",
).join("\n");
const opt = {
  minify: true,
  map: JSON.stringify({
    version: 3,
    sources: ["source.css"],
    names: [],
    mappings: "AAAA",
  }),
};
const control = reference.optimize(css, opt);
const plain = reference.optimize(css, { minify: true });
const cases = [
  {
    name: "Minify media without a map",
    make(line) {
      const lib = api(line);
      return () => lib.optimize(css, { minify: true });
    },
    validate(x) {
      assert.deepEqual(x, plain);
    },
  },
  {
    name: "Theme and plugin compilation",
    async: true,
    make(line) {
      const lib = api(line);
      return async () => {
        const c = await lib.compile(input, options);
        return c.build(candidates);
      };
    },
    validate(s) {
      assert.ok(
        s.includes(".glyph-") &&
          s.includes(".prose") &&
          s.includes(".text-hint"),
      );
    },
  },
  {
    name: "Encode stylesheet map",
    async make(line) {
      const lib = api(line);
      const c = await reference.compile(input, options);
      c.build(candidates);
      const decoded = c.buildSourceMap();
      this.expected = reference.toSourceMap(decoded).raw;
      return () => lib.toSourceMap(decoded).raw;
    },
    validate(value) {
      assert.ok(value === this.expected);
    },
  },
  {
    name: "Minify and compose media map",
    make(line) {
      const lib = api(line);
      return () => lib.optimize(css, opt);
    },
    validate(x) {
      assert.deepEqual(x, control);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "node.cjs",
      fixture + "example",
      fixture + "package-lock.json",
      "../vmagic-string/index.cjs",
      "../vremapping/index.cjs",
      "../vsource-map-js/generator.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
