"use strict";
const { execFileSync } = require("node:child_process");
const path = require("node:path"),
  os = require("node:os"),
  fs = require("node:fs");
function exercise(side, mode, fn) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-register-"));
  try {
    const cwd = fs.realpathSync(temp);
    const env = {
      ...process.env,
      NODE_PATH: path.join(__dirname, "worker-control/node_modules"),
      BABEL_CACHE_PATH: path.join(cwd, "store", "cache.json"),
      BABEL_ENV: "vpm-worker",
    };
    delete env.BABEL_DISABLE_CACHE;
    function run(...args) {
      return JSON.parse(
        execFileSync(
          process.execPath,
          [path.join(__dirname, "hook-worker.cjs"), side, mode, ...args],
          { cwd, env, encoding: "utf8", timeout: 45000 },
        ),
      );
    }
    return fn ? fn({ cwd, env, run }) : run();
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
module.exports = exercise;
