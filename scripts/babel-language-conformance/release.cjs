"use strict";
const assert = require("node:assert/strict");
const { folder } = require("./examples.cjs");
const core = require(folder("vbabel-core"));
const parser = require(folder("vbabel-parser"));
const options = {
  configFile: false,
  babelrc: false,
  filename: "Panel.tsx",
  sourceMaps: true,
  parserOpts: { plugins: ["typescript", "jsx"] },
  plugins: [
    (api) => {
      api.assertVersion(8);
      return {
        visitor: {
          Identifier(p) {
            if (p.node.name === "total") p.node.name = "score";
          },
        },
      };
    },
  ],
};
const source = "export const Panel = (total: number) => <b>{total}</b>";
const result = core.transformSync(source, options);
assert.match(result.code, /\{score\}/);
assert.ok(result.map.mappings);
assert.equal(
  parser.parse(result.code, { ...options.parserOpts, sourceType: "module" })
    .program.body.length,
  1,
);
assert.throws(() =>
  core.transformSync("let x=1", {
    ...options,
    plugins: [
      (api) => {
        api.assertVersion(7);
        return {};
      },
    ],
  }),
);
console.log(
  "Installed Babel 8 TSX visitor, map, reparse and version boundary passed.",
);
