"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const assert = require("node:assert/strict");

// Shared by the package archive suite and the immutable release checker.
module.exports = function installed(dir, manager, run, installOnly = false) {
  const root = path.resolve(__dirname, "../..");
  for (const ext of ["mts", "cts"])
    fs.copyFileSync(
      path.join(__dirname, "consumer." + ext),
      path.join(dir, "consumer." + ext),
    );
  run("node", [path.join(__dirname, "types.cjs"), dir], dir);
  const pkg = path.join(dir, "node_modules/vky");
  assert.deepEqual(
    require(path.join(pkg, "package.json")).dependencies,
    undefined,
  );
  fs.writeFileSync(
    path.join(dir, "check.mjs"),
    `import assert from 'node:assert/strict';import {createRequire} from 'node:module';import * as modern from 'vky';import * as legacy from 'vky/legacy';import {scenarios} from ${JSON.stringify(require("node:url").pathToFileURL(path.join(__dirname, "cases.mjs")).href)};const req=createRequire(import.meta.url);assert.equal(modern.default,req('vky'));assert.equal(modern.HTTPError,legacy.HTTPError);assert.equal(req('vky/legacy'),legacy.default);assert.equal((await scenarios(modern)).get.method,'GET');assert.equal((await scenarios(legacy,true)).get.method,'GET');`,
  );
  for (const runtime of ["node", "bun"]) {
    run(runtime, [path.join(dir, "check.mjs")], dir);
    run(
      runtime,
      [
        runtime === "node" ? "--test" : "test",
        path.join(root, "packages/vky/test/index.test.cjs"),
      ],
      dir,
      {
        ...process.env,
        VKY_ENTRY: path.join(pkg, "index.cjs"),
        VKY_LEGACY_ENTRY: path.join(pkg, "legacy.cjs"),
      },
    );
  }
};
