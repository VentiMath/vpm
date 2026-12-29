"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/babel-language-conformance/";
const source = require("node:module").createRequire(
  path.resolve(root, base, "package.json"),
);
const upstream = "@babel/helpers",
  vpm = "vbabel-helpers";
const generate = source("@babel/generator").default;
const groups = [
  [
    "Public field",
    ["defineProperty"],
    "var a={}; ref_defineProperty(a,'points',7); return a.points;",
  ],
  [
    "Private fields",
    [
      "classPrivateFieldInitSpec",
      "classPrivateFieldSet2",
      "classPrivateFieldGet2",
    ],
    "var m=new WeakMap(),o={};ref_classPrivateFieldInitSpec(o,m,6);ref_classPrivateFieldSet2(m,o,7);return ref_classPrivateFieldGet2(m,o);",
  ],
  [
    "Module imports",
    ["interopRequireDefault", "interopRequireWildcard"],
    "var m={x:4};return ref_interopRequireDefault(3).default + ref_interopRequireWildcard(m).x;",
  ],
];
const cases = groups.map(([name, names, exercise]) => ({
  name,
  make(side) {
    const { get, getDependencies } =
      side === upstream ? source(upstream) : require(root);
    const reference = (key) => ({ type: "Identifier", name: "ref_" + key });
    const bindings = [
      "Page",
      "score",
      "state",
      "visible",
      "handleClick",
      "module",
      "id",
    ];
    return () => {
      const seen = new Set(),
        body = [];
      function include(key) {
        if (seen.has(key)) return;
        seen.add(key);
        for (const dep of getDependencies(key)) include(dep);
        const result = get(key, reference, "ref_" + key, bindings);
        body.push(...result.nodes);
      }
      for (const key of names) include(key);
      return body;
    };
  },
  validate(body) {
    const { code } = generate({
      type: "Program",
      body,
      directives: [],
      sourceType: "script",
    });
    assert.equal(Function(code + "\n" + exercise)(), 7);
  },
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      "runtime.cjs",
      ...["index", "jsx", "scanner", "types"].map(
        (s) => "../vbabel-parser/" + s + ".cjs",
      ),
      base + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
