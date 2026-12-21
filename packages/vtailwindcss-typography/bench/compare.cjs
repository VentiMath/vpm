"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const fixture = "../../scripts/tailwindcss-typography-conformance";
const { compiler, fields } = require(
  path.resolve(root, fixture, "compile.cjs"),
);

// Measure the host compiling an identical input, including plugin registration.
// Stylesheet reads, module loading and correctness checks stay outside timing.
function scenario(name, compact) {
  const names = compact ? fields : fields.filter((name) => name !== "prose-sm");
  return {
    name,
    async: true,
    make(line) {
      const create = compiler(line);
      return async () => (await create()).build(names);
    },
    validate(css) {
      assert.ok(css.includes(".prose {") && css.includes("::marker"));
      assert.ok(css.includes(".dark\\:prose-invert"));
      assert.equal(css.includes(".prose-sm {"), compact);
      assert.ok(css.includes("not-prose"));
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream: "@tailwindcss/typography",
    vpm: "vpm",
    cases: [
      scenario("Help Center prose build", false),
      scenario("All site prose classes", true),
    ],
    files: [
      "index.cjs",
      "layout.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "/compile.cjs",
      fixture + "/package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
