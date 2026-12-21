"use strict";
const path = require("node:path");
const fs = require("node:fs");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");

function load(line) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-astryx-"));
  try {
    fs.symlinkSync(
      path.join(__dirname, "node_modules"),
      path.join(dir, "node_modules"),
      "dir",
    );
    execFileSync(
      "bun",
      [path.join(__dirname, "build.mjs"), dir, line, "server"],
      { stdio: "inherit" },
    );
    return require(path.join(dir, "server.js")).render;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
module.exports = load;
if (require.main === module) {
  const vpm = load("vpm");
  for (const name of ["@stylexjs/stylex", "current-stylex"]) {
    const control = load(name);
    for (let i = 0; i < 16; i++) {
      const result = vpm(i);
      assert.match(result, /panel-class/);
      assert.match(result, /<button/);
      assert.equal(result, control(i));
    }
  }
  console.log("32 Astryx HTML comparisons passed");
}
