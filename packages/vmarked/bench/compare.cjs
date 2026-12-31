"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict"),
  { createHash } = require("node:crypto");
const root = path.resolve(__dirname, ".."),
  dir = "../../scripts/markdown-conformance/";
const fixture = require("node:module").createRequire(
  path.resolve(root, dir, "package.json"),
);
const { guide, grid, example, page, setup, originalPrism } =
  fixture("./docs.cjs");
const upstream = "marked",
  vpm = "vmarked";
function render(name, input, digest) {
  return {
    name,
    make(line) {
      const api = line === upstream ? fixture("marked") : require(root);
      const parse = setup(api.marked, originalPrism());
      return () => parse(input);
    },
    validate(output) {
      assert.equal(createHash("sha256").update(output).digest("hex"), digest);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      render(
        "Guide with forward reference",
        guide,
        "e1a4a25dcc4c0d6d831184ffe41923da0ddc4beab9b225bff4aed774963aa9c4",
      ),
      render(
        "Twelve-row GFM table",
        grid,
        "5ba2dcc990dcad3ea8c10ec2934498298aa10ec173360c0aa9b60a91ee04e767",
      ),
      render(
        "TypeScript fence with Prism",
        example,
        "38b3b5c1ca9480e733d4fd2919c28325dd5b77e043c0efc34376f0154181ae50",
      ),
      render(
        "Complete guide, table and highlighted example",
        page,
        "5508e5104f1bd5b818460860bab6b7f3c879c3feff762f7a3773b6e34f203b4f",
      ),
    ],
    files: [
      "index.cjs",
      "inline.cjs",
      "blocks.cjs",
      "bench/compare.cjs",
      "package.json",
      "PROVENANCE.json",
      dir + "docs.cjs",
      dir + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
