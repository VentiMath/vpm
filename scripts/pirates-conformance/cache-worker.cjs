"use strict";
// Each worker has a fresh Babel cache and a temporary working directory.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const babel = require("@babel/core");
const [side, mode, round, base] = process.argv.slice(2);
const find =
  side === "control" ? require("find-cache-dir") : candidate("vfind-cache-dir");
const fallback = path.join(base, "home");
const root = path.join(base, "packages", "site");
const directory =
  mode === "home"
    ? fallback
    : path.join(root, "node_modules", ".cache", "@babel", "register");
const expected =
  process.env.BABEL_CACHE_PATH ||
  path.join(
    directory,
    ".babel." + babel.version + "." + babel.getEnv() + ".json",
  );
const file = path.resolve("fixture.js");
let lookups = 0,
  visits = 0;
const cache = rebind(
  require.resolve("./node_modules/@babel/register/lib/worker/cache.cjs"),
  {
    "./babel-core.cjs": babel,
    os: { homedir: () => fallback, tmpdir: () => base },
    "find-cache-dir"(options) {
      lookups++;
      assert.deepEqual(options, { name: "@babel/register" });
      const result = find(options);
      assert.equal(result, mode === "home" ? null : directory);
      return result;
    },
  },
);
cache.initializeCacheFilename();
assert.equal(lookups, mode === "explicit" ? 0 : 1);
const worker = rebind(
  require.resolve("./node_modules/@babel/register/lib/worker/transform.cjs"),
  {
    "./cache.cjs": cache,
    "./babel-core.cjs": babel,
  },
);
function marker() {
  return {
    visitor: {
      StringLiteral(p) {
        if (p.node.value === "before") {
          visits++;
          p.node.value = "after";
        }
      },
    },
  };
}
worker.setOptions({
  cache: true,
  babelrc: false,
  configFile: false,
  sourceMaps: true,
  ignore: [],
  plugins: [marker],
});
const result = worker.transformSync(fs.readFileSync(file, "utf8"), file);
assert.match(result.code, /"after"/);
assert.ok(result.map.mappings);
assert.equal(visits, round === "read" && mode !== "disabled" ? 0 : 1);
cache.save();
if (mode === "disabled") assert.equal(fs.existsSync(expected), false);
else {
  const entries = Object.values(JSON.parse(fs.readFileSync(expected, "utf8")));
  assert.equal(entries.length, 1);
  assert.equal(entries[0].value.code, result.code);
  assert.equal(entries[0].value.map.mappings, result.map.mappings);
}
process.stdout.write(
  JSON.stringify([expected, result.code, result.map.mappings, visits]),
);
