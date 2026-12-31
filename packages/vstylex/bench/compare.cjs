"use strict";
process.env.NODE_ENV = "production";
const path = require("node:path");
const assert = require("node:assert/strict");
require("../../../scripts/check-bun.cjs");
const root = path.join(__dirname, "..");
const fixture = "../../scripts/stylex-conformance";
const app = path.resolve(root, fixture);
const entry = path.join(root, "index.cjs");
const upstream = require.resolve("@stylexjs/stylex", { paths: [app] });
const astryx = fixture + "/node_modules/@astryxdesign/core/dist";

function layout(dynamic) {
  return {
    name: dynamic ? "Astryx Stack with dynamic color" : "Astryx Stack classes",
    make(file) {
      const { props } = require(file);
      const { stack } = require(
        path.resolve(root, astryx, "Stack/stack.stylex.js"),
      );
      const rules = stack({
        direction: "horizontal",
        crossAlign: "center",
        mainAlign: "start",
        gap: 2,
        wrap: "wrap",
      });
      return dynamic
        ? () => props(...rules, { "--textColor": "blue" })
        : () => props(...rules);
    },
    validate(result) {
      assert.equal(result.className.split(" ").length, 7);
      assert.deepEqual(
        result.style,
        dynamic ? { "--textColor": "blue" } : undefined,
      );
    },
  };
}
const cases = [
  layout(false),
  layout(true),
  {
    name: "Astryx Stack, Card, nested rows, Text and Button HTML",
    make(file) {
      const render = require(path.join(app, "server.cjs"))(
        file === entry ? "vpm" : "@stylexjs/stylex",
      );
      return () => render(0);
    },
    validate(result) {
      assert.match(result, /panel-class/);
      assert.match(result, /Round 1/);
      assert.match(result, /astryx-card/);
      assert.match(result, /<button/);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    cases,
    upstream,
    vpm: entry,
    files: [
      "index.cjs",
      "index.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vstyleq/index.cjs",
      "../vstyleq/index.mjs",
      fixture + "/package-lock.json",
      fixture + "/build.mjs",
      fixture + "/sample.jsx",
      fixture + "/server.mjs",
      fixture + "/server.cjs",
      fixture + "/node_modules/@stylexjs/stylex",
      astryx + "/Stack/stack.stylex.js",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
