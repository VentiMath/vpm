"use strict";
require("../../../scripts/check-bun.cjs");
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = "../../scripts/env-paths-conformance/";
const upstream = "@ionic/utils-object",
  vpm = "vionic-utils-object";
const installed = require(
  path.resolve(root, fixture, "node_modules", upstream),
);
const vars = {
  Path: "C:/tools",
  Pathext: ".EXE;.CMD",
  Temp: "C:/tmp",
  JAVA_HOME: "sdk",
  ANDROID_HOME: "android",
};
const patch = { PATH: "C:/local;C:/tools" };
function measure(name, prepare, expected) {
  return {
    name,
    make(side) {
      const { createCaseInsensitiveObject: create } =
        side === upstream ? installed : require(root);
      return prepare(create);
    },
    validate(out) {
      assert.deepEqual(out, expected);
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      measure(
        "Create and override tool paths",
        (create) => () => Object.assign(create(), vars, patch).Path,
        patch.PATH,
      ),
      measure(
        "Read PATH and PATHEXT",
        (create) => {
          const env = Object.assign(create(), vars);
          return () => env.PATH.length + env.pathext.length;
        },
        vars.Path.length + vars.Pathext.length,
      ),
      measure(
        "Set, test and delete a variable",
        (create) => {
          const env = Object.assign(create(), vars);
          return () => {
            env.Build_ID = "1";
            return (
              "BUILD_ID" in env && delete env.build_id && !("Build_ID" in env)
            );
          };
        },
        true,
      ),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      fixture + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
