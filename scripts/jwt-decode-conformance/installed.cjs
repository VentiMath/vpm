"use strict";
const fs = require("node:fs"),
  path = require("node:path");

// Shared by the package archive suite and the immutable release checker.
module.exports = function installed(dir, manager, run, installOnly = false) {
  const env = { JWT_CONSUMER: dir };
  const check = `import assert from'node:assert/strict';import{createRequire}from'node:module';import decode,{jwtDecode,InvalidTokenError}from'vjwt-decode';const require=createRequire(import.meta.url);assert.equal(decode,jwtDecode);assert.equal(decode,require('vjwt-decode'));const{id}=decode('e30.eyJpZCI6Im1vY2stdXNlciJ9.signature');assert.equal(id,'mock-user');assert.throws(()=>decode('bad'),InvalidTokenError);assert.equal(require('vjwt-decode/package.json').dependencies,undefined);console.log('packed current/app decoder exports pass');`;
  fs.writeFileSync(dir + "/check.mjs", check);
  for (const runtime of ["node", "bun"]) {
    process.stdout.write(run(runtime, ["check.mjs"], dir));
    if (!installOnly) process.stdout.write(run(runtime, [path.join(__dirname, "run.cjs")], dir, env));
  }
  if (!installOnly)
    process.stdout.write(run("node", [path.join(__dirname, "browser.cjs")], dir, env));
  for (const ext of ["mts", "cts"])
    fs.copyFileSync(__dirname + "/consumer." + ext, dir + "/consumer." + ext);
  process.stdout.write(run("node", [__dirname + "/types.cjs", dir], dir));
};
