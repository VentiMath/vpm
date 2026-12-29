"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  base = "../../scripts/babel-language-conformance/";
const source = require("node:module").createRequire(
  path.resolve(root, base, "package.json"),
);
const upstream = "@babel/core",
  vpm = "vbabel-core";
const { samples, tsx } = source("./examples.cjs");
const refresh = require("../../vreact-refresh/index.cjs");
const parse = source("@babel/parser").parse;
const ignored = new Set([
  "loc",
  "start",
  "end",
  "extra",
  "comments",
  "leadingComments",
  "trailingComments",
  "innerComments",
  "errors",
]);
function normalized(code) {
  return JSON.stringify(parse(code, tsx).program, (k, v) =>
    ignored.has(k) ? undefined : v,
  );
}
const edit = () => ({
  visitor: {
    Identifier(p) {
      if (p.node.name === "api") p.node.name = "request";
    },
  },
});
const modules = [
  ["Migration visitor", samples[0][1], [edit], false],
  ["Typed writes with maps", samples[1][1], [edit], true],
  [
    "Fast Refresh with maps",
    "'use client';export const Card: React.FC = memo(()=>{const [n,set]=useState(2);return <button onClick={()=>set(n+1)}>{n}</button>});\n" +
      samples[2][1],
    [[refresh, { skipEnvCheck: true }]],
    true,
  ],
];
const cases = modules.map(([name, text, plugins, sourceMaps]) => {
  const opts = {
    configFile: false,
    babelrc: false,
    filename: "example.tsx",
    plugins,
    parserOpts: tsx,
    sourceMaps,
  };
  const expected = normalized(source(upstream).transformSync(text, opts).code);
  return {
    name,
    make(side) {
      const lib = side === upstream ? source(upstream) : require(root);
      return () => lib.transformSync(text, opts);
    },
    validate(result) {
      assert.equal(normalized(result.code), expected);
      if (sourceMaps) {
        assert.ok(result.map.mappings);
        assert.deepEqual(result.map.sourcesContent, [text]);
      }
    },
  };
});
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
      "options.cjs",
      "file.cjs",
      base + "package-lock.json",
      base + "examples.cjs",
      "../vreact-refresh/index.cjs",
      "../vreact-refresh/hooks.cjs",
      ...[
        "parser",
        "generator",
        "types",
        "traverse",
        "helpers",
        "template",
      ].map((n) => "../vbabel-" + n + "/index.cjs"),
      "../vbabel-traverse/scope.cjs",
      "../vbabel-traverse/visitors.cjs",
      "../vbabel-parser/jsx.cjs",
      "../vbabel-parser/types.cjs",
      "../vbabel-parser/scanner.cjs",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
