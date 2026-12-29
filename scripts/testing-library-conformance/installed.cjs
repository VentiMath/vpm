"use strict";
// Exercise both the workspace packs and the GitHub release through the
// consumer's install. Only the reference libraries come from this fixture.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { compile, clean } = require("../platform-types.cjs");
module.exports = function checkInstalled(
  name,
  dir,
  control,
  manager,
  staged = false,
  { env = {}, importFixture = "import.mts" } = {},
) {
  const source = path.resolve(__dirname, "../../packages", name);
  function run(runtime, args, cwd) {
    return execFileSync(runtime, args, {
      cwd,
      timeout: 120000,
      encoding: "utf8",
      env: { ...process.env, ...env, VPM_LEAF_INSTALL: dir },
    });
  }
  const files = fs.readdirSync(source + "/test");
  const tests = files.filter((f) => f.endsWith(".test.cjs"));
  const helpers = files.filter((f) => f.endsWith(".fixture.cjs"));
  assert(tests.length > 0);
  for (const file of [...tests, ...helpers])
    fs.copyFileSync(source + "/test/" + file, dir + "/" + file);
  for (const runtime of ["node", "bun"]) {
    run(
      runtime,
      [runtime === "node" ? "--test" : "test", ...tests.map((f) => "./" + f)],
      dir,
    );
    process.stdout.write(run(runtime, [control], dir));
  }
  if (name === "vjsdom") {
    process.stdout.write(run("bun", ["./window-bundle.cjs"], __dirname));
  }
  if (name === "vtesting-library-jest-dom") {
    run("bun", ["test", "./probes/jest-bun.test.cjs"], __dirname);
  }
  const browser =
    require(path.join(source, "package.json")).vpm?.platform === "browser";
  fs.copyFileSync(
    source + (browser ? "/test/dom.ts" : "/test/types.ts"),
    dir + "/require.cts",
  );
  fs.copyFileSync(source + "/test/" + importFixture, dir + "/import.mts");
  for (const mode of ["NodeNext", "Bundler"]) {
    clean(
      compile({
        compilerOptions: {
          strict: true,
          noEmit: true,
          skipLibCheck: false,
          types: [],
          target: "ES2022",
          lib: browser ? ["ES2022", "DOM", "DOM.Iterable"] : ["ES2022"],
          module: mode === "NodeNext" ? mode : "ESNext",
          moduleResolution: mode,
        },
        files:
          mode === "NodeNext"
            ? [dir + "/import.mts", dir + "/require.cts"]
            : [dir + "/import.mts"],
      }),
    );
  }
  console.log(
    name,
    manager,
    staged ? "staged archives" : "fresh and locked installs",
    "both runtimes and strict types passed",
  );
};
