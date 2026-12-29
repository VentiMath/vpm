"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/pirates-conformance/";
const { harness } = require(resolve(root, controls + "source-cli.cjs"));
const upstream = "jscodeshift",
  vpm = "vjscodeshift";
function measure(name, grammar, count) {
  const source = Array.from(
    { length: count },
    (_, i) =>
      "export const Toolbar" +
      i +
      " = (label" +
      (grammar === "tsx" ? ":string" : "") +
      ") => <Panel><Toolbar density='compact' label={label} /></Panel>;\n",
  ).join("");
  return {
    name,
    make(side) {
      return harness(side === vpm ? "shift" : "upstream", (load) => {
        const j = load("jscodeshift").withParser(grammar);
        const run = () => {
          const file = j(source);
          file
            .find(j.JSXAttribute, { name: { name: "density" } })
            .forEach((path) => {
              path.node.name.name = "size";
            });
          return file.toSource();
        };
        assert.equal(run(), source.replaceAll("density", "size"));
        return run;
      });
    },
    validate(out) {
      assert.equal(out, source.replaceAll("density", "size"));
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure("JSX toolbar migration", "babel", 1),
      measure("TSX toolbar migration", "tsx", 1),
      measure("TSX migration over 12 toolbars", "tsx", 12),
    ],
    files: [
      "bench/compare.cjs",
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "../vrecast/index.cjs",
      "../vrecast/generate.cjs",
      "../vast-types/index.cjs",
      "../vast-types/schema.cjs",
      "../vast-types/paths.cjs",
      controls + "source-cli.cjs",
      controls + "ast-control/package-lock.json",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
