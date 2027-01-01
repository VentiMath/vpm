"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vmobile-install-"));
const pkg = path.resolve(__dirname, "../../packages/vmobile-detect");
function run(cwd, command, args, env = {}) {
  return execFileSync(command, args, {
    cwd,
    encoding: "utf8",
    timeout: 90000,
    env: {
      ...process.env,
      npm_config_cache: path.join(scratch, "npm-cache"),
      BUN_INSTALL_CACHE_DIR: path.join(scratch, "bun-cache"),
      ...env,
    },
  });
}
try {
  const [archive] = JSON.parse(
    run(scratch, "npm", ["pack", pkg, "--ignore-scripts", "--json"]),
  );
  assert.deepEqual(archive.files.map((f) => f.path).sort(), [
    "LICENSE",
    "PROVENANCE.json",
    "README.md",
    "index.d.ts",
    "index.js",
    "package.json",
  ]);
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(scratch, manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      path.join(dir, "package.json"),
      JSON.stringify({
        name: "scroll-caller",
        private: true,
        dependencies: { "vmobile-detect": "file:../" + archive.filename },
      }),
    );
    const npm = manager === "npm",
      flags = npm
        ? ["--no-audit", "--no-fund", "--ignore-scripts"]
        : ["--ignore-scripts"];
    run(dir, manager, ["install", ...flags]);
    const lock = path.join(dir, npm ? "package-lock.json" : "bun.lock");
    const before = fs.readFileSync(lock);
    fs.rmSync(path.join(dir, "node_modules"), { recursive: true });
    run(
      dir,
      manager,
      npm ? ["ci", ...flags] : ["install", "--frozen-lockfile", ...flags],
    );
    assert.deepEqual(fs.readFileSync(lock), before);
    const entry = path.join(dir, "node_modules/vmobile-detect/index.js");
    assert.deepEqual(
      fs.readFileSync(entry),
      fs.readFileSync(path.join(pkg, "index.js")),
    );
    require("../mobile-detect-conformance/installed.cjs")(
      dir,
      manager,
      (cmd, args, cwd, env) => run(cwd, cmd, args, env),
    );
  }
  console.log(
    "vmobile-detect: clean and locked npm/Bun archives, ESM, CommonJS, TS7 and installed decision matrices passed.",
  );
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}
