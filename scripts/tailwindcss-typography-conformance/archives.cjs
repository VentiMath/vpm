"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const installed = require("./installed.cjs");

const root = path.resolve(__dirname, "../../packages/vtailwindcss-typography");
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-typography-"));
function run(bin, args, cwd, env) {
  return execFileSync(bin, args, {
    cwd,
    encoding: "utf8",
    timeout: 120000,
    env: {
      ...process.env,
      npm_config_cache: scratch + "/cache",
      BUN_INSTALL_CACHE_DIR: scratch + "/bun-cache",
      ...env,
    },
  });
}

async function verify() {
  const [archive] = JSON.parse(
    run("npm", ["pack", root, "--json", "--ignore-scripts"], scratch),
  );
  assert.equal(archive.name, "vtailwindcss-typography");
  assert.deepEqual(archive.files.map((f) => f.path).sort(), [
    "LICENSE",
    "PROVENANCE.json",
    "README.md",
    "index.cjs",
    "index.d.cts",
    "layout.cjs",
    "package.json",
  ]);
  for (const manager of ["npm", "bun"]) {
    const dir = path.join(scratch, manager);
    fs.mkdirSync(dir);
    fs.writeFileSync(
      dir + "/package.json",
      JSON.stringify({
        private: true,
        type: "module",
        dependencies: { [archive.name]: "file:../" + archive.filename },
      }),
    );
    const flags = ["--offline", "--ignore-scripts"];
    if (manager === "npm") flags.push("--no-audit", "--no-fund");
    run(manager, ["install", ...flags], dir);
    const lock = path.join(
      dir,
      manager === "npm" ? "package-lock.json" : "bun.lock",
    );
    const before = fs.readFileSync(lock);
    run(
      manager,
      manager === "npm"
        ? ["ci", ...flags]
        : ["install", "--frozen-lockfile", ...flags],
      dir,
    );
    assert.deepEqual(fs.readFileSync(lock), before);
    await installed(dir, manager, run);
  }
}
verify()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => fs.rmSync(scratch, { recursive: true, force: true }));
