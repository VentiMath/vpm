"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../..");

module.exports = function checkInstalled(dir, manager, run) {
  for (const ext of ["mts", "cts"])
    fs.copyFileSync(
      path.join(__dirname, "consumer." + ext),
      path.join(dir, "consumer." + ext),
    );
  run("node", [path.join(__dirname, "types.cjs"), dir], dir);
  const pkg = path.join(dir, "node_modules/vperfect-scrollbar"),
    env = { VPERFECT_ENTRY: path.join(pkg, "index.cjs"), VPERFECT_DIR: pkg };
  fs.writeFileSync(
    path.join(dir, "check.mjs"),
    `import assert from 'node:assert/strict';import {createRequire} from 'node:module';import Ps from 'vperfect-scrollbar';const require=createRequire(import.meta.url);assert.equal(Ps,require('vperfect-scrollbar'));assert.equal(require('vperfect-scrollbar/package.json').dependencies,undefined);assert.ok(require.resolve('vperfect-scrollbar/css/perfect-scrollbar.css').endsWith('.css'));`,
  );
  for (const runtime of ["node", "bun"]) {
    run(runtime, [path.join(dir, "check.mjs")], dir);
    run(
      runtime,
      [
        runtime === "node" ? "--test" : "test",
        path.join(
          root,
          "packages/vperfect-scrollbar/test/scrollbar.test.cjs",
        ),
      ],
      dir,
      env,
    );
    run(runtime, [path.join(__dirname, "run.cjs")], dir, env);
  }
  if (manager === "npm")
    run("node", [path.join(__dirname, "browser.cjs")], dir, env);
};
