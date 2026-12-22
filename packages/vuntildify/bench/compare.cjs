"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const assert = require("node:assert/strict");
const fixture = "../../scripts/env-paths-conformance/";
const control = require("node:module").createRequire(
  root + "/" + fixture + "package.json",
);
const upstream = "untildify",
  vpm = "vuntildify";
const load = (line) =>
  line === upstream
    ? control("./current/node_modules/untildify").default
    : require("../index.cjs");
const account = require("node:os").userInfo().username;
const cases = [
  ["Ordinary project path", "build/index.html"],
  ["Current home", "~/projects/site/build"],
  ["Named home", "~" + account + "/build"],
  ["Other account", "~" + account + "-other/build"],
].map(([name, input]) => {
  const expected = control("./current/node_modules/untildify").default(input);
  return {
    name,
    make(line) {
      const expand = load(line);
      return () => expand(input);
    },
    validate(value) {
      assert.equal(value, expected);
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
      "index.cjs",
      "package.json",
      "bench/compare.cjs",
      "PROVENANCE.json",
      fixture + "package-lock.json",
      fixture + "current/package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
