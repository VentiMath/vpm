"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  a = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/vite-react-conformance/";
const source = require("node:module").createRequire(
  path.resolve(root, base, "package.json"),
);
const upstream = "@rolldown/pluginutils",
  vpm = "vrolldown-pluginutils";
function load(side) {
  return side === vpm ? require(root) : source(upstream);
}
const cases = [
  {
    name: "Build hook rules",
    make(side) {
      const f = load(side),
        match = /\.tsx?$/,
        ignore = /\/node_modules\//;
      return () => [
        f.exclude(f.id(ignore)),
        f.include(
          f.and(
            f.or(f.moduleType("tsx"), f.moduleType("ts")),
            f.id(match),
            f.code("render"),
          ),
        ),
      ];
    },
    validate(v) {
      a.equal(v[1].expr.args[2].pattern, "render");
    },
  },
  {
    name: "Check 32 module IDs",
    make(side) {
      const f = load(side),
        rules = [
          f.exclude(f.id(/\/node_modules\//)),
          f.include(f.id(/\.[jt]sx?$/, { cleanUrl: true })),
        ];
      const ids = Array.from(
        { length: 32 },
        (_, i) =>
          (i % 4 ? "/src/" : "/node_modules/") +
          "Page" +
          i +
          [".ts", ".jsx", ".css", ".tsx?import"][i % 4],
      );
      return () => {
        let n = 0;
        for (const id of ids) if (f.interpreter(rules, "", id)) n++;
        return n;
      };
    },
    validate(n) {
      a.equal(n, 16);
    },
  },
  {
    name: "Extend query matchers",
    make(side) {
      const f = load(side),
        patterns = [/\.[jt]sx?$/, /\/node_modules\//, "**/*.ts"];
      return () => f.makeIdFiltersToMatchWithQuery(patterns);
    },
    validate(v) {
      a.ok(v[0].test("index.tsx?import"));
      a.equal(v[2], "**/*.ts{?*,}");
    },
  },
  {
    name: "Virtual runtime ID",
    make(side) {
      const f = load(side);
      return () => f.exactRegex("\0/@react-refresh");
    },
    validate(re) {
      a.ok(re.test("\0/@react-refresh"));
      a.ok(!re.test("\0/@react-refresh/x"));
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
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      "index.cjs",
      base + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
