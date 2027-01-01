"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

// The offline pack check and the release verifier exercise the same consumer.
module.exports = function installed(dir, manager, run, installOnly = false) {
  for (const pkg of ["crypto-js", "@types/crypto-js"])
    assert(!fs.existsSync(path.join(dir, "node_modules", pkg)));
  fs.copyFileSync(path.join(__dirname, "consumer.mjs"), path.join(dir, "check.mjs"));
  for (const runtime of ["node", "bun"])
    process.stdout.write(run(runtime, ["check.mjs"], dir));
  for (const ext of ["mts", "cts"])
    fs.copyFileSync(path.join(__dirname, "consumer." + ext), path.join(dir, "consumer." + ext));
  process.stdout.write(run("node", [path.join(__dirname, "types.cjs"), dir], dir));
  if (installOnly) return;
  const env = { VPM_CRYPTO_PACKAGE: path.join(dir, "node_modules/vcrypto-js") };
  process.stdout.write(run("node", [path.join(__dirname, "browser.cjs")], dir, env));
  console.log(manager + " verified the installed hash and encoding entries");
};
